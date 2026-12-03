import { describe, expect, test } from "bun:test";
import { container, type DiscordWebhookMessage, IS_COMPONENTS_V2, text } from "../src/components";
import { sendDiscordMessages } from "../src/discord";
import { DaisyTrackerError } from "../src/errors";
import { jsonResponse, noSleep, WEBHOOK_URL } from "./helpers";

function card(content = "hello", threadName?: string): DiscordWebhookMessage {
  return {
    allowed_mentions: { parse: [] },
    components: [container([text(content)], 0x22c55e)],
    flags: IS_COMPONENTS_V2,
    thread_name: threadName,
  };
}

type Call = { body: Record<string, unknown>; url: string };

function recorder(responses: Array<() => Response>) {
  const calls: Call[] = [];
  const other: Array<{ method: string; url: string }> = [];
  const fetchMock = async (url: string | URL | Request, init?: RequestInit) => {
    // Avatar warm-ups (GET) and message deletes are tracked apart from webhook posts.
    if ((init?.method ?? "GET") !== "POST") {
      other.push({ method: init?.method ?? "GET", url: String(url) });
      return new Response(null, { status: 204 });
    }
    calls.push({ body: JSON.parse(String(init?.body)), url: String(url) });
    const next = responses[Math.min(calls.length - 1, responses.length - 1)];
    if (!next) throw new Error("no response configured");
    return next();
  };
  return { calls, fetch: fetchMock as unknown as typeof fetch, other };
}

const ok =
  (id = "1", channelId = "c1") =>
  () =>
    jsonResponse({ channel_id: channelId, flags: IS_COMPONENTS_V2, id });

describe("sendDiscordMessages", () => {
  test("posts V2 messages with wait and with_components", async () => {
    const { calls, fetch } = recorder([ok("42")]);
    const delivered = await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch });

    const url = new URL(calls[0]!.url);
    expect(url.searchParams.get("wait")).toBe("true");
    expect(url.searchParams.get("with_components")).toBe("true");
    expect(calls[0]!.body.flags).toBe(IS_COMPONENTS_V2);
    expect(delivered).toEqual([
      { channelId: "c1", components: 2, flags: IS_COMPONENTS_V2, id: "42" },
    ]);
  });

  test("sends into a configured thread", async () => {
    const { calls, fetch } = recorder([ok()]);
    await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch, threadId: "987654321" });
    expect(new URL(calls[0]!.url).searchParams.get("thread_id")).toBe("987654321");
  });

  test("creates a forum thread once and sends follow-ups into it", async () => {
    const { calls, fetch } = recorder([ok("1", "thread-55"), ok("2", "thread-55")]);
    await sendDiscordMessages(WEBHOOK_URL, [card("a", "Pushes"), card("b")], { fetch });

    expect(calls[0]!.body.thread_name).toBe("Pushes");
    expect(new URL(calls[0]!.url).searchParams.has("thread_id")).toBe(false);
    expect(calls[1]!.body.thread_name).toBeUndefined();
    expect(new URL(calls[1]!.url).searchParams.get("thread_id")).toBe("thread-55");
  });

  test("retries 429 using retry_after from the body", async () => {
    const delays: number[] = [];
    const { calls, fetch } = recorder([
      () => jsonResponse({ global: false, retry_after: 1.5 }, { status: 429 }),
      ok(),
    ]);
    await sendDiscordMessages(WEBHOOK_URL, [card()], {
      fetch,
      sleep: async (ms) => {
        delays.push(ms);
      },
    });
    expect(calls).toHaveLength(2);
    expect(delays).toEqual([1550]);
  });

  test("retries 429 using retry-after headers when the body has none", async () => {
    const delays: number[] = [];
    const { fetch } = recorder([
      () => new Response("", { headers: { "retry-after": "0.25" }, status: 429 }),
      ok(),
    ]);
    await sendDiscordMessages(WEBHOOK_URL, [card()], {
      fetch,
      sleep: async (ms) => {
        delays.push(ms);
      },
    });
    expect(delays).toEqual([300]);
  });

  test("waits for an empty rate-limit bucket before the next message", async () => {
    const delays: number[] = [];
    const { calls, fetch } = recorder([
      () =>
        jsonResponse(
          { id: "1" },
          { headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset-after": "2" } },
        ),
      ok("2"),
    ]);
    await sendDiscordMessages(WEBHOOK_URL, [card("a"), card("b")], {
      fetch,
      sleep: async (ms) => {
        delays.push(ms);
      },
    });
    expect(calls).toHaveLength(2);
    expect(delays).toEqual([2000]);
  });

  test("retries 5xx and network errors, then gives up with a redacted error", async () => {
    let attempts = 0;
    const fetchMock = (async () => {
      attempts += 1;
      if (attempts === 1) throw new Error(`socket hang up at ${WEBHOOK_URL}`);
      return new Response(`boom ${WEBHOOK_URL}`, { status: 502 });
    }) as unknown as typeof fetch;

    const error = await sendDiscordMessages(WEBHOOK_URL, [card()], {
      fetch: fetchMock,
      maxAttempts: 3,
      sleep: noSleep,
    }).catch((caught: unknown) => caught);

    expect(attempts).toBe(3);
    expect(error).toBeInstanceOf(DaisyTrackerError);
    expect((error as DaisyTrackerError).kind).toBe("delivery");
    expect((error as Error).message).toContain("502");
    expect((error as Error).message).not.toContain("secret-token");
  });

  test("does not retry 400 and reports the Discord error", async () => {
    const { calls, fetch } = recorder([
      () => jsonResponse({ code: 50035, message: "Invalid Form Body" }, { status: 400 }),
    ]);
    const error = await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch, sleep: noSleep }).catch(
      (caught: unknown) => caught,
    );
    expect(calls).toHaveLength(1);
    expect((error as DaisyTrackerError).kind).toBe("delivery");
    expect((error as DaisyTrackerError).retryable).toBe(false);
    expect((error as Error).message).toContain("Invalid Form Body");
  });

  test("treats 404 as a configuration error", async () => {
    const { fetch } = recorder([
      () => jsonResponse({ message: "Unknown Webhook" }, { status: 404 }),
    ]);
    const error = await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch }).catch(
      (caught: unknown) => caught,
    );
    expect((error as DaisyTrackerError).kind).toBe("configuration");
  });

  test("validates every message before sending any", async () => {
    const { calls, fetch } = recorder([ok()]);
    const bad: DiscordWebhookMessage = {
      ...card(),
      components: [container([text("x".repeat(4001))])],
    };
    const error = await sendDiscordMessages(WEBHOOK_URL, [card(), bad], { fetch }).catch(
      (caught: unknown) => caught,
    );
    expect(calls).toHaveLength(0);
    expect((error as Error).message).toContain("4001 text characters");
  });

  test.each([
    ["not a url", "not a valid URL"],
    ["http://discord.com/api/webhooks/1/t", "https"],
    ["https://discord.com/channels/1/2", "should look like"],
  ])("rejects bad webhook URL %s", async (url, reason) => {
    const error = await sendDiscordMessages(url, [card()]).catch((caught: unknown) => caught);
    expect((error as DaisyTrackerError).kind).toBe("configuration");
    expect((error as Error).message).toContain(reason);
  });

  test("accepts versioned and canary webhook URLs", async () => {
    const { calls, fetch } = recorder([ok()]);
    await sendDiscordMessages("https://canary.discord.com/api/v10/webhooks/1/abc", [card()], {
      fetch,
    });
    expect(calls).toHaveLength(1);
  });
});

describe("redaction", () => {
  test("hides the token of versioned webhook URLs in errors", async () => {
    const url = "https://discord.com/api/v10/webhooks/1/super-secret-token";
    const fetchMock = (async () =>
      new Response(`bad ${url}`, { status: 400 })) as unknown as typeof fetch;
    const error = await sendDiscordMessages(url, [card()], { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    );
    expect((error as Error).message).not.toContain("super-secret-token");
  });

  test("does not retry timeouts or 500s, which may already have posted", async () => {
    let calls = 0;
    const timeout = (async () => {
      calls += 1;
      throw Object.assign(new Error("timed out"), { name: "TimeoutError" });
    }) as unknown as typeof fetch;
    await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch: timeout, sleep: noSleep }).catch(
      () => undefined,
    );
    expect(calls).toBe(1);

    calls = 0;
    const serverError = (async () => {
      calls += 1;
      return new Response("", { status: 500 });
    }) as unknown as typeof fetch;
    await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch: serverError, sleep: noSleep }).catch(
      () => undefined,
    );
    expect(calls).toBe(1);
  });

  test("names already-delivered messages when a later one fails", async () => {
    let calls = 0;
    const fetchMock = (async () => {
      calls += 1;
      return calls === 1 ? jsonResponse({ id: "111" }) : new Response("nope", { status: 400 });
    }) as unknown as typeof fetch;
    const error = await sendDiscordMessages(WEBHOOK_URL, [card("a"), card("b")], {
      fetch: fetchMock,
    }).catch((caught: unknown) => caught);
    expect((error as Error).message).toContain("Already delivered: 111.");
  });

  test("uploads attachments as multipart with payload_json", async () => {
    let body: unknown;
    const fetchMock = (async (_url: string, init?: RequestInit) => {
      body = init?.body;
      return jsonResponse({ id: "1" });
    }) as unknown as typeof fetch;
    await sendDiscordMessages(
      WEBHOOK_URL,
      [
        {
          ...card(),
          files: [{ contentType: "image/png", data: new Uint8Array([1]), name: "area-x.png" }],
        },
      ],
      { fetch: fetchMock },
    );
    expect(body).toBeInstanceOf(FormData);
    const form = body as FormData;
    expect(JSON.parse(String(form.get("payload_json"))).attachments).toEqual([
      { filename: "area-x.png", id: 0 },
    ]);
    expect(JSON.parse(String(form.get("payload_json"))).files).toBeUndefined();
    expect(form.get("files[0]")).toBeInstanceOf(Blob);
  });
});

describe("sender avatar check", () => {
  test("reports whether Discord fetched an avatar override", async () => {
    const message = { ...card(), avatar_url: "https://cdn.example/a.png" };
    const fetched = recorder([() => jsonResponse({ author: { avatar: "abc123" }, id: "1" })]);
    const [ok] = await sendDiscordMessages(WEBHOOK_URL, [message], { fetch: fetched.fetch });
    expect(ok?.avatarFetched).toBe(true);

    // Dropped twice: replaced once, then posted as the webhook itself (no name or avatar).
    const dropped = recorder([() => jsonResponse({ author: { avatar: null }, id: "2" })]);
    const [bad] = await sendDiscordMessages(
      WEBHOOK_URL,
      [{ ...message, username: "Evvect Audio Processor" }],
      { fetch: dropped.fetch, sleep: noSleep },
    );
    expect(bad?.fellBackToWebhook).toBe(true);
    expect(dropped.calls).toHaveLength(3);
    expect(dropped.calls[2]?.body.avatar_url).toBeUndefined();
    expect(dropped.calls[2]?.body.username).toBeUndefined();
    expect(dropped.other.filter((call) => call.method === "DELETE")).toHaveLength(2);

    const plain = recorder([() => jsonResponse({ author: { avatar: null }, id: "3" })]);
    const [none] = await sendDiscordMessages(WEBHOOK_URL, [card()], { fetch: plain.fetch });
    expect(none?.avatarFetched).toBeUndefined();
  });
});

describe("sender avatar retry", () => {
  test("warms the icon, then replaces a message whose avatar Discord dropped", async () => {
    const message = { ...card(), avatar_url: "https://cdn.example/a.png" };
    const flaky = recorder([
      () => jsonResponse({ author: { avatar: null }, id: "10" }),
      () => jsonResponse({ author: { avatar: "hash" }, id: "11" }),
    ]);
    const [result] = await sendDiscordMessages(WEBHOOK_URL, [message], {
      fetch: flaky.fetch,
      sleep: noSleep,
    });
    expect(result).toMatchObject({ avatarFetched: true, id: "11" });
    expect(flaky.other.map((call) => call.method)).toEqual(["GET", "DELETE", "GET"]);
    expect(flaky.other[0]?.url).toBe("https://cdn.example/a.png");
  });

  test("never deletes the first message of a new forum thread", async () => {
    const message = { ...card("a", "Pushes"), avatar_url: "https://cdn.example/a.png" };
    const flaky = recorder([
      () => jsonResponse({ author: { avatar: null }, channel_id: "t", id: "1" }),
    ]);
    await sendDiscordMessages(WEBHOOK_URL, [message], { fetch: flaky.fetch, sleep: noSleep });
    expect(flaky.calls).toHaveLength(1);
    expect(flaky.other.some((call) => call.method === "DELETE")).toBe(false);
  });
});
