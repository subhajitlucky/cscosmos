import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export function arenaError(
  status: number,
  error: string,
  code?: string,
  headers: Record<string, string> = {}
): NextResponse {
  return NextResponse.json(
    { ok: false, error, ...(code ? { code } : {}) },
    { status, headers: { ...NO_STORE_HEADERS, ...headers } }
  );
}

export async function parseJsonBody(
  request: Request
): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false };
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const RATE_LIMITS = {
  start: { limit: 30, windowSeconds: 300 },
  answer: { limit: 180, windowSeconds: 300 },
} as const;

export type ArenaRateLimitOutcome =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

/**
 * Best-effort fixed-window rate limit. If the database is not configured (or
 * temporarily unavailable) the arena stays fully usable.
 */
export async function enforceArenaRateLimit(
  request: Request,
  scope: keyof typeof RATE_LIMITS
): Promise<ArenaRateLimitOutcome> {
  if (!isDatabaseConfigured()) return { ok: true };

  const config = RATE_LIMITS[scope];
  try {
    const result = await checkRateLimit(
      `arena:${scope}:${getClientIp(request)}`,
      config.limit,
      config.windowSeconds
    );
    if (!result.allowed) {
      return { ok: false, retryAfterSeconds: result.retryAfterSeconds };
    }
    return { ok: true };
  } catch (error) {
    console.error(`[arena] rate limit unavailable (${scope}); continuing:`, error);
    return { ok: true };
  }
}
