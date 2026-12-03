# DaisyTracker

A **GitHub Action** that posts polished push summaries to Discord as **Components V2** cards —
one webhook secret, one Action step, no Renovate/Dependabot spam. **TypeScript** on **Bun**,
linted/formatted with **Biome**, bundled with esbuild to `dist/index.js` (committed — it's what
the Action runs on `node24`).

## Build & test
- Install: `bun install`.
- Everything CI runs: `bun run check` (language data, format, lint, `tsc`, tests with coverage, build).
- Build the bundle: `bun run build` — **must be re-run and `dist/` committed** whenever `src/`
  changes, or the Action ships stale code. CI fails if `dist/index.js` differs.
- Preview a card: `bun run preview tests/fixtures/push.single.json` (add `--send` with
  `DISCORD_WEBHOOK_URL` set to post it).

## Layout
- `src/action.ts` entry flow · `src/render.ts` push → V2 cards · `src/components.ts` V2 builders,
  limits and validation · `src/discord.ts` delivery (rate limits, retries, forum threads) ·
  `src/github-api.ts` compare/commit enrichment and shebang sniffing · `src/languages.ts` detection.
- `src/language-data.ts` is **generated** from `vendor/github-linguist/*.yml` by
  `scripts/update-language-data.ts` (`bun run languages:generate`); never edit it by hand.

## Gotchas
- The `v2` tag floats to the latest v2.x release; consumers such as `evvectmedia/suite` pin `@v2`.
  Keep inputs backwards compatible within v2.
- Webhook posts need `with_components=true` or Discord silently drops the components.
- Discord counts 4000 text characters and 40 components per message, nested ones included.
- Never log or commit the Discord webhook URL; it comes from a repo secret at runtime.
- Dependencies: latest stable versions that are at least 7 days old (Renovate enforces this).
