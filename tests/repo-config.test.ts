import { describe, expect, test } from "bun:test";
import {
  areaFor,
  EMPTY_CONFIG,
  isHousekeeping,
  isTestPath,
  loadRepoConfig,
  parseRepoConfig,
  type RepoFiles,
  resolveIcon,
} from "../src/repo-config";

function files(entries: Record<string, string | Uint8Array>): RepoFiles {
  return {
    read: async (path) => {
      const value = entries[path];
      return typeof value === "string" ? new TextEncoder().encode(value) : value;
    },
  };
}

const YAML = `
default:
  name: Evvect Media
  icon: .github/daisytracker/icons/evvect.png
areas:
  - name: Evvect Playout
    paths: ["apps/playout/**"]
    icon: .github/daisytracker/icons/playout.png
    color: "#3b82f6"
  - name: Evvect Broadcast
    paths: [apps/broadcast/**, crates/broadcast-*/**]
    icon: https://cdn.example/broadcast.png
housekeeping: ["**/*.baseline.json"]
tests: ["fixtures/**"]
`;

describe("loadRepoConfig", () => {
  test("parses areas, defaults, housekeeping and tests", async () => {
    const config = await loadRepoConfig(
      files({ ".github/daisytracker.yml": YAML }),
      ".github/daisytracker.yml",
    );
    expect(config.default).toEqual({
      icon: ".github/daisytracker/icons/evvect.png",
      name: "Evvect Media",
    });
    expect(config.areas[0]).toEqual({
      color: 0x3b82f6,
      icon: ".github/daisytracker/icons/playout.png",
      name: "Evvect Playout",
      paths: ["apps/playout/**"],
    });
    expect(config.housekeeping).toEqual(["**/*.baseline.json"]);
  });

  test("a missing file is the empty config; a broken one is ignored", async () => {
    expect(await loadRepoConfig(files({}), "x.yml")).toEqual(EMPTY_CONFIG);
    expect(await loadRepoConfig(files({ "x.yml": "areas: [ {" }), "x.yml")).toEqual(EMPTY_CONFIG);
    expect(await loadRepoConfig(files({ "x.yml": "areas:\n  - paths: [a]" }), "x.yml")).toEqual(
      EMPTY_CONFIG,
    );
  });

  test("rejects bad colours and empty path lists", () => {
    expect(() => parseRepoConfig({ areas: [{ color: "blue", name: "x", paths: ["a"] }] })).toThrow(
      "colour",
    );
    expect(() => parseRepoConfig({ areas: [{ name: "x", paths: [] }] })).toThrow(
      "at least one glob",
    );
  });
});

describe("areaFor", () => {
  const config = parseRepoConfig({
    areas: [
      { name: "Playout", paths: ["apps/playout/**"] },
      { name: "Broadcast", paths: ["apps/broadcast/**"] },
    ],
    housekeeping: ["**/*.baseline.json"],
  });

  test("picks the area with the most changed lines", () => {
    expect(
      areaFor(config, [
        { changes: 10, path: "apps/playout/a.rs" },
        { changes: 10, path: "apps/playout/b.rs" },
        { changes: 300, path: "apps/broadcast/c.rs" },
      ])?.name,
    ).toBe("Broadcast");
  });

  test("ignores housekeeping and unmatched files", () => {
    expect(
      areaFor(config, [{ changes: 900, path: "apps/broadcast/x.baseline.json" }]),
    ).toBeUndefined();
    expect(areaFor(config, [{ path: "README.md" }])).toBeUndefined();
  });
});

describe("path rules", () => {
  test("housekeeping includes lockfiles, generated files and configured globs", () => {
    const config = parseRepoConfig({ housekeeping: ["**/*.baseline.json"] });
    expect(isHousekeeping(config, "Cargo.lock")).toBe(true);
    expect(isHousekeeping(config, "tools/name-check.baseline.json")).toBe(true);
    expect(isHousekeeping(config, "root.baseline.json")).toBe(true);
    expect(isHousekeeping(config, "src/main.rs")).toBe(false);
  });

  test.each([
    ["src/engine.test.ts", true],
    ["tests/segue.rs", true],
    ["pkg/server_test.go", true],
    ["app/src/test/kotlin/EngineTest.kt", true],
    ["tools/test_queue.py", true],
    ["src/contest.rs", false],
    ["src/latest.ts", false],
  ])("%s is a test: %s", (path, expected) => {
    expect(isTestPath(EMPTY_CONFIG, path)).toBe(expected);
  });
});

describe("resolveIcon", () => {
  test("https icons are used directly", async () => {
    expect(await resolveIcon({ icon: "https://cdn.example/a.png", name: "A" }, files({}))).toEqual({
      description: "A",
      url: "https://cdn.example/a.png",
    });
  });

  test("repository icons become attachments", async () => {
    const icon = await resolveIcon(
      { icon: ".github/icons/playout.png", name: "Evvect Playout" },
      files({ ".github/icons/playout.png": new Uint8Array([137, 80, 78, 71]) }),
    );
    expect(icon?.url).toBe("attachment://area-evvect-playout.png");
    expect(icon?.file?.contentType).toBe("image/png");
    expect(icon?.file?.data).toEqual(new Uint8Array([137, 80, 78, 71]));
  });

  test("missing, oversized or unsupported icons are skipped", async () => {
    expect(await resolveIcon({ icon: "a.png", name: "A" }, files({}))).toBeUndefined();
    expect(
      await resolveIcon({ icon: "a.svg", name: "A" }, files({ "a.svg": "<svg/>" })),
    ).toBeUndefined();
    expect(
      await resolveIcon(
        { icon: "a.png", name: "A" },
        files({ "a.png": new Uint8Array(600 * 1024) }),
      ),
    ).toBeUndefined();
    expect(await resolveIcon(undefined, files({}))).toBeUndefined();
  });
});
