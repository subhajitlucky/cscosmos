import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/rate-limit";
import {
  extractArenaWeakHints,
  pickQuestion,
  sanitizeArenaSettings,
  toPublicQuestion,
} from "@/lib/arena";
import { getArenaCatalog } from "../_catalog";
import {
  NO_STORE_HEADERS,
  arenaError,
  enforceArenaRateLimit,
  isPlainObject,
  parseJsonBody,
} from "../_shared";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return arenaError(403, "Cross-origin requests are not allowed.");
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return arenaError(400, "Invalid JSON body.");
  if (!isPlainObject(parsed.body)) {
    return arenaError(400, "Request body must be a JSON object.");
  }

  const body = parsed.body;
  const rawSettings = body.settings === undefined ? {} : body.settings;
  const settings = sanitizeArenaSettings(rawSettings);
  if (!settings) {
    return arenaError(
      400,
      "Invalid arena settings. Use mode adaptive|mixed|weak, count 3|5|10, and difficulty easy|medium|hard.",
      "invalid-settings"
    );
  }

  const hints = extractArenaWeakHints(body);

  const rateLimit = await enforceArenaRateLimit(request, "start");
  if (!rateLimit.ok) {
    return arenaError(
      429,
      "Too many arena sessions started. Please wait a moment and try again.",
      "rate-limited",
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  const catalog = getArenaCatalog();
  let seed = "";
  let firstQuestion = null;
  // A fresh random hex seed is regenerated in the (practically impossible)
  // event that the catalog cannot satisfy the selected filters/step.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    seed = randomBytes(16).toString("hex");
    firstQuestion = pickQuestion(
      catalog,
      seed,
      0,
      settings,
      [],
      settings.startDifficulty,
      hints
    );
    if (firstQuestion) break;
  }

  if (!firstQuestion) {
    return arenaError(500, "No arena questions are available right now.", "no-question");
  }

  return NextResponse.json(
    {
      ok: true,
      session: {
        seed,
        count: settings.count,
        settings,
        hints,
        question: toPublicQuestion(firstQuestion),
        step: 0,
        total: settings.count,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
}
