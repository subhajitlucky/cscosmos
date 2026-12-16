import { createHash, randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth-server";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import { getKnownLearningSlugs } from "@/app/api/user/learning/route";

export const dynamic = "force-dynamic";

const COMMENTS_GET_LIMIT = 60;
const COMMENTS_GET_WINDOW_SECONDS = 60;
const MAX_TOPIC_SLUG_LENGTH = 160;

let knownTopicSlugs: ReadonlySet<string> | null = null;

/** Stable, non-identifying public author label derived from the user id. */
export function anonymizeMember(userId: string): string {
  const digest = createHash("sha256").update(userId).digest("hex").slice(0, 4).toUpperCase();
  return `Member-${digest}`;
}

/** Validate a topic slug against the registry and bound its length. */
export function isValidTopicSlug(slug: unknown): slug is string {
  if (typeof slug !== "string") return false;
  if (slug.length === 0 || slug.length > MAX_TOPIC_SLUG_LENGTH) return false;
  if (!knownTopicSlugs) {
    knownTopicSlugs = getKnownLearningSlugs();
  }
  return knownTopicSlugs.has(slug);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ topicSlug: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, comments: [] });
  }

  const { topicSlug } = await params;
  if (!isValidTopicSlug(topicSlug)) {
    return NextResponse.json({ ok: false, error: "Unknown topic." }, { status: 400 });
  }

  try {
    const ip = getClientIp(request);
    const rateLimit = await checkRateLimit(
      `comments:get:ip:${ip}`,
      COMMENTS_GET_LIMIT,
      COMMENTS_GET_WINDOW_SECONDS
    );
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Wait a minute and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, rateLimit.retryAfterSeconds)) },
        }
      );
    }
  } catch (error) {
    console.error("[comments] rate limit check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Comments are temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const result = await getPool().query<{
      id: string;
      body: string;
      user_id: string;
      created_at: string;
    }>(
      `SELECT c.id, c.body, c.user_id, c.created_at
       FROM cscosmos_comments c
       WHERE c.topic_slug = $1 AND c.hidden = FALSE
       ORDER BY c.created_at DESC
       LIMIT 50`,
      [topicSlug]
    );

    return NextResponse.json({
      ok: true,
      comments: result.rows.map((row) => ({
        id: row.id,
        body: row.body,
        author: anonymizeMember(row.user_id),
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    console.error("[comments] load failed:", error);
    return NextResponse.json(
      { ok: false, error: "Comments are temporarily unavailable." },
      { status: 503 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ topicSlug: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Comments are not configured." }, { status: 503 });
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin requests are not allowed." },
      { status: 403 }
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Sign in to comment." }, { status: 401 });
  }

  const { topicSlug } = await params;
  if (!isValidTopicSlug(topicSlug)) {
    return NextResponse.json({ ok: false, error: "Unknown topic." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const text = typeof (body as { body?: unknown }).body === "string"
    ? (body as { body: string }).body.trim()
    : "";

  if (text.length < 2 || text.length > 4000) {
    return NextResponse.json(
      { ok: false, error: "Comment must be between 2 and 4,000 characters." },
      { status: 400 }
    );
  }

  const recent = await getPool().query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM cscosmos_comments
     WHERE user_id = $1 AND created_at > NOW() - INTERVAL '10 minutes'`,
    [user.id]
  );

  if (Number(recent.rows[0]?.count ?? 0) >= 5) {
    return NextResponse.json(
      { ok: false, error: "You are commenting too quickly. Try again in a few minutes." },
      { status: 429 }
    );
  }

  const id = randomUUID();
  await getPool().query(
    "INSERT INTO cscosmos_comments (id, topic_slug, user_id, body) VALUES ($1, $2, $3, $4)",
    [id, topicSlug, user.id, text]
  );

  return NextResponse.json({ ok: true, id });
}
