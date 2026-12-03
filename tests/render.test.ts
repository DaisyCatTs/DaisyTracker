import { describe, expect, test } from "bun:test";
import { ACCENTS } from "../src/card";
import {
  countComponents,
  DISCORD_LIMITS,
  type DiscordWebhookMessage,
  IS_COMPONENTS_V2,
  textLength,
  validateMessage,
} from "../src/components";
import {
  pullFromCommits,
  renderDependencySummary,
  renderPush,
  renderRefDeleted,
  shortPath,
  uniqueSuffixes,
} from "../src/render";
import { EMPTY_CONFIG, parseRepoConfig } from "../src/repo-config";
import type { ChangedFile } from "../src/types";
import {
  accentOf,
  allText,
  buttonsOf,
  cloneSinglePayload,
  defaultConfig,
  enrichmentOf,
  eventFromPayload,
  fixtureEvent,
} from "./helpers";

/** The #419 merge as it landed on the suite: a script, its test, a README and two baselines. */
const MERGE_FILES: ChangedFile[] = [
  { additions: 181, deletions: 2, path: "tools/server/evvect-deploy", status: "modified" },
  { additions: 199, deletions: 3, path: "tools/server/evvect-deploy.test.ts", status: "modified" },
  { additions: 12, deletions: 0, path: "tools/server/README.md", status: "modified" },
  { additions: 6, deletions: 6, path: "tools/abbrev-check.baseline.json", status: "modified" },
  { additions: 5, deletions: 5, path: "tools/name-check.baseline.json", status: "modified" },
];

const SUITE_CONFIG = parseRepoConfig({
  areas: [
    {
      icon: "https://cdn.example/broadcast.png",
      name: "Evvect Broadcast",
      paths: ["apps/broadcast/**"],
    },
    { icon: "https://cdn.example/evvect.png", name: "Evvect tooling", paths: ["tools/**"] },
  ],
  housekeeping: ["**/*.baseline.json"],
});

function mergePayload(
  body = "feat(deploy): station-tune sets one Broadcast station's buffer settings",
) {
  const payload = cloneSinglePayload();
  const base = (payload.commits as Array<Record<string, unknown>>)[0]!;
  payload.commits = [
    {
      ...base,
      id: "a".repeat(40),
      message: "Merge remote-tracking branch 'origin/main' into feat/x",
    },
    {
      ...base,
      id: "b".repeat(40),
      message: "chore(deploy): lock the ratchet baselines in on the current main",
    },
    {
      ...base,
      id: "c".repeat(40),
      message: `Merge pull request #419 from evvectmedia/feat/x\n\n${body}`,
    },
  ];
  payload.head_commit = (payload.commits as unknown[])[2];
  return payload;
}

function only(messages: DiscordWebhookMessage[]): DiscordWebhookMessage {
  expect(messages).toHaveLength(1);
  return messages[0]!;
}

describe("renderPush: merged pull request", () => {
  const event = eventFromPayload(mergePayload());
  const message = only(
    renderPush(event, enrichmentOf(MERGE_FILES), defaultConfig(), {
      pull: {
        body: "<!-- template -->\n## Summary\n\nStation-tune now sets **one** Broadcast station's buffer settings without a restart.\n\nTests: gate:fast 186/0",
        number: 419,
        title: "feat(deploy): station-tune sets one Broadcast station's buffer settings",
        url: "https://github.com/evvectmedia/suite/pull/419",
      },
      repoConfig: SUITE_CONFIG,
    }),
  );
  const text = allText(message);

  test("is a valid Components V2 message", () => {
    expect(message.flags).toBe(IS_COMPONENTS_V2);
    expect(() => validateMessage(message)).not.toThrow();
  });

  test("leads with the PR title in plain words and a type label", () => {
    expect(text).toContain(
      "-# Feature · deploy\n### 🔀 Merged #419 · Station-tune sets one Broadcast station's buffer settings",
    );
  });

  test("says what it means from the PR body", () => {
    expect(text).toContain(
      "Station-tune now sets **one** Broadcast station's buffer settings without a restart.",
    );
    expect(text).not.toContain("template");
  });

  test("shows gate evidence, lines and files, never a language percentage", () => {
    expect(text).toContain(
      "✅ Tests **186/186** · **+403** / **−16** · **3** files + 2 housekeeping",
    );
    expect(text).not.toContain("TypeScript");
    expect(text).not.toMatch(/\d+%/);
  });

  test("lists real changes biggest first, tests apart and housekeeping folded", () => {
    expect(text).toContain(
      "**Changes**\n`tools/server/evvect-deploy` +181 −2\n`tools/server/README.md` +12\n**Tests**\n`tools/server/evvect-deploy.test.ts` +199 −3",
    );
    expect(text).toContain(
      "-# +2 housekeeping files: `abbrev-check.baseline.json`, `name-check.baseline.json`",
    );
  });

  test("drops a one-commit list, which only repeats the headline", () => {
    expect(text).not.toContain("**Commits**");
    expect(text).not.toContain("remote-tracking");
  });

  test("is purple with PR and Compare buttons and no footer", () => {
    expect(accentOf(message)).toBe(ACCENTS.merged);
    expect(buttonsOf(message)).toEqual([
      ["Pull request #419", "https://github.com/evvectmedia/suite/pull/419"],
      ["Compare", "https://github.com/DaisyCatTs/DaisyTracker/compare/1111111...2222222"],
    ]);
    expect(text).not.toContain("DaisyTracker ·");
  });
});

describe("renderPush: who and what", () => {
  test("posts as the product area, with the main language logo as the thumbnail", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(
      renderPush(event, enrichmentOf(MERGE_FILES), defaultConfig(), {
        area: SUITE_CONFIG.areas[1],
        repoConfig: SUITE_CONFIG,
        sender: { avatar: "https://cdn.example/evvect.png", name: "Evvect tooling" },
      }),
    );
    expect(message.username).toBe("Evvect tooling");
    expect(message.avatar_url).toBe("https://cdn.example/evvect.png");
    expect(headerOf(message).accessory?.media.url).toBe(
      "https://raw.githubusercontent.com/DaisyCatTs/DaisyTracker/master/assets/languages/typescript.png",
    );
    expect(allText(message)).toContain("-# Evvect tooling · Feature");
  });

  test("without a config the webhook keeps its own name and avatar", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(renderPush(event, enrichmentOf(MERGE_FILES), defaultConfig()));
    expect(message.username).toBeUndefined();
    expect(message.avatar_url).toBeUndefined();
    expect(headerOf(message).accessory?.media.url).toBe(
      "https://raw.githubusercontent.com/DaisyCatTs/DaisyTracker/master/assets/languages/typescript.png",
    );
  });

  test("falls back to the author avatar when no language is detected", async () => {
    const event = await fixtureEvent("push.single.json");
    const files: ChangedFile[] = [
      { additions: 3, deletions: 1, path: "assets/blob.unknownext", status: "modified" },
    ];
    const message = only(renderPush(event, enrichmentOf(files), defaultConfig()));
    expect(headerOf(message).accessory?.media.url).toBe("https://github.com/DaisyCatTs.png");
  });

  test("username and avatar-url inputs win over the area", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(
      renderPush(
        event,
        enrichmentOf(MERGE_FILES),
        defaultConfig({ avatarUrl: "https://cdn.example/bot.png", username: "Bot" }),
        { repoConfig: EMPTY_CONFIG, sender: { avatar: "https://cdn.example/a.png", name: "Area" } },
      ),
    );
    expect(message.username).toBe("Bot");
    expect(message.avatar_url).toBe("https://cdn.example/bot.png");
  });

  test("hides a commit that only repeats the PR title", () => {
    const payload = mergePayload();
    const base = (payload.commits as Array<Record<string, unknown>>)[0]!;
    (payload.commits as Array<Record<string, unknown>>).splice(2, 0, {
      ...base,
      id: "d".repeat(40),
      message: "feat(deploy): station-tune sets one Broadcast station's buffer settings",
    });
    const message = only(
      renderPush(eventFromPayload(payload), enrichmentOf(MERGE_FILES), defaultConfig(), {
        pull: {
          number: 419,
          title: "feat(deploy): station-tune sets one Broadcast station's buffer settings",
        },
        repoConfig: EMPTY_CONFIG,
      }),
    );
    expect(allText(message)).not.toContain("**Commits**");
  });
});

describe("renderPush: direct pushes", () => {
  test("leads with the commit subject, blue, with a View commit button", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(renderPush(event, enrichmentOf(MERGE_FILES), defaultConfig()));
    const text = allText(message);
    expect(text).toContain("-# Feature\n### ✨ Modernize Discord notification");
    expect(text).toContain(
      "[DaisyCatTs](https://github.com/DaisyCatTs) · [DaisyTracker](https://github.com/DaisyCatTs/DaisyTracker) · `master` · <t:1781370000:R>",
    );
    expect(accentOf(message)).toBe(ACCENTS.push);
    expect(buttonsOf(message)).toEqual([
      ["View commit", "https://github.com/DaisyCatTs/DaisyTracker/commit/2222222"],
    ]);
  });

  test("counts extra commits in the title and lists them", () => {
    const payload = cloneSinglePayload();
    const commits = payload.commits as Array<Record<string, unknown>>;
    commits.unshift({ ...commits[0], id: "1".repeat(40), message: "fix: first thing" });
    const message = only(
      renderPush(eventFromPayload(payload), enrichmentOf(MERGE_FILES), defaultConfig()),
    );
    const text = allText(message);
    expect(text).toContain("### ✨ Modernize Discord notification (+1 more)");
    expect(text).toContain("**Commits**");
    expect(buttonsOf(message).map(([label]) => label)).toEqual(["Compare"]);
  });

  test("uses the area colour when the config sets one", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(
      renderPush(event, enrichmentOf(MERGE_FILES), defaultConfig(), {
        area: { color: 0x123456, name: "Playout", paths: ["**"] },
        repoConfig: EMPTY_CONFIG,
      }),
    );
    expect(accentOf(message)).toBe(0x123456);
  });

  test("escapes markdown and mass mentions in commit text", () => {
    const payload = cloneSinglePayload();
    const message = "fix: **bold** [phish](https://evil.example) @everyone";
    (payload.commits as Array<Record<string, unknown>>)[0]!.message = message;
    (payload.head_commit as Record<string, unknown>).message = message;
    const text = allText(
      only(renderPush(eventFromPayload(payload), enrichmentOf(MERGE_FILES), defaultConfig())),
    );
    expect(text).toContain("\\*\\*bold\\*\\* \\[phish\\](https://evil.example) @​everyone");
  });

  test("force pushes are amber, new tags green with a tag button", () => {
    const forced = only(
      renderPush(
        eventFromPayload({ ...cloneSinglePayload(), forced: true }),
        enrichmentOf(MERGE_FILES),
        defaultConfig(),
      ),
    );
    expect(accentOf(forced)).toBe(ACCENTS.forced);
    expect(allText(forced)).toContain("⚠️ Force-pushed `master`");

    const tag = only(
      renderPush(
        eventFromPayload({ ...cloneSinglePayload(), created: true, ref: "refs/tags/v2.2.0" }),
        enrichmentOf(MERGE_FILES),
        defaultConfig(),
      ),
    );
    expect(allText(tag)).toContain("🏷️ Tagged `v2.2.0`");
    expect(buttonsOf(tag)[0]).toEqual([
      "View tag",
      "https://github.com/DaisyCatTs/DaisyTracker/releases/tag/v2.2.0",
    ]);
  });

  test("explains missing file details instead of empty stats", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(
      renderPush(
        event,
        enrichmentOf([], {
          fileDetailsUnavailable: true,
          notes: ["Changed-file details need a token."],
        }),
        defaultConfig(),
      ),
    );
    expect(allText(message)).toContain("-# ⚠️ Changed-file details need a token.");
    expect(allText(message)).not.toContain("files**");
  });

  test("a lockfile-only push folds everything into housekeeping", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(
      renderPush(
        event,
        enrichmentOf([
          { additions: 4000, deletions: 3900, path: "Cargo.lock", status: "modified" },
          { additions: 300, deletions: 280, path: "bun.lock", status: "modified" },
          { additions: 2, deletions: 2, path: "Cargo.toml", status: "modified" },
        ]),
        defaultConfig(),
      ),
    );
    const text = allText(message);
    expect(text).toContain("**Changes**\n`Cargo.toml` +2 −2");
    expect(text).toContain("-# +2 housekeeping files: `Cargo.lock`, `bun.lock`");
  });
});

describe("renderPush: limits", () => {
  /** 50 long commits, 80 changed files and 80 test files: more than one card can hold. */
  function hugePush(maxMessages = 5) {
    const payload = cloneSinglePayload();
    const base = (payload.commits as Array<Record<string, unknown>>)[0]!;
    payload.commits = Array.from({ length: 50 }, (_, index) => ({
      ...base,
      id: String(index).padStart(40, "0"),
      message: `feat: ${"a very long commit subject ".repeat(5)} ${index}`,
    }));
    const files: ChangedFile[] = Array.from({ length: 160 }, (_, index) => ({
      additions: index,
      deletions: 1,
      path:
        index % 2
          ? `src/module_${index}/implementation_of_feature_${index}.rs`
          : `tests/feature_${index}_behaviour_test.rs`,
      status: "added",
    }));
    return renderPush(
      eventFromPayload(payload),
      enrichmentOf(files),
      defaultConfig({ maxCommits: 50, maxFilesPerSection: 50, maxMessages }),
    );
  }

  test("spills long bodies into follow-up cards within every Discord limit", () => {
    const messages = hugePush();
    expect(messages.length).toBeGreaterThan(1);
    for (const message of messages) {
      expect(() => validateMessage(message)).not.toThrow();
      expect(textLength(message.components)).toBeLessThanOrEqual(DISCORD_LIMITS.messageText);
      expect(countComponents(message.components)).toBeLessThanOrEqual(
        DISCORD_LIMITS.messageComponents,
      );
    }
    expect(allText(messages[1]!)).toStartWith("-# continued · ");
    expect(messages[1]!.files).toBeUndefined();
  });

  test("caps the number of messages and says so", () => {
    const messages = hugePush(1);
    expect(messages).toHaveLength(1);
    expect(allText(messages[0]!)).toContain("Stopped after 1 message;");
    expect(() => validateMessage(messages[0]!)).not.toThrow();
  });

  test("shortens long paths to phone width", () => {
    expect(shortPath("apps/audio/apps/audio-desktop/src/mix/mix.css")).toBe(
      "…/audio/apps/audio-desktop/src/mix/mix.css",
    );
    expect(shortPath("src/main.rs")).toBe("src/main.rs");
    expect(shortPath(`a/${"x".repeat(60)}.rs`).length).toBeLessThanOrEqual(44);
  });

  test("50 long commits still fit", () => {
    const payload = cloneSinglePayload();
    const base = (payload.commits as Array<Record<string, unknown>>)[0]!;
    payload.commits = Array.from({ length: 50 }, (_, index) => ({
      ...base,
      id: String(index).padStart(40, "0"),
      message: `feat: ${"a very long commit subject ".repeat(10)} ${index}`,
    }));
    const [message] = renderPush(
      eventFromPayload(payload),
      enrichmentOf(MERGE_FILES),
      defaultConfig({ maxCommits: 50 }),
    );
    expect(() => validateMessage(message!)).not.toThrow();
    expect(allText(message!)).toMatch(/-# and \d+ earlier commits/);
  });
});

describe("pullFromCommits", () => {
  test("recognises merge commits and one-commit squash merges", () => {
    expect(pullFromCommits(eventFromPayload(mergePayload()))?.number).toBe(419);

    const squash = cloneSinglePayload();
    (squash.commits as Array<Record<string, unknown>>)[0]!.message = "feat: faster segues (#88)";
    (squash.head_commit as Record<string, unknown>).message = "feat: faster segues (#88)";
    expect(pullFromCommits(eventFromPayload(squash))).toMatchObject({
      number: 88,
      title: "feat: faster segues",
    });
  });

  test("ignores (#12) references in multi-commit direct pushes", () => {
    const payload = cloneSinglePayload();
    const commits = payload.commits as Array<Record<string, unknown>>;
    commits[0]!.message = "fix: handles the case from (#12)";
    commits.unshift({ ...commits[0], id: "1".repeat(40), message: "chore: other" });
    (payload.head_commit as Record<string, unknown>).message = "fix: handles the case from (#12)";
    expect(pullFromCommits(eventFromPayload(payload))).toBeUndefined();
  });
});

describe("other push cards", () => {
  test("dependency summaries are violet", async () => {
    const event = await fixtureEvent("push.dependency.json");
    const message = only(renderDependencySummary(event, defaultConfig(), "actor renovate[bot]"));
    expect(() => validateMessage(message)).not.toThrow();
    expect(accentOf(message)).toBe(ACCENTS.dependency);
    expect(allText(message)).toContain("📦 Dependency update on");
  });

  test("deleted refs are red", () => {
    const payload = {
      ...cloneSinglePayload(),
      after: "0".repeat(40),
      commits: [],
      deleted: true,
      head_commit: null,
      ref: "refs/heads/feature/old",
    };
    const message = only(renderRefDeleted(eventFromPayload(payload), defaultConfig()));
    expect(() => validateMessage(message)).not.toThrow();
    expect(accentOf(message)).toBe(ACCENTS.deleted);
    expect(allText(message)).toContain("🗑️ Deleted branch `feature/old`");
  });

  test("respects a fixed colour, title, username and forum thread", async () => {
    const event = await fixtureEvent("push.single.json");
    const message = only(
      renderPush(
        event,
        enrichmentOf(MERGE_FILES),
        defaultConfig({
          color: 0x123456,
          threadName: "Pushes",
          title: "Suite push",
          username: "Bot",
        }),
      ),
    );
    expect(accentOf(message)).toBe(0x123456);
    expect(allText(message)).toContain("### Suite push");
    expect(message.username).toBe("Bot");
    expect(message.thread_name).toBe("Pushes");
  });
});

function headerOf(message: DiscordWebhookMessage): {
  accessory?: { media: { url: string } };
  type: number;
} {
  const card = message.components[0] as unknown as { components: unknown[] };
  return card.components[0] as { accessory?: { media: { url: string } }; type: number };
}

describe("housekeeping regressions (#431)", () => {
  /** #431 exactly: the DaisyTracker config and workflow, which are the change. */
  const PR_431: ChangedFile[] = [
    { additions: 76, deletions: 0, path: ".github/daisytracker.yml", status: "added" },
    { additions: 22, deletions: 5, path: ".github/workflows/daisytracker.yml", status: "modified" },
  ];

  test("config and workflow files are real changes, never housekeeping", async () => {
    const event = await fixtureEvent("push.single.json");
    const text = allText(only(renderPush(event, enrichmentOf(PR_431), defaultConfig())));
    expect(text).toContain("**+98** / **−5** · **2** files");
    expect(text).not.toContain("housekeeping");
    expect(text).toContain("`.github/daisytracker.yml` +76 · new");
    expect(text).toContain("`.github/workflows/daisytracker.yml` +22 −5");
  });

  test("a lockfile-only push lists the lockfiles as its changes", async () => {
    const event = await fixtureEvent("push.single.json");
    const text = allText(
      only(
        renderPush(
          event,
          enrichmentOf([
            { additions: 40, deletions: 38, path: "Cargo.lock", status: "modified" },
            { additions: 9, deletions: 9, path: "apps/playout/Cargo.lock", status: "modified" },
          ]),
          defaultConfig(),
        ),
      ),
    );
    expect(text).toContain("**2** files");
    expect(text).toContain("**Changes**\n`Cargo.lock` +40 −38\n`apps/playout/Cargo.lock` +9 −9");
    expect(text).not.toContain("housekeeping");
  });

  test("different housekeeping paths with one name stay apart", () => {
    expect(uniqueSuffixes(["Cargo.lock", "apps/playout/Cargo.lock", "web/bun.lock"])).toEqual([
      "Cargo.lock",
      "playout/Cargo.lock",
      "bun.lock",
    ]);
    expect(uniqueSuffixes(["a/x/Cargo.lock", "b/x/Cargo.lock"])).toEqual([
      "a/x/Cargo.lock",
      "b/x/Cargo.lock",
    ]);
  });
});
