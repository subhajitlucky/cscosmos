import type { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import {
  normalizeMemberId,
  normalizeRoomCode,
  type RoomLeaveResponse,
} from "@/lib/study-rooms";
import {
  enforceRoomRateLimit,
  logRoomDbError,
  readJsonObject,
  requireDatabase,
  roomError,
  roomJson,
  roomNotFoundResponse,
  roomUnavailable,
} from "../../_helpers";

export const dynamic = "force-dynamic";

const LEAVE_RATE_LIMIT = 120;
const LEAVE_RATE_WINDOW_SECONDS = 10 * 60;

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

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (!code) return roomNotFoundResponse();

  const memberId = normalizeMemberId(parsed.value.memberId);
  if (!memberId) return roomError("Invalid member ID.", 400, "invalid_member");

  const limited = await enforceRoomRateLimit(
    `rooms:leave:ip:${getClientIp(request)}`,
    LEAVE_RATE_LIMIT,
    LEAVE_RATE_WINDOW_SECONDS
  );
  if (limited) return limited;

  try {
    const result = await getPool().query(
      `DELETE FROM cscosmos_study_room_members m
       USING cscosmos_study_rooms r
       WHERE m.room_id = r.id AND r.code = $1 AND m.member_id = $2`,
      [code, memberId]
    );
    const payload: RoomLeaveResponse = {
      ok: true,
      left: (result.rowCount ?? 0) > 0,
    };
    return roomJson(payload);
  } catch (error) {
    logRoomDbError("leave", error);
    return roomUnavailable();
  }
}
