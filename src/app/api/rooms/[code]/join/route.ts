import type { PoolClient } from "pg";
import type { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import {
  ROOM_MAX_MEMBERS,
  isRoomExpired,
  normalizeMemberId,
  normalizeRoomCode,
  validateDisplayName,
  type RoomJoinResponse,
} from "@/lib/study-rooms";
import {
  ROOM_COLUMNS,
  enforceRoomRateLimit,
  fetchActiveMembers,
  logRoomDbError,
  readJsonObject,
  requireDatabase,
  rollbackQuietly,
  roomEndedResponse,
  roomError,
  roomJson,
  roomNotFoundResponse,
  roomUnavailable,
  toDate,
  toIsoRequired,
  toRoomPayload,
  type RoomRow,
} from "../../_helpers";

export const dynamic = "force-dynamic";

const JOIN_RATE_LIMIT_IP = 120;
const JOIN_RATE_LIMIT_MEMBER = 60;
const JOIN_RATE_WINDOW_SECONDS = 10 * 60;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return roomError("Cross-origin requests are not allowed.", 403, "forbidden");
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value;

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (!code) return roomNotFoundResponse();

  const memberId = normalizeMemberId(body.memberId);
  if (!memberId) return roomError("Invalid member ID.", 400, "invalid_member");

  const displayNameResult = validateDisplayName(body.displayName);
  if (!displayNameResult.ok) {
    return roomError(displayNameResult.error, 400, "invalid_display_name");
  }

  const ip = getClientIp(request);
  const limitedIp = await enforceRoomRateLimit(
    `rooms:join:ip:${ip}`,
    JOIN_RATE_LIMIT_IP,
    JOIN_RATE_WINDOW_SECONDS
  );
  if (limitedIp) return limitedIp;
  const limitedMember = await enforceRoomRateLimit(
    `rooms:join:member:${memberId}`,
    JOIN_RATE_LIMIT_MEMBER,
    JOIN_RATE_WINDOW_SECONDS
  );
  if (limitedMember) return limitedMember;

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

    const existing = await client.query<{ role: string }>(
      `SELECT role FROM cscosmos_study_room_members
       WHERE room_id = $1 AND member_id = $2`,
      [room.id, memberId]
    );

    if (existing.rows[0]) {
      await client.query(
        `UPDATE cscosmos_study_room_members
         SET display_name = $3, last_seen_at = NOW()
         WHERE room_id = $1 AND member_id = $2`,
        [room.id, memberId, displayNameResult.value]
      );
    } else {
      const countResult = await client.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
         FROM cscosmos_study_room_members
         WHERE room_id = $1`,
        [room.id]
      );
      if ((countResult.rows[0]?.count ?? 0) >= ROOM_MAX_MEMBERS) {
        await rollbackQuietly(client);
        return roomError(
          `This room is full (${ROOM_MAX_MEMBERS} members max).`,
          409,
          "room_full"
        );
      }
      await client.query(
        `INSERT INTO cscosmos_study_room_members
           (room_id, member_id, display_name, role, last_seen_at, joined_at)
         VALUES ($1, $2, $3, 'member', NOW(), NOW())`,
        [room.id, memberId, displayNameResult.value]
      );
    }

    await client.query("COMMIT");

    const members = await fetchActiveMembers(room.id, new Date());
    const { room: roomDto, timer } = toRoomPayload(room, now);
    const payload: RoomJoinResponse = {
      ok: true,
      room: roomDto,
      timer,
      serverTime: toIsoRequired(now),
      members,
      activeMemberCount: members.length,
    };
    return roomJson(payload);
  } catch (error) {
    if (client) await rollbackQuietly(client);
    logRoomDbError("join", error);
    return roomUnavailable();
  } finally {
    client?.release();
  }
}
