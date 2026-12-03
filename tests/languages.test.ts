import { describe, expect, test } from "bun:test";
import { EXTENSIONS, LANGUAGES } from "../src/language-data";
import {
  accentColor,
  analyzeLanguages,
  classifyPath,
  detectLanguage,
  interpreterFromShebang,
  languageIconUrl,
  UNKNOWN_LANGUAGE,
} from "../src/languages";

describe("detectLanguage", () => {
  test.each([
    ["src/main.rs", "Rust", 0xdea584],
    ["apps/web/src/app.ts", "TypeScript", 0x3178c6],
    ["apps/web/src/App.tsx", "TypeScript", 0x3178c6],
    ["types/global.d.ts", "TypeScript", 0x3178c6],
    ["server.mjs", "JavaScript", 0xf1e05a],
    ["src/App.jsx", "JavaScript", 0xf1e05a],
    ["plugin/src/main/kotlin/Plugin.kt", "Kotlin", 0xa97bff],
    ["build.gradle.kts", "Gradle", 0x02303a],
    ["src/main/java/Main.java", "Java", 0xb07219],
    ["resource/client.lua", "Lua", 0x000080],
    ["tools/deploy.ps1", "PowerShell", 0x012456],
    ["tools/Module.psm1", "PowerShell", 0x012456],
    ["native/engine.c", "C", 0x555555],
    ["native/engine.cpp", "C++", 0xf34b7d],
    ["native/engine.hpp", "C++", 0xf34b7d],
    ["Service/Program.cs", "C#", 0x7355dd],
    ["scripts/train.py", "Python", 0x3572a5],
    ["cmd/server/main.go", "Go", 0x00add8],
    ["scripts/build.sh", "Shell", 0x89e051],
    ["web/styles.css", "CSS", 0x663399],
    ["web/index.html", "HTML", 0xe34c26],
    ["tsconfig.json", "JSON", 0x292929],
    ["Cargo.toml", "TOML", 0x9c4221],
    [".github/workflows/ci.yml", "YAML", 0xcb171e],
    ["README.md", "Markdown", 0x083fa1],
    ["db/migrations/001_init.sql", "SQL", 0xe38c00],
    ["Dockerfile", "Dockerfile", 0x384d54],
    ["docker/Dockerfile.prod", "Dockerfile", 0x384d54],
    ["docker/api.dockerfile", "Dockerfile", 0x384d54],
    ["src/routes/+page.svelte", "Svelte", 0xff3e00],
    ["src/pages/index.astro", "Astro", 0xff5a03],
    ["src/components/Hello.vue", "Vue", 0x41b883],
    ["Makefile", "Makefile", 0x427819],
    ["CMakeLists.txt", "CMake", 0xda3434],
  ])("%s is %s", (path, name, color) => {
    const language = detectLanguage(path);
    expect(language?.name).toBe(name);
    expect(language?.color).toBe(color);
  });

  test("never reports Rust files as XML (the old last-claim-wins bug)", () => {
    const claims = [EXTENSIONS.rs].flat().map((index) => LANGUAGES[index as number]?.name);
    expect(claims[0]).toBe("Rust");
    expect(claims).toContain("XML");
  });

  test("uses the shebang for extensionless scripts", () => {
    expect(detectLanguage("bin/deploy", "#!/usr/bin/env bash")?.name).toBe("Shell");
    expect(detectLanguage("bin/tool", "#!/usr/bin/env node")?.name).toBe("JavaScript");
    expect(detectLanguage("bin/tool", "#!/usr/bin/env -S deno run -A")?.name).toBe("TypeScript");
    expect(detectLanguage("bin/tool", "#!/usr/bin/python3.12")?.name).toBe("Python");
    expect(detectLanguage("bin/tool", "#!/usr/bin/env pwsh")?.name).toBe("PowerShell");
    expect(detectLanguage("bin/tool")).toBeUndefined();
  });

  test("handles Windows separators and rename arrows", () => {
    expect(detectLanguage("src\\lib\\mod.rs")?.name).toBe("Rust");
    expect(detectLanguage("src/old.js -> src/new.ts")?.name).toBe("TypeScript");
  });

  test("ships icons only for languages with a bundled asset", () => {
    expect(detectLanguage("a.rs")?.icon).toBe("rust");
    expect(detectLanguage("a.ps1")?.icon).toBeUndefined();
    expect(languageIconUrl(detectLanguage("a.ts") ?? UNKNOWN_LANGUAGE)).toContain(
      "/assets/languages/typescript.png",
    );
  });
});

describe("interpreterFromShebang", () => {
  test.each([
    ["#!/bin/sh", "sh"],
    ["#!/usr/bin/env bash", "bash"],
    ["#!/usr/bin/env -S node --experimental-strip-types", "node"],
    ["#! /usr/bin/python3", "python3"],
    ["#!/usr/bin/env FOO=1 ruby", "ruby"],
    ["not a shebang", undefined],
  ])("%s gives %s", (line, interpreter) => {
    expect(interpreterFromShebang(line)).toBe(interpreter);
  });
});

describe("classifyPath", () => {
  test.each([
    ["src/main.rs", "source"],
    ["node_modules/react/index.js", "vendored"],
    ["dist/index.js", "vendored"],
    ["Cargo.lock", "generated"],
    ["bun.lock", "generated"],
    ["web/package-lock.json", "generated"],
    ["pnpm-lock.yaml", "generated"],
    ["public/app.min.js", "vendored"],
    ["web/app.min.mjs", "generated"],
    ["api/v1/service.pb.go", "generated"],
    ["src/__snapshots__/view.test.ts.snap", "generated"],
    ["docs/guide.md", "documentation"],
    ["CHANGELOG.md", "documentation"],
    ["LICENSE", "documentation"],
  ])("%s is %s", (path, kind) => {
    expect(classifyPath(path)).toBe(kind as ReturnType<typeof classifyPath>);
  });
});

describe("analyzeLanguages", () => {
  test("weights by changed lines when GitHub reports them", () => {
    const breakdown = analyzeLanguages([
      { changes: 900, path: "src/engine.rs" },
      { changes: 50, path: "web/app.ts" },
      { changes: 10, path: "web/a.ts" },
      { changes: 40, path: "web/b.ts" },
    ]);
    expect(breakdown?.measuredBy).toBe("lines");
    expect(breakdown?.primary.name).toBe("Rust");
    expect(breakdown?.shares.map((share) => [share.language.name, share.share])).toEqual([
      ["Rust", 0.9],
      ["TypeScript", 0.1],
    ]);
  });

  test("falls back to file counts when line counts are missing", () => {
    const breakdown = analyzeLanguages([
      { path: "a.kt" },
      { path: "b.kt" },
      { changes: 5000, path: "c.java" },
    ]);
    expect(breakdown?.measuredBy).toBe("files");
    expect(breakdown?.primary.name).toBe("Kotlin");
  });

  test("ignores lockfiles, vendored code and docs when code changed", () => {
    const breakdown = analyzeLanguages([
      { changes: 4000, path: "Cargo.lock" },
      { changes: 3000, path: "node_modules/x/index.js" },
      { changes: 900, path: "docs/guide.md" },
      { changes: 12, path: "src/lib.rs" },
    ]);
    expect(breakdown?.primary.name).toBe("Rust");
    expect(breakdown?.shares).toHaveLength(1);
  });

  test("ignores data and prose formats when code changed", () => {
    const breakdown = analyzeLanguages([
      { changes: 400, path: "config/app.json" },
      { changes: 300, path: "notes.md" },
      { changes: 5, path: "tools/run.ps1" },
    ]);
    expect(breakdown?.primary.name).toBe("PowerShell");
  });

  test("still names a docs-only or config-only push", () => {
    expect(analyzeLanguages([{ path: "README.md" }])?.primary.name).toBe("Markdown");
    expect(analyzeLanguages([{ path: "Cargo.lock" }])?.primary.name).toBe("TOML");
  });

  test("settles ambiguous extensions from the rest of the push", () => {
    expect(analyzeLanguages([{ path: "a.h" }, { path: "a.cpp" }])?.primary.name).toBe("C++");
    expect(analyzeLanguages([{ path: "a.h" }, { path: "a.c" }])?.primary.name).toBe("C");
    expect(analyzeLanguages([{ path: "only.h" }])?.primary.name).toBe("C");
  });

  test("uses shebangs for extensionless scripts", () => {
    const breakdown = analyzeLanguages([{ path: "bin/release", shebang: "#!/usr/bin/env bash" }]);
    expect(breakdown?.primary.name).toBe("Shell");
  });

  test("reports Mixed when nothing is recognised and nothing for no files", () => {
    expect(analyzeLanguages([{ path: "blob.unknownext" }])?.primary).toBe(UNKNOWN_LANGUAGE);
    expect(analyzeLanguages([])).toBeUndefined();
  });
});

describe("accentColor", () => {
  test("lifts colours too dark for Discord's dark theme", () => {
    const lua = accentColor(0x000080);
    expect(lua).not.toBe(0x000080);
    const [r, g, b] = [(lua >> 16) & 0xff, (lua >> 8) & 0xff, lua & 0xff];
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
  });

  test("keeps colours that are already bright enough", () => {
    expect(accentColor(0xdea584)).toBe(0xdea584);
    expect(accentColor(0xf1e05a)).toBe(0xf1e05a);
  });
});

describe("prototype-named files", () => {
  test.each(["constructor", "__proto__", "x.constructor", "toString", "src/hasOwnProperty"])(
    "%s does not crash detection",
    (path) => {
      expect(() => analyzeLanguages([{ path }])).not.toThrow();
      expect(detectLanguage(path, "#!/usr/bin/env constructor")).toBeUndefined();
    },
  );
});
