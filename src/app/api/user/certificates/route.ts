import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth-server";
import { checkRateLimit, isSameOriginRequest, type RateLimitResult } from "@/lib/rate-limit";
import { sanitizeLearningSlugs } from "@/app/api/user/learning/route";

export const dynamic = "force-dynamic";

const CERTIFICATE_RATE_LIMIT = 10;
const CERTIFICATE_RATE_WINDOW_SECONDS = 60 * 60;

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Accounts are not configured." }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401 });
  }

  const result = await getPool().query<{
    id: string;
    title: string;
    completed_count: number;
    issued_at: string;
  }>(
    `SELECT id, title, completed_count, issued_at
     FROM cscosmos_certificates
     WHERE user_id = $1
     ORDER BY issued_at DESC`,
    [user.id]
  );

  return NextResponse.json(
    { ok: true, certificates: result.rows },
    { headers: { "Cache-Control": "no-store" } }
  );
}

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
      `certificates:user:${user.id}`,
      CERTIFICATE_RATE_LIMIT,
      CERTIFICATE_RATE_WINDOW_SECONDS
    );
  } catch (error) {
    console.error("[certificates] rate limit check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not issue the certificate. Try again later." },
      { status: 503 }
    );
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many certificate requests. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  let completed: number;
  try {
    const learning = await getPool().query<{ completed: string[] }>(
      "SELECT completed FROM cscosmos_learning WHERE user_id = $1",
      [user.id]
    );
    completed = sanitizeLearningSlugs(learning.rows[0]?.completed ?? []).length;
  } catch (error) {
    console.error("[certificates] learning lookup failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not verify learning progress. Try again later." },
      { status: 503 }
    );
  }

  if (completed < 10) {
    return NextResponse.json(
      { ok: false, error: "Complete at least 10 topics before claiming a certificate." },
      { status: 403 }
    );
  }

  const id = randomUUID();
  try {
    await getPool().query(
      `INSERT INTO cscosmos_certificates (id, user_id, title, completed_count)
       VALUES ($1, $2, $3, $4)`,
      [id, user.id, "CSCosmos Learning Certificate", completed]
    );
  } catch (error) {
    console.error("[certificates] insert failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not issue the certificate. Try again later." },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, id });
}
