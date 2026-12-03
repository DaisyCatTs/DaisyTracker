import {
  DOCUMENTATION_PATTERNS,
  EXTENSIONS,
  FILENAMES,
  INTERPRETERS,
  LANGUAGES,
  VENDOR_PATTERNS,
} from "./language-data";
import type { LanguageInfo, LanguageType } from "./types";

/** Shown when files changed but none of them map to a known language. */
export const UNKNOWN_LANGUAGE: LanguageInfo = {
  color: 0x5865f2,
  name: "Mixed",
  type: "programming",
};

export type PathKind = "documentation" | "generated" | "source" | "vendored";

export interface LanguageInput {
  /** Changed lines (additions + deletions) when GitHub reported them. */
  changes?: number;
  path: string;
  /** First line of the file, used for extensionless scripts. */
  shebang?: string;
}

export interface LanguageShare {
  language: LanguageInfo;
  /** 0..1 share of the counted weight. */
  share: number;
  weight: number;
}

export interface LanguageBreakdown {
  /** How shares were weighted: changed lines when every file had stats, otherwise file count. */
  measuredBy: "files" | "lines";
  primary: LanguageInfo;
  shares: LanguageShare[];
}

const VENDOR_REGEXES = VENDOR_PATTERNS.map((pattern) => new RegExp(pattern));
const DOCUMENTATION_REGEXES = DOCUMENTATION_PATTERNS.map((pattern) => new RegExp(pattern));

/** Generated or lock files that carry no signal about the language a push is written in. */
const GENERATED_REGEXES = [
  /(^|\/)[^/]+\.lock(b|file)?$/i,
  /(^|\/)(package-lock|npm-shrinkwrap|packages\.lock)\.json$/i,
  /(^|\/)pnpm-lock\.ya?ml$/i,
  /(^|\/)go\.(sum|work\.sum)$/,
  /(^|\/)Package\.resolved$/,
  /\.min\.(c|m)?(js|css)$/i,
  /\.(js|css|mjs|cjs)\.map$/i,
  /\.pb\.(go|cc|h|swift)$/,
  /_pb2(_grpc)?\.pyi?$/,
  /\.(g|freezed|gr|mocks)\.dart$/,
  /\.designer\.(cs|vb)$/i,
  /\.generated\.[a-z0-9]+$/i,
  /(^|\/)__generated__\//,
  /(^|\/)__snapshots__\//,
  /\.snap$/,
  /^(target|coverage)\//,
  /(^|\/)(\.next|\.nuxt|\.svelte-kit|\.astro|\.turbo|\.output)\//,
];

const TYPE_TIERS: LanguageType[][] = [
  ["programming", "markup"],
  ["data", "prose"],
];

/** Classifies a path the way GitHub Linguist does for its language bar. */
export function classifyPath(path: string): PathKind {
  const normalized = normalizePath(path);
  if (VENDOR_REGEXES.some((regex) => regex.test(normalized))) {
    return "vendored";
  }
  if (GENERATED_REGEXES.some((regex) => regex.test(normalized))) {
    return "generated";
  }
  if (DOCUMENTATION_REGEXES.some((regex) => regex.test(normalized))) {
    return "documentation";
  }
  return "source";
}

/**
 * Every language that can claim a path, best guess first: exact file name, then the
 * longest matching extension ("d.ts" before "ts"), then the shebang interpreter.
 */
export function languageCandidates(path: string, shebang?: string): LanguageInfo[] {
  const name = basename(normalizePath(path)).toLowerCase();

  const byFilename = own(FILENAMES, name);
  if (byFilename !== undefined) {
    return [languageAt(byFilename)];
  }
  if (/^(docker|container)file[.-]/.test(name) || /\.(docker|container)file$/.test(name)) {
    return candidatesFor(EXTENSIONS.dockerfile);
  }

  for (const extension of extensionsOf(name)) {
    const claims = own(EXTENSIONS, extension);
    if (claims !== undefined) {
      return candidatesFor(claims);
    }
  }

  const interpreter = shebang ? interpreterFromShebang(shebang) : undefined;
  const byInterpreter = interpreter ? own(INTERPRETERS, interpreter) : undefined;
  return byInterpreter === undefined ? [] : [languageAt(byInterpreter)];
}

/** Best single guess for a path, ignoring context. */
export function detectLanguage(path: string, shebang?: string): LanguageInfo | undefined {
  return languageCandidates(path, shebang)[0];
}

/**
 * Works out which languages a set of changed files is written in.
 *
 * Mirrors GitHub's language bar: vendored, generated and documentation files only count when
 * nothing else changed, and data/prose formats (JSON, YAML, Markdown) only count when no code
 * changed. Ambiguous extensions are settled by the rest of the push, so a `.h` next to `.cpp`
 * files is C++ and next to `.c` files is C.
 */
export function analyzeLanguages(inputs: LanguageInput[]): LanguageBreakdown | undefined {
  if (inputs.length === 0) {
    return undefined;
  }

  const measuredBy = inputs.every((input) => typeof input.changes === "number") ? "lines" : "files";
  const detected = inputs.map((input) => ({
    candidates: languageCandidates(input.path, input.shebang),
    kind: classifyPath(input.path),
    weight: measuredBy === "lines" ? Math.max(1, input.changes ?? 0) : 1,
  }));

  // Settle ambiguous extensions from the languages the unambiguous files already show.
  const context = new Map<string, number>();
  for (const file of detected) {
    if (file.candidates.length === 1 && file.candidates[0]) {
      const name = file.candidates[0].name;
      context.set(name, (context.get(name) ?? 0) + file.weight);
    }
  }
  const resolved = detected.map((file) => ({
    ...file,
    language: pickWithContext(file.candidates, context),
  }));

  const source = resolved.filter((file) => file.kind === "source");
  const pools = [source, resolved];
  for (const pool of pools) {
    for (const tier of TYPE_TIERS) {
      const counted = pool.filter((file) => file.language && tier.includes(file.language.type));
      if (counted.length > 0) {
        const shares = sharesOf(counted);
        const primary = shares[0]?.language ?? UNKNOWN_LANGUAGE;
        return { measuredBy, primary, shares };
      }
    }
  }

  return { measuredBy, primary: UNKNOWN_LANGUAGE, shares: [] };
}

/** Extracts the interpreter name from a `#!` line (`#!/usr/bin/env -S deno run` gives `deno`). */
export function interpreterFromShebang(line: string): string | undefined {
  const match = line.match(/^#!\s*(\S+)(.*)$/);
  if (!match?.[1]) {
    return undefined;
  }

  let program = basename(match[1]);
  if (program === "env") {
    const args = (match[2] ?? "").trim().split(/\s+/);
    program = args.find((arg) => arg && !arg.startsWith("-") && !arg.includes("=")) ?? "";
  }
  if (!program) {
    return undefined;
  }
  if (own(INTERPRETERS, program) !== undefined) {
    return program;
  }

  // python3.12 -> python3 -> python
  const withoutPatch = program.replace(/\.\d+$/, "");
  if (own(INTERPRETERS, withoutPatch) !== undefined) {
    return withoutPatch;
  }
  const withoutVersion = program.replace(/[\d.]+$/, "");
  return own(INTERPRETERS, withoutVersion) !== undefined ? withoutVersion : undefined;
}

/** Lightens linguist colours that would vanish against Discord's dark theme. */
export function accentColor(color: number): number {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const minimum = 0.32;
  if (luminance >= minimum) {
    return color;
  }

  // Blend towards white just enough to reach the minimum luminance.
  const mix = (minimum - luminance) / (1 - luminance);
  const lift = (channel: number) => Math.round(channel + (255 - channel) * mix);
  return (lift(r) << 16) | (lift(g) << 8) | lift(b);
}

export function languageIconUrl(language: LanguageInfo): string | undefined {
  return language.icon
    ? `https://raw.githubusercontent.com/DaisyCatTs/DaisyTracker/master/assets/languages/${language.icon}.png`
    : undefined;
}

function pickWithContext(
  candidates: LanguageInfo[],
  context: Map<string, number>,
): LanguageInfo | undefined {
  if (candidates.length <= 1) {
    return candidates[0];
  }

  let best = candidates[0];
  let bestWeight = 0;
  for (const candidate of candidates) {
    const weight = context.get(candidate.name) ?? 0;
    if (weight > bestWeight) {
      best = candidate;
      bestWeight = weight;
    }
  }
  return best;
}

function sharesOf(files: Array<{ language?: LanguageInfo; weight: number }>): LanguageShare[] {
  const totals = new Map<string, { language: LanguageInfo; weight: number }>();
  let sum = 0;
  for (const file of files) {
    if (!file.language) {
      continue;
    }
    const entry = totals.get(file.language.name) ?? { language: file.language, weight: 0 };
    entry.weight += file.weight;
    totals.set(file.language.name, entry);
    sum += file.weight;
  }

  return [...totals.values()]
    .sort(
      (left, right) =>
        right.weight - left.weight || left.language.name.localeCompare(right.language.name),
    )
    .map((entry) => ({ ...entry, share: sum === 0 ? 0 : entry.weight / sum }));
}

function candidatesFor(claims: number | readonly number[] | undefined): LanguageInfo[] {
  if (claims === undefined) {
    return [];
  }
  return (typeof claims === "number" ? [claims] : claims).map(languageAt);
}

/** Own-property lookup: a file called `constructor` must not hit Object.prototype. */
function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

function languageAt(index: number): LanguageInfo {
  const language = LANGUAGES[index];
  if (!language) {
    throw new Error(`Language data is corrupt: no language at index ${index}.`);
  }
  return language;
}

/** "foo.d.ts" gives ["d.ts", "ts"]; dotfiles like ".bashrc" give ["bashrc"]. */
function extensionsOf(name: string): string[] {
  const parts = name.split(".");
  const extensions: string[] = [];
  for (let index = 1; index < parts.length; index += 1) {
    const extension = parts.slice(index).join(".");
    if (extension) {
      extensions.push(extension);
    }
  }
  return extensions;
}

function normalizePath(path: string): string {
  // Rename entries look like "old -> new"; the new path is what counts.
  const arrow = path.lastIndexOf(" -> ");
  return (arrow === -1 ? path : path.slice(arrow + 4)).replace(/\\/g, "/").replace(/^\.\//, "");
}

function basename(path: string): string {
  return path.split("/").pop() || path;
}
