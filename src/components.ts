/**
 * Discord Components V2 building blocks for webhook messages.
 *
 * Only the types come from discord-api-types, so the action bundle stays small. The numeric
 * values below are Discord's documented component and style ids.
 */
import type {
  APIActionRowComponent,
  APIButtonComponentWithURL,
  APIComponentInContainer,
  APIComponentInMessageActionRow,
  APIContainerComponent,
  APIMessageTopLevelComponent,
  APISectionComponent,
  APISeparatorComponent,
  APITextDisplayComponent,
  APIThumbnailComponent,
  ButtonStyle,
  ComponentType,
  SeparatorSpacingSize,
} from "discord-api-types/v10";
import { DaisyTrackerError } from "./errors";

/** MessageFlags.IsComponentsV2 (1 << 15). */
export const IS_COMPONENTS_V2 = 1 << 15;

export const DISCORD_LIMITS = {
  /** Characters across every Text Display in one message. */
  messageText: 4000,
  /** Components in one message, nested ones included. */
  messageComponents: 40,
  buttonLabel: 80,
  buttonsPerRow: 5,
  textsPerSection: 3,
  url: 512,
  username: 80,
  threadName: 100,
} as const;

export interface MessageFile {
  contentType: string;
  data: Uint8Array;
  /** Referenced from components as `attachment://<name>`. */
  name: string;
}

export interface DiscordWebhookMessage {
  allowed_mentions?: { parse: Array<"everyone" | "roles" | "users"> };
  avatar_url?: string;
  components: APIMessageTopLevelComponent[];
  /** Uploaded with the message; never part of the JSON payload. */
  files?: MessageFile[];
  flags: number;
  thread_name?: string;
  username?: string;
}

export type ContainerChild = APIComponentInContainer;

export function text(content: string): APITextDisplayComponent {
  return { content, type: 10 as ComponentType.TextDisplay };
}

export function separator(
  options: { divider?: boolean; spacing?: "large" | "small" } = {},
): APISeparatorComponent {
  return {
    divider: options.divider ?? true,
    spacing: (options.spacing === "large" ? 2 : 1) as SeparatorSpacingSize,
    type: 14 as ComponentType.Separator,
  };
}

export function thumbnail(url: string, description?: string): APIThumbnailComponent {
  return {
    ...(description ? { description: description.slice(0, 1024) } : {}),
    media: { url },
    type: 11 as ComponentType.Thumbnail,
  };
}

export function section(
  texts: APITextDisplayComponent[],
  accessory: APIThumbnailComponent | APIButtonComponentWithURL,
): APISectionComponent {
  return { accessory, components: texts, type: 9 as ComponentType.Section };
}

export function linkButton(label: string, url: string): APIButtonComponentWithURL {
  return {
    label: truncate(label, DISCORD_LIMITS.buttonLabel),
    style: 5 as ButtonStyle.Link,
    type: 2 as ComponentType.Button,
    url,
  };
}

export function actionRow(
  buttons: APIButtonComponentWithURL[],
): APIActionRowComponent<APIComponentInMessageActionRow> {
  return { components: buttons, type: 1 as ComponentType.ActionRow };
}

export function container(
  components: ContainerChild[],
  accentColor?: number,
): APIContainerComponent {
  return {
    ...(accentColor === undefined ? {} : { accent_color: accentColor }),
    components,
    type: 17 as ComponentType.Container,
  };
}

/** Counts every component, nested children and section accessories included. */
export function countComponents(components: readonly object[]): number {
  let count = 0;
  for (const component of components) {
    count += 1;
    const nested = (component as { components?: object[] }).components;
    if (Array.isArray(nested)) {
      count += countComponents(nested);
    }
    if ((component as { accessory?: object }).accessory) {
      count += 1;
    }
  }
  return count;
}

/** Sums the characters Discord counts towards the 4000 text limit. */
export function textLength(components: readonly object[]): number {
  let length = 0;
  for (const component of components) {
    const typed = component as { components?: object[]; content?: string; type?: number };
    if (typed.type === 10 && typeof typed.content === "string") {
      length += typed.content.length;
    }
    if (Array.isArray(typed.components)) {
      length += textLength(typed.components);
    }
  }
  return length;
}

/** Throws before sending anything Discord would reject with a 400. */
export function validateMessage(message: DiscordWebhookMessage): void {
  const fail = (reason: string): never => {
    throw new DaisyTrackerError(`Refusing to send an invalid Discord message: ${reason}`, {
      kind: "internal",
    });
  };

  if ((message.flags & IS_COMPONENTS_V2) === 0) fail("the Components V2 flag is missing.");
  if (message.components.length === 0) fail("it has no components.");
  if (message.username && message.username.length > DISCORD_LIMITS.username) {
    fail(`the username is longer than ${DISCORD_LIMITS.username} characters.`);
  }

  const components = countComponents(message.components);
  if (components > DISCORD_LIMITS.messageComponents) {
    fail(`${components} components (limit ${DISCORD_LIMITS.messageComponents}).`);
  }
  const length = textLength(message.components);
  if (length > DISCORD_LIMITS.messageText) {
    fail(`${length} text characters (limit ${DISCORD_LIMITS.messageText}).`);
  }

  const visit = (component: object) => {
    const typed = component as {
      accessory?: object;
      components?: object[];
      content?: string;
      label?: string;
      type?: number;
      url?: string;
    };
    if (typed.type === 10 && !typed.content?.trim()) fail("a text display is empty.");
    if (typed.type === 17 && !typed.components?.length) fail("a container is empty.");
    if (typed.type === 9) {
      const count = typed.components?.length ?? 0;
      if (count < 1 || count > DISCORD_LIMITS.textsPerSection) fail("a section needs 1-3 texts.");
      if (!typed.accessory) fail("a section has no accessory.");
    }
    if (typed.type === 1) {
      const count = typed.components?.length ?? 0;
      if (count < 1 || count > DISCORD_LIMITS.buttonsPerRow)
        fail("an action row needs 1-5 buttons.");
    }
    if (typed.type === 2) {
      if (!typed.label || typed.label.length > DISCORD_LIMITS.buttonLabel)
        fail("bad button label.");
      if (!typed.url || !isHttpUrl(typed.url) || typed.url.length > DISCORD_LIMITS.url) {
        fail("a link button needs an http(s) URL under 512 characters.");
      }
    }
    for (const child of typed.components ?? []) visit(child);
    if (typed.accessory) visit(typed.accessory);
  };
  for (const component of message.components) visit(component);
}

export function isHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function truncate(value: string, limit: number): string {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, Math.max(0, limit - 1)).trimEnd()}…`;
}
