import { languageCandidates } from "./languages";
import { warn } from "./log";
import type {
  ChangedFile,
  CommitStats,
  FileStatus,
  NormalizedCommit,
  NormalizedPushEvent,
  PushEnrichment,
} from "./types";

export interface EnrichmentOptions {
  fetch?: typeof fetch;
  maxCommits: number;
  /** Retries for 5xx and rate-limited GitHub responses. */
  maxAttempts?: number;
  sleep?: (milliseconds: number) => Promise<void>;
  timeoutMs?: number;
  token: string;
}

interface GitHubFile {
  additions?: number;
  changes?: number;
  deletions?: number;
  filename?: string;
  previous_filename?: string;
  status?: string;
}

interface GitHubCommitResponse {
  files?: GitHubFile[];
}

interface GitHubCompareResponse {
  files?: GitHubFile[];
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_ATTEMPTS = 3;
const MAX_RETRY_DELAY_MS = 15_000;
const COMMIT_CONCURRENCY = 6;
const GITHUB_COMPARE_FILE_LIMIT = 300;
const MAX_SHEBANG_LOOKUPS = 5;
const SHEBANG_BYTES = 256;
const GITHUB_TOKEN_EXPRESSION = `$${"{{ github.token }}"}`;

export class GitHubApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly rateLimited = false,
  ) {
    super(message);
    this.name = "GitHubApiError";
  }
}

/**
 * Collects the changed files, per-file line counts and shebangs for a push.
 *
 * Order of preference: the compare API (one request, net changes with line counts), then the
 * per-commit API (new refs, where there is nothing to compare against), then the file lists in
 * the webhook payload (no line counts).
 */
export async function fetchPushEnrichment(
  event: NormalizedPushEvent,
  options: EnrichmentOptions,
): Promise<PushEnrichment> {
  const client = new GitHubClient(event.repository.fullName, options);
  const payloadFiles = filesFromCommits(event.commits);
  const notes: string[] = [];

  // Without a token GitHub allows 60 requests an hour per runner IP, so only spend them when
  // the payload has nothing to show.
  const useApi = Boolean(options.token) || payloadFiles.length === 0;
  let files: ChangedFile[] | undefined;
  let capped = false;
  // True once GitHub answered with a file list, even an empty one (empty commits, no-op merges).
  let apiAnswered = false;

  if (useApi && canCompare(event)) {
    try {
      const compareFiles = await client.compare(event.before, event.after);
      files = compareFiles.map(changedFileFromGitHub);
      apiAnswered = true;
      capped = compareFiles.length >= GITHUB_COMPARE_FILE_LIMIT;
      if (capped) {
        notes.push(`GitHub lists at most ${GITHUB_COMPARE_FILE_LIMIT} files per comparison.`);
      }
    } catch (error) {
      if (options.token) {
        warn(`Could not fetch compare details; trying per-commit details. ${errorMessage(error)}`);
      }
      noteRateLimit(error, notes);
    }
  }

  if (!files && useApi && event.commits.length > 0) {
    const commits = event.commits.slice(-options.maxCommits);
    const perCommit = await mapWithConcurrency(commits, COMMIT_CONCURRENCY, async (commit) => {
      try {
        const commitFiles = (await client.commitFiles(commit.id)).map(changedFileFromGitHub);
        apiAnswered = true;
        return commitFiles;
      } catch (error) {
        noteRateLimit(error, notes);
        if (options.token) {
          warn(
            `Could not fetch commit ${shortSha(commit.id)}; using payload data. ${errorMessage(error)}`,
          );
        }
        return filesFromCommits([commit]);
      }
    });
    const merged = mergeCommitFiles(perCommit);
    if (merged.length > 0) {
      files = merged;
      if (event.commits.length > commits.length) {
        notes.push(
          `File details cover the latest ${commits.length} of ${event.commits.length} commits.`,
        );
      }
    }
  }

  files ??= payloadFiles;
  const fileDetailsUnavailable = !apiAnswered && files.length === 0 && event.commits.length > 0;
  if (fileDetailsUnavailable) {
    notes.push(
      options.token
        ? "GitHub did not return changed-file details for this push."
        : `Changed-file details need a token for private repositories: pass github-token: ${GITHUB_TOKEN_EXPRESSION}.`,
    );
  }

  const shebangs = useApi ? await sniffShebangs(client, files, event.after) : {};

  return {
    fileCount: files.length,
    fileCountCapped: capped,
    fileDetailsUnavailable,
    files,
    notes: [...new Set(notes)],
    shebangs,
    stats: statsOf(files),
  };
}

/** Net file changes across webhook commits, oldest first. */
export function filesFromCommits(commits: NormalizedCommit[]): ChangedFile[] {
  return mergeCommitFiles(
    commits.map((commit) => [
      ...commit.added.map((path) => ({ path, status: "added" as const })),
      ...commit.modified.map((path) => ({ path, status: "modified" as const })),
      ...commit.removed.map((path) => ({ path, status: "removed" as const })),
    ]),
  );
}

interface TrackedFile {
  additions?: number;
  deletions?: number;
  /** Path before the push, or undefined when the push created the file. */
  origin?: string;
  path: string;
  removed: boolean;
}

/**
 * Folds per-commit file lists (oldest commit first) into the net change for the push,
 * following each file by identity: added-then-modified is added, added-then-removed
 * disappears, `a → b → a` is a plain modification, renamed-then-removed reports the
 * original path as removed, and line counts add up.
 */
export function mergeCommitFiles(perCommit: ChangedFile[][]): ChangedFile[] {
  const byPath = new Map<string, TrackedFile>();

  for (const files of perCommit) {
    for (const file of files) {
      const sourcePath = file.status === "renamed" ? (file.previousPath ?? file.path) : file.path;
      let tracked = byPath.get(sourcePath);
      if (!tracked) {
        tracked = {
          origin: file.status === "added" ? undefined : sourcePath,
          path: sourcePath,
          removed: false,
        };
      }
      byPath.delete(sourcePath);

      // A rename onto a path that already changed in this push absorbs that path's counts.
      const destination = byPath.get(file.path);
      if (destination && destination !== tracked) {
        tracked.additions = addOptional(tracked.additions, destination.additions);
        tracked.deletions = addOptional(tracked.deletions, destination.deletions);
      }

      tracked.path = file.path;
      tracked.additions = addOptional(tracked.additions, file.additions);
      tracked.deletions = addOptional(tracked.deletions, file.deletions);
      if (file.status === "removed") tracked.removed = true;
      if (file.status === "added" && tracked.removed) tracked.removed = false;
      byPath.set(file.path, tracked);
    }
  }

  const result: ChangedFile[] = [];
  for (const tracked of byPath.values()) {
    const counts = { additions: tracked.additions, deletions: tracked.deletions };
    if (tracked.removed) {
      if (tracked.origin !== undefined) {
        result.push({ ...counts, path: tracked.origin, status: "removed" });
      }
    } else if (tracked.origin === undefined) {
      result.push({ ...counts, path: tracked.path, status: "added" });
    } else if (tracked.origin !== tracked.path) {
      result.push({
        ...counts,
        path: tracked.path,
        previousPath: tracked.origin,
        status: "renamed",
      });
    } else {
      result.push({ ...counts, path: tracked.path, status: "modified" });
    }
  }
  return result.sort((left, right) => left.path.localeCompare(right.path));
}

export function statsOf(files: ChangedFile[]): CommitStats | undefined {
  if (files.length === 0 || !files.every((file) => typeof file.additions === "number")) {
    return undefined;
  }
  const additions = files.reduce((sum, file) => sum + (file.additions ?? 0), 0);
  const deletions = files.reduce((sum, file) => sum + (file.deletions ?? 0), 0);
  return { additions, deletions, total: additions + deletions };
}

export interface GitHubPullRequest {
  additions?: number;
  base?: { ref?: string };
  body?: string | null;
  changed_files?: number;
  deletions?: number;
  draft?: boolean;
  head?: { ref?: string; sha?: string };
  html_url?: string;
  merged?: boolean;
  merged_at?: string | null;
  number?: number;
  title?: string;
  user?: { avatar_url?: string; html_url?: string; login?: string };
}

export type GitHubClientOptions = Omit<EnrichmentOptions, "maxCommits">;

export class GitHubClient {
  private readonly fetchImpl: typeof fetch;
  private readonly maxAttempts: number;
  private readonly sleep: (milliseconds: number) => Promise<void>;
  private readonly timeoutMs: number;

  constructor(
    private readonly repository: string,
    private readonly options: GitHubClientOptions,
  ) {
    this.fetchImpl = options.fetch ?? globalThis.fetch;
    this.maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.sleep = options.sleep ?? defaultSleep;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async compare(base: string, head: string): Promise<GitHubFile[]> {
    const response = await this.request(`compare/${base}...${head}`);
    const data = (await response.json()) as GitHubCompareResponse;
    return data.files ?? [];
  }

  async commitFiles(sha: string): Promise<GitHubFile[]> {
    const response = await this.request(`commits/${sha}`);
    const data = (await response.json()) as GitHubCommitResponse;
    return data.files ?? [];
  }

  async pullRequest(number: number): Promise<GitHubPullRequest> {
    const response = await this.request(`pulls/${number}`);
    return (await response.json()) as GitHubPullRequest;
  }

  /** The first 100 changed files of a pull request, with line counts. */
  async pullRequestFiles(number: number): Promise<ChangedFile[]> {
    const response = await this.request(`pulls/${number}/files?per_page=100`);
    return ((await response.json()) as GitHubFile[]).map(changedFileFromGitHub);
  }

  /** "Build › Run tests": the first failed job and step of a workflow run. */
  async failedStep(runId: number): Promise<string | undefined> {
    const response = await this.request(`actions/runs/${runId}/jobs?filter=latest&per_page=50`);
    const data = (await response.json()) as {
      jobs?: Array<{
        conclusion?: string | null;
        name?: string;
        steps?: Array<{ conclusion?: string | null; name?: string }>;
      }>;
    };
    const job = data.jobs?.find((candidate) => candidate.conclusion === "failure");
    if (!job?.name) return undefined;
    const step = job.steps?.find((candidate) => candidate.conclusion === "failure");
    return step?.name ? `${job.name} › ${step.name}` : job.name;
  }

  /** A whole file at a ref, or undefined when it does not exist or is larger than `maxBytes`. */
  async rawFile(path: string, ref: string, maxBytes = 1_000_000): Promise<Uint8Array | undefined> {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    try {
      const response = await this.request(
        `contents/${encodedPath}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`,
        "application/vnd.github.raw+json",
      );
      const data = new Uint8Array(await response.arrayBuffer());
      return data.length <= maxBytes ? data : undefined;
    } catch (error) {
      if (error instanceof GitHubApiError && error.status === 404) {
        return undefined;
      }
      throw error;
    }
  }

  /** Reads only the first bytes of a file, enough for its `#!` line. */
  async firstLine(path: string, ref: string): Promise<string | undefined> {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const response = await this.request(
      `contents/${encodedPath}?ref=${encodeURIComponent(ref)}`,
      "application/vnd.github.raw+json",
    );
    const reader = response.body?.getReader();
    if (!reader) {
      return undefined;
    }

    const chunks: Uint8Array[] = [];
    let received = 0;
    try {
      while (received < SHEBANG_BYTES) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        received += value.length;
      }
    } finally {
      await reader.cancel().catch(() => undefined);
    }

    const text = new TextDecoder().decode(Buffer.concat(chunks).subarray(0, SHEBANG_BYTES));
    const line = text.split(/\r?\n/, 1)[0] ?? "";
    return line.startsWith("#!") ? line : undefined;
  }

  private async request(path: string, accept = "application/vnd.github+json"): Promise<Response> {
    const url = `https://api.github.com/repos/${this.repository}/${path}`;
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      let response: Response;
      try {
        response = await fetchWithTimeout(
          this.fetchImpl,
          url,
          { headers: githubHeaders(this.options.token, accept) },
          this.timeoutMs,
        );
      } catch (error) {
        lastError = error;
        if (attempt < this.maxAttempts) {
          await this.sleep(backoff(attempt));
          continue;
        }
        throw new GitHubApiError(errorMessage(error));
      }

      if (response.ok) {
        return response;
      }

      const rateLimited = isRateLimited(response);
      const retryable = rateLimited || response.status >= 500;
      if (retryable && attempt < this.maxAttempts) {
        const delay = retryDelay(response, attempt);
        if (delay !== undefined) {
          await response.body?.cancel().catch(() => undefined);
          await this.sleep(delay);
          continue;
        }
      }

      await response.body?.cancel().catch(() => undefined);
      throw new GitHubApiError(
        `GitHub API returned ${response.status}${rateLimited ? " (rate limited)" : ""}.`,
        response.status,
        rateLimited,
      );
    }

    throw new GitHubApiError(errorMessage(lastError));
  }
}

async function sniffShebangs(
  client: GitHubClient,
  files: ChangedFile[],
  ref: string,
): Promise<Record<string, string>> {
  if (!ref || /^0+$/.test(ref)) {
    return {};
  }

  const unknown = files
    .filter((file) => file.status !== "removed" && languageCandidates(file.path).length === 0)
    .filter((file) => !/\.[^/]+$/.test(file.path))
    .slice(0, MAX_SHEBANG_LOOKUPS);

  const entries = await Promise.all(
    unknown.map(async (file) => {
      try {
        const line = await client.firstLine(file.path, ref);
        return line ? ([file.path, line] as const) : undefined;
      } catch {
        return undefined;
      }
    }),
  );

  return Object.fromEntries(entries.filter((entry) => entry !== undefined));
}

function changedFileFromGitHub(file: GitHubFile): ChangedFile {
  const status: FileStatus =
    file.status === "added" || file.status === "removed" || file.status === "renamed"
      ? file.status
      : "modified";
  return {
    additions: file.additions,
    deletions: file.deletions,
    path: file.filename ?? "",
    previousPath: status === "renamed" ? file.previous_filename : undefined,
    status,
  };
}

function addOptional(left?: number, right?: number): number | undefined {
  return left === undefined && right === undefined ? undefined : (left ?? 0) + (right ?? 0);
}

function noteRateLimit(error: unknown, notes: string[]): void {
  if (error instanceof GitHubApiError && error.rateLimited) {
    notes.push("GitHub API rate limit reached; some details come from the webhook payload.");
  }
}

function githubHeaders(token: string, accept: string): Record<string, string> {
  return {
    Accept: accept,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "User-Agent": "DaisyCatTs-DaisyTracker",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function isRateLimited(response: Response): boolean {
  return (
    response.status === 429 ||
    (response.status === 403 &&
      (response.headers.get("x-ratelimit-remaining") === "0" ||
        response.headers.has("retry-after")))
  );
}

/** Delay before retrying, or undefined when the wait would be too long to be worth it. */
function retryDelay(response: Response, attempt: number): number | undefined {
  const retryAfter = Number.parseFloat(response.headers.get("retry-after") ?? "");
  if (Number.isFinite(retryAfter)) {
    const delay = retryAfter * 1000;
    return delay <= MAX_RETRY_DELAY_MS ? delay : undefined;
  }

  const reset = Number.parseInt(response.headers.get("x-ratelimit-reset") ?? "", 10);
  if (response.headers.get("x-ratelimit-remaining") === "0" && Number.isFinite(reset)) {
    const delay = reset * 1000 - Date.now();
    return delay <= MAX_RETRY_DELAY_MS ? Math.max(0, delay) : undefined;
  }

  return backoff(attempt);
}

function backoff(attempt: number): number {
  const base = Math.min(500 * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS);
  return base + Math.floor(Math.random() * 250);
}

function canCompare(event: NormalizedPushEvent): boolean {
  return Boolean(
    event.before && event.after && !/^0+$/.test(event.before) && !/^0+$/.test(event.after),
  );
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  try {
    return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new Error(`GitHub API request timed out after ${timeoutMs}ms.`);
    }
    throw error;
  }
}

function defaultSleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function shortSha(sha: string): string {
  return sha.slice(0, 7) || "unknown";
}
