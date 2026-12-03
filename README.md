# DaisyTracker

DaisyTracker is a GitHub Action that sends polished Discord Components V2 cards for pushes,
merges, pull requests, reviews, releases, failed runs and issues.
It is built for the normal workflow: add one Discord webhook secret, add one Action
step, and get useful commit updates without Renovate or Dependabot spam.

## Quick Start

Create a repository secret named `DISCORD_WEBHOOK_URL`, then add this workflow.
This uses `@master`, so every run uses the latest pushed DaisyTracker build:

```yaml
name: DaisyTracker

on:
  push:
    branches:
      - main
      - master

jobs:
  notify:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - name: Push via DaisyTracker
        uses: DaisyCatTs/DaisyTracker@master
        with:
          discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
```

That is the recommended setup. No bot token, hosted server, dashboard, database, or
extra Discord application is required. Keep `contents: read`; DaisyTracker uses the
default `${{ github.token }}` to enrich file, language, rename, and line-change details
for private repositories. Discord uses the webhook's configured name and avatar unless
you set the optional `username` or `avatar-url` inputs.

## Install Channel

Use `@master` when you want DaisyTracker to stay updated automatically:

```yaml
- name: Push via DaisyTracker
  uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
```

Use `@v2` when you want the latest stable v2 tag instead:

```yaml
- name: Push via DaisyTracker
  uses: DaisyCatTs/DaisyTracker@v2
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
```

The older env-style setup also still works:

```yaml
- name: Push via DaisyTracker
  uses: DaisyCatTs/DaisyTracker@master
  env:
    DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

The `with:` form is preferred for new workflows because it makes the Discord webhook
input explicit. You do not need to create a GitHub token secret; GitHub provides
`GITHUB_TOKEN` automatically for each workflow run.

## Webhook Name And Avatar

DaisyTracker does not override the Discord webhook name by default. Name each webhook
in Discord however you want, such as `Sculk Gens`, `Website Deploys`, or `Backend
Pushes`, and DaisyTracker will use that configured name.

Only set these inputs when you intentionally want a workflow-level override:

```yaml
- name: Push via DaisyTracker
  uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    username: Sculk Gens
    avatar-url: https://example.com/sculk-gens.png
```

## Private Repositories

Private repositories work with the quick start. DaisyTracker's `github-token` input
defaults to GitHub's automatic `${{ github.token }}`, so the Action can call GitHub's
compare and commit APIs to fill in changed files, line stats, renamed files, and
language detection.

Keep this permission in the job:

```yaml
permissions:
  contents: read
```

You do not need to create `GITHUB_TOKEN` in repository secrets. GitHub creates it for
each workflow run. Use a custom PAT or GitHub App token only when your organization has
special access rules or you need to read a different repository:

```yaml
- name: Push via DaisyTracker
  uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    github-token: ${{ secrets.MY_GITHUB_TOKEN }}
```

If GitHub API access is blocked, DaisyTracker still sends the push summary. It marks
file and language details as `Unavailable` instead of showing misleading zero counts.

## What It Sends

DaisyTracker posts one Discord **Components V2** card per event (no legacy embeds). Every
card has the same shape, so a channel reads like a product feed:

- a small label (`Evvect Playout · Feature · deploy`), then the title in plain words:
  `🔀 Merged #419 · Station-tune sets one Broadcast station's buffer settings`
- what it means: the first paragraph of the pull request (or commit body), trimmed to
  whole sentences
- who, where and a live relative time, with the logo of the main language as the thumbnail (the
  author's avatar when no language is detected); with a
  [repository config](#repository-config) the card is posted as the product (sender name and icon)
- one facts line: `✅ 186 tests passed · +403 / −16 · 5 files · TypeScript, Shell`
- real changes biggest first, tests listed apart, and lockfiles, generated files and your
  own housekeeping globs folded into one line: `+2 housekeeping files: name-check.baseline.json …`
- link buttons that each go somewhere different: pull request, compare, commit, run logs

| Event | Title | Colour |
| --- | --- | --- |
| Push | `✨ Commit subject (+2 more)`, emoji by commit type | blue |
| Merge (merge or squash commit) | `🔀 Merged #12 · PR title` | purple |
| Force push / new tag / new branch | `⚠️ Force-pushed main` / `🏷️ Tagged v1.0` / `🌱 New branch` | amber / green / blue |
| Branch or tag deleted | `🗑️ Deleted branch x` | orange |
| Pull request opened, draft, ready, closed | `🆕 Opened #12 · …`, `📝 Draft`, `👀 Ready for review`, `✖️ Closed` | green / indigo / green / orange |
| Review | `✅ Approved #12 · …`, `✋ Changes requested on #12 · …` | teal / amber |
| Release published | `🚀 Release name`, with the top highlights | green or your brand colour |
| Workflow run failed | `❌ Workflow failed`, with the commit it ran on | red |
| Issue opened, reopened, closed | `📌 New issue #5 · …`, `✔️ Closed issue`, `✖️ Closed as not planned` | gold / purple / orange |
| Dependency bot (compact mode) | `📦 Dependency update on branch` | violet |

Noise stays out: comment-only reviews, PR pushes (`synchronize`), labels, successful or
cancelled runs and merged-PR events (the push to the base branch already reports them)
are skipped. Commit text is markdown-escaped and `@everyone`/`@here` are defused.

Every Discord limit is enforced before anything is sent: 4000 text characters and 40
components per message, 1-5 buttons per row, valid link URLs. Long lists continue in
follow-up cards (up to `max-messages`) instead of being cut off.

## Repository Config

An optional `.github/daisytracker.yml` (path set by `config-file`) is read from the
repository at the reported commit, so private repositories need no extra secret. It lets
each card be **posted as the product it is about**: the message's sender name and avatar
become the product area, while the card's thumbnail stays the main language's logo (the author's
avatar when no language is detected).

```yaml
default:                      # who posts cards that touch no listed area
  name: Evvect Media
  icon: https://example.com/evvect.png
  color: "#4aa8ff"            # optional accent for pushes and merges
areas:                        # the area with most changed lines posts the card
  - name: Evvect Playout
    paths: ["apps/playout/**"]
    icon: https://example.com/playout.png   # public https URL: Discord fetches avatars itself
    color: "#1894f2"
housekeeping: ["**/*.baseline.json"]          # folded into "+N housekeeping files"
tests: ["e2e/**"]                             # extra test paths
```

An area must own at least a quarter of the changed lines, otherwise `default` posts the
card; a change that also touches other areas reads `Evvect Playout +2 more`. The
`username` and `avatar-url` inputs still win when set. Discord silently drops avatars it cannot fetch and does not fetch from `raw.githubusercontent.com`, so DaisyTracker serves raw GitHub icon URLs through jsDelivr (`cdn.jsdelivr.net/gh/<owner>/<repo>@<ref>/<path>`). A missing file is fine; a broken
one is reported as a warning and ignored.

## Events

The workflow's `on:` block decides what arrives. A setup that keeps runs low:

```yaml
on:
  push:
    branches: [main]
  pull_request:
    types: [opened, ready_for_review, closed]
  pull_request_review:
    types: [submitted]
  release:
    types: [published]
  issues:
    types: [opened, closed]
  workflow_run:
    workflows: [CI]
    types: [completed]

permissions:
  contents: read
  pull-requests: read
```

`pull-requests: read` lets the PR cards list files and the merge card read the PR's
title and body.

## Delivery

- Webhooks are called with `wait=true&with_components=true`, so a plain channel webhook
  can send Components V2 and DaisyTracker logs the id of every message Discord accepted.
- Rate limits are honoured: a 429 waits exactly `retry_after`, and an empty bucket
  (`X-RateLimit-Remaining: 0`) is waited out before the next message instead of
  triggering a 429 at all.
- 5xx responses and network errors are retried with backoff and jitter; 4xx validation
  errors are never retried. Errors never contain the webhook token or the GitHub token.
- When `thread-name` creates a forum thread, follow-up cards go into that same thread
  instead of each opening a new one.
- GitHub API calls retry 5xx responses and short rate-limit waits, and fall back from
  the compare API to per-commit details to the webhook payload, noting what was skipped.

## Example Output

`bun run preview` prints exactly what the Action sends, and `--send` posts it to a test
webhook. Pass `--event pull_request` (or another event) for other fixtures and `--root <checkout>`
to use a local repository config and icons.

## Language Detection

Detection is built from the vendored [GitHub Linguist](https://github.com/github-linguist/linguist)
data (v9.7.0, MIT) and follows the same rules as GitHub's language bar:

- **File names first** (`Dockerfile`, `Makefile`, `CMakeLists.txt`, `Cargo.lock`, ...),
  then the **longest extension** (`.d.ts`, `.gradle.kts`), then the **shebang** of
  extensionless scripts (`#!/usr/bin/env bash`, `node`, `deno`, `pwsh`, `python3.12`).
  DaisyTracker reads only the first 256 bytes of at most 5 such files.
- **Ambiguous extensions are resolved, not guessed:** `.rs` is Rust (not RenderScript or
  XML), `.sql` is SQL, and a `.h` file is C++ next to `.cpp` files and C next to `.c`
  files.
- **Weighted by changed lines**, not file count, whenever GitHub reports line stats.
- **Noise is excluded:** vendored code (`node_modules/`, `dist/`, Linguist's vendor list),
  generated files (lockfiles, `*.min.js`, source maps, `*.pb.go`, snapshots, `target/`),
  documentation (`docs/`, `README`, `CHANGELOG`) and data or prose formats (JSON, YAML,
  Markdown) only count when nothing else changed.
- TSX and JSX count as TypeScript and JavaScript, like GitHub does.

The detected languages appear as one small item on the facts line (`TypeScript, Shell`);
card colours follow the meaning of the event, not the language.

Regenerate the data after updating `vendor/github-linguist`:

```bash
bun run languages:generate
```

## Dependency Update Noise

Dependency automation can be noisy because Renovate and Dependabot push branches just
like humans do. DaisyTracker skips these updates by default.

Default ignored actors:

```text
dependabot[bot],renovate[bot],github-actions[bot]
```

Default ignored branches:

```text
renovate/**,dependabot/**
```

To send one small summary instead of silence:

```yaml
- uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    dependency-updates: compact
```

To send dependency updates like any other push:

```yaml
- uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    dependency-updates: full
```

You can also skip at the workflow level:

```yaml
if: github.actor != 'dependabot[bot]' && github.actor != 'renovate[bot]'
```

## Inputs

| Input | Default | Description |
| --- | --- | --- |
| `discord-webhook-url` | `DISCORD_WEBHOOK_URL` env | Discord webhook URL. Recommended value is `${{ secrets.DISCORD_WEBHOOK_URL }}`. |
| `github-token` | `${{ github.token }}` | Token for private repository file, language, rename, and line-change enrichment. |
| `title` | event-specific title | Custom card heading. |
| `color` | `auto` | Card accent colour as `auto`, `#rrggbb`, `0xrrggbb`, or decimal. `auto` colours by meaning: the dominant language, amber for force pushes, red for deletions. |
| `username` | webhook default | Discord webhook username override. Omit to use the webhook's configured Discord name. |
| `avatar-url` | webhook default | Discord webhook avatar URL override. Omit to use the webhook's configured Discord avatar. |
| `thread-id` | empty | Existing Discord thread ID to send into. |
| `thread-name` | empty | Thread name to create when the webhook belongs to a forum or media channel. |
| `fail-on-error` | `true` | Whether Discord or GitHub API errors fail the workflow. Set to `false` to warn only. |
| `suppress-mentions` | `true` | Sends `allowed_mentions: { parse: [] }` so commit text cannot ping users, roles, everyone, or here. |
| `dependency-updates` | `silent` | `silent`, `compact`, or `full`. |
| `ignored-actors` | `dependabot[bot],renovate[bot],github-actions[bot]` | Comma-separated bot actors to suppress. |
| `ignored-branches` | `renovate/**,dependabot/**` | Comma-separated branch globs to suppress. |
| `max-commits` | `10` | Maximum recent commits shown. |
| `max-files-per-section` | `10` | Maximum files shown in each added, modified, renamed, and removed section. |
| `max-messages` | `5` | Maximum Discord webhook messages sent for one push before truncating output. |
| `send-on-events` | all supported | Comma-separated events to report: `push`, `pull_request`, `pull_request_review`, `release`, `workflow_run`, `issues`. The workflow `on:` block decides which events arrive. |
| `config-file` | `.github/daisytracker.yml` | Repository config with areas (icon and name per path), housekeeping and test globs. See [Repository config](#repository-config). |

## GitHub Token

The quick start already uses GitHub's default `${{ github.token }}` through the action
metadata, so private repositories work without adding another secret. Keep:

```yaml
permissions:
  contents: read
```

For public repositories, DaisyTracker can also fall back to GitHub's public commit and
compare APIs if the push payload does not include changed-file details.

Override `github-token` only when you want to use a PAT or a GitHub App token:

```yaml
- uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    github-token: ${{ secrets.MY_GITHUB_TOKEN }}
```

## Discord Threads

Send into an existing thread:

```yaml
- uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    thread-id: "123456789012345678"
```

Create a thread in a forum or media channel webhook:

```yaml
- uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    thread-name: "deploys"
```

## Failure Policy

By default, webhook delivery errors fail the workflow after retries. For repositories
where Discord notification delivery should never block CI, set:

```yaml
- uses: DaisyCatTs/DaisyTracker@master
  with:
    discord-webhook-url: ${{ secrets.DISCORD_WEBHOOK_URL }}
    fail-on-error: false
```

Configuration and internal payload errors always fail, even when `fail-on-error` is
`false`. That includes a missing or invalid webhook URL, unreadable GitHub event JSON,
and rendered payloads that fail Discord limit validation.

## Local Development

This repo uses TypeScript and Bun.

```bash
bun install
bun run languages:check
bun run check
bun run build
```

Preview a payload from a fixture, or post it to a test webhook:

```bash
bun run preview tests/fixtures/push.single.json
```

The source is split by responsibility under `src/`. The generated Action bundle is
`dist/index.js` and is committed so users do not need to install dependencies when the
Action runs.

`node_modules` is intentionally not committed. The only runtime file required by the
GitHub Action is the generated `dist/index.js` bundle.

## Troubleshooting

`Missing Discord webhook URL`

Set the `discord-webhook-url` input or the `DISCORD_WEBHOOK_URL` environment variable.

`Discord rejected the message with 400`

The webhook URL is valid, but Discord rejected the payload. DaisyTracker validates every
Components V2 limit before sending, so please open an issue with the push that caused it.
The error includes Discord's explanation (never the webhook token).

`Discord rejected the message with 429`

Discord rate-limited the webhook. DaisyTracker retries 429 responses automatically, but
very busy repositories may still need fewer notification triggers.

Unsupported events

DaisyTracker currently sends push events. Unsupported events are skipped successfully
instead of failing the workflow.

## Migrating From Older Forks

Older examples may use `snowypy/Gitracker@master` or `snowyjs/Gitracker@master` and
pass values through `env`. For this fork, use `DaisyCatTs/DaisyTracker@master` if you
want automatic updates, or `DaisyCatTs/DaisyTracker@v2` if you want the stable v2 tag.
Prefer the `discord-webhook-url` input shown above for new workflows. The old
`DISCORD_WEBHOOK_URL` and `GITHUB_TOKEN` environment fallbacks still work for
compatibility.

## License

DaisyTracker is licensed under `GPL-3.0-only`. The SPDX value in `package.json` matches
the full license text in `LICENSE`.
