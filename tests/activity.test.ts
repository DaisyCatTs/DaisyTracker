import { describe, expect, test } from "bun:test";
import { type ActivityPayload, buildActivityCard } from "../src/activity";
import { ACCENTS, type CardSpec, renderCard } from "../src/card";
import { validateMessage } from "../src/components";
import { GitHubClient } from "../src/github-api";
import { EMPTY_CONFIG, parseRepoConfig, type RepoFiles } from "../src/repo-config";
import { accentOf, allText, buttonsOf, defaultConfig, jsonResponse } from "./helpers";

const repository = {
  full_name: "evvectmedia/suite",
  html_url: "https://github.com/evvectmedia/suite",
};
const daisy = {
  avatar_url: "https://avatars.githubusercontent.com/u/1",
  html_url: "https://github.com/DaisyCatTs",
  login: "DaisyCatTs",
};
const noFiles: RepoFiles = { read: async () => undefined };

function pr(overrides: Record<string, unknown> = {}) {
  return {
    additions: 403,
    base: { ref: "main" },
    body: "Station-tune sets one Broadcast station's buffer settings.\n\ngate:fast 186/0",
    changed_files: 5,
    deletions: 16,
    draft: false,
    head: { ref: "feat/deploy-station-tune" },
    html_url: "https://github.com/evvectmedia/suite/pull/419",
    merged: false,
    number: 419,
    title: "feat(deploy): station-tune for one Broadcast station",
    updated_at: "2026-12-03T18:09:57Z",
    user: daisy,
    ...overrides,
  };
}

async function card(
  eventName: Parameters<typeof buildActivityCard>[0],
  payload: ActivityPayload,
  options: {
    client?: GitHubClient;
    config?: ReturnType<typeof defaultConfig>;
    repoConfig?: typeof EMPTY_CONFIG;
  } = {},
): Promise<CardSpec> {
  const result = await buildActivityCard(eventName, payload, {
    client: options.client,
    config: options.config ?? defaultConfig(),
    repoConfig: options.repoConfig ?? EMPTY_CONFIG,
    repoFiles: noFiles,
  });
  if ("skip" in result) throw new Error(`skipped: ${result.skip}`);
  return result.card;
}

async function skipped(
  eventName: Parameters<typeof buildActivityCard>[0],
  payload: ActivityPayload,
) {
  const result = await buildActivityCard(eventName, payload, {
    config: defaultConfig(),
    repoConfig: EMPTY_CONFIG,
    repoFiles: noFiles,
  });
  return "skip" in result ? result.skip : undefined;
}

function rendered(spec: CardSpec) {
  const [message] = renderCard(spec, defaultConfig());
  if (!message) throw new Error("no message");
  expect(() => validateMessage(message)).not.toThrow();
  return message;
}

describe("pull_request", () => {
  test("opened: green, PR title, summary, gate evidence, files from the API, area icon", async () => {
    const client = new GitHubClient("evvectmedia/suite", {
      fetch: (async () =>
        jsonResponse([
          {
            additions: 181,
            deletions: 2,
            filename: "apps/broadcast/src/tune.rs",
            status: "modified",
          },
          { additions: 4, deletions: 4, filename: "Cargo.lock", status: "modified" },
        ])) as unknown as typeof fetch,
      token: "ghs_test",
    });
    const repoConfig = parseRepoConfig({
      areas: [
        {
          icon: "https://cdn.example/broadcast.png",
          name: "Evvect Broadcast",
          paths: ["apps/broadcast/**"],
        },
      ],
    });
    const spec = await card(
      "pull_request",
      { action: "opened", pull_request: pr(), repository, sender: daisy },
      { client, repoConfig },
    );
    const message = rendered(spec);
    const text = allText(message);

    expect(accentOf(message)).toBe(ACCENTS.opened);
    expect(text).toContain(
      "-# Evvect Broadcast · Feature · deploy\n### 🆕 Opened #419 · Station-tune for one Broadcast station",
    );
    expect(text).toContain("Station-tune sets one Broadcast station's buffer settings.");
    expect(text).toContain("✅ Tests **186/186** · **+403** / **−16** · **5** files");
    expect(text).toContain("`apps/broadcast/src/tune.rs` +181 −2");
    expect(text).toContain("-# +1 housekeeping file: `Cargo.lock`");
    expect(spec.sender).toEqual({
      avatar: "https://cdn.example/broadcast.png",
      name: "Evvect Broadcast",
    });
    expect(spec.icon).toEqual({
      description: "Rust",
      url: "https://raw.githubusercontent.com/DaisyCatTs/DaisyTracker/master/assets/languages/rust.png",
    });
    expect(buttonsOf(message).map(([label]) => label)).toEqual(["Pull request #419", "Files"]);
  });

  test("draft and ready-for-review get their own look", async () => {
    const draft = await card("pull_request", {
      action: "opened",
      pull_request: pr({ draft: true }),
      repository,
    });
    expect(draft.title).toStartWith("📝 Draft #419");
    expect(draft.accent).toBe(ACCENTS.draft);
    const ready = await card("pull_request", {
      action: "ready_for_review",
      pull_request: pr(),
      repository,
    });
    expect(ready.title).toStartWith("👀 Ready for review #419");
  });

  test("closed without merge is red; merged is left to the push card", async () => {
    const closed = await card("pull_request", { action: "closed", pull_request: pr(), repository });
    expect(closed.title).toStartWith("✖️ Closed #419");
    expect(closed.accent).toBe(ACCENTS.closed);
    expect(
      await skipped("pull_request", {
        action: "closed",
        pull_request: pr({ merged: true }),
        repository,
      }),
    ).toContain("reported by the push");
  });

  test("merged is reported here when push events are not sent", async () => {
    const spec = await card(
      "pull_request",
      { action: "closed", pull_request: pr({ merged: true }), repository },
      { config: defaultConfig({ sendOnEvents: ["pull_request"] }) },
    );
    expect(spec.title).toStartWith("🔀 Merged #419");
    expect(spec.accent).toBe(ACCENTS.merged);
  });

  test("noisy actions and ignored bots are skipped", async () => {
    expect(
      await skipped("pull_request", { action: "synchronize", pull_request: pr(), repository }),
    ).toBeDefined();
    expect(
      await skipped("pull_request", {
        action: "opened",
        pull_request: pr(),
        repository,
        sender: { login: "renovate[bot]" },
      }),
    ).toContain("ignored");
  });
});

describe("pull_request_review", () => {
  test("approvals are green, change requests amber, comments skipped", async () => {
    const review = (state: string) => ({
      action: "submitted",
      pull_request: pr(),
      repository,
      review: {
        body: "Looks right, ship it.",
        html_url: "https://github.com/evvectmedia/suite/pull/419#pullrequestreview-1",
        state,
        submitted_at: "2026-12-03T18:00:00Z",
        user: daisy,
      },
    });
    const approved = await card("pull_request_review", review("approved"));
    const message = rendered(approved);
    expect(approved.title).toStartWith("✅ Approved #419");
    expect(approved.accent).toBe(ACCENTS.approved);
    expect(allText(message)).toContain("Looks right, ship it.");
    expect(buttonsOf(message).map(([label]) => label)).toEqual(["View review"]);

    const changes = await card("pull_request_review", review("changes_requested"));
    expect(changes.title).toStartWith("✋ Changes requested on #419");
    expect(changes.accent).toBe(ACCENTS.review);

    expect(await skipped("pull_request_review", review("commented"))).toContain("only comment");
  });
});

describe("release", () => {
  test("published: brand colour, highlights from the notes, default icon", async () => {
    const repoConfig = parseRepoConfig({
      default: { color: "#1f5ef0", icon: "https://cdn.example/evvect.png", name: "Evvect Media" },
    });
    const spec = await card(
      "release",
      {
        action: "published",
        release: {
          author: daisy,
          body: "## What's new\n\n- **Segue** preview in the log [#12](https://x)\n- Faster startup\n- [ ] not a highlight",
          html_url: "https://github.com/evvectmedia/suite/releases/tag/v1.0.0",
          name: "Evvect Playout 1.0",
          prerelease: false,
          published_at: "2026-12-03T18:00:00Z",
          tag_name: "v1.0.0",
        },
        repository,
      },
      { repoConfig },
    );
    const message = rendered(spec);
    const text = allText(message);
    expect(accentOf(message)).toBe(0x1f5ef0);
    expect(text).toContain("-# Evvect Media · Release · `v1.0.0`\n### 🚀 Evvect Playout 1.0");
    expect(text).toContain("**Highlights**\n- **Segue** preview in the log #12\n- Faster startup");
    expect(text).not.toContain("not a highlight");
    expect(spec.sender?.avatar).toBe("https://cdn.example/evvect.png");
  });

  test("other release actions are skipped", async () => {
    expect(
      await skipped("release", { action: "edited", release: { tag_name: "v1" }, repository }),
    ).toBeDefined();
  });
});

describe("workflow_run", () => {
  const run = (conclusion: string) => ({
    action: "completed",
    repository,
    sender: daisy,
    workflow_run: {
      conclusion,
      event: "push",
      head_branch: "main",
      head_commit: { message: "fix(playout): segue timing\n\nbody" },
      head_sha: "abcdef1234567890",
      html_url: "https://github.com/evvectmedia/suite/actions/runs/9",
      name: "Playout gate",
      run_attempt: 2,
      run_number: 57,
      updated_at: "2026-12-03T18:00:00Z",
    },
  });

  test("failures are red with run logs", async () => {
    const spec = await card("workflow_run", run("failure"));
    const message = rendered(spec);
    expect(spec.title).toBe("❌ Playout gate failed");
    expect(spec.accent).toBe(ACCENTS.failed);
    expect(allText(message)).toContain("-# CI\n");
    expect(allText(message)).toContain("Ran on `main` at `abcdef1`");
    expect(allText(message)).toContain("fix(playout): segue timing");
    expect(allText(message)).toContain("attempt 2");
    expect(buttonsOf(message)).toEqual([
      ["Run logs", "https://github.com/evvectmedia/suite/actions/runs/9"],
      ["Commit", "https://github.com/evvectmedia/suite/commit/abcdef1234567890"],
    ]);
  });

  test("successes and cancellations are skipped", async () => {
    expect(await skipped("workflow_run", run("success"))).toBeDefined();
    expect(await skipped("workflow_run", run("cancelled"))).toBeDefined();
  });
});

describe("issues", () => {
  const issue = (action: string, extra: Record<string, unknown> = {}) => ({
    action,
    issue: {
      body: "The segue cuts the last beat on long fades.",
      html_url: "https://github.com/evvectmedia/suite/issues/5",
      labels: [{ name: "bug" }, { name: "playout" }],
      number: 5,
      title: "Segue cuts the last beat",
      updated_at: "2026-12-03T18:00:00Z",
      user: daisy,
      ...extra,
    },
    repository,
    sender: daisy,
  });

  test("opened is green with labels and the first paragraph", async () => {
    const spec = await card("issues", issue("opened"));
    const message = rendered(spec);
    expect(spec.title).toBe("📌 New issue #5 · Segue cuts the last beat");
    expect(allText(message)).toContain("-# bug · playout");
    expect(allText(message)).toContain("The segue cuts the last beat on long fades.");
  });

  test("closed as done is purple, not planned is red", async () => {
    expect((await card("issues", issue("closed"))).accent).toBe(ACCENTS.merged);
    const notPlanned = await card("issues", issue("closed", { state_reason: "not_planned" }));
    expect(notPlanned.title).toStartWith("✖️ Closed as not planned #5");
  });

  test("pull request comments and labels are skipped", async () => {
    expect(await skipped("issues", issue("opened", { pull_request: {} }))).toBeDefined();
    expect(await skipped("issues", issue("labeled"))).toBeDefined();
  });
});
