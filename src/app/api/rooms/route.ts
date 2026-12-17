import { randomBytes, randomUUID } from "crypto";
import type { PoolClient } from "pg";
import type { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import {
  ROOM_TTL_HOURS,
  generateRoomCode,
  hashHostToken,
  normalizeMemberId,
  resolveRoomTopic,
  validateDisplayName,
  validateRoomName,
  validateStepCount,
  validateTimerDurationSeconds,
  type RoomCreateResponse,
} from "@/lib/study-rooms";
import {
  ROOM_COLUMNS,
  cleanupExpiredRoomsBestEffort,
  enforceRoomRateLimit,
  logRoomDbError,
  readJsonObject,
  requireDatabase,
  rollbackQuietly,
  roomError,
  roomJson,
  roomUnavailable,
  serializeRoom,
  type RoomRow,
} from "./_helpers";

export const dynamic = "force-dynamic";

const CREATE_RATE_LIMIT_IP = 20;
const CREATE_RATE_LIMIT_MEMBER = 10;
const CREATE_RATE_WINDOW_SECONDS = 60 * 60;
const CODE_RETRY_ATTEMPTS = 10;

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return roomError("Cross-origin requests are not allowed.", 403, "forbidden");
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  const nameResult = validateRoomName(body.name);
  if (!nameResult.ok) return roomError(nameResult.error, 400, "invalid_name");

  const topicResult = resolveRoomTopic({
    topicPath: body.topicPath,
    topicTitle: body.topicTitle,
    topicDomain: body.topicDomain,
  });
  if (!topicResult.ok) return roomError(topicResult.error, 400, "invalid_topic");

  const stepCountResult = validateStepCount(body.stepCount);
  if (!stepCountResult.ok) return roomError(stepCountResult.error, 400, "invalid_step_count");

  const timerResult = validateTimerDurationSeconds(body.timerDurationSeconds);
  if (!timerResult.ok) return roomError(timerResult.error, 400, "invalid_timer_duration");

  const displayNameResult = validateDisplayName(body.displayName);
  if (!displayNameResult.ok) {
    return roomError(displayNameResult.error, 400, "invalid_display_name");
  }

  let memberId: string;
  const rawMemberId = body.memberId;
  if (rawMemberId === undefined || rawMemberId === null || rawMemberId === "") {
    memberId = randomUUID();
  } else {
    const normalized = normalizeMemberId(rawMemberId);
    if (!normalized) return roomError("Invalid member ID.", 400, "invalid_member");
    memberId = normalized;
  }

  const ip = getClientIp(request);
  const limitedIp = await enforceRoomRateLimit(
    `rooms:create:ip:${ip}`,
    CREATE_RATE_LIMIT_IP,
    CREATE_RATE_WINDOW_SECONDS
  );
  if (limitedIp) return limitedIp;
  const limitedMember = await enforceRoomRateLimit(
    `rooms:create:member:${memberId}`,
    CREATE_RATE_LIMIT_MEMBER,
    CREATE_RATE_WINDOW_SECONDS
  );
  if (limitedMember) return limitedMember;

  const hostToken = randomBytes(32).toString("base64url");
  let hostTokenHash: string;
  try {
    hostTokenHash = await hashHostToken(hostToken);
  } catch (error) {
    logRoomDbError("hash host token", error);
    return roomUnavailable();
  }

  let client: PoolClient | null = null;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");

    const roomId = randomUUID();
    let created: RoomRow | null = null;
    for (let attempt = 0; attempt < CODE_RETRY_ATTEMPTS && !created; attempt += 1) {
      const code = generateRoomCode((size) => randomBytes(size));
      const inserted = await client.query<RoomRow>(
        `INSERT INTO cscosmos_study_rooms
           (id, code, name, topic_path, topic_title, topic_domain, host_token_hash,
            step_index, step_count, timer_duration_seconds, timer_remaining_seconds,
            timer_running, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, $9, $9, FALSE,
                 NOW() + ($10::int * INTERVAL '1 hour'))
         ON CONFLICT (code) DO NOTHING
         RETURNING ${ROOM_COLUMNS}`,
        [
          roomId,
          code,
          nameResult.value,
          topicResult.value.topicPath,
          topicResult.value.topicTitle,
          topicResult.value.topicDomain,
          hostTokenHash,
          stepCountResult.value,
          timerResult.value,
          ROOM_TTL_HOURS,
        ]
      );
      created = inserted.rows[0] ?? null;
    }

    if (!created) {
      await rollbackQuietly(client);
      logRoomDbError("create code retry", new Error("Room code retry exhausted"));
      return roomUnavailable();
    }

    await client.query(
      `INSERT INTO cscosmos_study_room_members
         (room_id, member_id, display_name, role, last_seen_at, joined_at)
       VALUES ($1, $2, $3, 'host', NOW(), NOW())`,
      [created.id, memberId, displayNameResult.value]
    );
    await client.query("COMMIT");

    await cleanupExpiredRoomsBestEffort();

    const payload: RoomCreateResponse = {
      ok: true,
      room: serializeRoom(created),
      hostToken,
      memberId,
    };
    return roomJson(payload, 201);
  } catch (error) {
    if (client) await rollbackQuietly(client);
    logRoomDbError("create", error);
    return roomUnavailable();
  } finally {
    client?.release();
  }
}
