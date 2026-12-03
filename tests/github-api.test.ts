import { describe, expect, test } from "bun:test";
import { fetchPushEnrichment, filesFromCommits, mergeCommitFiles } from "../src/github-api";
import { fixtureEvent, jsonResponse, noSleep } from "./helpers";

function clearPayloadFiles(event: Awaited<ReturnType<typeof fixtureEvent>>): void {
  for (const commit of [...event.commits, ...(event.headCommit ? [event.headCommit] : [])]) {
    commit.added = [];
    commit.modified = [];
    commit.removed = [];
  }
}

describe("fetchPushEnrichment", () => {
  test("uses payload files without a token and spends no API calls", async () => {
    const event = await fixtureEvent("push.single.json");
    let calls = 0;
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async () => {
        calls += 1;
        return new Response("", { status: 500 });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      token: "",
    });

    expect(calls).toBe(0);
    expect(enrichment.files.map((file) => [file.path, file.status])).toEqual([
      ["package.json", "modified"],
      ["README.md", "modified"],
      ["src/index.ts", "added"],
    ]);
    expect(enrichment.stats).toBeUndefined();
  });

  test("uses the compare API with a token, with per-file line counts", async () => {
    const event = await fixtureEvent("push.single.json");
    const urls: string[] = [];
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async (url: string | URL | Request, init?: RequestInit) => {
        urls.push(String(url));
        expect((init?.headers as Record<string, string> | undefined)?.Authorization).toBe(
          "Bearer ghs_test",
        );
        return jsonResponse({
          files: [
            {
              additions: 15,
              changes: 20,
              deletions: 5,
              filename: "src/App.kt",
              status: "modified",
            },
            {
              additions: 1,
              deletions: 1,
              filename: "src/New.kt",
              previous_filename: "src/Old.kt",
              status: "renamed",
            },
          ],
        });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      token: "ghs_test",
    });

    expect(urls).toEqual([
      "https://api.github.com/repos/DaisyCatTs/DaisyTracker/compare/1111111111111111111111111111111111111111...2222222222222222222222222222222222222222",
    ]);
    expect(enrichment.files).toEqual([
      {
        additions: 15,
        deletions: 5,
        path: "src/App.kt",
        previousPath: undefined,
        status: "modified",
      },
      {
        additions: 1,
        deletions: 1,
        path: "src/New.kt",
        previousPath: "src/Old.kt",
        status: "renamed",
      },
    ]);
    expect(enrichment.stats).toEqual({ additions: 16, deletions: 6, total: 22 });
  });

  test("uses the public compare API without a token when the payload has no files", async () => {
    const event = await fixtureEvent("push.single.json");
    clearPayloadFiles(event);
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async (_url: string | URL | Request, init?: RequestInit) => {
        expect(
          (init?.headers as Record<string, string> | undefined)?.Authorization,
        ).toBeUndefined();
        return jsonResponse({
          files: [{ additions: 3, deletions: 0, filename: "a.rs", status: "added" }],
        });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      token: "",
    });
    expect(enrichment.fileCount).toBe(1);
  });

  test("uses per-commit details for new branches", async () => {
    const event = await fixtureEvent("push.single.json");
    event.created = true;
    event.before = "0".repeat(40);
    clearPayloadFiles(event);

    const urls: string[] = [];
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async (url: string | URL | Request) => {
        urls.push(String(url));
        return jsonResponse({
          files: [{ additions: 100, deletions: 0, filename: "src/Main.java", status: "added" }],
        });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      token: "",
    });

    expect(urls[0]).toContain("/commits/2222222222222222222222222222222222222222");
    expect(enrichment.files[0]?.path).toBe("src/Main.java");
    expect(enrichment.stats).toEqual({ additions: 100, deletions: 0, total: 100 });
  });

  test("falls back to per-commit details when compare fails, then to the payload", async () => {
    const event = await fixtureEvent("push.single.json");
    const urls: string[] = [];
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async (url: string | URL | Request) => {
        urls.push(String(url));
        return new Response("nope", { status: 404 });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      sleep: noSleep,
      token: "ghs_test",
    });

    expect(urls.some((url) => url.includes("/compare/"))).toBe(true);
    expect(urls.some((url) => url.includes("/commits/"))).toBe(true);
    expect(enrichment.files).toHaveLength(3);
  });

  test("retries 5xx responses before succeeding", async () => {
    const event = await fixtureEvent("push.single.json");
    let calls = 0;
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async () => {
        calls += 1;
        return calls === 1
          ? new Response("", { status: 502 })
          : jsonResponse({
              files: [{ additions: 1, deletions: 0, filename: "a.go", status: "added" }],
            });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      sleep: noSleep,
      token: "ghs_test",
    });
    expect(calls).toBe(2);
    expect(enrichment.files[0]?.path).toBe("a.go");
  });

  test("notes a GitHub rate limit and keeps going with payload data", async () => {
    const event = await fixtureEvent("push.single.json");
    const resetLater = String(Math.floor(Date.now() / 1000) + 3600);
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async () =>
        new Response("", {
          headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": resetLater },
          status: 403,
        })) as unknown as typeof fetch,
      maxCommits: 10,
      sleep: noSleep,
      token: "ghs_test",
    });
    expect(enrichment.notes).toContain(
      "GitHub API rate limit reached; some details come from the webhook payload.",
    );
    expect(enrichment.files).toHaveLength(3);
  });

  test("notes the 300-file compare cap", async () => {
    const event = await fixtureEvent("push.single.json");
    const files = Array.from({ length: 300 }, (_, index) => ({
      additions: 1,
      deletions: 0,
      filename: `f${index}.ts`,
      status: "added",
    }));
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async () => jsonResponse({ files })) as unknown as typeof fetch,
      maxCommits: 10,
      token: "ghs_test",
    });
    expect(enrichment.fileCountCapped).toBe(true);
    expect(enrichment.notes[0]).toContain("300 files");
  });

  test("reads shebangs of extensionless scripts", async () => {
    const event = await fixtureEvent("push.single.json");
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async (url: string | URL | Request) => {
        const value = String(url);
        if (value.includes("/contents/bin/release")) {
          expect(value).toContain("?ref=2222222222222222222222222222222222222222");
          return new Response("#!/usr/bin/env bash\nset -euo pipefail\n");
        }
        return jsonResponse({
          files: [
            { additions: 4, deletions: 0, filename: "bin/release", status: "added" },
            { additions: 4, deletions: 0, filename: "Makefile", status: "added" },
          ],
        });
      }) as unknown as typeof fetch,
      maxCommits: 10,
      token: "ghs_test",
    });
    expect(enrichment.shebangs).toEqual({ "bin/release": "#!/usr/bin/env bash" });
  });

  test("reports unavailable details when nothing could be found", async () => {
    const event = await fixtureEvent("push.single.json");
    clearPayloadFiles(event);
    const enrichment = await fetchPushEnrichment(event, {
      fetch: (async () => new Response("", { status: 404 })) as unknown as typeof fetch,
      maxCommits: 10,
      sleep: noSleep,
      token: "",
    });
    expect(enrichment.fileDetailsUnavailable).toBe(true);
    expect(enrichment.notes.join(" ")).toContain("github-token");
  });
});

describe("mergeCommitFiles", () => {
  test("nets statuses and line counts across commits", () => {
    const merged = mergeCommitFiles([
      [
        { additions: 10, deletions: 0, path: "a.rs", status: "added" },
        { additions: 1, deletions: 1, path: "b.rs", status: "modified" },
        { additions: 5, deletions: 0, path: "temp.rs", status: "added" },
      ],
      [
        { additions: 2, deletions: 1, path: "a.rs", status: "modified" },
        { additions: 0, deletions: 2, path: "b.rs", status: "removed" },
        { additions: 0, deletions: 5, path: "temp.rs", status: "removed" },
        { additions: 0, deletions: 0, path: "c.rs", previousPath: "b2.rs", status: "renamed" },
      ],
    ]);
    expect(merged).toEqual([
      { additions: 12, deletions: 1, path: "a.rs", previousPath: undefined, status: "added" },
      { additions: 1, deletions: 3, path: "b.rs", previousPath: undefined, status: "removed" },
      { additions: 0, deletions: 0, path: "c.rs", previousPath: "b2.rs", status: "renamed" },
    ]);
  });

  test("follows a file through a rename", () => {
    const merged = mergeCommitFiles([
      [{ additions: 3, deletions: 0, path: "old.ts", status: "modified" }],
      [{ additions: 1, deletions: 1, path: "new.ts", previousPath: "old.ts", status: "renamed" }],
    ]);
    expect(merged).toEqual([
      { additions: 4, deletions: 1, path: "new.ts", previousPath: "old.ts", status: "renamed" },
    ]);
  });

  test("filesFromCommits reads webhook payload lists", async () => {
    const event = await fixtureEvent("push.single.json");
    expect(filesFromCommits(event.commits).map((file) => file.status)).toEqual([
      "modified",
      "modified",
      "added",
    ]);
  });
});

describe("mergeCommitFiles review regressions", () => {
  test("a rename and back nets to a modification", () => {
    expect(
      mergeCommitFiles([
        [{ additions: 1, deletions: 0, path: "b.ts", previousPath: "a.ts", status: "renamed" }],
        [{ additions: 2, deletions: 1, path: "a.ts", previousPath: "b.ts", status: "renamed" }],
      ]),
    ).toEqual([{ additions: 3, deletions: 1, path: "a.ts", status: "modified" }]);
  });

  test("renamed then removed reports the original path as removed", () => {
    expect(
      mergeCommitFiles([
        [{ additions: 0, deletions: 0, path: "b.ts", previousPath: "a.ts", status: "renamed" }],
        [{ additions: 0, deletions: 9, path: "b.ts", status: "removed" }],
      ]),
    ).toEqual([{ additions: 0, deletions: 9, path: "a.ts", status: "removed" }]);
  });

  test("removed then added again is a modification", () => {
    expect(
      mergeCommitFiles([
        [{ additions: 0, deletions: 5, path: "a.ts", status: "removed" }],
        [{ additions: 6, deletions: 0, path: "a.ts", status: "added" }],
      ]),
    ).toEqual([{ additions: 6, deletions: 5, path: "a.ts", status: "modified" }]);
  });
});
