import {
  ACTIVITY_EVENTS,
  type ActivityEventName,
  type ActivityPayload,
  buildActivityCard,
} from "./activity";
import { renderCard } from "./card";
import type { DiscordWebhookMessage } from "./components";
import { readActionConfig, shouldFailOnError } from "./config";
import { sendDiscordMessages } from "./discord";
import { DaisyTrackerError, shouldWarnOnly } from "./errors";
import { shouldSkipDependencyUpdate } from "./filter";
import { fetchPushEnrichment, GitHubClient } from "./github-api";
import { normalizePushPayload, readEventPayload } from "./github-event";
import { info, error as logError, mask, warn } from "./log";
import {
  type PullInfo,
  pullFromCommits,
  renderDependencySummary,
  renderPush,
  renderRefDeleted,
} from "./render";
import {
  areaFor,
  githubRepoFiles,
  loadRepoConfig,
  type RepoConfig,
  type RepoFiles,
  senderOf,
} from "./repo-config";
import type { ActionConfig, NormalizedPushEvent } from "./types";

type Env = NodeJS.ProcessEnv;

export { getInput, parseOptionalColor as parseColor, readActionConfig } from "./config";

export interface BuildContext {
  client: GitHubClient;
  config: ActionConfig;
  fetch: typeof fetch;
  repoConfig: RepoConfig;
  repoFiles: RepoFiles;
}

export async function run(
  env: Env = process.env,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<void> {
  let config: ActionConfig | undefined;
  try {
    config = readActionConfig(env);
    const eventName = (env.GITHUB_EVENT_NAME || "push").toLowerCase();

    if (!config.sendOnEvents.includes(eventName)) {
      info(`DaisyTracker skipped "${eventName}": send-on-events does not include it.`);
      return;
    }
    if (eventName !== "push" && !isActivityEvent(eventName)) {
      info(`DaisyTracker does not report "${eventName}" events; skipped.`);
      return;
    }
    if (!config.discordWebhookUrl) {
      throw new DaisyTrackerError(
        "Missing Discord webhook URL. Set the discord-webhook-url input or DISCORD_WEBHOOK_URL.",
        { kind: "configuration" },
      );
    }

    mask(config.discordWebhookUrl);
    mask(config.githubToken);

    const payload = await readEventPayload(env);
    const repository = (payload.repository as { full_name?: string } | undefined)?.full_name ?? "";
    const client = new GitHubClient(repository, { fetch: fetchImpl, token: config.githubToken });
    const ref = env.GITHUB_SHA || (typeof payload.after === "string" ? payload.after : "");
    const repoFiles = githubRepoFiles(client, ref);
    const repoConfig =
      repository && config.githubToken
        ? await loadRepoConfig(repoFiles, config.configFile)
        : { areas: [], housekeeping: [], tests: [] };
    const context: BuildContext = { client, config, fetch: fetchImpl, repoConfig, repoFiles };

    const messages =
      eventName === "push"
        ? await buildPushMessages(normalizePushPayload(payload, env), context)
        : await buildActivityMessages(
            eventName as ActivityEventName,
            payload as ActivityPayload,
            context,
          );
    if (messages.length === 0) {
      return;
    }

    const delivered = await sendDiscordMessages(config.discordWebhookUrl, messages, {
      fetch: fetchImpl,
      redactValues: [config.githubToken],
      threadId: config.threadId,
    });
    for (const [index, message] of delivered.entries()) {
      info(
        `Discord accepted message ${message.id ?? "(no id)"}: Components V2, ${message.components} components.`,
      );
      if (message.fellBackToWebhook) {
        warn(
          `Discord could not fetch the sender avatar ${messages[index]?.avatar_url} twice, so the card was posted as the webhook itself (its own name and avatar).`,
        );
      } else if (message.avatarFetched === false) {
        warn(
          `Discord could not fetch the sender avatar ${messages[index]?.avatar_url}; the message shows the default avatar.`,
        );
      } else if (message.avatarFetched) {
        info(`Sender avatar fetched by Discord: ${messages[index]?.avatar_url}`);
      }
    }
  } catch (error) {
    const failOnError = config?.failOnError ?? shouldFailOnError(env);
    if (failOnError || !shouldWarnOnly(error)) {
      setFailed(error);
    } else {
      warn(error instanceof Error ? error.message : String(error));
      process.exitCode = 0;
    }
  }
}

export async function buildPushMessages(
  event: NormalizedPushEvent,
  context: BuildContext,
): Promise<DiscordWebhookMessage[]> {
  const { client, config, repoConfig } = context;
  const dependency = shouldSkipDependencyUpdate(event, {
    ignoredActors: config.ignoredActors,
    ignoredBranches: config.ignoredBranches,
  });

  if (dependency.skip && config.dependencyUpdates === "silent") {
    info(`DaisyTracker skipped a dependency update: ${dependency.reason}.`);
    return [];
  }
  if (dependency.skip && config.dependencyUpdates === "compact") {
    return renderDependencySummary(event, config, dependency.reason);
  }
  if (event.deleted) {
    return renderRefDeleted(event, config);
  }

  const enrichment = await fetchPushEnrichment(event, {
    fetch: context.fetch,
    maxCommits: config.maxCommits,
    token: config.githubToken,
  });
  const area = areaFor(
    repoConfig,
    enrichment.files.map((file) => ({
      changes:
        typeof file.additions === "number" ? file.additions + (file.deletions ?? 0) : undefined,
      path: file.path,
    })),
  );
  const sender = senderOf(area ?? repoConfig.default);
  const pull = await pullDetails(pullFromCommits(event), client, Boolean(config.githubToken));
  return renderPush(event, enrichment, config, { area, pull, repoConfig, sender });
}

export async function buildActivityMessages(
  eventName: ActivityEventName,
  payload: ActivityPayload,
  context: BuildContext,
): Promise<DiscordWebhookMessage[]> {
  const result = await buildActivityCard(eventName, payload, {
    client: context.config.githubToken ? context.client : undefined,
    config: context.config,
    repoConfig: context.repoConfig,
    repoFiles: context.repoFiles,
  });
  if ("skip" in result) {
    info(`DaisyTracker skipped ${eventName}: ${result.skip}.`);
    return [];
  }
  return renderCard(result.card, context.config);
}

/** Adds the real PR title, body and URL to a merge push; keeps the commit-derived guess on failure. */
async function pullDetails(
  pull: PullInfo | undefined,
  client: GitHubClient,
  hasToken: boolean,
): Promise<PullInfo | undefined> {
  if (!pull || !hasToken) return pull;
  try {
    const details = await client.pullRequest(pull.number);
    return {
      body: details.body ?? pull.body,
      number: pull.number,
      title: details.title ?? pull.title,
      url: details.html_url,
    };
  } catch (error) {
    warn(
      `Could not load #${pull.number}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return pull;
  }
}

function isActivityEvent(name: string): name is ActivityEventName {
  return (ACTIVITY_EVENTS as readonly string[]).includes(name);
}

function setFailed(error: unknown): void {
  logError(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
