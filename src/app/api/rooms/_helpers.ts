import type { PoolClient } from "pg";
import { NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  PRESENCE_THRESHOLD_SECONDS,
  ROOM_MAX_MESSAGES,
  computeTimer,
  isMemberActive,
  type RoomMemberDto,
  type RoomMessageDto,
  type RoomRole,
  type RoomStateDto,
  type RoomTimerDto,
  type TimerState,
} from "@/lib/study-rooms";

/* -------------------------------------------------------------------------- */
/* Row types                                                                  */
/* -------------------------------------------------------------------------- */

export interface RoomRow {
  id: string;
  code: string;
  name: string;
  topic_path: string;
  topic_title: string;
  topic_domain: string | null;
  host_token_hash: string;
  step_index: number;
  step_count: number;
  timer_duration_seconds: number;
  timer_started_at: Date | string | null;
  timer_remaining_seconds: number;
  timer_running: boolean;
  created_at: Date | string;
  updated_at: Date | string;
  expires_at: Date | string;
  db_now?: Date | string;
}

export interface RoomMemberRow {
  room_id?: string;
  member_id: string;
  display_name: string;
  role: string;
  last_seen_at: Date | string;
  joined_at: Date | string;
}

export interface RoomMessageRow {
  id: number | string;
  room_id?: string;
  member_id: string;
  display_name: string;
  body: string;
  created_at: Date | string;
}

export const ROOM_COLUMNS =
  "id, code, name, topic_path, topic_title, topic_domain, host_token_hash, step_index, step_count, timer_duration_seconds, timer_started_at, timer_remaining_seconds, timer_running, created_at, updated_at, expires_at";

/* -------------------------------------------------------------------------- */
/* Responses                                                                  */
/* -------------------------------------------------------------------------- */

export function roomJson<T>(
  payload: T,
  status = 200,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: { "Cache-Control": "no-store", ...extraHeaders },
  });
}

export function roomError(
  error: string,
  status: number,
  code?: string,
  extraHeaders?: Record<string, string>
): NextResponse {
  const body: { ok: false; error: string; code?: string } = { ok: false, error };
  if (code) body.code = code;
  return roomJson(body, status, extraHeaders);
}

export function roomUnavailable(): NextResponse {
  return roomError(
    "Study rooms are temporarily unavailable. Try again later.",
    503,
    "unavailable"
  );
}

export function notMemberResponse(): NextResponse {
  return roomJson({ ok: false, error: "Join the room first", code: "not_member" }, 403);
}

export function hostRequiredResponse(): NextResponse {
  return roomJson(
    { ok: false, error: "Only the room host can do that.", code: "host_required" },
    403
  );
}

export function roomNotFoundResponse(): NextResponse {
  return roomError("Room not found.", 404, "not_found");
}

export function roomEndedResponse(): NextResponse {
  return roomError("This room has ended.", 410, "room_ended");
}

export function requireDatabase(): NextResponse | null {
  return isDatabaseConfigured() ? null : roomUnavailable();
}

export function logRoomDbError(scope: string, error: unknown): void {
  console.error(`[rooms] ${scope} failed:`, error);
}

/* -------------------------------------------------------------------------- */
/* Request parsing & rate limits                                              */
/* -------------------------------------------------------------------------- */

export type JsonObjectResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export async function readJsonObject(request: Request): Promise<JsonObjectResult> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: roomError("Invalid request body.", 400, "invalid_body") };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, response: roomError("Invalid request body.", 400, "invalid_body") };
  }
  return { ok: true, value: raw as Record<string, unknown> };
}

/**
 * Best-effort fixed-window limit using the shared cscosmos_rate_limits table.
 * If the limiter itself fails (for example, the table is missing), the room
 * action is still allowed so the feature stays usable.
 */
export async function enforceRoomRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<NextResponse | null> {
  try {
    const result = await checkRateLimit(key, limit, windowSeconds);
    if (!result.allowed) {
      return roomError(
        "Too many requests. Please slow down and try again shortly.",
        429,
        "rate_limited",
        { "Retry-After": String(Math.max(1, result.retryAfterSeconds)) }
      );
    }
    return null;
  } catch (error) {
    console.warn(`[rooms] rate limit check failed (${key}):`, error);
    return null;
  }
}

export function getHostToken(
  request: Request,
  body?: Record<string, unknown> | null
): string | null {
  const headerToken = request.headers.get("x-room-host-token");
  if (headerToken && headerToken.trim().length > 0) return headerToken.trim();
  if (body && typeof body.hostToken === "string" && body.hostToken.trim().length > 0) {
    return body.hostToken.trim();
  }
  return null;
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "23505";
}

/* -------------------------------------------------------------------------- */
/* Serialization                                                              */
/* -------------------------------------------------------------------------- */

export function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toIsoRequired(value: Date | string): string {
  return toIso(value) ?? new Date(0).toISOString();
}

export function toDate(value: Date | string | null | undefined, fallback: Date = new Date()): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return fallback;
}

export function serializeRoom(row: RoomRow): RoomStateDto {
  return {
    code: row.code,
    name: row.name,
    topicPath: row.topic_path,
    topicTitle: row.topic_title,
    topicDomain: row.topic_domain ?? null,
    stepIndex: Number(row.step_index),
    stepCount: Number(row.step_count),
    createdAt: toIsoRequired(row.created_at),
    updatedAt: toIsoRequired(row.updated_at),
    expiresAt: toIsoRequired(row.expires_at),
  };
}

export function timerStateFromRow(row: RoomRow): TimerState {
  return {
    running: Boolean(row.timer_running),
    startedAt: toIso(row.timer_started_at),
    remainingSeconds: Number(row.timer_remaining_seconds),
    durationSeconds: Number(row.timer_duration_seconds),
  };
}

export function serializeTimer(row: RoomRow, now: Date): RoomTimerDto {
  const state = timerStateFromRow(row);
  const computed = computeTimer(state, now);
  return {
    running: state.running,
    startedAt: state.startedAt,
    remainingSeconds: state.remainingSeconds,
    durationSeconds: state.durationSeconds,
    status: computed.status,
    expired: computed.expired,
    elapsedSeconds: computed.elapsedSeconds,
    remainingAtServerTime: computed.remainingSeconds,
  };
}

export function serializeMember(row: RoomMemberRow, now: Date = new Date()): RoomMemberDto {
  const role: RoomRole = row.role === "host" ? "host" : "member";
  return {
    memberId: row.member_id,
    displayName: row.display_name,
    role,
    isHost: role === "host",
    joinedAt: toIsoRequired(row.joined_at),
    lastSeenAt: toIsoRequired(row.last_seen_at),
    active: isMemberActive(row.last_seen_at, now),
  };
}

export function serializeMessage(row: RoomMessageRow): RoomMessageDto {
  return {
    id: Number(row.id),
    memberId: row.member_id,
    displayName: row.display_name,
    body: row.body,
    createdAt: toIsoRequired(row.created_at),
  };
}

export function toRoomPayload(
  row: RoomRow,
  now: Date
): { room: RoomStateDto; timer: RoomTimerDto } {
  return { room: serializeRoom(row), timer: serializeTimer(row, now) };
}

/* -------------------------------------------------------------------------- */
/* Shared queries & best-effort maintenance                                   */
/* -------------------------------------------------------------------------- */

export async function fetchActiveMembers(
  roomId: string,
  now: Date
): Promise<RoomMemberDto[]> {
  const result = await getPool().query<RoomMemberRow>(
    `SELECT member_id, display_name, role, last_seen_at, joined_at
     FROM cscosmos_study_room_members
     WHERE room_id = $1
       AND last_seen_at > NOW() - ($2::int * INTERVAL '1 second')
     ORDER BY CASE WHEN role = 'host' THEN 0 ELSE 1 END, joined_at ASC, member_id ASC`,
    [roomId, PRESENCE_THRESHOLD_SECONDS]
  );
  return result.rows.map((row) => ({
    ...serializeMember(row, now),
    active: true,
  }));
}

export async function pruneRoomMessagesBestEffort(roomId: string): Promise<void> {
  try {
    await getPool().query(
      `DELETE FROM cscosmos_study_room_messages
       WHERE room_id = $1
         AND id NOT IN (
           SELECT id FROM cscosmos_study_room_messages
           WHERE room_id = $1
           ORDER BY id DESC
           LIMIT $2
         )`,
      [roomId, ROOM_MAX_MESSAGES]
    );
  } catch (error) {
    console.warn("[rooms] message prune failed:", error);
  }
}

export async function cleanupExpiredRoomsBestEffort(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    await getPool().query(
      `DELETE FROM cscosmos_study_rooms
       WHERE ctid IN (
         SELECT ctid FROM cscosmos_study_rooms
         WHERE expires_at <= NOW()
         LIMIT 25
       )`
    );
  } catch (error) {
    console.warn("[rooms] expired room cleanup failed:", error);
  }
}

export async function rollbackQuietly(client: PoolClient): Promise<void> {
  try {
    await client.query("ROLLBACK");
  } catch {
    // Ignore rollback errors; the transaction is already unusable.
  }
}
