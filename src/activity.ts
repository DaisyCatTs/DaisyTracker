/**
 * Cards for non-push events: pull requests, reviews, releases, failed workflow runs and issues.
 * Each has its own colour and emoji but the same layout as push cards.
 */
import { ACCENTS, type CardButton, type CardSpec } from "./card";
import { isHttpUrl } from "./components";
import type { GitHubClient } from "./github-api";
import { warn } from "./log";
import { filesBlock, joinParts } from "./render";
import {
  type Area,
  areaFor,
  type CardIcon,
  type RepoConfig,
  type RepoFiles,
  resolveIcon,
} from "./repo-config";
import {
  code,
  conventionalTitle,
  escapeMarkdown,
  firstLine,
  formatNumber,
  plural,
  softenMarkdown,
  summaryParagraph,
  testEvidence,
  truncate,
  unixTime,
} from "./text";
import type { ActionConfig, ChangedFile } from "./types";

export const ACTIVITY_EVENTS = [
  "pull_request",
  "pull_request_review",
  "release",
  "workflow_run",
  "issues",
] as const;
export type ActivityEventName = (typeof ACTIVITY_EVENTS)[number];

interface User {
  avatar_url?: string;
  html_url?: string;
  login?: string;
}

interface Repository {
  full_name?: string;
  html_url?: string;
  owner?: { avatar_url?: string; login?: string };
}

interface PullRequestPayload {
  additions?: number;
  base?: { ref?: string };
  body?: string | null;
  changed_files?: number;
  deletions?: number;
  draft?: boolean;
  head?: { ref?: string };
  html_url?: string;
  merged?: boolean;
  number?: number;
  title?: string;
  updated_at?: string;
  user?: User;
}

export interface ActivityPayload {
  action?: string;
  issue?: {
    body?: string | null;
    html_url?: string;
    labels?: Array<{ name?: string }>;
    number?: number;
    pull_request?: unknown;
    state_reason?: string | null;
    title?: string;
    updated_at?: string;
    user?: User;
  };
  pull_request?: PullRequestPayload;
  release?: {
    body?: string | null;
    html_url?: string;
    name?: string | null;
    prerelease?: boolean;
    published_at?: string;
    tag_name?: string;
    author?: User;
  };
  repository?: Repository;
  review?: {
    body?: string | null;
    html_url?: string;
    state?: string;
    submitted_at?: string;
    user?: User;
  };
  sender?: User;
  workflow_run?: {
    conclusion?: string | null;
    display_title?: string;
    event?: string;
    head_branch?: string;
    head_commit?: { message?: string };
    head_sha?: string;
    html_url?: string;
    id?: number;
    name?: string;
    run_attempt?: number;
    run_number?: number;
    updated_at?: string;
  };
}

export interface ActivityContext {
  client?: GitHubClient;
  config: ActionConfig;
  repoConfig: RepoConfig;
  repoFiles: RepoFiles;
}

export type ActivityResult = { card: CardSpec } | { skip: string };

const FAILED_CONCLUSIONS = new Set(["failure", "timed_out", "startup_failure"]);

export async function buildActivityCard(
  eventName: ActivityEventName,
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  const actor = payload.sender?.login ?? "";
  if (
    context.config.dependencyUpdates === "silent" &&
    context.config.ignoredActors.some((ignored) => ignored.toLowerCase() === actor.toLowerCase())
  ) {
    return { skip: `actor ${actor} is ignored` };
  }

  const result = await cardFor(eventName, payload, context);
  if ("card" in result) {
    result.card.authorAvatar = actorOf(eventName, payload)?.avatar_url;
  }
  return result;
}

function actorOf(eventName: ActivityEventName, payload: ActivityPayload): User | undefined {
  switch (eventName) {
    case "pull_request":
      return payload.pull_request?.user ?? payload.sender;
    case "pull_request_review":
      return payload.review?.user ?? payload.sender;
    case "release":
      return payload.release?.author ?? payload.sender;
    case "issues":
      return payload.action === "closed" ? payload.sender : (payload.issue?.user ?? payload.sender);
    default:
      return payload.sender;
  }
}

async function cardFor(
  eventName: ActivityEventName,
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  switch (eventName) {
    case "pull_request":
      return pullRequestCard(payload, context);
    case "pull_request_review":
      return reviewCard(payload, context);
    case "release":
      return releaseCard(payload, context);
    case "workflow_run":
      return workflowRunCard(payload, context);
    case "issues":
      return issueCard(payload, context);
  }
}

async function pullRequestCard(
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  const pr = payload.pull_request;
  if (!pr?.number) return { skip: "the payload has no pull request" };

  const action = payload.action ?? "";
  let emoji: string;
  let verb: string;
  let accent: number;
  if (action === "opened" || action === "reopened") {
    [emoji, verb, accent] = pr.draft
      ? ["📝", "Draft", ACCENTS.draft]
      : ["🆕", action === "reopened" ? "Reopened" : "Opened", ACCENTS.opened];
  } else if (action === "ready_for_review") {
    [emoji, verb, accent] = ["👀", "Ready for review", ACCENTS.opened];
  } else if (action === "closed" && pr.merged) {
    if (context.config.sendOnEvents.includes("push")) {
      return { skip: "merged pull requests are reported by the push to the base branch" };
    }
    [emoji, verb, accent] = ["🔀", "Merged", ACCENTS.merged];
  } else if (action === "closed") {
    [emoji, verb, accent] = ["✖️", "Closed", ACCENTS.closed];
  } else {
    return { skip: `pull_request ${action} is not reported` };
  }

  const files = await pullFiles(pr.number, context);
  const area = files ? areaFor(context.repoConfig, files.map(withChanges)) : undefined;
  const parsed = conventionalTitle(pr.title ?? "");
  const tests = testEvidence(pr.body);
  // A closed-unmerged card only needs to say so; the details are on GitHub.
  const brief = action === "closed" && !pr.merged;

  return {
    card: {
      accent: area?.color && accent === ACCENTS.merged ? area.color : accent,
      blocks:
        files && !brief
          ? [filesBlock(files, context.repoConfig, context.config.maxFilesPerSection)].filter(
              isString,
            )
          : [],
      buttons: brief
        ? [{ label: `Pull request #${pr.number}`, url: pr.html_url }]
        : pullButtons(pr.html_url, pr.number),
      eyebrow: joinParts([
        area?.name,
        parsed.label,
        brief || pr.merged ? undefined : branchFlow(pr),
      ]),
      facts: brief
        ? undefined
        : joinParts([
            tests ? testsFact(tests) : undefined,
            typeof pr.additions === "number"
              ? `**+${formatNumber(pr.additions)}** / **−${formatNumber(pr.deletions ?? 0)}**`
              : undefined,
            typeof pr.changed_files === "number"
              ? `**${formatNumber(pr.changed_files)}** ${pr.changed_files === 1 ? "file" : "files"}`
              : undefined,
          ]),
      icon:
        (await iconFor(area, context)) ??
        fallbackIcon(payload.repository, pr.user ?? payload.sender),
      meta: meta(pr.user ?? payload.sender, payload.repository, pr.updated_at),
      summary: brief ? undefined : summaryParagraph(pr.body),
      title: `${emoji} ${verb} #${pr.number} · ${escapeMarkdown(truncate(parsed.subject, 160))}`,
    },
  };
}

async function reviewCard(
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  const pr = payload.pull_request;
  const review = payload.review;
  if (!pr?.number || !review) return { skip: "the payload has no review" };

  const state = (review.state ?? "").toLowerCase();
  if (state !== "approved" && state !== "changes_requested") {
    return { skip: `reviews that only comment are not reported` };
  }
  const approved = state === "approved";
  const parsed = conventionalTitle(pr.title ?? "");
  const files = await pullFiles(pr.number, context);
  const area = files ? areaFor(context.repoConfig, files.map(withChanges)) : undefined;
  return {
    card: {
      accent: approved ? ACCENTS.approved : ACCENTS.review,
      blocks: [],
      buttons: [
        {
          label: approved ? "View review" : "See requested changes",
          url: review.html_url ?? pr.html_url,
        },
      ],
      eyebrow: joinParts([area?.name, parsed.label]),
      icon: (await iconFor(area, context)) ?? fallbackIcon(payload.repository, review.user),
      meta: meta(review.user ?? payload.sender, payload.repository, review.submitted_at),
      summary: summaryParagraph(review.body),
      title: `${approved ? "✅ Approved" : "✋ Changes requested on"} #${pr.number} · ${escapeMarkdown(truncate(parsed.subject, 160))}`,
    },
  };
}

async function releaseCard(
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  const release = payload.release;
  if (payload.action !== "published" || !release?.tag_name) {
    return { skip: `release ${payload.action ?? ""} is not reported` };
  }
  const name = release.name?.trim();
  const named = Boolean(name && name !== release.tag_name);
  const highlights = releaseHighlights(release.body);
  const defaults = context.repoConfig.default;
  return {
    card: {
      accent: defaults?.color ?? ACCENTS.release,
      blocks: highlights ? [highlights] : [],
      buttons: [{ label: "Release notes", url: release.html_url }],
      eyebrow: joinParts([
        defaults?.name,
        release.prerelease ? "Pre-release" : "Release",
        named ? code(release.tag_name) : undefined,
      ]),
      icon:
        (await iconFor(defaults, context)) ??
        fallbackIcon(payload.repository, release.author ?? payload.sender),
      meta: meta(release.author ?? payload.sender, payload.repository, release.published_at),
      summary: (name ?? "").includes(": ")
        ? softenMarkdown(truncate((name ?? "").split(/:\s+/).slice(1).join(": "), 240))
        : highlights
          ? undefined
          : summaryParagraph(release.body),
      title: named
        ? `🚀 ${softenMarkdown(truncate((name ?? "").split(/:\s+/)[0] ?? "", 120))}`
        : `🚀 Released ${code(release.tag_name)}`,
    },
  };
}

async function workflowRunCard(
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  const run = payload.workflow_run;
  if (payload.action !== "completed" || !run) return { skip: "the workflow run has not completed" };
  if (!FAILED_CONCLUSIONS.has(run.conclusion ?? "")) {
    return { skip: `workflow runs that end in ${run.conclusion ?? "nothing"} are not reported` };
  }

  const verb = run.conclusion === "timed_out" ? "timed out" : "failed";
  const name = (run.name ?? "Workflow")
    .replace(/\s*[-–]\s*Update #\d+$/, "")
    .replace(/\s+#\d+$/, "");
  const commit = run.head_commit?.message
    ? commitHeadline(run.head_commit.message)
    : run.display_title;
  const repoUrl = payload.repository?.html_url;
  const bot = /\[bot\]$/.test(payload.sender?.login ?? "");
  const step = await failedStep(run.id, context);
  const branch = code(run.head_branch ?? "unknown");
  return {
    card: {
      accent: ACCENTS.failed,
      blocks: [],
      buttons: [
        { label: "Run logs", url: run.html_url },
        {
          label: "Commit",
          url: repoUrl && run.head_sha ? `${repoUrl}/commit/${run.head_sha}` : undefined,
        },
      ],
      eyebrow: joinParts([context.repoConfig.default?.name, bot ? "Bot run" : "CI"]),
      facts: joinParts([
        step ? `Failed at **${escapeMarkdown(truncate(step, 120))}**` : undefined,
        run.run_attempt && run.run_attempt > 1 ? `attempt ${run.run_attempt}` : undefined,
      ]),
      icon:
        (await iconFor(context.repoConfig.default, context)) ??
        fallbackIcon(payload.repository, payload.sender),
      meta: meta(payload.sender, payload.repository, run.updated_at),
      // The commit the run checked out, not the cause: say so, so a merged PR doesn't read as the culprit.
      summary: commit
        ? `Ran on ${branch} at ${code((run.head_sha ?? "").slice(0, 7) || "?")}: ${escapeMarkdown(truncate(commit, 160))}`
        : undefined,
      title: `❌ ${escapeMarkdown(truncate(name, 120))} ${verb}`,
    },
  };
}

async function failedStep(
  runId: number | undefined,
  context: ActivityContext,
): Promise<string | undefined> {
  if (!runId || !context.client) return undefined;
  try {
    return await context.client.failedStep(runId);
  } catch (error) {
    warn(
      `Could not read the failed step of run ${runId}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return undefined;
  }
}

async function issueCard(
  payload: ActivityPayload,
  context: ActivityContext,
): Promise<ActivityResult> {
  const issue = payload.issue;
  if (!issue?.number) return { skip: "the payload has no issue" };
  if (issue.pull_request) return { skip: "pull request comments are not issues" };

  const action = payload.action ?? "";
  let emoji: string;
  let verb: string;
  let accent: number;
  if (action === "opened") {
    [emoji, verb, accent] = ["📌", "New issue", ACCENTS.issue];
  } else if (action === "reopened") {
    [emoji, verb, accent] = ["🔁", "Reopened issue", ACCENTS.issue];
  } else if (action === "closed") {
    [emoji, verb, accent] =
      issue.state_reason === "not_planned"
        ? ["✖️", "Closed as not planned", ACCENTS.closed]
        : ["✔️", "Closed as completed", ACCENTS.merged];
  } else {
    return { skip: `issues ${action} is not reported` };
  }

  const labelNames = (issue.labels ?? []).map((label) => label.name).filter(isString);
  const area = areaFromLabels(context.repoConfig, labelNames);
  const labels = labelNames
    .filter((name) => !area?.name.toLowerCase().endsWith(name.toLowerCase()))
    .slice(0, 3)
    .map((name) => escapeMarkdown(name));
  return {
    card: {
      accent,
      blocks: [],
      buttons: [{ label: `Issue #${issue.number}`, url: issue.html_url }],
      eyebrow: joinParts([(area ?? context.repoConfig.default)?.name, ...labels]),
      icon: (await iconFor(area, context)) ?? fallbackIcon(payload.repository, issue.user),
      meta: meta(
        action === "closed" ? payload.sender : issue.user,
        payload.repository,
        issue.updated_at,
      ),
      summary: action === "closed" ? undefined : summaryParagraph(issue.body),
      title: `${emoji} ${verb} #${issue.number} · ${escapeMarkdown(truncate(issue.title ?? "", 160))}`,
    },
  };
}

/**
 * The top-level bullet points of release notes, which say more than their intro paragraph.
 * Nested bullets fold into their parent ("Playout: a schedule file; voice tracking; …").
 */
export function releaseHighlights(body: string | null | undefined): string | undefined {
  if (!body) return undefined;
  const items: string[] = [];
  for (const line of body.split(/\r?\n/)) {
    const bullet = line.match(/^(\s*)[-*]\s+(?!\[[ xX]\])(\S.*)$/);
    if (!bullet?.[2]) continue;
    const content = softenMarkdown(bullet[2]).trim().replace(/[;,]$/, "");
    const nested = (bullet[1]?.length ?? 0) >= 2;
    if (nested && items.length > 0) {
      const parent = items[items.length - 1] as string;
      // "**Playout:**" takes its first child after a space, later children after "; ".
      items[items.length - 1] = /:\**$/.test(parent)
        ? `${parent} ${content}`
        : `${parent}; ${content}`;
    } else if (!nested) {
      items.push(content);
    }
  }
  if (items.length === 0) return undefined;
  const ordered = [
    ...items.filter((item) => WARNING_WORDS.test(item)).map((item) => `⚠️ ${item}`),
    ...items.filter((item) => !WARNING_WORDS.test(item)),
  ];
  items.splice(0, items.length, ...ordered);
  const shown = items.slice(0, 6).map((item) => `- ${clause(item.replace(/[;:]$/, ""), 120)}`);
  if (items.length > 6) shown.push(`-# and ${plural(items.length - 6, "more change")}`);
  return [`**Highlights**`, ...shown].join("\n");
}

/** An area whose name ends with one of the labels: label "playout" picks "Evvect Playout". */
function areaFromLabels(config: RepoConfig, labels: string[]): Area | undefined {
  const wanted = labels.map((label) => label.toLowerCase());
  return config.areas.find((area) => {
    const name = area.name.toLowerCase();
    return wanted.some((label) => name === label || name.endsWith(` ${label}`));
  });
}

/** Cuts at the last "; " or ". " before the limit, so highlights end on a whole clause. */
function clause(value: string, limit: number): string {
  if (value.length <= limit) return value;
  const cut = Math.max(value.lastIndexOf("; ", limit), value.lastIndexOf(". ", limit));
  if (cut > 20) return value.slice(0, cut);
  const space = value.lastIndexOf(" ", limit - 1);
  return `${value.slice(0, space > 20 ? space : limit - 1)}…`;
}

/** Bad news in release notes (held, rolled back, broken) leads, flagged. */
const WARNING_WORDS =
  /\b(held|on hold|rolled back|reverted|blocked|broken|withdrawn|known issue)\b/i;

/** "Merge pull request #12 from x" reads as "Merged #12 · <PR title>". */
function commitHeadline(message: string): string {
  const lines = message.split("\n").map((line) => line.trim());
  const merge = lines[0]?.match(/^Merge pull request #(\d+) from \S+/);
  const title = lines.slice(1).find(Boolean);
  return merge && title ? `Merged #${merge[1]} · ${title}` : firstLine(message);
}

async function pullFiles(
  number: number,
  context: ActivityContext,
): Promise<ChangedFile[] | undefined> {
  if (!context.client) return undefined;
  try {
    return await context.client.pullRequestFiles(number);
  } catch (error) {
    warn(
      `Could not list the files of #${number}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return undefined;
  }
}

async function iconFor(
  identity: Parameters<typeof resolveIcon>[0],
  context: ActivityContext,
): Promise<CardIcon | undefined> {
  return resolveIcon(identity ?? context.repoConfig.default, context.repoFiles);
}

function pullButtons(url: string | undefined, number: number): CardButton[] {
  return [
    { label: `Pull request #${number}`, url },
    { label: "Files", url: url ? `${url}/files` : undefined },
  ];
}

/** Only worth showing when the PR targets something other than the main branch. */
function branchFlow(pr: PullRequestPayload): string | undefined {
  const base = pr.base?.ref;
  if (!pr.head?.ref || !base || base === "main" || base === "master") return undefined;
  return `into ${code(base)}`;
}

function testsFact(tests: NonNullable<ReturnType<typeof testEvidence>>): string {
  return tests.failed
    ? `❌ **${formatNumber(tests.failed)}** failed of ${formatNumber(tests.passed + tests.failed)} tests`
    : `✅ **${formatNumber(tests.passed)}** tests passed`;
}

function meta(
  user: User | undefined,
  repository: Repository | undefined,
  timestamp: string | undefined,
  branch?: string,
): string {
  const who = user?.login
    ? user.html_url
      ? `[${escapeMarkdown(user.login)}](${user.html_url})`
      : escapeMarkdown(user.login)
    : undefined;
  const repo = repository?.full_name
    ? repository.html_url
      ? `[${escapeMarkdown(repository.full_name.split("/").pop() ?? repository.full_name)}](${repository.html_url})`
      : escapeMarkdown(repository.full_name)
    : undefined;
  const when = unixTime(timestamp);
  return (
    joinParts([who, repo, branch ? code(branch) : undefined, when ? `<t:${when}:R>` : undefined]) ??
    "GitHub"
  );
}

/** The repository owner's avatar (an organisation's logo), else the person's. */
function fallbackIcon(
  repository: Repository | undefined,
  user: User | undefined,
): CardIcon | undefined {
  const owner = repository?.owner;
  if (isHttpUrl(owner?.avatar_url)) {
    return { description: owner?.login ?? "owner", url: owner.avatar_url };
  }
  return userIcon(user);
}

function userIcon(user: User | undefined): CardIcon | undefined {
  return isHttpUrl(user?.avatar_url)
    ? { description: user?.login ?? "avatar", url: user.avatar_url }
    : undefined;
}

function withChanges(file: ChangedFile): { changes?: number; path: string } {
  return {
    changes:
      typeof file.additions === "number" ? file.additions + (file.deletions ?? 0) : undefined,
    path: file.path,
  };
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}
