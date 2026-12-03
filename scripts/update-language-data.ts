/**
 * Generates src/language-data.ts from the vendored GitHub Linguist data.
 *
 * Linguist lets several languages claim one extension (".rs" is Rust, RenderScript and XML).
 * A naive "last one wins" map turns every Rust file into XML, so ambiguous extensions keep
 * their full candidate list here, ordered by how likely each language is. The runtime then
 * resolves them from the other files in the same push (a ".h" next to ".cpp" files is C++).
 *
 * Usage: bun scripts/update-language-data.ts [--check]
 */
import { readdir } from "node:fs/promises";
import { join } from "node:path";

type LanguageType = "data" | "markup" | "programming" | "prose";

interface LinguistLanguage {
  color?: string;
  extensions?: string[];
  filenames?: string[];
  group?: string;
  interpreters?: string[];
  type?: LanguageType;
}

interface OutputLanguage {
  color: number;
  icon?: string;
  name: string;
  type: LanguageType;
}

const ROOT = join(import.meta.dir, "..");
const LINGUIST_DIR = join(ROOT, "vendor", "github-linguist");
const ASSET_DIR = join(ROOT, "assets", "languages");
const OUTPUT_PATH = join(ROOT, "src", "language-data.ts");

/** Neutral Discord blurple for languages Linguist gives no colour. */
const DEFAULT_COLOR = 0x5865f2;

/**
 * Most-used languages first. Breaks ties when several languages claim an extension or an
 * interpreter and none of them lists it as its primary extension.
 */
const POPULARITY = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Java",
  "C#",
  "C++",
  "C",
  "Go",
  "Rust",
  "Kotlin",
  "PHP",
  "Ruby",
  "Swift",
  "Dart",
  "Lua",
  "Shell",
  "PowerShell",
  "HTML",
  "CSS",
  "SCSS",
  "Vue",
  "Svelte",
  "Astro",
  "SQL",
  "Markdown",
  "JSON",
  "YAML",
  "TOML",
  "XML",
  "Dockerfile",
  "Makefile",
  "CMake",
  "Objective-C",
  "Scala",
  "Groovy",
  "Perl",
  "R",
  "Haskell",
  "Elixir",
  "Erlang",
  "Clojure",
  "F#",
  "Zig",
  "Nim",
  "OCaml",
  "Julia",
  "MATLAB",
  "Assembly",
  "Batchfile",
  "HCL",
  "GLSL",
  "HLSL",
  "Verilog",
  "SystemVerilog",
  "VHDL",
  "Fortran",
  "Pascal",
  "Visual Basic .NET",
  "Solidity",
  "GraphQL",
  "Protocol Buffer",
  "Nix",
  "Starlark",
  "Less",
  "Sass",
  "MDX",
  "reStructuredText",
  "AsciiDoc",
  "Text",
  "INI",
] as const;

/** Defaults Linguist can only settle by reading file contents. */
const DEFAULT_FOR_EXTENSION: Record<string, string> = {
  h: "C",
  inc: "PHP",
  sql: "SQL",
};

/** Interpreters several languages claim (Linguist lists `node` under TypeScript too). */
const DEFAULT_FOR_INTERPRETER: Record<string, string> = {
  node: "JavaScript",
  nodejs: "JavaScript",
};

/** DaisyTracker's own icons (assets/languages/*.png), keyed by Linguist name. */
const ICON_BY_LANGUAGE: Record<string, string> = {
  "C#": "csharp",
  "C++": "cpp",
  CSS: "css",
  Go: "go",
  HTML: "html",
  Java: "java",
  JavaScript: "javascript",
  Kotlin: "kotlin",
  Lua: "lua",
  Markdown: "markdown",
  PHP: "php",
  Python: "python",
  Ruby: "ruby",
  Rust: "rust",
  Swift: "swift",
  TypeScript: "typescript",
};

const checkOnly = process.argv.includes("--check");
const source = await generate();

if (checkOnly) {
  const current = await Bun.file(OUTPUT_PATH).text();
  if (current.replace(/\r\n/g, "\n") !== source) {
    console.error("src/language-data.ts is out of date. Run bun run languages:generate.");
    process.exit(1);
  }
  console.log("src/language-data.ts is up to date.");
} else {
  await Bun.write(OUTPUT_PATH, source);
  console.log(`Wrote ${OUTPUT_PATH}.`);
}

async function generate(): Promise<string> {
  const linguist = (await readYaml("languages.yml")) as Record<string, LinguistLanguage>;
  const vendorPatterns = (await readYaml("vendor.yml")) as string[];
  const documentationPatterns = (await readYaml("documentation.yml")) as string[];
  const icons = await iconNames();

  // Group members (TSX, JSX) report as their parent, like GitHub's language bar.
  const displayName = (name: string) => linguist[name]?.group ?? name;
  const outputLanguages: OutputLanguage[] = [];
  const indexByName = new Map<string, number>();
  const languageIndex = (name: string): number => {
    const display = displayName(name);
    const existing = indexByName.get(display);
    if (existing !== undefined) {
      return existing;
    }

    const definition = linguist[display] ?? linguist[name] ?? {};
    const icon = ICON_BY_LANGUAGE[display];
    const output: OutputLanguage = {
      color: parseColor(definition.color) ?? parseColor(linguist[name]?.color) ?? DEFAULT_COLOR,
      name: display,
      type: definition.type ?? "programming",
      ...(icon && icons.has(icon) ? { icon } : {}),
    };
    outputLanguages.push(output);
    indexByName.set(display, outputLanguages.length - 1);
    return outputLanguages.length - 1;
  };

  const extensionClaims = new Map<string, Array<{ name: string; primary: boolean }>>();
  const filenameClaims = new Map<string, string[]>();
  const interpreterClaims = new Map<string, string[]>();

  for (const [name, language] of Object.entries(linguist)) {
    (language.extensions ?? []).forEach((extension, position) => {
      const key = normalizeExtension(extension);
      if (key) {
        push(extensionClaims, key, { name, primary: position === 0 });
      }
    });
    for (const filename of language.filenames ?? []) {
      push(filenameClaims, filename.toLowerCase(), name);
    }
    for (const interpreter of language.interpreters ?? []) {
      push(interpreterClaims, interpreter, name);
    }
  }

  const extensions: Record<string, number | number[]> = {};
  for (const [extension, claims] of sortedEntries(extensionClaims)) {
    const ranked = rankNames(
      claims.map((claim) => claim.name),
      (name) => claims.some((claim) => claim.name === name && claim.primary),
      DEFAULT_FOR_EXTENSION[extension],
      linguist,
    );
    extensions[extension] = compactIndexes(ranked.map(languageIndex));
  }

  const filenames: Record<string, number> = {};
  for (const [filename, names] of sortedEntries(filenameClaims)) {
    const [best] = rankNames(names, () => false, undefined, linguist);
    if (best) {
      filenames[filename] = languageIndex(best);
    }
  }

  const interpreters: Record<string, number> = {};
  for (const [interpreter, names] of sortedEntries(interpreterClaims)) {
    const [best] = rankNames(names, () => false, DEFAULT_FOR_INTERPRETER[interpreter], linguist);
    if (best) {
      interpreters[interpreter] = languageIndex(best);
    }
  }

  return [
    "// Generated by scripts/update-language-data.ts from vendor/github-linguist (MIT).",
    "// Do not edit by hand: run `bun run languages:generate`.",
    'import type { LanguageInfo } from "./types";',
    "",
    "export const LANGUAGES: readonly LanguageInfo[] = [",
    ...outputLanguages.map((language) => `  ${serializeLanguage(language)},`),
    "];",
    "",
    "/** Extension (lowercase, no dot) to LANGUAGES index; arrays list ambiguous claims, best first. */",
    `export const EXTENSIONS: Readonly<Record<string, number | readonly number[]>> = ${serializeRecord(extensions)};`,
    "",
    "/** Exact lowercase file name to LANGUAGES index. */",
    `export const FILENAMES: Readonly<Record<string, number>> = ${serializeRecord(filenames)};`,
    "",
    "/** Shebang interpreter to LANGUAGES index. */",
    `export const INTERPRETERS: Readonly<Record<string, number>> = ${serializeRecord(interpreters)};`,
    "",
    "/** Linguist vendor.yml: paths excluded from language statistics. */",
    `export const VENDOR_PATTERNS: readonly string[] = ${JSON.stringify(vendorPatterns, null, 2)};`,
    "",
    "/** Linguist documentation.yml: documentation paths excluded from language statistics. */",
    `export const DOCUMENTATION_PATTERNS: readonly string[] = ${JSON.stringify(documentationPatterns, null, 2)};`,
    "",
  ].join("\n");
}

function rankNames(
  names: string[],
  isPrimary: (name: string) => boolean,
  preferred: string | undefined,
  linguist: Record<string, LinguistLanguage>,
): string[] {
  const unique = [...new Set(names)];
  const typeRank: Record<LanguageType, number> = { data: 2, markup: 1, programming: 0, prose: 3 };
  const popularity = (name: string) => {
    const index = (POPULARITY as readonly string[]).indexOf(linguist[name]?.group ?? name);
    return index === -1 ? POPULARITY.length : index;
  };

  return unique.sort((left, right) => {
    const preferredOrder = Number(right === preferred) - Number(left === preferred);
    if (preferredOrder !== 0) return preferredOrder;
    const primaryOrder = Number(isPrimary(right)) - Number(isPrimary(left));
    if (primaryOrder !== 0) return primaryOrder;
    const popularityOrder = popularity(left) - popularity(right);
    if (popularityOrder !== 0) return popularityOrder;
    const typeOrder =
      typeRank[linguist[left]?.type ?? "programming"] -
      typeRank[linguist[right]?.type ?? "programming"];
    if (typeOrder !== 0) return typeOrder;
    return left.localeCompare(right);
  });
}

function compactIndexes(indexes: number[]): number | number[] {
  const unique = [...new Set(indexes)];
  return unique.length === 1 ? (unique[0] as number) : unique;
}

async function readYaml(file: string): Promise<unknown> {
  return Bun.YAML.parse(await Bun.file(join(LINGUIST_DIR, file)).text());
}

async function iconNames(): Promise<Set<string>> {
  const files = await readdir(ASSET_DIR);
  return new Set(files.filter((file) => file.endsWith(".png")).map((file) => file.slice(0, -4)));
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) {
    list.push(value);
  } else {
    map.set(key, [value]);
  }
}

function sortedEntries<V>(map: Map<string, V>): Array<[string, V]> {
  return [...map.entries()].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
}

function serializeLanguage(language: OutputLanguage): string {
  const parts = [
    `color: 0x${language.color.toString(16).padStart(6, "0")}`,
    ...(language.icon ? [`icon: ${JSON.stringify(language.icon)}`] : []),
    `name: ${JSON.stringify(language.name)}`,
    `type: ${JSON.stringify(language.type)}`,
  ];
  return `{ ${parts.join(", ")} }`;
}

function serializeRecord(record: Record<string, number | number[]>): string {
  const lines = Object.entries(record).map(
    ([key, value]) =>
      `  ${JSON.stringify(key)}: ${Array.isArray(value) ? `[${value.join(", ")}]` : value},`,
  );
  return `{\n${lines.join("\n")}\n}`;
}

function normalizeExtension(extension: string): string {
  const value = extension.toLowerCase();
  return value.startsWith(".") && !value.includes("*") ? value.slice(1) : "";
}

function parseColor(value: string | undefined): number | undefined {
  return value && /^#[0-9a-f]{6}$/i.test(value) ? Number.parseInt(value.slice(1), 16) : undefined;
}
