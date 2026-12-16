import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { requestMagicLink } from "@/lib/auth-server";
import {
  checkRateLimit,
  getClientIp,
  isSameOriginRequest,
  type RateLimitResult,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const IP_LIMIT = 10;
const IP_WINDOW_SECONDS = 10 * 60;
// Per-IP (10/10 min) and per-email (3/10 min) limits are the primary abuse
// controls. The global counter is only a high-volume circuit breaker so a
// single attacker cannot deny legitimate sign-ins by exhausting a small cap.
const GLOBAL_LIMIT = 3000;
const GLOBAL_WINDOW_SECONDS = 60 * 60;
const EMAIL_LIMIT = 3;

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function tooManyRequests(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Too many requests. Wait a few minutes and try again." },
    {
      status: 429,
      headers: { "Retry-After": String(Math.max(1, result.retryAfterSeconds)) },
    }
  );
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Accounts are not configured yet." },
      { status: 503 }
    );
  }

  if (!process.env.RESEND_API_KEY || !process.env.ALERT_FROM_EMAIL) {
    return NextResponse.json(
      { ok: false, error: "Sign-in email is not configured yet." },
      { status: 503 }
    );
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin requests are not allowed." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const email = typeof (body as { email?: unknown }).email === "string"
    ? (body as { email: string }).email.trim().toLowerCase()
    : "";

  if (!validEmail(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const ip = getClientIp(request);
    const [ipResult, globalResult] = await Promise.all([
      checkRateLimit(`auth:request:ip:${ip}`, IP_LIMIT, IP_WINDOW_SECONDS),
      checkRateLimit("auth:request:global", GLOBAL_LIMIT, GLOBAL_WINDOW_SECONDS),
    ]);

    if (!ipResult.allowed) return tooManyRequests(ipResult);
    if (!globalResult.allowed) return tooManyRequests(globalResult);

    const recent = await getPool().query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM cscosmos_login_tokens
       WHERE email = $1 AND created_at > NOW() - INTERVAL '10 minutes'`,
      [email]
    );

    if (Number(recent.rows[0]?.count ?? 0) >= EMAIL_LIMIT) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Wait a few minutes and try again." },
        { status: 429 }
      );
    }
  } catch (error) {
    console.error("[auth/request] rate limit check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Sign-in is temporarily unavailable. Try again later." },
      { status: 503 }
    );
  }

  try {
    await requestMagicLink(email, request.url);
    return NextResponse.json({ ok: true, message: "Check your inbox for a sign-in link." });
  } catch (error) {
    console.error("[auth/request] failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not send the sign-in email. Try again later." },
      { status: 502 }
    );
  }
}
