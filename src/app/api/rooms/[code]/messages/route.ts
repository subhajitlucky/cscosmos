import type { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import {
  isRoomExpired,
  normalizeMemberId,
  normalizeRoomCode,
  validateDisplayName,
  validateMessageBody,
  type RoomMessageResponse,
} from "@/lib/study-rooms";
import {
  ROOM_COLUMNS,
  enforceRoomRateLimit,
  logRoomDbError,
  notMemberResponse,
  pruneRoomMessagesBestEffort,
  readJsonObject,
  requireDatabase,
  roomEndedResponse,
  roomError,
  roomJson,
  roomNotFoundResponse,
  roomUnavailable,
  serializeMessage,
  toDate,
  type RoomMessageRow,
  type RoomRow,
} from "../../_helpers";

export const dynamic = "force-dynamic";

const MESSAGE_RATE_LIMIT_MEMBER = 20;
const MESSAGE_RATE_LIMIT_IP = 60;
const MESSAGE_RATE_WINDOW_SECONDS = 10;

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

  const bodyResult = validateMessageBody(body.body);
  if (!bodyResult.ok) return roomError(bodyResult.error, 400, "invalid_message");

  let providedDisplayName: string | null = null;
  if (body.displayName !== undefined && body.displayName !== null) {
    const displayNameResult = validateDisplayName(body.displayName);
    if (!displayNameResult.ok) {
      return roomError(displayNameResult.error, 400, "invalid_display_name");
    }
    providedDisplayName = displayNameResult.value;
  }

  const limitedMember = await enforceRoomRateLimit(
    `rooms:message:member:${code}:${memberId}`,
    MESSAGE_RATE_LIMIT_MEMBER,
    MESSAGE_RATE_WINDOW_SECONDS
  );
  if (limitedMember) return limitedMember;
  const limitedIp = await enforceRoomRateLimit(
    `rooms:message:ip:${getClientIp(request)}`,
    MESSAGE_RATE_LIMIT_IP,
    MESSAGE_RATE_WINDOW_SECONDS
  );
  if (limitedIp) return limitedIp;

  try {
    const pool = getPool();
    const roomResult = await pool.query<RoomRow>(
      `SELECT ${ROOM_COLUMNS}, NOW() AS db_now
       FROM cscosmos_study_rooms
       WHERE code = $1`,
      [code]
    );
    const room = roomResult.rows[0];
    if (!room) return roomNotFoundResponse();

    const now = toDate(room.db_now);
    if (isRoomExpired(room.expires_at, now)) return roomEndedResponse();

    const memberResult = await pool.query<{ display_name: string }>(
      `SELECT display_name FROM cscosmos_study_room_members
       WHERE room_id = $1 AND member_id = $2`,
      [room.id, memberId]
    );
    const member = memberResult.rows[0];
    if (!member) return notMemberResponse();

    let displayName = member.display_name;
    if (providedDisplayName) {
      displayName = providedDisplayName;
      await pool.query(
        `UPDATE cscosmos_study_room_members
         SET display_name = $3, last_seen_at = NOW()
         WHERE room_id = $1 AND member_id = $2`,
        [room.id, memberId, displayName]
      );
    } else {
      await pool.query(
        `UPDATE cscosmos_study_room_members
         SET last_seen_at = NOW()
         WHERE room_id = $1 AND member_id = $2`,
        [room.id, memberId]
      );
    }

    const inserted = await pool.query<RoomMessageRow>(
      `INSERT INTO cscosmos_study_room_messages (room_id, member_id, display_name, body)
       VALUES ($1, $2, $3, $4)
       RETURNING id, member_id, display_name, body, created_at`,
      [room.id, memberId, displayName, bodyResult.value]
    );
    const messageRow = inserted.rows[0];
    if (!messageRow) return roomUnavailable();

    await pruneRoomMessagesBestEffort(room.id);

    const payload: RoomMessageResponse = {
      ok: true,
      message: serializeMessage(messageRow),
    };
    return roomJson(payload, 201);
  } catch (error) {
    logRoomDbError("message", error);
    return roomUnavailable();
  }
}
