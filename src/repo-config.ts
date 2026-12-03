/**
 * Optional per-repository settings in `.github/daisytracker.yml`, read from the repository at
 * the commit being reported (so a private repository needs no extra secret):
 *
 *   default:                       # who posts cards that touch no listed area
 *     name: Evvect Media
 *     icon: https://example.com/evvect.png
 *   areas:                         # the area with most changed lines posts the card
 *     - name: Evvect Playout       # shown as the message sender
 *       paths: ["apps/playout/**"]
 *       icon: https://example.com/playout.png   # public https URL, the sender avatar
 *       color: "#3b82f6"                        # optional accent for pushes and merges
 *   housekeeping: ["**\/*.baseline.json"]   # collapsed into "+N housekeeping files"
 *   tests: ["e2e/**"]                       # listed under Tests, on top of the built-in rules
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import type { CardSender } from "./card";
import type { MessageFile } from "./components";
import { globMatches } from "./filter";
import type { GitHubClient } from "./github-api";
import { classifyPath } from "./languages";
import { warn } from "./log";

export interface Area {
  color?: number;
  icon?: string;
  name: string;
  paths: string[];
}

export interface RepoConfig {
  areas: Area[];
  default?: Omit<Area, "paths">;
  housekeeping: string[];
  tests: string[];
}

export interface CardIcon {
  description: string;
  /** Uploaded alongside the message when the icon lives in the repository. */
  file?: MessageFile;
  url: string;
}

/** Reads repository files, from the GitHub API in the Action or from disk in the local CLI. */
export interface RepoFiles {
  read(path: string): Promise<Uint8Array | undefined>;
}

export const EMPTY_CONFIG: RepoConfig = { areas: [], housekeeping: [], tests: [] };
const MIN_AREA_SHARE = 0.25;

const TEST_PATTERNS = [
  /(^|\/)(tests?|__tests__|specs?|e2e|integration-tests)\//i,
  /\.(test|spec|e2e)\.[a-z0-9]+$/i,
  /_(test|spec)\.(go|py|rs|rb|exs?|dart)$/i,
  /(^|\/)test_[^/]+\.py$/i,
  /(Test|Tests|Spec|IT)\.(kt|java|cs|scala|groovy|swift)$/,
];

export function githubRepoFiles(client: GitHubClient, ref: string): RepoFiles {
  return { read: (path) => client.rawFile(path, ref) };
}

export function localRepoFiles(root: string): RepoFiles {
  return {
    async read(path) {
      try {
        return new Uint8Array(await readFile(join(root, path)));
      } catch {
        return undefined;
      }
    },
  };
}

/** Loads and validates the config; a missing file is fine, a broken one warns and is ignored. */
export async function loadRepoConfig(files: RepoFiles, path: string): Promise<RepoConfig> {
  let raw: Uint8Array | undefined;
  try {
    raw = await files.read(path);
  } catch (error) {
    warn(`Could not read ${path}: ${error instanceof Error ? error.message : String(error)}`);
    return EMPTY_CONFIG;
  }
  if (!raw) {
    return EMPTY_CONFIG;
  }

  try {
    return parseRepoConfig(parse(new TextDecoder().decode(raw)));
  } catch (error) {
    warn(`Ignoring ${path}: ${error instanceof Error ? error.message : String(error)}`);
    return EMPTY_CONFIG;
  }
}

export function parseRepoConfig(value: unknown): RepoConfig {
  if (value === null || value === undefined) {
    return EMPTY_CONFIG;
  }
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error("the file must be a mapping with areas, default, housekeeping or tests.");
  }
  const record = value as Record<string, unknown>;

  const areas = list(record.areas, "areas").map((entry, index) => {
    const area = asRecord(entry, `areas[${index}]`);
    const paths = stringList(area.paths, `areas[${index}].paths`);
    if (paths.length === 0) throw new Error(`areas[${index}].paths needs at least one glob.`);
    return { ...identity(area, `areas[${index}]`), paths };
  });

  return {
    areas,
    default:
      record.default === undefined
        ? undefined
        : identity(asRecord(record.default, "default"), "default"),
    housekeeping: stringList(record.housekeeping, "housekeeping"),
    tests: stringList(record.tests, "tests"),
  };
}

/**
 * The area that owns most of the changed lines, ignoring housekeeping files. It must own at
 * least a quarter of them, so a big change outside every area falls back to the default.
 */
export function areaFor(
  config: RepoConfig,
  files: Array<{ changes?: number; path: string }>,
): Area | undefined {
  const weights = new Map<Area, number>();
  let total = 0;
  for (const file of files) {
    if (isHousekeeping(config, file.path)) continue;
    total += Math.max(1, file.changes ?? 1);
    const area = config.areas.find((candidate) =>
      candidate.paths.some((pattern) => globMatches(pattern, file.path)),
    );
    if (area) {
      weights.set(area, (weights.get(area) ?? 0) + Math.max(1, file.changes ?? 1));
    }
  }
  let best: Area | undefined;
  let bestWeight = 0;
  for (const [area, weight] of weights) {
    if (weight > bestWeight) {
      best = area;
      bestWeight = weight;
    }
  }
  return bestWeight >= total * MIN_AREA_SHARE ? best : undefined;
}

/** How many other areas a change touches besides `main`, for an "Evvect Playout +2 more" label. */
export function otherAreaCount(
  config: RepoConfig,
  files: Array<{ path: string }>,
  main: Area | undefined,
): number {
  if (!main) return 0;
  const touched = new Set<Area>();
  for (const file of files) {
    if (isHousekeeping(config, file.path)) continue;
    const area = config.areas.find((candidate) =>
      candidate.paths.some((pattern) => globMatches(pattern, file.path)),
    );
    if (area && area !== main) touched.add(area);
  }
  return touched.size;
}

/** "Evvect Playout +2 more" */
export function areaLabel(main: Area | undefined, others: number): string | undefined {
  return main ? `${main.name}${others > 0 ? ` +${others} more` : ""}` : undefined;
}

/** Lockfiles, generated and vendored files, plus the repository's own housekeeping globs. */
export function isHousekeeping(config: RepoConfig, path: string): boolean {
  if (config.housekeeping.some((pattern) => globMatches(pattern, path))) return true;
  // Only machine-made files. Linguist's "vendored" list also covers .github/, docs and CI
  // config, which are real changes, so it is not used here.
  return classifyPath(path) === "generated" || BUNDLED_PATHS.test(path);
}

/** Installed or bundled third-party code committed by tooling. */
const BUNDLED_PATHS = /(^|\/)(node_modules|bower_components)\//;

export function isTestPath(config: RepoConfig, path: string): boolean {
  return (
    TEST_PATTERNS.some((pattern) => pattern.test(path)) ||
    config.tests.some((pattern) => globMatches(pattern, path))
  );
}

/** The name and avatar a card is posted as: the product area, or the default. */
export function senderOf(identityValue: Omit<Area, "paths"> | undefined): CardSender | undefined {
  if (!identityValue) return undefined;
  return { avatar: avatarUrl(identityValue.icon), name: identityValue.name };
}

/**
 * Discord silently drops webhook avatars it cannot fetch, and it does not fetch from
 * raw.githubusercontent.com (tested 3 Dec 2026: the message falls back to the default avatar).
 * The same file through jsDelivr's GitHub CDN works, so raw GitHub URLs are rewritten to it.
 */
export function avatarUrl(url: string | undefined): string | undefined {
  const match = url?.match(
    /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i,
  );
  if (!match) return url;
  const [, owner, repo, ref, path] = match;
  return `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${ref}/${path}`;
}

function identity(record: Record<string, unknown>, where: string): Omit<Area, "paths"> {
  if (typeof record.name !== "string" || !record.name.trim()) {
    throw new Error(`${where}.name is required.`);
  }
  const color = record.color === undefined ? undefined : parseColor(record.color, `${where}.color`);
  if (record.icon !== undefined && typeof record.icon !== "string") {
    throw new Error(`${where}.icon must be a public https URL.`);
  }
  if (typeof record.icon === "string" && !/^https:[/][/]/i.test(record.icon)) {
    throw new Error(
      `${where}.icon must be a public https URL (Discord fetches message avatars itself).`,
    );
  }
  return {
    name: record.name.trim(),
    ...(typeof record.icon === "string" ? { icon: record.icon } : {}),
    ...(color === undefined ? {} : { color }),
  };
}

function parseColor(value: unknown, where: string): number {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffff) {
    return value;
  }
  if (typeof value === "string" && /^#?[0-9a-f]{6}$/i.test(value)) {
    return Number.parseInt(value.replace("#", ""), 16);
  }
  throw new Error(`${where} must be a colour like "#8957e5".`);
}

function list(value: unknown, where: string): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error(`${where} must be a list.`);
  return value;
}

function stringList(value: unknown, where: string): string[] {
  const items = typeof value === "string" ? [value] : list(value, where);
  return items.map((item) => {
    if (typeof item !== "string" || !item.trim()) throw new Error(`${where} must list globs.`);
    return item.trim();
  });
}

function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${where} must be a mapping.`);
  }
  return value as Record<string, unknown>;
}
