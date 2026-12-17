import { domains } from "@/data/domains";
import { topics } from "@/data/topics";

/**
 * Pure helpers for Live Study Rooms.
 *
 * This module intentionally has no database, network, or Node-only imports so
 * the same validation, timer, cursor, presence, and local-storage helpers can
 * be shared by API routes, client components, and unit tests. SHA-256 for host
 * tokens uses the standard Web Crypto API (`crypto.subtle`), available in Node
 * and modern browsers.
 */

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function ok<T>(value: T): ValidationResult<T> {
  return { ok: true, value };
}

function fail<T = never>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 8;
export const ROOM_CODE_MIN_LENGTH = 8;
export const ROOM_CODE_MAX_LENGTH = 10;

export const ROOM_NAME_MIN_LENGTH = 1;
export const ROOM_NAME_MAX_LENGTH = 60;

export const DISPLAY_NAME_MIN_LENGTH = 1;
export const DISPLAY_NAME_MAX_LENGTH = 24;

export const MESSAGE_BODY_MIN_LENGTH = 1;
export const MESSAGE_BODY_MAX_LENGTH = 500;

export const TOPIC_PATH_MAX_LENGTH = 200;
export const TOPIC_TITLE_MAX_LENGTH = 120;
export const TOPIC_DOMAIN_MAX_LENGTH = 40;

export const STEP_COUNT_MIN = 1;
export const STEP_COUNT_MAX = 20;
export const STEP_PRESETS = [3, 5, 8, 10] as const;

export const TIMER_MIN_SECONDS = 5 * 60;
export const TIMER_MAX_SECONDS = 180 * 60;
export const TIMER_PRESETS_MINUTES = [15, 25, 50] as const;
export const DEFAULT_TIMER_DURATION_SECONDS = 25 * 60;

export const PRESENCE_THRESHOLD_SECONDS = 15;
export const PRESENCE_ACTIVE_MS = PRESENCE_THRESHOLD_SECONDS * 1000;

export const ROOM_TTL_HOURS = 48;
export const ROOM_MAX_MEMBERS = 20;
export const ROOM_MAX_MESSAGES = 300;
export const MESSAGE_PAGE_LIMIT = 100;
export const MESSAGE_MERGE_CAP = 300;

export const RECENT_ROOMS_STORAGE_KEY = "cscosmos:study-rooms:recent:v1";
export const RECENT_ROOMS_CAP = 10;
export const MEMBER_IDENTITY_STORAGE_PREFIX = "cscosmos:study-rooms:member:v1:";

/* -------------------------------------------------------------------------- */
/* Text safety helpers                                                        */
/* -------------------------------------------------------------------------- */

const INVISIBLE_CONTROL_SOURCE = "\\u200b\\u2060\\ufeff\\u202a-\\u202e\\u2066-\\u2069";
const INVISIBLE_CONTROL_PATTERN = new RegExp(`[${INVISIBLE_CONTROL_SOURCE}]`, "g");
const INVISIBLE_CONTROL_TEST = new RegExp(`[${INVISIBLE_CONTROL_SOURCE}]`);
// Control-character ranges are intentional here: user text is sanitized before storage/rendering.
// eslint-disable-next-line no-control-regex
const SINGLE_LINE_CONTROL_TEST = /[\u0000-\u001f\u007f-\u009f]/;
// eslint-disable-next-line no-control-regex
const SINGLE_LINE_CONTROL_PATTERN = /[\u0000-\u001f\u007f-\u009f]/g;
// eslint-disable-next-line no-control-regex
const MULTILINE_CONTROL_PATTERN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

function hasUnsafeControlCharacters(value: string): boolean {
  return INVISIBLE_CONTROL_TEST.test(value) || SINGLE_LINE_CONTROL_TEST.test(value);
}

export function stripControlCharacters(value: string): string {
  return value.replace(INVISIBLE_CONTROL_PATTERN, "").replace(MULTILINE_CONTROL_PATTERN, "");
}

const EMAIL_LIKE_PATTERN = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

export function looksLikeEmail(value: string): boolean {
  return EMAIL_LIKE_PATTERN.test(value);
}

/* -------------------------------------------------------------------------- */
/* Room codes                                                                 */
/* -------------------------------------------------------------------------- */

const ROOM_CODE_PATTERN = new RegExp(
  `^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_MIN_LENGTH},${ROOM_CODE_MAX_LENGTH}}$`
);

export type RandomByteSource = (size: number) => Uint8Array;

/**
 * Generate an unambiguous room code (no I, O, 0, or 1). The 32-character
 * alphabet divides 256 evenly, so `byte % 32` is unbiased.
 */
export function generateRoomCode(
  randomSource: RandomByteSource,
  length: number = ROOM_CODE_LENGTH
): string {
  if (
    !Number.isInteger(length) ||
    length < ROOM_CODE_MIN_LENGTH ||
    length > ROOM_CODE_MAX_LENGTH
  ) {
    throw new Error("Room code length is out of range.");
  }

  const charsetSize = ROOM_CODE_ALPHABET.length;
  const limit = 256 - (256 % charsetSize);
  let pool: Uint8Array = new Uint8Array(0);
  let index = 0;
  let code = "";

  while (code.length < length) {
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
    code += ROOM_CODE_ALPHABET[byte % charsetSize];
  }

  return code;
}

export function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toUpperCase();
  return ROOM_CODE_PATTERN.test(normalized) ? normalized : null;
}

export function isValidRoomCode(raw: unknown): boolean {
  return normalizeRoomCode(raw) !== null;
}

/* -------------------------------------------------------------------------- */
/* Identifiers                                                                */
/* -------------------------------------------------------------------------- */

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidString(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value.trim());
}

export function normalizeMemberId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  return UUID_PATTERN.test(trimmed) ? trimmed : null;
}

/* -------------------------------------------------------------------------- */
/* Room name, display name, message body                                      */
/* -------------------------------------------------------------------------- */

export function validateRoomName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return fail("Room name must be text.");
  if (hasUnsafeControlCharacters(raw)) {
    return fail("Room name must be a single line without control characters.");
  }
  const value = raw.trim();
  if (value.length < ROOM_NAME_MIN_LENGTH) return fail("Room name is required.");
  if (value.length > ROOM_NAME_MAX_LENGTH) {
    return fail(`Room name must be ${ROOM_NAME_MAX_LENGTH} characters or fewer.`);
  }
  return ok(value);
}

export function validateDisplayName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return fail("Display name must be text.");
  const value = raw
    .replace(INVISIBLE_CONTROL_PATTERN, "")
    .replace(SINGLE_LINE_CONTROL_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (value.length === 0) return fail("Enter a display name.");
  if (looksLikeEmail(value)) {
    return fail("Use a nickname, not an email address.");
  }
  if (value.length > DISPLAY_NAME_MAX_LENGTH) {
    return fail(`Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`);
  }
  return ok(value);
}

export function validateMessageBody(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return fail("Message must be text.");
  const value = raw
    .replace(/\r\n?/g, "\n")
    .replace(INVISIBLE_CONTROL_PATTERN, "")
    .replace(MULTILINE_CONTROL_PATTERN, "")
    .trim();
  if (value.length < MESSAGE_BODY_MIN_LENGTH) return fail("Message cannot be empty.");
  if (value.length > MESSAGE_BODY_MAX_LENGTH) {
    return fail(`Message must be ${MESSAGE_BODY_MAX_LENGTH} characters or fewer.`);
  }
  return ok(value);
}

/* -------------------------------------------------------------------------- */
/* Topic registry & validation                                                */
/* -------------------------------------------------------------------------- */

export interface StudyRoomTopicCatalogEntry {
  slug: string;
  name: string;
  canonicalPath: string;
  domain: string;
  domainName: string;
}

export interface ResolvedRoomTopic {
  topicPath: string;
  topicTitle: string;
  topicDomain: string | null;
  topicSlug: string | null;
  isKnownTopic: boolean;
  status: "active" | "coming-soon" | null;
}

interface RegistryTopic {
  slug: string;
  name: string;
  canonicalPath: string;
  domain: string;
  status: "active" | "coming-soon";
}

const domainNames = new Map(domains.map((domain) => [domain.domainKey, domain.name]));
const topicsByCanonicalPath = new Map<string, RegistryTopic>();
const activeTopicsBySlug = new Map<string, RegistryTopic>();

for (const topic of topics) {
  const entry: RegistryTopic = {
    slug: topic.slug,
    name: topic.name,
    canonicalPath: topic.canonicalPath,
    domain: topic.domain,
    status: topic.status,
  };
  if (!topicsByCanonicalPath.has(entry.canonicalPath)) {
    topicsByCanonicalPath.set(entry.canonicalPath, entry);
  }
  if (entry.status === "active" && !activeTopicsBySlug.has(entry.slug)) {
    activeTopicsBySlug.set(entry.slug, entry);
  }
}

/** Trimmed active topic catalog for the lobby picker (serializable across RSC). */
export function getStudyRoomTopicCatalog(): StudyRoomTopicCatalogEntry[] {
  return Array.from(activeTopicsBySlug.values())
    .map((entry) => ({
      slug: entry.slug,
      name: entry.name,
      canonicalPath: entry.canonicalPath,
      domain: entry.domain,
      domainName: domainNames.get(entry.domain as (typeof domains)[number]["domainKey"]) ?? entry.domain,
    }))
    .sort((left, right) => {
      const a = left.name.toLowerCase();
      const b = right.name.toLowerCase();
      if (a < b) return -1;
      if (a > b) return 1;
      return left.canonicalPath.localeCompare(right.canonicalPath);
    });
}

export function getRegistryTopicByPath(path: string): RegistryTopic | null {
  const entry = topicsByCanonicalPath.get(path);
  return entry ? { ...entry } : null;
}

const TOPIC_PATH_PATTERN =
  /^\/[A-Za-z0-9][A-Za-z0-9._~-]*(?:\/[A-Za-z0-9][A-Za-z0-9._~-]*)*$/;

export function validateTopicPath(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return fail("Topic path must be text.");
  const value = raw.trim();
  if (value.length === 0) return fail("Topic path is required.");
  if (value.length > TOPIC_PATH_MAX_LENGTH) {
    return fail(`Topic path must be ${TOPIC_PATH_MAX_LENGTH} characters or fewer.`);
  }
  if (!value.startsWith("/")) return fail("Topic path must start with /.");
  if (value.includes("//") || value.includes("\\") || value.includes("://")) {
    return fail("Topic path must be a local path without a protocol or double slashes.");
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f\s]/.test(value)) {
    return fail("Topic path cannot contain spaces or control characters.");
  }
  if (!TOPIC_PATH_PATTERN.test(value)) {
    return fail("Topic path contains unsupported characters.");
  }
  return ok(value);
}

export function validateTopicTitle(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") return fail("Topic title must be text.");
  if (hasUnsafeControlCharacters(raw)) {
    return fail("Topic title must be a single line without control characters.");
  }
  const value = raw.replace(/\s+/g, " ").trim();
  if (value.length === 0) return fail("Topic title is required.");
  if (value.length > TOPIC_TITLE_MAX_LENGTH) {
    return fail(`Topic title must be ${TOPIC_TITLE_MAX_LENGTH} characters or fewer.`);
  }
  return ok(value);
}

export function validateTopicDomain(raw: unknown): ValidationResult<string | null> {
  if (raw === undefined || raw === null) return ok(null);
  if (typeof raw !== "string") return fail("Topic domain must be text.");
  const value = raw.trim().toLowerCase();
  if (value.length === 0) return ok(null);
  if (value.length > TOPIC_DOMAIN_MAX_LENGTH) {
    return fail(`Topic domain must be ${TOPIC_DOMAIN_MAX_LENGTH} characters or fewer.`);
  }
  if (!/^[a-z0-9][a-z0-9 -]*$/.test(value)) {
    return fail("Topic domain contains unsupported characters.");
  }
  return ok(value);
}

export function deriveTopicTitleFromPath(path: string): string {
  const segments = path.split("/").filter((segment) => segment.length > 0);
  const last = segments[segments.length - 1] ?? "Study topic";
  const words = last
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)([a-z])/g, (_match, prefix: string, char: string) => `${prefix}${char.toUpperCase()}`);
  const title = words || "Study topic";
  return title.slice(0, TOPIC_TITLE_MAX_LENGTH);
}

export function resolveRoomTopic(input: {
  topicPath: unknown;
  topicTitle?: unknown;
  topicDomain?: unknown;
}): ValidationResult<ResolvedRoomTopic> {
  const pathResult = validateTopicPath(input.topicPath);
  if (!pathResult.ok) return pathResult;
  const topicPath = pathResult.value;
  const known = topicsByCanonicalPath.get(topicPath);

  if (known) {
    return ok({
      topicPath: known.canonicalPath,
      topicTitle: known.name,
      topicDomain: known.domain,
      topicSlug: known.slug,
      isKnownTopic: true,
      status: known.status,
    });
  }

  const domainResult = validateTopicDomain(input.topicDomain);
  if (!domainResult.ok) return domainResult;

  let topicTitle: string;
  const rawTitle = input.topicTitle;
  if (rawTitle === undefined || rawTitle === null || (typeof rawTitle === "string" && rawTitle.trim() === "")) {
    topicTitle = deriveTopicTitleFromPath(topicPath);
  } else {
    const titleResult = validateTopicTitle(rawTitle);
    if (!titleResult.ok) return titleResult;
    topicTitle = titleResult.value;
  }

  return ok({
    topicPath,
    topicTitle,
    topicDomain: domainResult.value,
    topicSlug: null,
    isKnownTopic: false,
    status: null,
  });
}

/* -------------------------------------------------------------------------- */
/* Steps                                                                      */
/* -------------------------------------------------------------------------- */

export function validateStepCount(raw: unknown): ValidationResult<number> {
  if (typeof raw !== "number" || !Number.isInteger(raw)) {
    return fail("Step count must be a whole number.");
  }
  if (raw < STEP_COUNT_MIN || raw > STEP_COUNT_MAX) {
    return fail(`Step count must be between ${STEP_COUNT_MIN} and ${STEP_COUNT_MAX}.`);
  }
  return ok(raw);
}

export function validateStepIndex(raw: unknown, stepCount: number): ValidationResult<number> {
  const count = Number.isInteger(stepCount) && stepCount > 0 ? stepCount : STEP_COUNT_MIN;
  if (typeof raw !== "number" || !Number.isInteger(raw)) {
    return fail("Step index must be a whole number.");
  }
  if (raw < 0 || raw > count - 1) {
    return fail(`Step index must be between 0 and ${count - 1}.`);
  }
  return ok(raw);
}

export function resolveStepTarget(
  currentStep: number,
  stepCount: number,
  action: { stepIndex?: unknown; delta?: unknown }
): ValidationResult<number> {
  const count = Math.min(STEP_COUNT_MAX, Math.max(STEP_COUNT_MIN, Math.floor(Number.isFinite(stepCount) ? stepCount : STEP_COUNT_MIN)));
  if (action.stepIndex !== undefined && action.stepIndex !== null) {
    return validateStepIndex(action.stepIndex, count);
  }
  if (action.delta !== undefined && action.delta !== null) {
    if (typeof action.delta !== "number" || !Number.isInteger(action.delta)) {
      return fail("Step direction must be a whole number.");
    }
    if (Math.abs(action.delta) > STEP_COUNT_MAX) {
      return fail("Step direction is out of range.");
    }
    const base = Math.min(count - 1, Math.max(0, Math.floor(Number.isFinite(currentStep) ? currentStep : 0)));
    const next = Math.min(count - 1, Math.max(0, base + action.delta));
    return ok(next);
  }
  return fail("Provide a step index or direction.");
}

const STEP_LABEL_SETS: Record<number, readonly string[]> = {
  3: ["Overview", "Explore", "Practice"],
  4: ["Overview", "Explore", "Practice", "Recap"],
  5: ["Overview", "Explore", "Practice", "Check", "Recap"],
};

export function getStepLabel(stepIndex: number, stepCount: number): string {
  const count = Math.max(1, Math.trunc(Number.isFinite(stepCount) ? stepCount : 1));
  const index = Math.min(count - 1, Math.max(0, Math.trunc(Number.isFinite(stepIndex) ? stepIndex : 0)));
  const labels = STEP_LABEL_SETS[count];
  return labels?.[index] ?? `Step ${index + 1}`;
}

/* -------------------------------------------------------------------------- */
/* Timer helpers                                                              */
/* -------------------------------------------------------------------------- */

export type TimeInput = Date | string | number;

export interface TimerState {
  running: boolean;
  startedAt: string | null;
  remainingSeconds: number;
  durationSeconds: number;
}

export type TimerStatus = "ready" | "running" | "paused" | "done";

export interface ComputedTimer {
  durationSeconds: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  expired: boolean;
  running: boolean;
  status: TimerStatus;
}

export type TimerAction =
  | { type: "start" }
  | { type: "pause" }
  | { type: "reset" }
  | { type: "set"; durationSeconds: number }
  | { type: "adjust"; deltaSeconds: number };

function toMillis(value: TimeInput | null | undefined): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value);
  return NaN;
}

function finiteOr(value: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function validateTimerDurationSeconds(raw: unknown): ValidationResult<number> {
  if (typeof raw !== "number" || !Number.isInteger(raw)) {
    return fail("Timer duration must be a whole number of seconds.");
  }
  if (raw < TIMER_MIN_SECONDS || raw > TIMER_MAX_SECONDS) {
    return fail("Focus timer must be between 5 and 180 minutes.");
  }
  return ok(raw);
}

/**
 * Derive the live timer from stored state. `remainingSeconds` in state is the
 * base remaining at `startedAt` (when running) or at the last pause/reset/set.
 */
export function computeTimer(
  state: TimerState,
  now: TimeInput = new Date()
): ComputedTimer {
  const duration = Math.max(0, Math.floor(finiteOr(state.durationSeconds, 0)));
  const base = Math.min(duration, Math.max(0, Math.floor(finiteOr(state.remainingSeconds, 0))));
  const nowMs = toMillis(now);
  const startMs = state.startedAt ? toMillis(state.startedAt) : NaN;

  let remaining = base;
  if (state.running && Number.isFinite(startMs) && Number.isFinite(nowMs)) {
    const elapsedSinceStart = Math.max(0, Math.floor((nowMs - startMs) / 1000));
    remaining = Math.max(0, base - elapsedSinceStart);
  }

  const expired = remaining <= 0;
  let status: TimerStatus;
  if (expired) {
    status = "done";
  } else if (state.running) {
    status = "running";
  } else if (remaining >= duration) {
    status = "ready";
  } else {
    status = "paused";
  }

  return {
    durationSeconds: duration,
    remainingSeconds: remaining,
    elapsedSeconds: Math.max(0, duration - remaining),
    expired,
    running: Boolean(state.running),
    status,
  };
}

export function formatTimerClock(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Pure timer transition math shared by the host PATCH route and tests.
 * `now` is the authoritative clock for the transition.
 */
export function applyTimerAction(
  state: TimerState,
  action: TimerAction,
  now: TimeInput = new Date()
): TimerState {
  const rawNowMs = toMillis(now);
  const nowMs = Number.isFinite(rawNowMs) ? rawNowMs : Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const duration = Math.max(0, Math.floor(finiteOr(state.durationSeconds, 0)));
  const current = computeTimer({ ...state, durationSeconds: duration }, nowMs);

  switch (action.type) {
    case "start": {
      const startIsValid = Boolean(state.startedAt) && Number.isFinite(toMillis(state.startedAt));
      if (state.running && startIsValid && current.status === "running") {
        return {
          running: true,
          startedAt: state.startedAt,
          remainingSeconds: Math.min(duration, Math.max(0, Math.floor(finiteOr(state.remainingSeconds, 0)))),
          durationSeconds: duration,
        };
      }
      const nextRemaining =
        current.status === "done" || current.remainingSeconds <= 0
          ? duration
          : current.remainingSeconds;
      return {
        running: true,
        startedAt: nowIso,
        remainingSeconds: nextRemaining,
        durationSeconds: duration,
      };
    }
    case "pause":
      return {
        running: false,
        startedAt: null,
        remainingSeconds: current.remainingSeconds,
        durationSeconds: duration,
      };
    case "reset":
      return {
        running: false,
        startedAt: null,
        remainingSeconds: duration,
        durationSeconds: duration,
      };
    case "set": {
      const requested = action.durationSeconds;
      if (typeof requested !== "number" || !Number.isFinite(requested)) {
        return {
          running: false,
          startedAt: null,
          remainingSeconds: current.remainingSeconds,
          durationSeconds: duration,
        };
      }
      const nextDuration = Math.max(1, Math.floor(requested));
      return {
        running: false,
        startedAt: null,
        remainingSeconds: nextDuration,
        durationSeconds: nextDuration,
      };
    }
    case "adjust": {
      const delta =
        typeof action.deltaSeconds === "number" && Number.isFinite(action.deltaSeconds)
          ? Math.trunc(action.deltaSeconds)
          : 0;
      const target = Math.min(duration, Math.max(0, current.remainingSeconds + delta));
      if (target <= 0) {
        return {
          running: false,
          startedAt: null,
          remainingSeconds: 0,
          durationSeconds: duration,
        };
      }
      if (state.running) {
        return {
          running: true,
          startedAt: nowIso,
          remainingSeconds: target,
          durationSeconds: duration,
        };
      }
      return {
        running: false,
        startedAt: null,
        remainingSeconds: target,
        durationSeconds: duration,
      };
    }
    default:
      return {
        running: state.running,
        startedAt: state.startedAt,
        remainingSeconds: current.remainingSeconds,
        durationSeconds: duration,
      };
  }
}

/* -------------------------------------------------------------------------- */
/* Presence                                                                   */
/* -------------------------------------------------------------------------- */

export function isMemberActive(
  lastSeenAt: string | Date | null | undefined,
  now: TimeInput = new Date(),
  thresholdMs: number = PRESENCE_ACTIVE_MS
): boolean {
  if (lastSeenAt === null || lastSeenAt === undefined) return false;
  const seenMs = typeof lastSeenAt === "string" ? Date.parse(lastSeenAt) : lastSeenAt.getTime();
  const nowMs = toMillis(now);
  if (!Number.isFinite(seenMs) || !Number.isFinite(nowMs)) return false;
  return nowMs - seenMs < thresholdMs;
}

export function filterActiveMembers<T extends { lastSeenAt: string | Date }>(
  members: readonly T[],
  now: TimeInput = new Date(),
  thresholdMs: number = PRESENCE_ACTIVE_MS
): T[] {
  return members.filter((member) => isMemberActive(member.lastSeenAt, now, thresholdMs));
}

export function countActiveMembers(
  members: readonly { lastSeenAt: string | Date }[],
  now: TimeInput = new Date(),
  thresholdMs: number = PRESENCE_ACTIVE_MS
): number {
  return filterActiveMembers(members, now, thresholdMs).length;
}

/* -------------------------------------------------------------------------- */
/* Messages & cursors                                                         */
/* -------------------------------------------------------------------------- */

export interface ChatMessage {
  id: number;
  memberId: string;
  displayName: string;
  body: string;
  createdAt: string;
}

export type RoomMessageDto = ChatMessage;

/**
 * Merge message pages by id (incoming wins on duplicates), sort ascending by
 * id, and keep the newest `cap` messages.
 */
export function mergeMessages(
  existing: readonly ChatMessage[],
  incoming: readonly ChatMessage[],
  cap: number = MESSAGE_MERGE_CAP
): ChatMessage[] {
  const safeCap = Math.max(0, Math.floor(Number.isFinite(cap) ? cap : MESSAGE_MERGE_CAP));
  if (safeCap === 0) return [];
  const byId = new Map<number, ChatMessage>();
  for (const message of existing) {
    if (!message || !Number.isFinite(message.id)) continue;
    byId.set(message.id, message);
  }
  for (const message of incoming) {
    if (!message || !Number.isFinite(message.id)) continue;
    byId.set(message.id, message);
  }
  const sorted = Array.from(byId.values()).sort((left, right) => {
    if (left.id !== right.id) return left.id - right.id;
    const leftTime = Date.parse(left.createdAt);
    const rightTime = Date.parse(right.createdAt);
    if (Number.isFinite(leftTime) && Number.isFinite(rightTime) && leftTime !== rightTime) {
      return leftTime - rightTime;
    }
    return 0;
  });
  return sorted.length > safeCap ? sorted.slice(sorted.length - safeCap) : sorted;
}

export function nextMessageCursor(
  currentCursor: number,
  messages: readonly Pick<ChatMessage, "id">[]
): number {
  let cursor = Number.isFinite(currentCursor) && currentCursor > 0 ? Math.floor(currentCursor) : 0;
  for (const message of messages) {
    if (Number.isFinite(message.id) && message.id > cursor) {
      cursor = Math.floor(message.id);
    }
  }
  return cursor;
}

/** Parse a `since` query value. Absent or malformed values return null. */
export function parseMessageSince(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw >= 0 ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!/^\d{1,16}$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/* -------------------------------------------------------------------------- */
/* Room lifecycle                                                             */
/* -------------------------------------------------------------------------- */

export function computeRoomExpiryIso(
  now: TimeInput = new Date(),
  ttlHours: number = ROOM_TTL_HOURS
): string {
  const base = toMillis(now);
  const safeBase = Number.isFinite(base) ? base : Date.now();
  const safeHours = Number.isFinite(ttlHours) && ttlHours > 0 ? ttlHours : ROOM_TTL_HOURS;
  return new Date(safeBase + safeHours * 60 * 60 * 1000).toISOString();
}

export function isRoomExpired(
  expiresAt: string | Date | null | undefined,
  now: TimeInput = new Date()
): boolean {
  if (expiresAt === null || expiresAt === undefined) return true;
  const expiresMs = toMillis(expiresAt);
  const nowMs = toMillis(now);
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs)) return true;
  return expiresMs <= nowMs;
}

export function getRoomRemainingMs(
  expiresAt: string | Date | null | undefined,
  now: TimeInput = new Date()
): number {
  if (expiresAt === null || expiresAt === undefined) return 0;
  const expiresMs = toMillis(expiresAt);
  const nowMs = toMillis(now);
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, expiresMs - nowMs);
}

/* -------------------------------------------------------------------------- */
/* Host token hashing (server-side verification)                              */
/* -------------------------------------------------------------------------- */

export const HOST_TOKEN_MIN_LENGTH = 8;
export const HOST_TOKEN_MAX_LENGTH = 200;

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/** SHA-256 hash stored in Postgres; the raw host token is returned only once. */
export async function hashHostToken(token: string): Promise<string> {
  return sha256Hex(token);
}

/** Constant-time comparison for equal-length hex digests. */
export function timingSafeEqualHex(left: string, right: string): boolean {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

export async function verifyHostToken(token: unknown, storedHash: unknown): Promise<boolean> {
  if (typeof token !== "string" || token.length === 0 || token.length > 512) return false;
  if (typeof storedHash !== "string" || storedHash.trim().length === 0) return false;
  const computed = await sha256Hex(token);
  return timingSafeEqualHex(computed, storedHash);
}

/* -------------------------------------------------------------------------- */
/* Local storage helpers (pure parse/serialize, callers own localStorage)     */
/* -------------------------------------------------------------------------- */

export interface RecentRoom {
  code: string;
  name: string;
  topicTitle: string;
  topicPath: string;
  isHost: boolean;
  hostToken?: string;
  memberId?: string;
  displayName?: string;
  lastVisitedAt: string;
}

export interface RecentRoomInput {
  code: string;
  name: string;
  topicTitle: string;
  topicPath: string;
  isHost?: boolean;
  hostToken?: string;
  memberId?: string;
  displayName?: string;
  lastVisitedAt?: string;
}

export interface MemberIdentity {
  memberId: string;
  displayName: string;
}

export function memberIdentityStorageKey(code: string): string {
  const normalized = normalizeRoomCode(code) ?? String(code).trim().toUpperCase();
  return `${MEMBER_IDENTITY_STORAGE_PREFIX}${normalized}`;
}

function sanitizeStoredHostToken(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (value.length < HOST_TOKEN_MIN_LENGTH || value.length > HOST_TOKEN_MAX_LENGTH) return undefined;
  if (!/^[A-Za-z0-9._~-]+$/.test(value)) return undefined;
  return value;
}

function sanitizeStoredText(raw: unknown, maxLength: number): string | null {
  if (typeof raw !== "string") return null;
  const value = raw
    .replace(INVISIBLE_CONTROL_PATTERN, "")
    .replace(SINGLE_LINE_CONTROL_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (value.length === 0) return null;
  return value.slice(0, maxLength);
}

function sanitizeStoredIso(raw: unknown): string {
  if (typeof raw !== "string") return new Date(0).toISOString();
  const time = Date.parse(raw);
  return Number.isFinite(time) ? new Date(time).toISOString() : new Date(0).toISOString();
}

function sanitizeRecentRoom(raw: unknown): RecentRoom | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const code = normalizeRoomCode(record.code);
  if (!code) return null;
  const name = sanitizeStoredText(record.name, ROOM_NAME_MAX_LENGTH) ?? `Room ${code}`;
  const topicTitle = sanitizeStoredText(record.topicTitle, TOPIC_TITLE_MAX_LENGTH) ?? "Study topic";
  const pathResult = validateTopicPath(record.topicPath);
  const topicPath = pathResult.ok ? pathResult.value : "/";
  const hostToken = sanitizeStoredHostToken(record.hostToken);
  const memberId = normalizeMemberId(record.memberId) ?? undefined;
  const displayNameResult = validateDisplayName(record.displayName);
  const displayName = displayNameResult.ok ? displayNameResult.value : undefined;
  const entry: RecentRoom = {
    code,
    name,
    topicTitle,
    topicPath,
    isHost: record.isHost === true || Boolean(hostToken),
    lastVisitedAt: sanitizeStoredIso(record.lastVisitedAt),
  };
  if (hostToken) entry.hostToken = hostToken;
  if (memberId) entry.memberId = memberId;
  if (displayName) entry.displayName = displayName;
  return entry;
}

export function parseRecentRooms(
  raw: string | null,
  cap: number = RECENT_ROOMS_CAP
): RecentRoom[] {
  if (typeof raw !== "string" || raw.trim().length === 0) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const safeCap = Math.max(0, Math.floor(Number.isFinite(cap) ? cap : RECENT_ROOMS_CAP));
  if (safeCap === 0) return [];
  const seen = new Set<string>();
  const entries: RecentRoom[] = [];
  for (const item of parsed) {
    const entry = sanitizeRecentRoom(item);
    if (!entry || seen.has(entry.code)) continue;
    seen.add(entry.code);
    entries.push(entry);
  }
  entries.sort((left, right) => Date.parse(right.lastVisitedAt) - Date.parse(left.lastVisitedAt));
  return entries.slice(0, safeCap);
}

export function serializeRecentRooms(
  rooms: readonly RecentRoom[],
  cap: number = RECENT_ROOMS_CAP
): string {
  const safeCap = Math.max(0, Math.floor(Number.isFinite(cap) ? cap : RECENT_ROOMS_CAP));
  if (safeCap === 0) return "[]";
  const seen = new Set<string>();
  const cleaned: RecentRoom[] = [];
  for (const room of rooms) {
    const entry = sanitizeRecentRoom(room);
    if (!entry || seen.has(entry.code)) continue;
    seen.add(entry.code);
    cleaned.push(entry);
    if (cleaned.length >= safeCap) break;
  }
  return JSON.stringify(cleaned);
}

export function upsertRecentRoom(
  rooms: readonly RecentRoom[],
  entry: RecentRoomInput,
  cap: number = RECENT_ROOMS_CAP
): RecentRoom[] {
  const sanitized = sanitizeRecentRoom({
    ...entry,
    lastVisitedAt: entry.lastVisitedAt ?? new Date().toISOString(),
  });
  const current = parseRecentRooms(JSON.stringify(rooms), Number.MAX_SAFE_INTEGER);
  if (!sanitized) return current;
  const safeCap = Math.max(1, Math.floor(Number.isFinite(cap) ? cap : RECENT_ROOMS_CAP));
  const next = [sanitized, ...current.filter((room) => room.code !== sanitized.code)];
  return next.slice(0, safeCap);
}

export function removeRecentRoom(rooms: readonly RecentRoom[], code: string): RecentRoom[] {
  const normalized = normalizeRoomCode(code) ?? code.trim().toUpperCase();
  return rooms.filter((room) => room.code !== normalized);
}

export function parseMemberIdentity(raw: string | null): MemberIdentity | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const memberId = normalizeMemberId(record.memberId);
  const displayName = validateDisplayName(record.displayName);
  if (!memberId || !displayName.ok) return null;
  return { memberId, displayName: displayName.value };
}

export function serializeMemberIdentity(identity: MemberIdentity): string {
  return JSON.stringify({ memberId: identity.memberId, displayName: identity.displayName });
}

/* -------------------------------------------------------------------------- */
/* Shared DTO shapes (type-only for client components)                        */
/* -------------------------------------------------------------------------- */

export type RoomRole = "host" | "member";

export interface RoomStateDto {
  code: string;
  name: string;
  topicPath: string;
  topicTitle: string;
  topicDomain: string | null;
  stepIndex: number;
  stepCount: number;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export interface RoomTimerDto {
  running: boolean;
  startedAt: string | null;
  /** Stored base remaining; use computeTimer with server offset for live tick. */
  remainingSeconds: number;
  durationSeconds: number;
  status: TimerStatus;
  expired: boolean;
  elapsedSeconds: number;
  remainingAtServerTime: number;
}

export interface RoomMemberDto {
  memberId: string;
  displayName: string;
  role: RoomRole;
  isHost: boolean;
  joinedAt: string;
  lastSeenAt: string;
  active: boolean;
}

export interface RoomPollResponse {
  ok: true;
  room: RoomStateDto;
  timer: RoomTimerDto;
  serverTime: string;
  members: RoomMemberDto[];
  messages: RoomMessageDto[];
  latestMessageId: number;
  activeMemberCount: number;
}

export interface RoomJoinResponse {
  ok: true;
  room: RoomStateDto;
  timer: RoomTimerDto;
  serverTime: string;
  members: RoomMemberDto[];
  activeMemberCount: number;
}

export interface RoomActionResponse {
  ok: true;
  room: RoomStateDto;
  timer: RoomTimerDto;
  serverTime: string;
}

export interface RoomCreateResponse {
  ok: true;
  room: RoomStateDto;
  hostToken: string;
  memberId: string;
}

export interface RoomMessageResponse {
  ok: true;
  message: RoomMessageDto;
}

export interface RoomLeaveResponse {
  ok: true;
  left: boolean;
}

export interface RoomDeleteResponse {
  ok: true;
  ended: boolean;
}

export interface RoomApiError {
  ok: false;
  error: string;
  code?: string;
}
