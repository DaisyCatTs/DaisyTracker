/**
 * Local preview: renders an event fixture and prints the Discord payload.
 *
 *   bun src/cli.ts [event.json] [--event pull_request] [--root <repo checkout>] [--send]
 *
 * --event   the GitHub event name of the fixture (default push)
 * --root    a local checkout whose .github/daisytracker.yml and icons are used
 * --send    also post the cards to DISCORD_WEBHOOK_URL
 *
 * GITHUB_TOKEN enables live GitHub enrichment for the fixture's repository.
 */
import { readFile } from "node:fs/promises";
import { buildActivityMessages, buildPushMessages } from "./action";
import type { ActivityEventName, ActivityPayload } from "./activity";
import { readActionConfig } from "./config";
import { sendDiscordMessages } from "./discord";
import { GitHubClient } from "./github-api";
import { normalizePushPayload } from "./github-event";
import { EMPTY_CONFIG, githubRepoFiles, loadRepoConfig, localRepoFiles } from "./repo-config";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const send = args.includes("--send");
const eventName = flag("--event") ?? "push";
const root = flag("--root");
const fixturePath =
  args.find((arg, index) => !arg.startsWith("--") && !args[index - 1]?.startsWith("--")) ||
  process.env.GITHUB_EVENT_PATH ||
  "tests/fixtures/push.single.json";

const payload = JSON.parse(await readFile(fixturePath, "utf8")) as Record<string, unknown>;
const config = readActionConfig({
  ...process.env,
  INPUT_DEPENDENCY_UPDATES: process.env.INPUT_DEPENDENCY_UPDATES || "full",
});
const repository = (payload.repository as { full_name?: string } | undefined)?.full_name ?? "";
const client = new GitHubClient(repository, { token: config.githubToken });
const repoFiles = root
  ? localRepoFiles(root)
  : githubRepoFiles(client, String(payload.after ?? ""));
const repoConfig =
  root || config.githubToken ? await loadRepoConfig(repoFiles, config.configFile) : EMPTY_CONFIG;
const context = { client, config, fetch: globalThis.fetch, repoConfig, repoFiles };

const messages =
  eventName === "push"
    ? await buildPushMessages(
        normalizePushPayload(payload, { ...process.env, GITHUB_EVENT_NAME: "push" }),
        context,
      )
    : await buildActivityMessages(
        eventName as ActivityEventName,
        payload as ActivityPayload,
        context,
      );

console.log(
  JSON.stringify(
    messages.map(({ files, ...message }) => ({
      ...message,
      ...(files ? { files: files.map((file) => `${file.name} (${file.data.length} bytes)`) } : {}),
    })),
    null,
    2,
  ),
);

if (send && messages.length > 0) {
  if (!config.discordWebhookUrl) {
    console.error("Set DISCORD_WEBHOOK_URL to send.");
    process.exit(1);
  }
  const delivered = await sendDiscordMessages(config.discordWebhookUrl, messages);
  for (const message of delivered) {
    console.error(
      `Sent message ${message.id} (flags ${message.flags}, ${message.components} components).`,
    );
  }
}
