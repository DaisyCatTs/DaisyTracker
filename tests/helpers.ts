import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DiscordWebhookMessage } from "../src/components";
import { normalizePushPayload } from "../src/github-event";
import type { ActionConfig, ChangedFile, NormalizedPushEvent, PushEnrichment } from "../src/types";
import singlePayload from "./fixtures/push.single.json";

export const WEBHOOK_URL = "https://discord.com/api/webhooks/123/secret-token";

export async function fixtureEvent(name: string): Promise<NormalizedPushEvent> {
  const payload = JSON.parse(await readFile(join(import.meta.dir, "fixtures", name), "utf8"));
  return eventFromPayload(payload);
}

export function eventFromPayload(payload: Record<string, unknown>): NormalizedPushEvent {
  return normalizePushPayload(payload, {
    GITHUB_ACTOR: (payload.sender as { login?: string } | undefined)?.login,
    GITHUB_EVENT_NAME: "push",
    GITHUB_RUN_ID: "123456789",
  });
}

export function cloneSinglePayload(): Record<string, unknown> {
  return structuredClone(singlePayload) as Record<string, unknown>;
}

export function defaultConfig(overrides: Partial<ActionConfig> = {}): ActionConfig {
  return {
    authorAvatar: true,
    avatarUrl: "",
    color: undefined,
    configFile: ".github/daisytracker.yml",
    dependencyUpdates: "silent",
    discordWebhookUrl: WEBHOOK_URL,
    failOnError: true,
    githubToken: "",
    ignoredActors: ["renovate[bot]", "dependabot[bot]"],
    ignoredBranches: ["renovate/**", "dependabot/**"],
    maxCommits: 10,
    maxFilesPerSection: 10,
    maxMessages: 5,
    sendOnEvents: ["push"],
    suppressMentions: true,
    threadId: "",
    threadName: "",
    title: "",
    username: "",
    ...overrides,
  };
}

export function enrichmentOf(
  files: ChangedFile[],
  extra: Partial<PushEnrichment> = {},
): PushEnrichment {
  const stats = files.every((file) => typeof file.additions === "number")
    ? {
        additions: files.reduce((sum, file) => sum + (file.additions ?? 0), 0),
        deletions: files.reduce((sum, file) => sum + (file.deletions ?? 0), 0),
        total: files.reduce((sum, file) => sum + (file.additions ?? 0) + (file.deletions ?? 0), 0),
      }
    : undefined;
  return {
    fileCount: files.length,
    fileCountCapped: false,
    files,
    notes: [],
    shebangs: {},
    stats,
    ...extra,
  };
}

/** Every Text Display's content in a message, in order. */
export function textsOf(message: DiscordWebhookMessage): string[] {
  const texts: string[] = [];
  const visit = (component: object) => {
    const typed = component as { components?: object[]; content?: string; type?: number };
    if (typed.type === 10 && typed.content) texts.push(typed.content);
    for (const child of typed.components ?? []) visit(child);
  };
  for (const component of message.components) visit(component);
  return texts;
}

export function allText(message: DiscordWebhookMessage): string {
  return textsOf(message).join("\n");
}

/** Link buttons in a message as [label, url] pairs. */
export function buttonsOf(message: DiscordWebhookMessage): Array<[string, string]> {
  const buttons: Array<[string, string]> = [];
  const visit = (component: object) => {
    const typed = component as {
      components?: object[];
      label?: string;
      type?: number;
      url?: string;
    };
    if (typed.type === 2 && typed.label && typed.url) buttons.push([typed.label, typed.url]);
    for (const child of typed.components ?? []) visit(child);
  };
  for (const component of message.components) visit(component);
  return buttons;
}

export function accentOf(message: DiscordWebhookMessage): number | undefined {
  const card = message.components[0] as { accent_color?: number };
  return card.accent_color;
}

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

export const noSleep = async (_milliseconds: number): Promise<void> => undefined;
