import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "../src/action";
import dependencyPayload from "./fixtures/push.dependency.json";
import singlePayload from "./fixtures/push.single.json";

const originalExitCode = process.exitCode;

beforeEach(() => {
  resetExitCode();
});

afterEach(() => {
  resetExitCode();
});

describe("Action runtime", () => {
  test("minimal setup sends with only DISCORD_WEBHOOK_URL", async () => {
    const eventPath = await writeTempEvent("single", singlePayload);
    const calls: RequestInit[] = [];
    const fetchMock = async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push(init || {});
      return new Response("", { status: 204 });
    };

    await run(
      {
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/token",
        GITHUB_ACTOR: "DaisyCatTs",
        GITHUB_EVENT_NAME: "push",
        GITHUB_EVENT_PATH: eventPath,
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(calls).toHaveLength(1);
    const body = JSON.parse(String(calls[0]?.body));
    expect(body.flags).toBe(32768);
    expect(JSON.stringify(body.components)).toContain("Modernize Discord notification");
    expect(body.embeds).toBeUndefined();
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(process.exitCode).not.toBe(1);
  });

  test("dependency bot pushes are silent by default", async () => {
    const eventPath = await writeTempEvent("dependency", dependencyPayload);
    const calls: RequestInit[] = [];
    const fetchMock = async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push(init || {});
      return new Response("", { status: 204 });
    };

    await run(
      {
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/token",
        GITHUB_ACTOR: "renovate[bot]",
        GITHUB_EVENT_NAME: "push",
        GITHUB_EVENT_PATH: eventPath,
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(calls).toHaveLength(0);
    expect(process.exitCode).not.toBe(1);
  });

  test("dependency compact mode sends one summary", async () => {
    const eventPath = await writeTempEvent("dependency-compact", dependencyPayload);
    const calls: RequestInit[] = [];
    const fetchMock = async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push(init || {});
      return new Response("", { status: 204 });
    };

    await run(
      {
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/token",
        GITHUB_ACTOR: "renovate[bot]",
        GITHUB_EVENT_NAME: "push",
        GITHUB_EVENT_PATH: eventPath,
        INPUT_DEPENDENCY_UPDATES: "compact",
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(calls).toHaveLength(1);
    expect(String(calls[0]?.body)).toContain("📦 Dependency update on");
  });

  test("dependency full mode sends normal push summaries", async () => {
    const eventPath = await writeTempEvent("dependency-full", dependencyPayload);
    const calls: RequestInit[] = [];
    const fetchMock = async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push(init || {});
      return new Response("", { status: 204 });
    };

    await run(
      {
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/token",
        GITHUB_ACTOR: "renovate[bot]",
        GITHUB_EVENT_NAME: "push",
        GITHUB_EVENT_PATH: eventPath,
        INPUT_DEPENDENCY_UPDATES: "full",
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(calls).toHaveLength(1);
    expect(String(calls[0]?.body)).toContain("Update dependency typescript to v6");
  });

  test("unsupported events exit successfully", async () => {
    const calls: RequestInit[] = [];
    const fetchMock = async (_url: string | URL | Request, init?: RequestInit) => {
      calls.push(init || {});
      return new Response("", { status: 204 });
    };

    await run(
      {
        GITHUB_EVENT_NAME: "star",
        INPUT_SEND_ON_EVENTS: "star",
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(calls).toHaveLength(0);
    expect(process.exitCode).not.toBe(1);
  });

  test("missing webhook URL fails by default", async () => {
    const eventPath = await writeTempEvent("single-missing-webhook", singlePayload);

    await run({
      GITHUB_ACTOR: "DaisyCatTs",
      GITHUB_EVENT_NAME: "push",
      GITHUB_EVENT_PATH: eventPath,
    });

    expect(process.exitCode).toBe(1);
  });

  test("missing webhook URL still fails with fail-on-error false", async () => {
    const eventPath = await writeTempEvent("single-missing-webhook-soft", singlePayload);

    await run({
      GITHUB_ACTOR: "DaisyCatTs",
      GITHUB_EVENT_NAME: "push",
      GITHUB_EVENT_PATH: eventPath,
      INPUT_FAIL_ON_ERROR: "false",
    });

    expect(process.exitCode).toBe(1);
  });

  test("fail-on-error false warns and exits successfully", async () => {
    const eventPath = await writeTempEvent("single-fail-soft", singlePayload);
    const fetchMock = async () => new Response("bad payload", { status: 400 });

    await run(
      {
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/token",
        GITHUB_ACTOR: "DaisyCatTs",
        GITHUB_EVENT_NAME: "push",
        GITHUB_EVENT_PATH: eventPath,
        INPUT_FAIL_ON_ERROR: "false",
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(process.exitCode).not.toBe(1);
  });

  test("webhook configuration errors still fail with fail-on-error false", async () => {
    const eventPath = await writeTempEvent("single-webhook-config-fail", singlePayload);
    const fetchMock = async () => new Response("missing", { status: 404 });

    await run(
      {
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/token",
        GITHUB_ACTOR: "DaisyCatTs",
        GITHUB_EVENT_NAME: "push",
        GITHUB_EVENT_PATH: eventPath,
        INPUT_FAIL_ON_ERROR: "false",
      },
      fetchMock as unknown as typeof fetch,
    );

    expect(process.exitCode).toBe(1);
  });
});

async function writeTempEvent(name: string, payload: unknown): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "daisytracker-"));
  const path = join(directory, `${name}.json`);
  await writeFile(path, JSON.stringify(payload), "utf8");
  return path;
}

function resetExitCode(): void {
  if (originalExitCode === undefined) {
    process.exitCode = 0;
  } else {
    process.exitCode = originalExitCode;
  }
}
