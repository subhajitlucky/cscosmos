import { createHash } from "node:crypto";
import { topics } from "@/data/topics";

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export const WORKSPACE_NAME_MIN_LENGTH = 2;
export const WORKSPACE_NAME_MAX_LENGTH = 80;
export const WORKSPACE_DESCRIPTION_MAX_LENGTH = 500;
export const ASSIGNMENT_TITLE_MIN_LENGTH = 2;
export const ASSIGNMENT_TITLE_MAX_LENGTH = 120;
export const ASSIGNMENT_DESCRIPTION_MAX_LENGTH = 1000;
export const ASSIGNMENT_MAX_TOPICS = 20;
export const OWNED_WORKSPACE_LIMIT = 5;
export const WORKSPACE_MEMBERSHIP_LIMIT = 20;
export const INVITE_CODE_LENGTH = 8;
export const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const DUE_SOON_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export type WorkspaceRole = "owner" | "admin" | "member";

export interface TopicCatalogEntry {
  slug: string;
  name: string;
  canonicalPath: string;
  domain: string;
}

/* -------------------------------------------------------------------------- */
/* Topic catalog                                                              */
/* -------------------------------------------------------------------------- */

const allTopicMetadata = new Map<string, TopicCatalogEntry>();
const activeTopicCatalog = new Map<string, TopicCatalogEntry>();

for (const topic of topics) {
  const entry: TopicCatalogEntry = {
    slug: topic.slug,
    name: topic.name,
    canonicalPath: topic.canonicalPath,
    domain: topic.domain,
  };
  if (!allTopicMetadata.has(topic.slug)) {
    allTopicMetadata.set(topic.slug, entry);
  }
  if (topic.status === "active" && !activeTopicCatalog.has(topic.slug)) {
    activeTopicCatalog.set(topic.slug, entry);
  }
}

/** Slugs that may be attached to a workspace assignment. */
export const ACTIVE_TOPIC_SLUGS: ReadonlySet<string> = new Set(activeTopicCatalog.keys());

/** Lightweight active topic catalog for pickers (serializable across the RSC boundary). */
export function getActiveTopicCatalog(): TopicCatalogEntry[] {
  return Array.from(activeTopicCatalog.values())
    .map((entry) => ({ ...entry }))
    .sort((left, right) => {
      const a = left.name.toLowerCase();
      const b = right.name.toLowerCase();
      if (a < b) return -1;
      if (a > b) return 1;
      if (left.slug < right.slug) return -1;
      if (left.slug > right.slug) return 1;
      return 0;
    });
}

/** Registry metadata for any catalog topic slug, or null when unknown. */
export function getTopicMetadata(slug: string): TopicCatalogEntry | null {
  const entry = allTopicMetadata.get(slug);
  return entry ? { ...entry } : null;
}

/* -------------------------------------------------------------------------- */
/* Validation                                                                 */
/* -------------------------------------------------------------------------- */

function hasDisallowedControlChars(value: string, allowMultiline: boolean): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x7f) return true;
    if (code < 0x20) {
      if (allowMultiline && (code === 0x0a || code === 0x09)) continue;
      return true;
    }
  }
  return false;
}

function validateRequiredLine(
  raw: unknown,
  label: string,
  min: number,
  max: number
): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} must be text.` };
  }
  const value = raw.trim();
  if (hasDisallowedControlChars(value, false)) {
    return { ok: false, error: `${label} must be a single line without control characters.` };
  }
  if (value.length < min) {
    return { ok: false, error: `${label} must be at least ${min} characters.` };
  }
  if (value.length > max) {
    return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  }
  return { ok: true, value };
}

function validateOptionalMultiline(
  raw: unknown,
  label: string,
  max: number
): ValidationResult<string | null> {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} must be text.` };
  }
  const normalized = raw.replace(/\r\n?/g, "\n").trim();
  if (normalized.length === 0) {
    return { ok: true, value: null };
  }
  if (hasDisallowedControlChars(normalized, true)) {
    return { ok: false, error: `${label} contains unsupported control characters.` };
  }
  if (normalized.length > max) {
    return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  }
  return { ok: true, value: normalized };
}

export function validateWorkspaceName(raw: unknown): ValidationResult<string> {
  return validateRequiredLine(
    raw,
    "Workspace name",
    WORKSPACE_NAME_MIN_LENGTH,
    WORKSPACE_NAME_MAX_LENGTH
  );
}

export function validateWorkspaceDescription(raw: unknown): ValidationResult<string | null> {
  return validateOptionalMultiline(raw, "Description", WORKSPACE_DESCRIPTION_MAX_LENGTH);
}

export function validateAssignmentTitle(raw: unknown): ValidationResult<string> {
  return validateRequiredLine(
    raw,
    "Assignment title",
    ASSIGNMENT_TITLE_MIN_LENGTH,
    ASSIGNMENT_TITLE_MAX_LENGTH
  );
}

export function validateAssignmentDescription(raw: unknown): ValidationResult<string | null> {
  return validateOptionalMultiline(raw, "Assignment description", ASSIGNMENT_DESCRIPTION_MAX_LENGTH);
}

const TOPIC_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidTopicSlugShape(slug: unknown): slug is string {
  return (
    typeof slug === "string" &&
    slug.length > 0 &&
    slug.length <= 100 &&
    TOPIC_SLUG_PATTERN.test(slug)
  );
}

export function validateAssignmentTopicSlugs(
  raw: unknown,
  knownSlugs: ReadonlySet<string> = ACTIVE_TOPIC_SLUGS
): ValidationResult<string[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Topics must be a list of topic slugs." };
  }
  if (raw.length > 200) {
    return { ok: false, error: "Too many topics selected." };
  }

  const seen = new Set<string>();
  const slugs: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") {
      return { ok: false, error: "Topic slugs must be text." };
    }
    const slug = item.trim();
    if (!isValidTopicSlugShape(slug)) {
      return { ok: false, error: "One or more topics are invalid." };
    }
    if (!knownSlugs.has(slug)) {
      return { ok: false, error: "One or more topics are not in the active topic catalog." };
    }
    if (seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
  }

  if (slugs.length === 0) {
    return { ok: false, error: "Select at least one topic." };
  }
  if (slugs.length > ASSIGNMENT_MAX_TOPICS) {
    return { ok: false, error: `Select at most ${ASSIGNMENT_MAX_TOPICS} topics.` };
  }
  return { ok: true, value: slugs };
}

const ISO_TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|([+-])(\d{2}):(\d{2}))$/;

function daysInMonth(year: number, month: number): number {
  // `month` is 1-based; day 0 of the next 0-based month index is the last day of `month`.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Strict ISO-8601 date-time with a timezone (Z or +/-HH:MM). */
export function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[10] === undefined ? 0 : Number(match[10]);
  const offsetMinute = match[11] === undefined ? 0 : Number(match[11]);

  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (offsetHour > 23 || offsetMinute > 59) return false;

  return Number.isFinite(Date.parse(value));
}

export function parseDueAt(
  raw: unknown,
  options: { now?: Date; allowPast?: boolean } = {}
): ValidationResult<string | null> {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Due date must be an ISO timestamp." };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (!isValidIsoTimestamp(trimmed)) {
    return { ok: false, error: "Due date must be a valid ISO timestamp." };
  }
  const time = Date.parse(trimmed);
  const now = options.now ?? new Date();
  if (!options.allowPast && time <= now.getTime()) {
    return { ok: false, error: "Due date must be in the future." };
  }
  return { ok: true, value: new Date(time).toISOString() };
}

/* -------------------------------------------------------------------------- */
/* Invite codes                                                               */
/* -------------------------------------------------------------------------- */

const INVITE_CODE_PATTERN = new RegExp(
  `^[${INVITE_CODE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`
);

export type RandomByteSource = (size: number) => Uint8Array;

/**
 * Generate a URL-safe invite code from a caller-supplied CSPRNG. Server routes
 * pass `crypto.randomBytes`; tests pass a deterministic source. The alphabet is
 * 32 characters so byte modulo mapping is unbiased.
 */
export function generateInviteCode(randomSource: RandomByteSource): string {
  const charsetSize = INVITE_CODE_ALPHABET.length;
  const limit = 256 - (256 % charsetSize);
  let pool: Uint8Array = new Uint8Array(0);
  let index = 0;
  let code = "";

  while (code.length < INVITE_CODE_LENGTH) {
    if (index >= pool.length) {
      const next = randomSource(16);
      if (!next || next.length === 0) {
        throw new Error("Random source returned no bytes.");
      }
      pool = next;
      index = 0;
    }
    const byte = pool[index] ?? 0;
    index += 1;
    if (byte >= limit) continue;
    code += INVITE_CODE_ALPHABET[byte % charsetSize];
  }

  return code;
}

/** Normalize user input (trim + uppercase) and return null when malformed. */
export function normalizeInviteCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toUpperCase();
  return INVITE_CODE_PATTERN.test(normalized) ? normalized : null;
}

export function isValidInviteCode(raw: unknown): boolean {
  return normalizeInviteCode(raw) !== null;
}

/* -------------------------------------------------------------------------- */
/* Identifiers & aliases                                                      */
/* -------------------------------------------------------------------------- */

/** Stable, privacy-preserving member alias derived from the user id. */
export function memberAlias(userId: string | number): string {
  const digest = createHash("sha256").update(String(userId)).digest("hex").slice(0, 4);
  return `Learner-${digest}`;
}

/** Opaque per-workspace member identifier safe to expose in API responses. */
export function workspaceMemberId(workspaceId: string, userId: string | number): string {
  return createHash("sha256")
    .update(`workspace-member:${workspaceId}:${String(userId)}`)
    .digest("hex")
    .slice(0, 16);
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidString(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/* -------------------------------------------------------------------------- */
/* Permissions                                                                */
/* -------------------------------------------------------------------------- */

export interface WorkspacePermissions {
  canEditWorkspace: boolean;
  canManageAssignments: boolean;
  canRegenerateInvite: boolean;
  canExport: boolean;
  canDeleteWorkspace: boolean;
  canLeaveWorkspace: boolean;
}

export function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return value === "owner" || value === "admin" || value === "member";
}

export function getWorkspacePermissions(
  role: WorkspaceRole | null | undefined
): WorkspacePermissions {
  const isOwner = role === "owner";
  const isAdmin = role === "admin";
  const canManage = isOwner || isAdmin;
  return {
    canEditWorkspace: canManage,
    canManageAssignments: canManage,
    canRegenerateInvite: canManage,
    canExport: canManage,
    canDeleteWorkspace: isOwner,
    canLeaveWorkspace: isAdmin || role === "member",
  };
}

export function canEditWorkspace(role: WorkspaceRole | null | undefined): boolean {
  return getWorkspacePermissions(role).canEditWorkspace;
}

export function canManageAssignments(role: WorkspaceRole | null | undefined): boolean {
  return getWorkspacePermissions(role).canManageAssignments;
}

export function canRegenerateInvite(role: WorkspaceRole | null | undefined): boolean {
  return getWorkspacePermissions(role).canRegenerateInvite;
}

export function canExportWorkspace(role: WorkspaceRole | null | undefined): boolean {
  return getWorkspacePermissions(role).canExport;
}

export function canDeleteWorkspace(role: WorkspaceRole | null | undefined): boolean {
  return getWorkspacePermissions(role).canDeleteWorkspace;
}

export function canLeaveWorkspace(role: WorkspaceRole | null | undefined): boolean {
  return getWorkspacePermissions(role).canLeaveWorkspace;
}

/* -------------------------------------------------------------------------- */
/* Due dates                                                                  */
/* -------------------------------------------------------------------------- */

export type DueStatus = "none" | "upcoming" | "due-soon" | "overdue";

function parseDueTime(dueAt: string | null | undefined): number | null {
  if (typeof dueAt !== "string" || dueAt.trim().length === 0) return null;
  const time = Date.parse(dueAt);
  return Number.isFinite(time) ? time : null;
}

export function getDueStatus(
  dueAt: string | null | undefined,
  now: Date | string = new Date()
): DueStatus {
  const dueTime = parseDueTime(dueAt);
  if (dueTime === null) return "none";
  const nowTime = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(nowTime)) return "none";
  if (dueTime <= nowTime) return "overdue";
  if (dueTime - nowTime <= DUE_SOON_WINDOW_MS) return "due-soon";
  return "upcoming";
}

/* -------------------------------------------------------------------------- */
/* Analytics                                                                  */
/* -------------------------------------------------------------------------- */

export interface WorkspaceAnalyticsMemberInput {
  memberId: string;
  alias: string;
  role: WorkspaceRole;
  joinedAt: string;
  completedSlugs: readonly string[];
  isSelf?: boolean;
}

export interface WorkspaceAnalyticsAssignmentInput {
  id: string;
  title: string;
  description?: string | null;
  topicSlugs: readonly string[];
  dueAt?: string | null;
  createdAt?: string | null;
}

export interface WorkspaceAnalyticsInput {
  members: readonly WorkspaceAnalyticsMemberInput[];
  assignments: readonly WorkspaceAnalyticsAssignmentInput[];
  now?: Date | string;
}

export interface WorkspaceAssignmentCompletion {
  assignmentId: string;
  completed: boolean;
  completedTopics: number;
  topicCount: number;
  percent: number;
}

export interface WorkspaceMemberAnalytics {
  memberId: string;
  alias: string;
  role: WorkspaceRole;
  joinedAt: string;
  isSelf: boolean;
  completedTopicsCount: number;
  assignmentResults: WorkspaceAssignmentCompletion[];
  assignmentsCompletedCount: number;
  assignmentsTotalCount: number;
  completionPercent: number;
}

export interface WorkspaceAssignmentAnalytics {
  id: string;
  title: string;
  description: string | null;
  topicSlugs: string[];
  dueAt: string | null;
  createdAt: string | null;
  memberCount: number;
  completedCount: number;
  percent: number;
  dueStatus: DueStatus;
}

export interface WorkspaceLeaderboardEntry {
  rank: number;
  memberId: string;
  alias: string;
  role: WorkspaceRole;
  joinedAt: string;
  isSelf: boolean;
  completedTopicsCount: number;
  assignmentsCompletedCount: number;
  completionPercent: number;
}

export interface WorkspaceDueSummary {
  upcomingCount: number;
  dueSoonCount: number;
  overdueCount: number;
  nextDueAt: string | null;
}

export interface WorkspaceAnalytics {
  memberCount: number;
  assignmentCount: number;
  overallCompletionPercent: number;
  totalCompletions: number;
  totalPossibleCompletions: number;
  dueSummary: WorkspaceDueSummary;
  members: WorkspaceMemberAnalytics[];
  assignments: WorkspaceAssignmentAnalytics[];
  leaderboard: WorkspaceLeaderboardEntry[];
}

function normalizeSlugList(values: readonly unknown[] | null | undefined): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const slug = value.trim();
    if (slug.length === 0 || slug.length > 160) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}

/** Dedupe/sanitize a member's completed learning slugs, preserving order. */
export function normalizeCompletedSlugs(
  values: readonly unknown[] | null | undefined
): string[] {
  return normalizeSlugList(values);
}

function roundPercent(completed: number, total: number): number {
  if (!Number.isFinite(completed) || !Number.isFinite(total) || total <= 0 || completed <= 0) {
    return 0;
  }
  return Math.round((Math.min(completed, total) / total) * 100);
}

type LeaderboardBase = Omit<WorkspaceLeaderboardEntry, "rank">;

function compareLeaderboardEntries(a: LeaderboardBase, b: LeaderboardBase): number {
  if (a.assignmentsCompletedCount !== b.assignmentsCompletedCount) {
    return b.assignmentsCompletedCount - a.assignmentsCompletedCount;
  }
  const aTime = Date.parse(a.joinedAt);
  const bTime = Date.parse(b.joinedAt);
  const aValid = Number.isFinite(aTime);
  const bValid = Number.isFinite(bTime);
  if (aValid && bValid && aTime !== bTime) return aTime - bTime;
  if (aValid !== bValid) return aValid ? -1 : 1;
  if (a.alias !== b.alias) return a.alias < b.alias ? -1 : 1;
  if (a.memberId !== b.memberId) return a.memberId < b.memberId ? -1 : 1;
  return 0;
}

export function computeWorkspaceAnalytics(input: WorkspaceAnalyticsInput): WorkspaceAnalytics {
  const nowDate =
    input.now instanceof Date ? input.now : input.now ? new Date(input.now) : new Date();
  const nowMs = Number.isFinite(nowDate.getTime()) ? nowDate.getTime() : Date.now();

  const normalizedAssignments = input.assignments.map((assignment) => {
    const topicSlugs = normalizeSlugList(assignment.topicSlugs);
    const dueTime = parseDueTime(assignment.dueAt ?? null);
    const dueAt = dueTime === null ? null : new Date(dueTime).toISOString();
    const createdAt =
      typeof assignment.createdAt === "string" && assignment.createdAt.trim().length > 0
        ? assignment.createdAt
        : null;
    return {
      id: assignment.id,
      title: assignment.title,
      description: assignment.description ?? null,
      topicSlugs,
      dueAt,
      dueTime,
      createdAt,
    };
  });

  const normalizedMembers = input.members.map((member) => {
    const completedSlugs = normalizeSlugList(member.completedSlugs);
    return {
      member,
      completedSet: new Set(completedSlugs),
      completedTopicsCount: completedSlugs.length,
    };
  });

  const members: WorkspaceMemberAnalytics[] = normalizedMembers.map(
    ({ member, completedSet, completedTopicsCount }) => {
      const assignmentResults: WorkspaceAssignmentCompletion[] = normalizedAssignments.map(
        (assignment) => {
          let completedTopics = 0;
          for (const slug of assignment.topicSlugs) {
            if (completedSet.has(slug)) completedTopics += 1;
          }
          const topicCount = assignment.topicSlugs.length;
          return {
            assignmentId: assignment.id,
            completed: topicCount > 0 && completedTopics === topicCount,
            completedTopics,
            topicCount,
            percent: roundPercent(completedTopics, topicCount),
          };
        }
      );
      const assignmentsCompletedCount = assignmentResults.filter((result) => result.completed).length;
      return {
        memberId: member.memberId,
        alias: member.alias,
        role: member.role,
        joinedAt: member.joinedAt,
        isSelf: Boolean(member.isSelf),
        completedTopicsCount,
        assignmentResults,
        assignmentsCompletedCount,
        assignmentsTotalCount: normalizedAssignments.length,
        completionPercent: roundPercent(assignmentsCompletedCount, normalizedAssignments.length),
      };
    }
  );

  let upcomingCount = 0;
  let dueSoonCount = 0;
  let overdueCount = 0;
  let nextDueTime: number | null = null;

  const assignments: WorkspaceAssignmentAnalytics[] = normalizedAssignments.map(
    (assignment, assignmentIndex) => {
      let completedCount = 0;
      for (const member of members) {
        if (member.assignmentResults[assignmentIndex]?.completed) completedCount += 1;
      }

      let dueStatus: DueStatus = "none";
      if (assignment.dueTime !== null) {
        if (assignment.dueTime <= nowMs) {
          dueStatus = "overdue";
          overdueCount += 1;
        } else {
          upcomingCount += 1;
          const withinSoonWindow = assignment.dueTime - nowMs <= DUE_SOON_WINDOW_MS;
          if (withinSoonWindow) dueSoonCount += 1;
          if (nextDueTime === null || assignment.dueTime < nextDueTime) {
            nextDueTime = assignment.dueTime;
          }
          dueStatus = withinSoonWindow ? "due-soon" : "upcoming";
        }
      }

      return {
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        topicSlugs: assignment.topicSlugs,
        dueAt: assignment.dueAt,
        createdAt: assignment.createdAt,
        memberCount: normalizedMembers.length,
        completedCount,
        percent: roundPercent(completedCount, normalizedMembers.length),
        dueStatus,
      };
    }
  );

  const totalCompletions = assignments.reduce(
    (sum, assignment) => sum + assignment.completedCount,
    0
  );
  const totalPossibleCompletions = normalizedMembers.length * normalizedAssignments.length;

  const leaderboardBase: LeaderboardBase[] = members.map((member) => ({
    memberId: member.memberId,
    alias: member.alias,
    role: member.role,
    joinedAt: member.joinedAt,
    isSelf: member.isSelf,
    completedTopicsCount: member.completedTopicsCount,
    assignmentsCompletedCount: member.assignmentsCompletedCount,
    completionPercent: member.completionPercent,
  }));
  leaderboardBase.sort(compareLeaderboardEntries);
  const leaderboard: WorkspaceLeaderboardEntry[] = leaderboardBase.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  return {
    memberCount: normalizedMembers.length,
    assignmentCount: normalizedAssignments.length,
    overallCompletionPercent: roundPercent(totalCompletions, totalPossibleCompletions),
    totalCompletions,
    totalPossibleCompletions,
    dueSummary: {
      upcomingCount,
      dueSoonCount,
      overdueCount,
      nextDueAt: nextDueTime === null ? null : new Date(nextDueTime).toISOString(),
    },
    members,
    assignments,
    leaderboard,
  };
}

/* -------------------------------------------------------------------------- */
/* CSV export                                                                 */
/* -------------------------------------------------------------------------- */

const CSV_FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/**
 * Escape a single CSV cell. Cells that could be interpreted as spreadsheet
 * formulas are prefixed with an apostrophe before quoting.
 */
export function escapeCsvCell(value: string): string {
  let text = String(value);
  if (CSV_FORMULA_PREFIX_PATTERN.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatCsvDueDate(dueAt: string | null): string {
  if (!dueAt) return "no due date";
  const time = Date.parse(dueAt);
  if (!Number.isFinite(time)) return "no due date";
  return new Date(time).toISOString().slice(0, 10);
}

function buildAssignmentColumnTitle(title: string, index: number, dueAt: string | null): string {
  const cleanTitle = title
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
  const label = cleanTitle.length > 0 ? cleanTitle : `Assignment ${index + 1}`;
  return `${label} (due ${formatCsvDueDate(dueAt)})`;
}

export interface WorkspaceCsvResult {
  csv: string;
  filename: string;
  rowCount: number;
}

/** Sanitize a workspace name into a safe Content-Disposition attachment filename. */
export function buildWorkspaceCsvFilename(workspaceName: string): string {
  const slug = workspaceName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug.length > 0 ? `workspace-${slug}.csv` : "workspace.csv";
}

export function buildWorkspaceCsv(input: WorkspaceAnalyticsInput): string {
  const analytics = computeWorkspaceAnalytics(input);
  const usedHeaders = new Set<string>();
  const assignmentHeaders = analytics.assignments.map((assignment, index) => {
    const base = buildAssignmentColumnTitle(assignment.title, index, assignment.dueAt);
    let candidate = base;
    let suffix = 2;
    while (usedHeaders.has(candidate.toLowerCase())) {
      candidate = `${base} (${suffix})`;
      suffix += 1;
    }
    usedHeaders.add(candidate.toLowerCase());
    return candidate;
  });

  const headerRow = [
    "Member",
    "Role",
    "Completed topics",
    "Assignments completed",
    "Overall %",
    ...assignmentHeaders,
  ];

  const memberById = new Map(analytics.members.map((member) => [member.memberId, member]));
  const rows: string[][] = [headerRow];

  for (const entry of analytics.leaderboard) {
    const member = memberById.get(entry.memberId);
    if (!member) continue;
    rows.push([
      entry.alias,
      entry.role,
      String(entry.completedTopicsCount),
      `${entry.assignmentsCompletedCount} / ${member.assignmentsTotalCount}`,
      `${entry.completionPercent}%`,
      ...member.assignmentResults.map((result) => (result.completed ? "Completed" : "Pending")),
    ]);
  }

  return `${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}

export function buildWorkspaceCsvExport(
  workspaceName: string,
  input: WorkspaceAnalyticsInput
): WorkspaceCsvResult {
  const csv = buildWorkspaceCsv(input);
  const dataRows = Math.max(0, csv.split("\r\n").length - 2);
  return {
    csv,
    filename: buildWorkspaceCsvFilename(workspaceName),
    rowCount: dataRows,
  };
}

/* -------------------------------------------------------------------------- */
/* Client API response types                                                  */
/* -------------------------------------------------------------------------- */

export interface WorkspaceBasic {
  id: string;
  name: string;
  description: string | null;
  inviteCode: string;
  ownerUserId: string;
  createdAt: string;
}

export interface WorkspaceSummary extends WorkspaceBasic {
  role: WorkspaceRole;
  memberCount: number;
  assignmentCount: number;
}

export interface WorkspaceTopicRef {
  slug: string;
  name: string;
  canonicalPath: string | null;
  domain: string | null;
}

export interface WorkspaceAssignmentRecord {
  id: string;
  title: string;
  description: string | null;
  topicSlugs: string[];
  topics: WorkspaceTopicRef[];
  dueAt: string | null;
  createdAt: string;
}

export interface WorkspaceAssignmentDto extends WorkspaceAssignmentRecord {
  completedCount: number;
  percent: number;
  dueStatus: DueStatus;
}

export interface WorkspaceMemberDto {
  memberId: string;
  alias: string;
  isSelf: boolean;
  role: WorkspaceRole;
  joinedAt: string;
  completedTopicsCount: number;
  assignmentsCompletedCount: number;
  completionPercent: number;
}

export interface WorkspaceViewer {
  userId: string;
  memberId: string;
  alias: string;
  role: WorkspaceRole;
  permissions: WorkspacePermissions;
  completedTopicSlugs: string[];
  completedAssignmentIds: string[];
}

export interface WorkspaceAnalyticsSummary {
  memberCount: number;
  assignmentCount: number;
  overallCompletionPercent: number;
  totalCompletions: number;
  totalPossibleCompletions: number;
}

export interface WorkspaceDueCounts {
  upcoming: number;
  dueSoon: number;
  overdue: number;
  nextDueAt: string | null;
}

export interface WorkspaceDetailResponse {
  ok: true;
  workspace: WorkspaceBasic;
  viewerRole: WorkspaceRole;
  permissions: WorkspacePermissions;
  viewer: WorkspaceViewer;
  members: WorkspaceMemberDto[];
  assignments: WorkspaceAssignmentDto[];
  leaderboard: WorkspaceLeaderboardEntry[];
  dueCounts: WorkspaceDueCounts;
  analytics: WorkspaceAnalyticsSummary;
}

export interface WorkspaceListResponse {
  ok: true;
  workspaces: WorkspaceSummary[];
}

export interface CreateWorkspaceResponse {
  ok: true;
  workspace: WorkspaceSummary;
}

export interface JoinWorkspaceResponse {
  ok: true;
  alreadyMember: boolean;
  workspace: {
    id: string;
    name: string;
    inviteCode: string;
  };
}

export interface WorkspaceUpdateResponse {
  ok: true;
  workspace: WorkspaceBasic;
}

export interface AssignmentMutationResponse {
  ok: true;
  assignment: WorkspaceAssignmentRecord;
}

export interface WorkspaceDeleteResponse {
  ok: true;
  deleted?: boolean;
  left?: boolean;
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
}
