import { countComponents, type DiscordWebhookMessage, validateMessage } from "./components";
import { DaisyTrackerError, redactSecrets, redactWebhookUrl } from "./errors";

export interface SendOptions {
  fetch?: typeof fetch;
  maxAttempts?: number;
  redactValues?: string[];
  sleep?: (milliseconds: number) => Promise<void>;
  threadId?: string;
  timeoutMs?: number;
}

export interface DeliveredMessage {
  /**
   * For a message sent with avatar_url: whether Discord fetched it. Discord silently falls back
   * to the default avatar when it cannot, and its reply carries no avatar hash then.
   */
  avatarFetched?: boolean;
  channelId?: string;
  /** Discord dropped the sender avatar twice, so the card went out as the webhook itself. */
  fellBackToWebhook?: boolean;
  components: number;
  flags?: number;
  id?: string;
}

const DEFAULT_MAX_ATTEMPTS = 4;
const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_RETRY_DELAY_MS = 30_000;
const AVATAR_WARM_TIMEOUT_MS = 5_000;
const AVATAR_RETRY_DELAY_MS = 1_500;

/**
 * Sends Components V2 messages through a webhook, in order.
 *
 * - Validates every message first, so nothing half-sends because message 3 was invalid.
 * - Honours Discord's rate-limit headers: waits when a bucket is empty instead of hitting 429.
 * - Retries 429, 5xx and network errors with backoff; never retries 4xx validation errors.
 * - When the first message creates a forum thread, the rest go into that thread instead of
 *   each opening a new one.
 */
export async function sendDiscordMessages(
  webhookUrl: string,
  messages: DiscordWebhookMessage[],
  options: SendOptions = {},
): Promise<DeliveredMessage[]> {
  validateWebhookUrl(webhookUrl);
  for (const message of messages) {
    validateMessage(message);
  }

  const delivered: DeliveredMessage[] = [];
  let threadId = options.threadId;
  let waitBeforeNext = 0;
  const sleep = options.sleep ?? defaultSleep;

  for (const message of messages) {
    if (waitBeforeNext > 0) {
      await sleep(waitBeforeNext);
    }

    const body = threadId ? { ...message, thread_name: undefined } : message;
    const fetchImpl = options.fetch ?? globalThis.fetch;
    let result: Awaited<ReturnType<typeof sendWithRetry>>;
    try {
      await warmAvatar(fetchImpl, body.avatar_url);
      result = await sendWithRetry(webhookUrl, body, { ...options, sleep, threadId });

      // Discord gives up on a slow avatar host and shows the default avatar; the reply says so.
      // The avatar of a sent message cannot be changed, so replace the message once, now that
      // the icon's CDN edge is warm. Not for a new forum thread: deleting its first message
      // would leave the thread empty.
      if (result.message.avatarFetched === false && result.message.id && !body.thread_name) {
        await deleteMessage(fetchImpl, webhookUrl, result.message.id, threadId);
        await sleep(AVATAR_RETRY_DELAY_MS);
        await warmAvatar(fetchImpl, body.avatar_url);
        result = await sendWithRetry(webhookUrl, body, { ...options, sleep, threadId });

        // Still the grey default avatar: a product name on a broken avatar looks worse than the
        // webhook's own name and avatar, so post as the webhook instead.
        if (result.message.avatarFetched === false && result.message.id) {
          await deleteMessage(fetchImpl, webhookUrl, result.message.id, threadId);
          const plain = { ...body, avatar_url: undefined, username: undefined };
          result = await sendWithRetry(webhookUrl, plain, { ...options, sleep, threadId });
          result.message.fellBackToWebhook = true;
        }
      }
    } catch (error) {
      throw withDelivered(error, delivered);
    }
    delivered.push(result.message);
    waitBeforeNext = result.bucketEmptyForMs;

    if (!threadId && message.thread_name) {
      if (!result.message.channelId) {
        // Without the new thread's id every follow-up would open a thread of its own.
        throw withDelivered(
          new DaisyTrackerError(
            "Discord created the forum thread but returned no channel id; the follow-up cards were not sent.",
            { kind: "delivery" },
          ),
          delivered,
        );
      }
      threadId = result.message.channelId;
    }
  }

  return delivered;
}

async function sendWithRetry(
  webhookUrl: string,
  message: DiscordWebhookMessage,
  options: SendOptions & { sleep: (milliseconds: number) => Promise<void> },
): Promise<{ bucketEmptyForMs: number; message: DeliveredMessage }> {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const url = executeUrl(webhookUrl, options.threadId);
  const secrets = [...(options.redactValues ?? []), webhookToken(webhookUrl)];

  for (let attempt = 1; ; attempt += 1) {
    let response: Response;
    try {
      response = await fetchImpl(url, {
        ...requestBody(message),
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      // A timeout is ambiguous: Discord may have posted the message already, and webhooks
      // have no idempotency key, so only connection failures (nothing was sent) are retried.
      if (attempt < maxAttempts && !isTimeout(error)) {
        await options.sleep(backoff(attempt));
        continue;
      }
      const reason = isTimeout(error)
        ? `no answer within ${timeoutMs}ms`
        : error instanceof Error
          ? error.message
          : String(error);
      throw new DaisyTrackerError(
        `Discord did not answer for ${redactWebhookUrl(webhookUrl)}: ${redactSecrets(reason, secrets)}`,
        { cause: error, kind: "delivery", retryable: true },
      );
    }

    if (response.ok) {
      return {
        bucketEmptyForMs: emptyBucketDelay(response),
        message: await deliveredMessage(response, message),
      };
    }

    if (response.status === 401 || response.status === 403 || response.status === 404) {
      throw new DaisyTrackerError(
        `${await failureMessage(webhookUrl, response, secrets)} (check that the webhook still exists and the URL secret is current)`,
        { kind: "configuration" },
      );
    }

    // 429 and gateway errors (502/503/504) mean the message was not created. A 500 may have
    // been processed, so it is not retried to avoid a duplicate post.
    const retryable = response.status === 429 || [502, 503, 504].includes(response.status);
    if (retryable && attempt < maxAttempts) {
      const delay = await retryDelay(response, attempt);
      await response.body?.cancel().catch(() => undefined);
      await options.sleep(delay);
      continue;
    }

    throw new DaisyTrackerError(await failureMessage(webhookUrl, response, secrets), {
      kind: "delivery",
      retryable,
    });
  }
}

/** Fetches the avatar once so the CDN edge is warm when Discord asks for it. */
async function warmAvatar(fetchImpl: typeof fetch, url: string | undefined): Promise<void> {
  if (!url) return;
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(AVATAR_WARM_TIMEOUT_MS) });
    await response.arrayBuffer();
  } catch {
    // Warming is best effort; Discord may still fetch it.
  }
}

async function deleteMessage(
  fetchImpl: typeof fetch,
  webhookUrl: string,
  messageId: string,
  threadId: string | undefined,
): Promise<void> {
  const url = new URL(`${webhookUrl.replace(/\/$/, "")}/messages/${messageId}`);
  if (threadId) url.searchParams.set("thread_id", threadId);
  try {
    const response = await fetchImpl(url.toString(), {
      method: "DELETE",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    await response.body?.cancel().catch(() => undefined);
  } catch {
    // If the delete fails the repost still goes out; a duplicate beats a missing card.
  }
}

/** JSON for plain cards; multipart when the card carries attachments (area icons). */
function requestBody(message: DiscordWebhookMessage): {
  body: BodyInit;
  headers: Record<string, string>;
} {
  const userAgent = "DaisyTracker (https://github.com/DaisyCatTs/DaisyTracker, 2)";
  const { files, ...payload } = message;
  if (!files || files.length === 0) {
    return {
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json", "User-Agent": userAgent },
    };
  }

  const form = new FormData();
  form.set(
    "payload_json",
    JSON.stringify({
      ...payload,
      attachments: files.map((file, id) => ({ filename: file.name, id })),
    }),
  );
  files.forEach((file, id) => {
    form.set(
      `files[${id}]`,
      new Blob([new Uint8Array(file.data)], { type: file.contentType }),
      file.name,
    );
  });
  return { body: form, headers: { "User-Agent": userAgent } };
}

function withDelivered(error: unknown, delivered: DeliveredMessage[]): unknown {
  if (delivered.length === 0 || !(error instanceof DaisyTrackerError)) {
    return error;
  }
  const ids = delivered.map((message) => message.id ?? "?").join(", ");
  return new DaisyTrackerError(`${error.message} Already delivered: ${ids}.`, {
    cause: error,
    kind: error.kind,
    retryable: error.retryable,
  });
}

async function deliveredMessage(
  response: Response,
  message: DiscordWebhookMessage,
): Promise<DeliveredMessage> {
  const components = countComponents(message.components);
  try {
    const data = (await response.json()) as {
      author?: { avatar?: string | null };
      channel_id?: string;
      flags?: number;
      id?: string;
    };
    return {
      ...(message.avatar_url ? { avatarFetched: Boolean(data.author?.avatar) } : {}),
      channelId: data.channel_id,
      components,
      flags: data.flags,
      id: data.id,
    };
  } catch {
    return { components };
  }
}

function validateWebhookUrl(webhookUrl: string): void {
  let parsed: URL;
  try {
    parsed = new URL(webhookUrl);
  } catch {
    throw new DaisyTrackerError("The Discord webhook URL is not a valid URL.", {
      kind: "configuration",
    });
  }
  if (parsed.protocol !== "https:") {
    throw new DaisyTrackerError("The Discord webhook URL must use https.", {
      kind: "configuration",
    });
  }
  if (!/\/api(\/v\d+)?\/webhooks\/\d+\/[^/]+\/?$/.test(parsed.pathname)) {
    throw new DaisyTrackerError(
      "The Discord webhook URL should look like https://discord.com/api/webhooks/<id>/<token>.",
      { kind: "configuration" },
    );
  }
}

/** `wait=true` returns the created message; `with_components=true` lets a plain webhook send V2. */
function executeUrl(webhookUrl: string, threadId?: string): string {
  const url = new URL(webhookUrl);
  url.searchParams.set("wait", "true");
  url.searchParams.set("with_components", "true");
  if (threadId) {
    url.searchParams.set("thread_id", threadId);
  }
  return url.toString();
}

/** When the bucket is empty, how long until it refills. */
function emptyBucketDelay(response: Response): number {
  if (response.headers.get("x-ratelimit-remaining") !== "0") {
    return 0;
  }
  const resetAfter = Number.parseFloat(response.headers.get("x-ratelimit-reset-after") ?? "");
  return Number.isFinite(resetAfter) ? Math.min(resetAfter * 1000, MAX_RETRY_DELAY_MS) : 1000;
}

async function retryDelay(response: Response, attempt: number): Promise<number> {
  if (response.status === 429) {
    try {
      const data = (await response.clone().json()) as { retry_after?: number };
      if (typeof data.retry_after === "number") {
        return clampDelay(data.retry_after * 1000);
      }
    } catch {
      // Fall through to the headers.
    }
  }

  for (const header of ["retry-after", "x-ratelimit-reset-after"]) {
    const seconds = Number.parseFloat(response.headers.get(header) ?? "");
    if (Number.isFinite(seconds)) {
      return clampDelay(seconds * 1000);
    }
  }
  return backoff(attempt);
}

async function failureMessage(
  webhookUrl: string,
  response: Response,
  secrets: string[],
): Promise<string> {
  let detail = response.statusText;
  try {
    detail = (await response.text()).slice(0, 600) || detail;
  } catch {
    // Keep the status text.
  }
  return `Discord rejected the message with ${response.status} for ${redactWebhookUrl(
    webhookUrl,
  )}: ${redactSecrets(detail, secrets)}`;
}

function clampDelay(milliseconds: number): number {
  return Math.min(Math.max(0, milliseconds) + 50, MAX_RETRY_DELAY_MS);
}

function backoff(attempt: number): number {
  return Math.min(1000 * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS) + Math.floor(Math.random() * 250);
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

function webhookToken(webhookUrl: string): string {
  try {
    return new URL(webhookUrl).pathname.split("/").filter(Boolean).at(-1) ?? "";
  } catch {
    return "";
  }
}

function defaultSleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
