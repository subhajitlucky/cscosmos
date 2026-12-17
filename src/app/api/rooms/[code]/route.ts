import type { PoolClient } from "pg";
import type { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import {
  MESSAGE_PAGE_LIMIT,
  applyTimerAction,
  isRoomExpired,
  normalizeMemberId,
  normalizeRoomCode,
  parseMessageSince,
  resolveRoomTopic,
  resolveStepTarget,
  validateRoomName,
  validateStepCount,
  validateTimerDurationSeconds,
  verifyHostToken,
  type RoomActionResponse,
  type RoomDeleteResponse,
  type RoomPollResponse,
  type TimerState,
} from "@/lib/study-rooms";
import {
  ROOM_COLUMNS,
  enforceRoomRateLimit,
  fetchActiveMembers,
  getHostToken,
  hostRequiredResponse,
  logRoomDbError,
  notMemberResponse,
  readJsonObject,
  requireDatabase,
  rollbackQuietly,
  roomEndedResponse,
  roomError,
  roomJson,
  roomNotFoundResponse,
  roomUnavailable,
  serializeMessage,
  serializeRoom,
  serializeTimer,
  timerStateFromRow,
  toDate,
  toIsoRequired,
  toRoomPayload,
  type RoomMessageRow,
  type RoomRow,
} from "../_helpers";

export const dynamic = "force-dynamic";

const POLL_RATE_LIMIT = 150;
const POLL_RATE_WINDOW_SECONDS = 60;
const ACTION_RATE_LIMIT = 180;
const ACTION_RATE_WINDOW_SECONDS = 10 * 60;
const DELETE_RATE_LIMIT = 60;
const DELETE_RATE_WINDOW_SECONDS = 10 * 60;
const MAX_TIMER_ADJUST_SECONDS = 60 * 60;

type CodeContext = { params: Promise<{ code: string }> };

export async function GET(request: NextRequest, { params }: CodeContext) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (!code) return roomNotFoundResponse();

  const ip = getClientIp(request);
  const url = new URL(request.url);
  const rawMemberId = url.searchParams.get("memberId");
  const hasMemberId = rawMemberId !== null && rawMemberId.trim() !== "";
  const memberId = hasMemberId ? normalizeMemberId(rawMemberId) : null;

  const limited = await enforceRoomRateLimit(
    memberId ? `rooms:poll:member:${memberId}` : `rooms:poll:ip:${ip}`,
    POLL_RATE_LIMIT,
    POLL_RATE_WINDOW_SECONDS
  );
  if (limited) return limited;

  try {
    const pool = getPool();
    const result = await pool.query<RoomRow>(
      `SELECT ${ROOM_COLUMNS}, NOW() AS db_now
       FROM cscosmos_study_rooms
       WHERE code = $1`,
      [code]
    );
    const room = result.rows[0];
    if (!room) return roomNotFoundResponse();

    const now = toDate(room.db_now);
    if (isRoomExpired(room.expires_at, now)) return roomEndedResponse();

    if (hasMemberId) {
      if (!memberId) return notMemberResponse();
      const seen = await pool.query(
        `UPDATE cscosmos_study_room_members
         SET last_seen_at = NOW()
         WHERE room_id = $1 AND member_id = $2
         RETURNING member_id`,
        [room.id, memberId]
      );
      if ((seen.rowCount ?? 0) === 0) return notMemberResponse();
    }

    const sinceParam = url.searchParams.get("since");
    const since = sinceParam === null ? null : parseMessageSince(sinceParam);

    const messagesPromise =
      since !== null
        ? pool.query<RoomMessageRow>(
            `SELECT id, member_id, display_name, body, created_at
             FROM cscosmos_study_room_messages
             WHERE room_id = $1 AND id > $2::bigint
             ORDER BY id ASC
             LIMIT $3`,
            [room.id, since, MESSAGE_PAGE_LIMIT]
          )
        : pool.query<RoomMessageRow>(
            `SELECT id, member_id, display_name, body, created_at
             FROM (
               SELECT id, member_id, display_name, body, created_at
               FROM cscosmos_study_room_messages
               WHERE room_id = $1
               ORDER BY id DESC
               LIMIT $2
             ) recent
             ORDER BY id ASC`,
            [room.id, MESSAGE_PAGE_LIMIT]
          );

    const [messageResult, members] = await Promise.all([
      messagesPromise,
      fetchActiveMembers(room.id, now),
    ]);

    const messages = messageResult.rows.map(serializeMessage);
    const latestMessageId =
      messages.length > 0
        ? messages[messages.length - 1]!.id
        : since !== null
          ? since
          : 0;

    const { room: roomDto, timer } = toRoomPayload(room, now);
    const payload: RoomPollResponse = {
      ok: true,
      room: roomDto,
      timer,
      serverTime: toIsoRequired(now),
      members,
      messages,
      latestMessageId,
      activeMemberCount: members.length,
    };
    return roomJson(payload);
  } catch (error) {
    logRoomDbError("poll", error);
    return roomUnavailable();
  }
}

export async function PATCH(request: NextRequest, { params }: CodeContext) {
  if (!isSameOriginRequest(request)) {
    return roomError("Cross-origin requests are not allowed.", 403, "forbidden");
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (!code) return roomNotFoundResponse();

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  const hostToken = getHostToken(request, body);
  if (!hostToken) return hostRequiredResponse();

  const limited = await enforceRoomRateLimit(
    `rooms:action:ip:${getClientIp(request)}`,
    ACTION_RATE_LIMIT,
    ACTION_RATE_WINDOW_SECONDS
  );
  if (limited) return limited;

  const type = body.type;
  if (type !== "step" && type !== "timer" && type !== "topic" && type !== "rename") {
    return roomError("Unsupported room action.", 400, "invalid_action");
  }

  let client: PoolClient | null = null;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");

    const roomResult = await client.query<RoomRow>(
      `SELECT ${ROOM_COLUMNS}, NOW() AS db_now
       FROM cscosmos_study_rooms
       WHERE code = $1
       FOR UPDATE`,
      [code]
    );
    const room = roomResult.rows[0];
    if (!room) {
      await rollbackQuietly(client);
      return roomNotFoundResponse();
    }

    const now = toDate(room.db_now);
    if (isRoomExpired(room.expires_at, now)) {
      await rollbackQuietly(client);
      return roomEndedResponse();
    }

    const validHost = await verifyHostToken(hostToken, room.host_token_hash);
    if (!validHost) {
      await rollbackQuietly(client);
      return hostRequiredResponse();
    }

    let updated: RoomRow | null = null;

    if (type === "step") {
      const target = resolveStepTarget(room.step_index, room.step_count, {
        stepIndex: body.stepIndex,
        delta: body.delta,
      });
      if (!target.ok) {
        await rollbackQuietly(client);
        return roomError(target.error, 400, "invalid_step");
      }
      const result = await client.query<RoomRow>(
        `UPDATE cscosmos_study_rooms
         SET step_index = $2, updated_at = NOW()
         WHERE id = $1
         RETURNING ${ROOM_COLUMNS}`,
        [room.id, target.value]
      );
      updated = result.rows[0] ?? null;
    } else if (type === "timer") {
      const timerAction = body.action;
      const state = timerStateFromRow(room);
      let next: TimerState;
      if (timerAction === "set") {
        const durationResult = validateTimerDurationSeconds(body.durationSeconds);
        if (!durationResult.ok) {
          await rollbackQuietly(client);
          return roomError(durationResult.error, 400, "invalid_timer_duration");
        }
        next = applyTimerAction(
          state,
          { type: "set", durationSeconds: durationResult.value },
          now
        );
      } else if (timerAction === "adjust") {
        if (
          typeof body.deltaSeconds !== "number" ||
          !Number.isInteger(body.deltaSeconds) ||
          Math.abs(body.deltaSeconds) > MAX_TIMER_ADJUST_SECONDS
        ) {
          await rollbackQuietly(client);
          return roomError(
            "Timer adjustment must be a whole number of seconds within 60 minutes.",
            400,
            "invalid_timer_adjustment"
          );
        }
        next = applyTimerAction(
          state,
          { type: "adjust", deltaSeconds: body.deltaSeconds },
          now
        );
      } else if (
        timerAction === "start" ||
        timerAction === "pause" ||
        timerAction === "reset"
      ) {
        next = applyTimerAction(state, { type: timerAction }, now);
      } else {
        await rollbackQuietly(client);
        return roomError("Unsupported timer action.", 400, "invalid_timer_action");
      }

      const result = await client.query<RoomRow>(
        `UPDATE cscosmos_study_rooms
         SET timer_running = $2,
             timer_started_at = $3,
             timer_remaining_seconds = $4,
             timer_duration_seconds = $5,
             updated_at = NOW()
         WHERE id = $1
         RETURNING ${ROOM_COLUMNS}`,
        [
          room.id,
          next.running,
          next.startedAt,
          next.remainingSeconds,
          next.durationSeconds,
        ]
      );
      updated = result.rows[0] ?? null;
    } else if (type === "topic") {
      const topicResult = resolveRoomTopic({
        topicPath: body.topicPath,
        topicTitle: body.topicTitle,
        topicDomain: body.topicDomain,
      });
      if (!topicResult.ok) {
        await rollbackQuietly(client);
        return roomError(topicResult.error, 400, "invalid_topic");
      }
      let nextStepCount = Number(room.step_count);
      if (body.stepCount !== undefined && body.stepCount !== null) {
        const stepCountResult = validateStepCount(body.stepCount);
        if (!stepCountResult.ok) {
          await rollbackQuietly(client);
          return roomError(stepCountResult.error, 400, "invalid_step_count");
        }
        nextStepCount = stepCountResult.value;
      }
      const currentStep = Number.isFinite(room.step_index) ? Number(room.step_index) : 0;
      const nextStepIndex = Math.min(Math.max(0, currentStep), nextStepCount - 1);
      const result = await client.query<RoomRow>(
        `UPDATE cscosmos_study_rooms
         SET topic_path = $2,
             topic_title = $3,
             topic_domain = $4,
             step_count = $5,
             step_index = $6,
             updated_at = NOW()
         WHERE id = $1
         RETURNING ${ROOM_COLUMNS}`,
        [
          room.id,
          topicResult.value.topicPath,
          topicResult.value.topicTitle,
          topicResult.value.topicDomain,
          nextStepCount,
          nextStepIndex,
        ]
      );
      updated = result.rows[0] ?? null;
    } else {
      const nameResult = validateRoomName(body.name);
      if (!nameResult.ok) {
        await rollbackQuietly(client);
        return roomError(nameResult.error, 400, "invalid_name");
      }
      const result = await client.query<RoomRow>(
        `UPDATE cscosmos_study_rooms
         SET name = $2, updated_at = NOW()
         WHERE id = $1
         RETURNING ${ROOM_COLUMNS}`,
        [room.id, nameResult.value]
      );
      updated = result.rows[0] ?? null;
    }

    if (!updated) {
      await rollbackQuietly(client);
      return roomUnavailable();
    }

    await client.query("COMMIT");

    const payload: RoomActionResponse = {
      ok: true,
      room: serializeRoom(updated),
      timer: serializeTimer(updated, now),
      serverTime: toIsoRequired(now),
    };
    return roomJson(payload);
  } catch (error) {
    if (client) await rollbackQuietly(client);
    logRoomDbError("action", error);
    return roomUnavailable();
  } finally {
    client?.release();
  }
}

export async function DELETE(request: NextRequest, { params }: CodeContext) {
  if (!isSameOriginRequest(request)) {
    return roomError("Cross-origin requests are not allowed.", 403, "forbidden");
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (!code) return roomNotFoundResponse();

  let body: Record<string, unknown> | null = null;
  try {
    const raw: unknown = await request.json();
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      body = raw as Record<string, unknown>;
    }
  } catch {
    body = null;
  }

  const hostToken = getHostToken(request, body);
  if (!hostToken) return hostRequiredResponse();

  const limited = await enforceRoomRateLimit(
    `rooms:delete:ip:${getClientIp(request)}`,
    DELETE_RATE_LIMIT,
    DELETE_RATE_WINDOW_SECONDS
  );
  if (limited) return limited;

  let client: PoolClient | null = null;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");

    const roomResult = await client.query<RoomRow>(
      `SELECT ${ROOM_COLUMNS}, NOW() AS db_now
       FROM cscosmos_study_rooms
       WHERE code = $1
       FOR UPDATE`,
      [code]
    );
    const room = roomResult.rows[0];
    if (!room) {
      await rollbackQuietly(client);
      return roomNotFoundResponse();
    }

    const now = toDate(room.db_now);
    if (isRoomExpired(room.expires_at, now)) {
      await rollbackQuietly(client);
      return roomEndedResponse();
    }

    const validHost = await verifyHostToken(hostToken, room.host_token_hash);
    if (!validHost) {
      await rollbackQuietly(client);
      return hostRequiredResponse();
    }

    await client.query("DELETE FROM cscosmos_study_rooms WHERE id = $1", [room.id]);
    await client.query("COMMIT");

    const payload: RoomDeleteResponse = { ok: true, ended: true };
    return roomJson(payload);
  } catch (error) {
    if (client) await rollbackQuietly(client);
    logRoomDbError("delete", error);
    return roomUnavailable();
  } finally {
    client?.release();
  }
}
