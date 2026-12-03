/**
 * One visual system for every event: a Components V2 container with
 *
 *   [eyebrow label]                                   [author's avatar]
 *   ### emoji Title in plain words
 *   summary (what this means, from the PR or release body)
 *   -# who · where · when
 *   ─────────────
 *   facts line (tests, lines, files, languages)
 *   body blocks (commits, files)
 *   [buttons]
 *
 * Long bodies continue in follow-up cards rather than being cut.
 */
import type { APIButtonComponentWithURL, APIContainerComponent } from "discord-api-types/v10";
import {
  actionRow,
  type ContainerChild,
  container,
  DISCORD_LIMITS,
  type DiscordWebhookMessage,
  IS_COMPONENTS_V2,
  isHttpUrl,
  linkButton,
  section,
  separator,
  text,
  textLength,
  thumbnail,
} from "./components";
import type { CardIcon } from "./repo-config";
import { plural, truncate } from "./text";
import type { ActionConfig } from "./types";

/** Colour by meaning, shared by every card. */
export const ACCENTS = {
  /** Approved review: teal, apart from the green of a new pull request. */
  approved: 0x14b8a6,
  /** Closed without merging, deleted refs: vivid orange, apart from the red of a failure. */
  closed: 0xf0883e,
  deleted: 0xf0883e,
  dependency: 0x8b5cf6,
  draft: 0x6e7bf2,
  failed: 0xef4444,
  forced: 0xf59e0b,
  issue: 0xe3b341,
  merged: 0x8957e5,
  opened: 0x2ea043,
  push: 0x2f81f7,
  release: 0x22c55e,
  review: 0xf59e0b,
} as const;

export interface CardSender {
  /** A public https URL; Discord fetches message avatars itself. */
  avatar?: string;
  name: string;
}

export interface CardButton {
  label: string;
  url: string | undefined;
}

export interface CardSpec {
  accent: number;
  /** Plain-words body lines; split across cards when long. Each block is one text display. */
  blocks: string[];
  buttons: CardButton[];
  /** Small line above the title: "Evvect Broadcast · Feature · deploy". */
  eyebrow?: string;
  /** One line of key numbers under the header. */
  facts?: string;
  icon?: CardIcon;
  /** "-# who · where · when" under the title. */
  meta: string;
  /** Post as this name and avatar (the product area), unless username or avatar-url are set. */
  sender?: CardSender;
  summary?: string;
  /** Markdown title without the leading ###. */
  title: string;
}

const SUMMARY_LIMIT = 400;
const CONTINUATION_LIMIT = 3600;
const SAFETY_MARGIN = 120;

export function renderCard(spec: CardSpec, config: ActionConfig): DiscordWebhookMessage[] {
  const accent = config.color ?? spec.accent;
  const headTexts = [
    text(
      `${spec.eyebrow ? `-# ${spec.eyebrow}\n` : ""}### ${truncate(config.title || spec.title, 220)}`,
    ),
    ...(spec.summary ? [text(truncate(spec.summary, SUMMARY_LIMIT))] : []),
    text(`-# ${spec.meta}`),
  ];
  const header: ContainerChild[] = spec.icon
    ? [section(headTexts, thumbnail(spec.icon.url, spec.icon.description))]
    : headTexts;

  const buttons = spec.buttons
    .filter((button): button is { label: string; url: string } => isHttpUrl(button.url))
    .filter((button) => button.url.length <= DISCORD_LIMITS.url)
    .slice(0, DISCORD_LIMITS.buttonsPerRow)
    .map((button) => linkButton(button.label, button.url));

  const head: ContainerChild[] = [
    ...header,
    ...(spec.facts || spec.blocks.length ? [separator()] : []),
    ...(spec.facts ? [text(spec.facts)] : []),
  ];
  const tail: ContainerChild[] = buttons.length
    ? [separator({ divider: false }), actionRow(buttons as APIButtonComponentWithURL[])]
    : [];

  // Fit as many body blocks into the first card as the 4000-character budget allows.
  let budget = DISCORD_LIMITS.messageText - textLength(head) - SAFETY_MARGIN;
  const firstBlocks: string[] = [];
  const overflow: string[] = [];
  for (const block of spec.blocks) {
    if (overflow.length === 0 && block.length <= budget) {
      firstBlocks.push(block);
      budget -= block.length;
    } else {
      overflow.push(...block.split("\n"));
    }
  }

  const first = container(
    [
      ...head,
      // A small gap between blocks, but never right after the divider that opens the body.
      ...firstBlocks.flatMap((block, index) =>
        index === 0 && !spec.facts ? [text(block)] : [separator({ divider: false }), text(block)],
      ),
      ...tail,
    ],
    accent,
  );
  const continuation = chunkLines(overflow, CONTINUATION_LIMIT).map((chunk) =>
    container(
      [text(`-# continued · ${truncate(stripMarkdown(spec.title), 80)}`), text(chunk)],
      accent,
    ),
  );

  const messages = [first, ...continuation].map((card, index) =>
    message(card, config, index === 0 ? spec.icon : undefined, index === 0, spec.sender),
  );
  return capMessages(messages, config.maxMessages);
}

export function chunkLines(lines: string[], limit: number): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const raw of lines) {
    const line = truncate(raw, limit);
    const next = current ? `${current}\n${line}` : line;
    if (next.length <= limit) {
      current = next;
    } else {
      chunks.push(current);
      current = line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function message(
  card: APIContainerComponent,
  config: ActionConfig,
  icon: CardIcon | undefined,
  first: boolean,
  sender: CardSender | undefined,
): DiscordWebhookMessage {
  return {
    allowed_mentions: config.suppressMentions ? { parse: [] } : undefined,
    avatar_url: isHttpUrl(config.avatarUrl)
      ? config.avatarUrl
      : isHttpUrl(sender?.avatar)
        ? sender.avatar
        : undefined,
    components: [card],
    ...(icon?.file ? { files: [icon.file] } : {}),
    flags: IS_COMPONENTS_V2,
    // Only the first message may create a forum thread; the rest are sent into it.
    thread_name:
      first && config.threadName
        ? truncate(config.threadName, DISCORD_LIMITS.threadName)
        : undefined,
    username:
      config.username || sender?.name
        ? truncate(config.username || sender?.name || "", DISCORD_LIMITS.username)
        : undefined,
  };
}

function capMessages(messages: DiscordWebhookMessage[], max: number): DiscordWebhookMessage[] {
  if (messages.length <= max) return messages;
  const kept = messages.slice(0, max);
  const card = kept.at(-1)?.components[0] as APIContainerComponent | undefined;
  card?.components.push(text(`-# Stopped after ${plural(max, "message")}; the rest is on GitHub.`));
  return kept;
}

function stripMarkdown(value: string): string {
  return value.replace(/[*_`~#]/g, "");
}
