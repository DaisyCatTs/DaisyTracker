export type DependencyUpdateMode = "silent" | "compact" | "full";
export type RefType = "branch" | "tag" | "unknown";

export interface ActionConfig {
  /** Use the author's avatar as the message avatar (the webhook's name is kept). */
  authorAvatar: boolean;
  avatarUrl: string;
  /** Repository path of the optional `.github/daisytracker.yml`. */
  configFile: string;
  /** Fixed accent colour; undefined means "by meaning" (language colour for pushes). */
  color?: number;
  dependencyUpdates: DependencyUpdateMode;
  discordWebhookUrl: string;
  failOnError: boolean;
  githubToken: string;
  ignoredActors: string[];
  ignoredBranches: string[];
  maxCommits: number;
  maxFilesPerSection: number;
  maxMessages: number;
  sendOnEvents: string[];
  suppressMentions: boolean;
  threadId: string;
  threadName: string;
  title: string;
  username: string;
}

export interface NormalizedUser {
  avatarUrl?: string;
  login: string;
  url?: string;
}

export interface NormalizedRepository {
  avatarUrl?: string;
  defaultBranch?: string;
  fullName: string;
  name: string;
  owner: string;
  url: string;
}

export interface CommitFileGroups {
  added: string[];
  modified: string[];
  removed: string[];
}

export interface NormalizedCommit extends CommitFileGroups {
  authorName: string;
  authorUsername?: string;
  id: string;
  message: string;
  timestamp?: string;
  url: string;
}

export interface NormalizedPushEvent {
  actor: string;
  after: string;
  before: string;
  branch: string;
  commits: NormalizedCommit[];
  commitsCapped: boolean;
  compareUrl?: string;
  created: boolean;
  deleted: boolean;
  eventName: "push";
  forced: boolean;
  headCommit?: NormalizedCommit;
  ref: string;
  refName: string;
  refType: RefType;
  repository: NormalizedRepository;
  runUrl?: string;
  sender?: NormalizedUser;
}

export interface UnsupportedEvent {
  eventName: string;
}

export type NormalizedEvent = NormalizedPushEvent | UnsupportedEvent;

export interface CommitStats {
  additions: number;
  deletions: number;
  total: number;
}

export type FileStatus = "added" | "modified" | "renamed" | "removed";

export interface ChangedFile {
  additions?: number;
  deletions?: number;
  path: string;
  previousPath?: string;
  status: FileStatus;
}

export interface PushEnrichment {
  /** Net changes for the whole push, newest status per path. */
  files: ChangedFile[];
  fileCount: number;
  fileCountCapped: boolean;
  fileDetailsUnavailable?: boolean;
  notes: string[];
  /** First line of extensionless files that start with `#!`, keyed by path. */
  shebangs: Record<string, string>;
  stats?: CommitStats;
}

export type LanguageType = "data" | "markup" | "programming" | "prose";

export interface LanguageInfo {
  color: number;
  icon?: string;
  name: string;
  type: LanguageType;
}
