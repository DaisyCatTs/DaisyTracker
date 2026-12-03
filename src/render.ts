/**
 * Push events as cards: merges lead with the pull request's title and summary, direct pushes
 * with the commit subject; the body lists real changes biggest first, tests apart, and folds
 * lockfiles and other housekeeping into one line.
 */
import { ACCENTS, type CardButton, type CardSender, type CardSpec, renderCard } from "./card";
import type { DiscordWebhookMessage } from "./components";
import { isHttpUrl } from "./components";
import { filesFromCommits } from "./github-api";
import {
  analyzeLanguages,
  type LanguageBreakdown,
  languageIconUrl,
  UNKNOWN_LANGUAGE,
} from "./languages";
import {
  type Area,
  areaLabel,
  type CardIcon,
  EMPTY_CONFIG,
  isHousekeeping,
  isTestPath,
  otherAreaCount,
  type RepoConfig,
} from "./repo-config";
import {
  code,
  conventionalTitle,
  escapeMarkdown,
  firstLine,
  formatNumber,
  plural,
  shortSha,
  summaryParagraph,
  testEvidence,
  testsChip,
  truncate,
  unixTime,
} from "./text";
import type {
  ActionConfig,
  ChangedFile,
  NormalizedCommit,
  NormalizedPushEvent,
  PushEnrichment,
} from "./types";

export { ACCENTS } from "./card";
export { escapeMarkdown } from "./text";

/** Pull request details for a merge push, from the API when available. */
export interface PullInfo {
  body?: string | null;
  number: number;
  title?: string;
  url?: string;
}

export interface PushContext {
  area?: Area;
  pull?: PullInfo;
  sender?: CardSender;
  repoConfig: RepoConfig;
}

const COMMIT_SUBJECT_LIMIT = 110;
const COMMITS_BLOCK_LIMIT = 1400;
const MERGE_COMMITS_SHOWN = 5;

export function renderPush(
  event: NormalizedPushEvent,
  enrichment: PushEnrichment,
  config: ActionConfig,
  context: PushContext = { repoConfig: EMPTY_CONFIG },
): DiscordWebhookMessage[] {
  const repoConfig = context.repoConfig;
  const latest = latestCommit(event);
  const pull = context.pull ?? pullFromCommits(event);
  const breakdown = analyzeLanguages(
    enrichment.files.map((file) => ({
      changes:
        typeof file.additions === "number" ? file.additions + (file.deletions ?? 0) : undefined,
      path: file.path,
      shebang: enrichment.shebangs[file.path],
    })),
  );

  const { accent, label, summary, title } = headline(event, pull, latest, context.area);
  const notes = [...pushNotes(event), ...enrichment.notes];

  const spec: CardSpec = {
    accent,
    blocks: [
      commitsBlock(event, config.maxCommits, pull),
      filesBlock(enrichment.files, repoConfig, config.maxFilesPerSection),
      notes.length ? notes.map((note) => `-# ⚠️ ${note}`).join("\n") : undefined,
    ].filter((block): block is string => Boolean(block)),
    buttons: pushButtons(event, latest, pull),
    eyebrow: joinParts([
      areaLabel(context.area, otherAreaCount(repoConfig, enrichment.files, context.area)),
      label,
    ]),
    facts: factsLine(
      enrichment,
      pull ? undefined : breakdown,
      testEvidence(pull?.body),
      repoConfig,
    ),
    icon: languageIcon(breakdown) ?? avatarIcon(event),
    sender: context.sender,
    meta: metaLine(event),
    summary,
    title,
  };
  return renderCard(spec, config);
}

export function renderDependencySummary(
  event: NormalizedPushEvent,
  config: ActionConfig,
  reason: string,
): DiscordWebhookMessage[] {
  const latest = latestCommit(event);
  const files = filesFromCommits(event.commits);
  return renderCard(
    {
      accent: ACCENTS.dependency,
      blocks: latest ? [formatCommit(latest, event.actor)] : [],
      buttons: pushButtons(event, latest, undefined),
      eyebrow: "Dependencies",
      facts: `**${plural(event.commits.length, "commit")}** · ${plural(files.length, "file")} · ${escapeMarkdown(reason)}`,
      icon: avatarIcon(event),
      meta: metaLine(event),
      title: `📦 Dependency update on ${code(event.refName || "unknown")}`,
    },
    config,
  );
}

export function renderRefDeleted(
  event: NormalizedPushEvent,
  config: ActionConfig,
): DiscordWebhookMessage[] {
  const kind = event.refType === "tag" ? "tag" : event.refType === "branch" ? "branch" : "ref";
  return renderCard(
    {
      accent: ACCENTS.deleted,
      blocks: [],
      buttons: [{ label: "Repository", url: event.repository.url }],
      facts: `Last commit on it was ${code(shortSha(event.before))}.`,
      icon: avatarIcon(event),
      meta: metaLine(event),
      title: `🗑️ Deleted ${kind} ${code(event.refName || "unknown")}`,
    },
    config,
  );
}

function headline(
  event: NormalizedPushEvent,
  pull: PullInfo | undefined,
  latest: NormalizedCommit | undefined,
  area: Area | undefined,
): { accent: number; label?: string; summary?: string; title: string } {
  const ref = code(event.refName || "unknown");
  if (event.created && event.refType === "tag") {
    return { accent: ACCENTS.release, title: `🏷️ Tagged ${ref}` };
  }
  if (event.forced) {
    return { accent: ACCENTS.forced, title: `⚠️ Force-pushed ${ref}` };
  }
  if (event.created) {
    return { accent: area?.color ?? ACCENTS.push, title: `🌱 New branch ${ref}` };
  }
  if (pull) {
    const parsed = conventionalTitle(pull.title ?? `#${pull.number}`);
    return {
      accent: area?.color ?? ACCENTS.merged,
      label: parsed.label,
      summary: summaryParagraph(pull.body),
      title: `🔀 Merged #${pull.number} · ${escapeMarkdown(parsed.subject)}`,
    };
  }

  const subjectCommit = meaningfulCommits(event).at(-1) ?? latest;
  const parsed = conventionalTitle(subjectCommit?.message ?? "");
  const more = event.commits.length > 1 ? ` (+${formatNumber(event.commits.length - 1)} more)` : "";
  const emoji = (parsed.breaking ? "💥" : TYPE_EMOJI[parsed.type ?? ""]) ?? "⬆️";
  return {
    accent: area?.color ?? ACCENTS.push,
    label: parsed.label,
    summary: summaryParagraph(commitBody(subjectCommit?.message), 240),
    title: `${emoji} ${escapeMarkdown(truncate(parsed.subject, 160))}${more}`,
  };
}

/** One emoji per Conventional Commits type for direct pushes. */
const TYPE_EMOJI: Record<string, string> = {
  build: "🛠️",
  chore: "🧹",
  ci: "🛠️",
  docs: "📝",
  feat: "✨",
  fix: "🐛",
  perf: "⚡",
  refactor: "♻️",
  revert: "⏪",
  style: "🎨",
  test: "🧪",
};

/** Merge or squash commits name their pull request; a squash only counts as a one-commit push. */
export function pullFromCommits(event: NormalizedPushEvent): PullInfo | undefined {
  const latest = latestCommit(event);
  const lines = (latest?.message ?? "").split("\n").map((line) => line.trim());
  const subject = lines[0] ?? "";

  const merge = subject.match(/^Merge pull request #(\d+) from \S+/);
  if (merge?.[1]) {
    return { number: Number(merge[1]), title: lines.slice(1).find(Boolean) };
  }
  const squash = subject.match(/^(.+?)\s+\(#(\d+)\)$/);
  if (squash?.[1] && squash[2] && event.commits.length === 1) {
    return { body: lines.slice(1).join("\n"), number: Number(squash[2]), title: squash[1] };
  }
  return undefined;
}

function factsLine(
  enrichment: PushEnrichment,
  breakdown: LanguageBreakdown | undefined,
  tests: ReturnType<typeof testEvidence>,
  repoConfig: RepoConfig,
): string | undefined {
  const parts: string[] = [];
  if (tests) {
    parts.push(testsChip(tests));
  }
  if (!enrichment.fileDetailsUnavailable && enrichment.fileCount > 0) {
    if (enrichment.stats) {
      parts.push(
        `**+${formatNumber(enrichment.stats.additions)}** / **−${formatNumber(enrichment.stats.deletions)}**`,
      );
    }
    // Count real files; housekeeping is named separately so the numbers match the list.
    const counted = enrichment.files.filter((file) => isHousekeeping(repoConfig, file.path)).length;
    // All housekeeping (a lockfile bump): those files are the change, so count them as files.
    const housekeeping = counted === enrichment.fileCount ? 0 : counted;
    const real = enrichment.fileCount - housekeeping;
    const capped = enrichment.fileCountCapped ? "+" : "";
    parts.push(
      `**${formatNumber(real)}${capped}** ${real === 1 && !capped ? "file" : "files"}${
        housekeeping ? ` + ${formatNumber(housekeeping)} housekeeping` : ""
      }`,
    );
  }
  // Pull requests already say what they are; only direct pushes name their languages.
  if (breakdown && !tests) {
    const languages = breakdown.shares
      .filter((share) => share.language !== UNKNOWN_LANGUAGE && share.share >= 0.1)
      .slice(0, 2)
      .map((share) => share.language.name);
    if (languages.length) parts.push(languages.join(", "));
  }
  return parts.length ? parts.join(" · ") : undefined;
}

function commitsBlock(
  event: NormalizedPushEvent,
  maxCommits: number,
  pull: PullInfo | undefined,
): string | undefined {
  const isMerge = Boolean(pull);
  const commits = meaningfulCommits(event);
  const syncMerges = event.commits.length - commits.length;
  // The merge commit is the headline; list what went into it, minus a commit that only
  // repeats the PR title.
  const headline = pull?.title ? firstLine(pull.title).toLowerCase() : undefined;
  const listed = isMerge
    ? commits.filter(
        (commit) =>
          !/^Merge pull request #/.test(commit.message) &&
          firstLine(commit.message).toLowerCase() !== headline,
      )
    : commits;
  // One commit says nothing the headline does not already say.
  if (listed.length <= 1) {
    return undefined;
  }

  const limit = isMerge ? Math.min(maxCommits, MERGE_COMMITS_SHOWN) : maxCommits;
  const lines: string[] = [];
  let length = 0;
  for (const commit of listed.slice(-limit).reverse()) {
    const line = formatCommit(commit, event.actor);
    if (length + line.length + 1 > COMMITS_BLOCK_LIMIT) break;
    lines.push(line);
    length += line.length + 1;
  }

  const extra: string[] = [];
  if (listed.length > lines.length)
    extra.push(`and ${plural(listed.length - lines.length, "earlier commit")}`);
  if (syncMerges > 0) extra.push(`${plural(syncMerges, "branch-sync merge")} hidden`);
  return [`**Commits**`, ...lines, ...(extra.length ? [`-# ${extra.join(" · ")}`] : [])].join("\n");
}

function formatCommit(commit: NormalizedCommit, pusher: string): string {
  const sha = code(shortSha(commit.id));
  const linked = isHttpUrl(commit.url) ? `[${sha}](${commit.url})` : sha;
  const subject = escapeMarkdown(truncate(firstLine(commit.message), COMMIT_SUBJECT_LIMIT));
  const author = commit.authorUsername ?? commit.authorName;
  const byline =
    author && author.toLowerCase() !== pusher.toLowerCase() && author !== "Unknown author"
      ? ` · ${escapeMarkdown(author)}`
      : "";
  return `${linked} ${subject}${byline}`;
}

/** Real changes biggest first, tests apart, housekeeping folded into one line. */
export function filesBlock(
  files: ChangedFile[],
  repoConfig: RepoConfig,
  maxPerGroup: number,
): string | undefined {
  if (maxPerGroup === 0 || files.length === 0) {
    return undefined;
  }

  const housekeeping = files.filter((file) => isHousekeeping(repoConfig, file.path));
  const rest = files.filter((file) => !housekeeping.includes(file));
  const tests = rest.filter((file) => isTestPath(repoConfig, file.path));
  const changes = rest.filter((file) => !tests.includes(file));

  const lines: string[] = [];
  const group = (label: string, group: ChangedFile[]) => {
    if (group.length === 0) return;
    const cap = label === "Tests" ? Math.max(1, Math.ceil(maxPerGroup / 2)) : maxPerGroup;
    lines.push(`**${label}**${group.length > cap ? ` · ${group.length}` : ""}`);
    const sorted = [...group].sort(
      (left, right) => size(right) - size(left) || left.path.localeCompare(right.path),
    );
    for (const file of sorted.slice(0, cap)) lines.push(formatFile(file));
    if (group.length > cap) lines.push(`-# and ${formatNumber(group.length - cap)} more`);
  };
  // A push that is only housekeeping (a lockfile bump) lists those files as its changes.
  if (changes.length === 0 && tests.length === 0) {
    group("Changes", housekeeping);
    return lines.join("\n");
  }
  group("Changes", changes);
  group("Tests", tests);

  if (housekeeping.length > 0) {
    const names = uniqueSuffixes(housekeeping.map((file) => file.path));
    const shown = names.slice(0, 3).map(code).join(", ");
    const more = names.length > 3 ? ` and ${names.length - 3} more` : "";
    lines.push(`-# +${plural(housekeeping.length, "housekeeping file")}: ${shown}${more}`);
  }
  return lines.join("\n");
}

/**
 * The shortest path suffix that tells files apart: two Cargo.lock files read
 * "Cargo.lock" and "playout/Cargo.lock" rather than "Cargo.lock ×2".
 */
export function uniqueSuffixes(paths: string[]): string[] {
  const parts = paths.map((path) => path.split("/"));
  const depth = parts.map(() => 1);
  for (let changed = true; changed; ) {
    changed = false;
    const names = parts.map((segments, index) => segments.slice(-(depth[index] ?? 1)).join("/"));
    names.forEach((name, index) => {
      const clash = names.some((other, otherIndex) => otherIndex !== index && other === name);
      const segments = parts[index] ?? [];
      if (clash && (depth[index] ?? 1) < segments.length) {
        depth[index] = (depth[index] ?? 1) + 1;
        changed = true;
      }
    });
  }
  return parts.map((segments, index) => segments.slice(-(depth[index] ?? 1)).join("/"));
}

function formatFile(file: ChangedFile): string {
  const path =
    file.status === "renamed" && file.previousPath
      ? `${code(shortPath(file.previousPath))} → ${code(shortPath(file.path))}`
      : code(shortPath(file.path));
  const delta: string[] = [];
  if (file.additions) delta.push(`+${formatNumber(file.additions)}`);
  if (file.deletions) delta.push(`−${formatNumber(file.deletions)}`);
  const status =
    file.status === "added" ? "new" : file.status === "removed" ? "deleted" : undefined;
  return [path, delta.join(" "), status ? `· ${status}` : ""].filter(Boolean).join(" ");
}

function pushButtons(
  event: NormalizedPushEvent,
  latest: NormalizedCommit | undefined,
  pull: PullInfo | undefined,
): CardButton[] {
  const repo = event.repository.url;
  const buttons: CardButton[] = [];
  if (pull && event.refType === "branch") {
    const url = pull.url ?? `${repo}/pull/${pull.number}`;
    buttons.push({ label: `Pull request #${pull.number}`, url });
  }
  if (event.refType === "tag" && event.created) {
    buttons.push({
      label: "View tag",
      url: `${repo}/releases/tag/${encodeURIComponent(event.refName)}`,
    });
  }
  if (event.commits.length > 1 && event.compareUrl) {
    buttons.push({ label: "Compare", url: event.compareUrl });
  } else if (!pull && latest?.url) {
    buttons.push({ label: "View commit", url: latest.url });
  }
  return buttons;
}

function metaLine(event: NormalizedPushEvent): string {
  const who = event.sender?.url
    ? `[${escapeMarkdown(event.actor)}](${event.sender.url})`
    : escapeMarkdown(event.actor);
  const when = unixTime(latestCommit(event)?.timestamp);
  return joinParts([
    who,
    `[${escapeMarkdown(event.repository.name)}](${event.repository.url})`,
    code(event.refName || "unknown"),
    when ? `<t:${when}:R>` : undefined,
  ]) as string;
}

/**
 * The card thumbnail: the logo of the main language of the change, when linguist detection finds
 * one that has a logo. Cards without a language (issues, tags) fall back to the author avatar.
 */
export function languageIcon(breakdown: LanguageBreakdown | undefined): CardIcon | undefined {
  const primary = breakdown?.primary;
  if (!primary || primary === UNKNOWN_LANGUAGE) return undefined;
  const url = languageIconUrl(primary);
  return url ? { description: primary.name, url } : undefined;
}

/** The person who pushed; the product shows as the message's sender instead. */
function avatarIcon(event: NormalizedPushEvent): CardIcon | undefined {
  const url = event.sender?.avatarUrl || event.repository.avatarUrl;
  return isHttpUrl(url) ? { description: event.actor, url } : undefined;
}

function pushNotes(event: NormalizedPushEvent): string[] {
  const notes: string[] = [];
  if (event.forced) notes.push("History was rewritten by a force push.");
  if (event.commitsCapped)
    notes.push("GitHub sends at most 2048 commits per push; some are not listed.");
  return notes;
}

function meaningfulCommits(event: NormalizedPushEvent): NormalizedCommit[] {
  const commits = event.commits.filter(
    (commit) =>
      !/^Merge (remote-tracking )?branch '[^']+'( of \S+)?( into \S+)?$/.test(
        firstLine(commit.message),
      ),
  );
  return commits.length > 0 ? commits : event.commits;
}

function commitBody(message: string | undefined): string | undefined {
  const body = (message ?? "").split("\n").slice(1).join("\n").trim();
  return body || undefined;
}

function latestCommit(event: NormalizedPushEvent): NormalizedCommit | undefined {
  return event.headCommit || event.commits.at(-1);
}

function size(file: ChangedFile): number {
  return (file.additions ?? 0) + (file.deletions ?? 0);
}

/** Keeps paths phone-width: the last folders and the file name, "…/src/mix/mix.css". */
export function shortPath(path: string, limit = 44): string {
  if (path.length <= limit) return path;
  const parts = path.split("/");
  let result = parts.pop() ?? path;
  while (parts.length > 0 && `…/${parts.at(-1)}/${result}`.length <= limit) {
    result = `${parts.pop()}/${result}`;
  }
  return result.length > limit ? `…${result.slice(-(limit - 1))}` : `…/${result}`;
}

export function joinParts(parts: Array<string | undefined>): string | undefined {
  const present = parts.filter((part): part is string => Boolean(part));
  return present.length ? present.join(" · ") : undefined;
}
