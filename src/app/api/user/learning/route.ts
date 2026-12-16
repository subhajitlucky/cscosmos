import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth-server";
import { getAllModules } from "@/lib/module-registry";
import { topics } from "@/data/topics";
import { checkRateLimit, isSameOriginRequest, type RateLimitResult } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const LEARNING_RATE_LIMIT = 60;
const LEARNING_RATE_WINDOW_SECONDS = 10 * 60;

export function getKnownLearningSlugs(): Set<string> {
  const known = new Set<string>();
  for (const topic of topics) {
    known.add(topic.slug);
  }
  for (const mod of getAllModules()) {
    known.add(mod.topicSlug);
    for (const subtopic of mod.subtopics) {
      known.add(subtopic.slug);
    }
  }
  return known;
}

/**
 * Keep only registry-backed topic/subtopic slugs, preserving order and
 * removing duplicates. Unknown or forged identifiers are dropped.
 */
export function sanitizeLearningSlugs(
  values: readonly string[],
  known: ReadonlySet<string> = getKnownLearningSlugs()
): string[] {
  const seen = new Set<string>();
  const sanitized: string[] = [];
  for (const value of values) {
    if (!known.has(value) || seen.has(value)) continue;
    seen.add(value);
    sanitized.push(value);
  }
  return sanitized;
}

export function validStringArray(value: unknown, max: number): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= max &&
    value.every((item) => typeof item === "string" && item.length > 0 && item.length <= 160)
  );
}

export function validNotes(value: unknown, max = 500): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > max) return false;
  return entries.every(
    ([key, item]) =>
      typeof key === "string" &&
      key.length > 0 &&
      key.length <= 120 &&
      typeof item === "string" &&
      item.length <= 20000
  );
}

export function validVisited(value: unknown, max = 500): value is Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > max) return false;
  return entries.every(
    ([key, item]) =>
      typeof key === "string" &&
      key.length > 0 &&
      key.length <= 120 &&
      typeof item === "number" &&
      Number.isFinite(item) &&
      item >= 0
  );
}

export function isValidSyncVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export type ParsedSyncBaseVersion =
  | { ok: true; baseVersion: number | null }
  | { ok: false };

/**
 * Resolve the optional optimistic-concurrency version from a sync payload.
 * Accepts either `baseVersion` or the legacy alias `version`. Invalid values
 * (negative, fractional, non-numeric) are rejected so clients cannot bypass
 * conflict detection with a malformed version.
 */
export function parseSyncBaseVersion(payload: {
  baseVersion?: unknown;
  version?: unknown;
}): ParsedSyncBaseVersion {
  for (const candidate of [payload.baseVersion, payload.version]) {
    if (candidate === undefined || candidate === null) continue;
    if (!isValidSyncVersion(candidate)) return { ok: false };
  }
  const raw = payload.baseVersion ?? payload.version;
  return { ok: true, baseVersion: typeof raw === "number" ? raw : null };
}

/** True when the supplied base version may be applied to the current version. */
export function canApplyBaseVersion(
  baseVersion: number | null,
  currentVersion: number
): boolean {
  return baseVersion === null || baseVersion === currentVersion;
}

function normalizeVersion(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
}

function toIsoTimestamp(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

type LearningRow = {
  bookmarks: string[];
  completed: string[];
  visited: Record<string, number>;
  notes: Record<string, string>;
  version: number;
  updated_at: Date | string;
};

type SavedVersionRow = {
  version: number;
  updated_at: Date | string;
};

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Accounts are not configured." }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401 });
  }

  let row: LearningRow | undefined;
  try {
    const result = await getPool().query<LearningRow>(
      `SELECT bookmarks, completed, visited, notes, version, updated_at
       FROM cscosmos_learning
       WHERE user_id = $1`,
      [user.id]
    );
    row = result.rows[0];
  } catch (error) {
    console.error("[learning] load failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not load learning state. Try again later." },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      learning: {
        bookmarks: row?.bookmarks ?? [],
        completed: row?.completed ?? [],
        visited: row?.visited ?? {},
        notes: row?.notes ?? {},
      },
      version: row ? normalizeVersion(row.version) : 0,
      updatedAt: toIsoTimestamp(row?.updated_at),
    },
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
      `learning:user:${user.id}`,
      LEARNING_RATE_LIMIT,
      LEARNING_RATE_WINDOW_SECONDS
    );
  } catch (error) {
    console.error("[learning] rate limit check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save learning state. Try again later." },
      { status: 503 }
    );
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many learning updates. Try again shortly." },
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

  const payload =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as {
          bookmarks?: unknown;
          completed?: unknown;
          visited?: unknown;
          notes?: unknown;
          version?: unknown;
          baseVersion?: unknown;
        })
      : {};

  if (
    !validStringArray(payload.bookmarks, 500) ||
    !validStringArray(payload.completed, 500) ||
    !validVisited(payload.visited) ||
    !validNotes(payload.notes)
  ) {
    return NextResponse.json({ ok: false, error: "Invalid learning state." }, { status: 400 });
  }

  const parsedVersion = parseSyncBaseVersion(payload);
  if (!parsedVersion.ok) {
    return NextResponse.json({ ok: false, error: "Invalid sync version." }, { status: 400 });
  }
  const baseVersion = parsedVersion.baseVersion;

  const knownSlugs = getKnownLearningSlugs();
  const bookmarks = sanitizeLearningSlugs(payload.bookmarks, knownSlugs);
  const completed = sanitizeLearningSlugs(payload.completed, knownSlugs);
  const visitedJson = JSON.stringify(payload.visited);
  const notesJson = JSON.stringify(payload.notes);

  try {
    const pool = getPool();
    let saved: SavedVersionRow | undefined;

    if (baseVersion !== null) {
      const updated = await pool.query<SavedVersionRow>(
        `UPDATE cscosmos_learning
         SET bookmarks = $2,
             completed = $3,
             visited = $4::jsonb,
             notes = $5::jsonb,
             version = version + 1,
             updated_at = NOW()
         WHERE user_id = $1 AND version = $6
         RETURNING version, updated_at`,
        [user.id, bookmarks, completed, visitedJson, notesJson, baseVersion]
      );
      saved = updated.rows[0];

      if (!saved && canApplyBaseVersion(baseVersion, 0)) {
        // baseVersion 0 with no existing row: create the first version atomically.
        const inserted = await pool.query<SavedVersionRow>(
          `INSERT INTO cscosmos_learning
             (user_id, bookmarks, completed, visited, notes, version, updated_at)
           VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, 1, NOW())
           ON CONFLICT (user_id) DO NOTHING
           RETURNING version, updated_at`,
          [user.id, bookmarks, completed, visitedJson, notesJson]
        );
        saved = inserted.rows[0];
      }

      if (!saved) {
        const current = await pool.query<LearningRow>(
          `SELECT bookmarks, completed, visited, notes, version, updated_at
           FROM cscosmos_learning
           WHERE user_id = $1`,
          [user.id]
        );
        const row = current.rows[0];
        return NextResponse.json(
          {
            ok: false,
            conflict: true,
            error: "Learning state changed on another device. Choose which version to keep.",
            learning: {
              bookmarks: row?.bookmarks ?? [],
              completed: row?.completed ?? [],
              visited: row?.visited ?? {},
              notes: row?.notes ?? {},
            },
            version: row ? normalizeVersion(row.version) : 0,
            updatedAt: toIsoTimestamp(row?.updated_at),
          },
          { status: 409, headers: { "Cache-Control": "no-store" } }
        );
      }
    } else {
      // Clients without a baseVersion (older clients or an explicit force push)
      // overwrite the server state and still advance the version counter.
      const result = await pool.query<SavedVersionRow>(
        `INSERT INTO cscosmos_learning
           (user_id, bookmarks, completed, visited, notes, version, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, 1, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           bookmarks = EXCLUDED.bookmarks,
           completed = EXCLUDED.completed,
           visited = EXCLUDED.visited,
           notes = EXCLUDED.notes,
           version = cscosmos_learning.version + 1,
           updated_at = NOW()
         RETURNING version, updated_at`,
        [user.id, bookmarks, completed, visitedJson, notesJson]
      );
      saved = result.rows[0];
    }

    if (!saved) {
      return NextResponse.json(
        { ok: false, error: "Could not save learning state. Try again later." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        version: normalizeVersion(saved.version),
        updatedAt: toIsoTimestamp(saved.updated_at),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[learning] save failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save learning state. Try again later." },
      { status: 503 }
    );
  }
}
