import { NextRequest, NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/rate-limit";
import { parseArenaAnswerBody, scoreArenaAnswer } from "@/lib/arena";
import { getArenaCatalog } from "../_catalog";
import {
  NO_STORE_HEADERS,
  arenaError,
  enforceArenaRateLimit,
  parseJsonBody,
} from "../_shared";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return arenaError(403, "Cross-origin requests are not allowed.");
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return arenaError(400, "Invalid JSON body.");

  const validation = parseArenaAnswerBody(parsed.body);
  if (!validation.ok) {
    return arenaError(400, validation.error, "invalid-input");
  }

  const rateLimit = await enforceArenaRateLimit(request, "answer");
  if (!rateLimit.ok) {
    return arenaError(
      429,
      "Too many arena answers submitted. Please wait a moment and try again.",
      "rate-limited",
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  const outcome = scoreArenaAnswer(getArenaCatalog(), parsed.body);
  if (!outcome.ok) {
    const status =
      outcome.code === "question-mismatch" ? 409 : outcome.code === "no-question" ? 404 : 400;
    return arenaError(status, outcome.error, outcome.code);
  }

  return NextResponse.json(
    { ok: true, result: outcome.result },
    { headers: NO_STORE_HEADERS }
  );
}
