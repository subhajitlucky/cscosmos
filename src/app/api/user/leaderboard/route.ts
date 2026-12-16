import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth-server";
import { checkRateLimit, isSameOriginRequest, type RateLimitResult } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const LEADERBOARD_RATE_LIMIT = 30;
const LEADERBOARD_RATE_WINDOW_SECONDS = 10 * 60;

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Accounts are not configured." }, { status: 503 });
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin requests are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401 });
  }

  let rateLimit: RateLimitResult;
  try {
    rateLimit = await checkRateLimit(
      `leaderboard:user:${user.id}`,
      LEADERBOARD_RATE_LIMIT,
      LEADERBOARD_RATE_WINDOW_SECONDS
    );
  } catch (error) {
    console.error("[leaderboard] rate limit check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update leaderboard settings. Try again later." },
      { status: 503 }
    );
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const optIn = (body as { optIn?: unknown }).optIn;
  if (typeof optIn !== "boolean") {
    return NextResponse.json({ ok: false, error: "Invalid setting." }, { status: 400 });
  }

  await getPool().query("UPDATE cscosmos_users SET leaderboard_opt_in = $1 WHERE id = $2", [
    optIn,
    user.id,
  ]);

  return NextResponse.json({ ok: true, optIn });
}
