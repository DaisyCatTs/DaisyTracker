/** Text helpers shared by every card: escaping, labels, numbers and PR-body parsing. */

/** Escapes Discord markdown in untrusted text (commit subjects, names) so it renders literally. */
export function escapeMarkdown(value: string): string {
  return value
    .replace(/[\\*_~`|[\]<>]/g, "\\$&")
    .replace(/^(#{1,3}\s|-#\s|>\s|[-*+]\s|\d+\.\s)/, "\\$1")
    .replace(/@(everyone|here)/gi, "@​$1");
}

/**
 * Makes author-written markdown (PR and release bodies) safe while keeping bold, italics and
 * code: masked links become their label, mass mentions are defused, headings are flattened.
 */
export function softenMarkdown(value: string): string {
  return (
    value
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1")
      // Only real HTML tags; `<station>` placeholders in prose and code stay.
      .replace(
        /<\/?(?:br|p|div|span|details|summary|img|sub|sup|kbd|b|i|em|strong|a)\b[^>\n]*>/gi,
        "",
      )
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s*>\s?/gm, "")
      .replace(/@(everyone|here)/gi, "@​$1")
  );
}

export function code(value: string): string {
  return `\`${value.replace(/`/g, "ˋ")}\``;
}

export function truncate(value: string, limit: number): string {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, Math.max(0, limit - 1)).trimEnd()}…`;
}

export function firstLine(value: string): string {
  return value.split("\n")[0]?.trim() || "(no commit message)";
}

export function shortSha(sha = ""): string {
  return sha.slice(0, 7) || "unknown";
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

export function plural(count: number, noun: string, pluralNoun = `${noun}s`): string {
  return `${formatNumber(count)} ${count === 1 ? noun : pluralNoun}`;
}

export function unixTime(value: string | undefined): number | undefined {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(time) ? Math.floor(time / 1000) : undefined;
}

const TYPE_LABELS: Record<string, string> = {
  build: "Build",
  chore: "Chore",
  ci: "CI",
  docs: "Docs",
  feat: "Feature",
  fix: "Fix",
  perf: "Performance",
  refactor: "Refactor",
  revert: "Revert",
  style: "Style",
  test: "Tests",
};

export interface ConventionalTitle {
  breaking: boolean;
  /** The Conventional Commits type in lower case ("feat"), when there is one. */
  type?: string;
  /** "Feature · deploy" style label, when the title follows Conventional Commits. */
  label?: string;
  /** The subject in plain words, first letter capitalised. */
  subject: string;
}

/** "feat(deploy)!: station tune" gives label "Feature · deploy · Breaking", subject "Station tune". */
export function conventionalTitle(value: string): ConventionalTitle {
  const line = firstLine(value);
  const match = line.match(/^(\w+)(?:\(([^)]+)\))?(!)?:\s+(.+)$/);
  const type = match?.[1]?.toLowerCase();
  const typeLabel = type ? TYPE_LABELS[type] : undefined;
  if (!match?.[4] || !typeLabel) {
    return { breaking: false, subject: capitalise(line) };
  }

  const breaking = Boolean(match[3]) || /BREAKING[ -]CHANGE:/.test(value);
  const parts = [typeLabel, match[2]?.trim(), breaking ? "Breaking" : undefined].filter(
    (part): part is string => Boolean(part),
  );
  return { breaking, label: parts.join(" · "), subject: capitalise(match[4].trim()), type };
}

/**
 * The first prose paragraph of a PR, release or issue body: skips templates, headings,
 * checklists and tables, and keeps it short enough to read at a glance.
 */
export function summaryParagraph(body: string | null | undefined, limit = 260): string | undefined {
  if (!body) {
    return undefined;
  }

  const paragraphs = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  for (const paragraph of paragraphs) {
    const lines = paragraph.split("\n").filter((line) => line.trim());
    const prose = lines.filter(
      (line) =>
        !/^\s{0,3}#{1,6}\s/.test(line) &&
        !/^\s*[-*]\s+\[[ xX]\]/.test(line) &&
        !/^\s*\|/.test(line) &&
        !/^\s*```/.test(line) &&
        !/^\s*(---|\*\*\*)\s*$/.test(line),
    );
    if (prose.length === 0) {
      continue;
    }
    const text = softenMarkdown(prose.join("\n")).trim();
    if (text) {
      return firstSentences(text, limit);
    }
  }
  return undefined;
}

/**
 * Whole sentences up to `limit` characters; a long single-line PR body stops at its first
 * bold label ("**Why:**") or sentence end instead of mid-word.
 */
function firstSentences(text: string, limit: number): string {
  const lead = text.split(/\s{2,}(?=\*\*[^*\n]{1,40}:?\*\*)/)[0] ?? text;
  if (lead.length <= limit) {
    return lead.trim();
  }
  // Split only after . ! ? followed by a space, so "deny.toml" or "v1.2" stay whole.
  const sentences = lead.split(/(?<=[.!?])\s+/);
  let result = "";
  for (const sentence of sentences) {
    const next = result ? `${result} ${sentence}` : sentence;
    if (next.length > limit) break;
    result = next;
  }
  return result.trim() || truncate(lead, limit);
}

export interface TestEvidence {
  failed?: number;
  passed: number;
}

/**
 * Test results quoted in a PR body: "gate:fast 186/0", "186 passed, 0 failed",
 * "Tests: 186 passed", "✓ 186 tests". Returns the largest passing count found.
 */
export function testEvidence(body: string | null | undefined): TestEvidence | undefined {
  if (!body) {
    return undefined;
  }

  const found: TestEvidence[] = [];
  // "4105/4105 tests": passed out of total.
  for (const match of body.matchAll(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)\s+tests?\b/gi)) {
    const passed = toNumber(match[1]) ?? 0;
    const total = toNumber(match[2]) ?? passed;
    found.push({ failed: Math.max(0, total - passed), passed });
  }
  // "gate:fast 186/0": passed and failed, when no "tests" word makes it a total.
  for (const match of body.matchAll(
    /gate:\w+[^\n\d]{0,40}?(\d[\d,]*)\s*\/\s*(\d[\d,]*)(?!\d|,\d|\s*tests?\b)/gi,
  )) {
    found.push({ failed: toNumber(match[2]), passed: toNumber(match[1]) ?? 0 });
  }
  for (const match of body.matchAll(
    /(\d[\d,]*)\s+(?:tests?\s+)?pass(?:ed|ing|es)?\b(?:[^\n\d]{0,12}(\d[\d,]*)\s+fail(?:ed|ing|ures?)?)?/gi,
  )) {
    found.push({ failed: toNumber(match[2]), passed: toNumber(match[1]) ?? 0 });
  }
  for (const match of body.matchAll(/(\d[\d,]*)\s+tests?\b(?!\s+(?:pass|fail))/gi)) {
    found.push({ passed: toNumber(match[1]) ?? 0 });
  }

  return found
    .filter((evidence) => evidence.passed > 0)
    .sort((left, right) => right.passed - left.passed)[0];
}

/** "✅ Tests **44/44**" when the total is known, "✅ **44** tests passed" otherwise. */
export function testsChip(tests: TestEvidence): string {
  if (tests.failed === undefined) {
    return `✅ **${formatNumber(tests.passed)}** tests passed`;
  }
  const total = formatNumber(tests.passed + tests.failed);
  return `${tests.failed > 0 ? "❌" : "✅"} Tests **${formatNumber(tests.passed)}/${total}**`;
}

function toNumber(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number.parseInt(value.replace(/,/g, ""), 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function capitalise(value: string): string {
  return value ? value[0]?.toUpperCase() + value.slice(1) : value;
}
