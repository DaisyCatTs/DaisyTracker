import { describe, expect, test } from "bun:test";
import {
  areaFor,
  areaLabel,
  avatarUrl,
  EMPTY_CONFIG,
  isHousekeeping,
  isTestPath,
  loadRepoConfig,
  otherAreaCount,
  parseRepoConfig,
  type RepoFiles,
  senderOf,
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
  icon: https://cdn.example/evvect.png
areas:
  - name: Evvect Playout
    paths: ["apps/playout/**"]
    icon: https://cdn.example/playout.png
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
      icon: "https://cdn.example/evvect.png",
      name: "Evvect Media",
    });
    expect(config.areas[0]).toEqual({
      color: 0x3b82f6,
      icon: "https://cdn.example/playout.png",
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

describe("senderOf", () => {
  test("posts as the area name and its https icon", () => {
    expect(senderOf({ icon: "https://cdn.example/a.png", name: "A" })).toEqual({
      avatar: "https://cdn.example/a.png",
      name: "A",
    });
    expect(senderOf({ name: "B" })).toEqual({ avatar: undefined, name: "B" });
    expect(senderOf(undefined)).toBeUndefined();
  });

  test("icons must be public https URLs, because Discord fetches avatars itself", () => {
    expect(() => parseRepoConfig({ default: { icon: ".github/icons/a.png", name: "A" } })).toThrow(
      "public https URL",
    );
  });
});

describe("area labels", () => {
  test("names the main area and counts the others", () => {
    const config = parseRepoConfig({
      areas: [
        { name: "Playout", paths: ["apps/playout/**"] },
        { name: "Visual", paths: ["apps/visual/**"] },
        { name: "Broadcast", paths: ["apps/broadcast/**"] },
      ],
    });
    const files = [
      { path: "apps/playout/a.rs" },
      { path: "apps/visual/b.rs" },
      { path: "apps/broadcast/c.rs" },
      { path: "Cargo.lock" },
    ];
    const main = config.areas[0];
    expect(areaLabel(main, otherAreaCount(config, files, main))).toBe("Playout +2 more");
    expect(areaLabel(main, 0)).toBe("Playout");
    expect(areaLabel(undefined, 3)).toBeUndefined();
  });
});

describe("avatarUrl", () => {
  test("rewrites raw GitHub URLs to jsDelivr, which Discord can fetch", () => {
    expect(
      avatarUrl(
        "https://raw.githubusercontent.com/DaisyCatTs/DaisyTracker/v2.3.1/assets/brands/evvect/playout.png",
      ),
    ).toBe(
      "https://cdn.jsdelivr.net/gh/DaisyCatTs/DaisyTracker@v2.3.1/assets/brands/evvect/playout.png",
    );
    expect(avatarUrl("https://cdn.example/a.png")).toBe("https://cdn.example/a.png");
    expect(avatarUrl(undefined)).toBeUndefined();
  });
});
