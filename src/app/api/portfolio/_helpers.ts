import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getSessionUser, type SessionUser } from "@/lib/auth-server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit, type RateLimitResult } from "@/lib/rate-limit";
import { normalizeOrigin } from "@/lib/portfolio";

export interface PortfolioDbError {
  code?: unknown;
  constraint?: unknown;
}

export function getDbErrorCode(error: unknown): string {
  const code = (error as PortfolioDbError | null)?.code;
  return typeof code === "string" ? code : "";
}

export function isUniqueViolation(error: unknown): boolean {
  return getDbErrorCode(error) === "23505";
}

export function isMissingTableError(error: unknown): boolean {
  return getDbErrorCode(error) === "42P01";
}

export function logPortfolioDbError(scope: string, error: unknown): void {
  if (isMissingTableError(error)) {
    console.error(
      `[portfolio] ${scope} failed: cscosmos_portfolios table is missing. Apply db/portfolio.sql.`,
      error
    );
    return;
  }
  console.error(`[portfolio] ${scope} failed:`, error);
}

export function portfolioJson<T>(
  payload: T,
  status = 200,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: { "Cache-Control": "no-store", ...extraHeaders },
  });
}

export function portfolioError(
  error: string,
  status: number,
  extraHeaders?: Record<string, string>
): NextResponse {
  return portfolioJson({ ok: false, error }, status, extraHeaders);
}

export function portfolioUnavailable(): NextResponse {
  return portfolioError("Portfolio service is temporarily unavailable. Try again later.", 503);
}

export type AuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function authenticatePortfolioUser(): Promise<AuthResult> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: portfolioError("Portfolios are not configured on this deployment.", 503),
    };
  }
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: portfolioError("Sign in to manage your skill portfolio.", 401),
    };
  }
  return { ok: true, user };
}

export type RateLimitCheck = { ok: true } | { ok: false; response: NextResponse };

export async function enforcePortfolioRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  scope: string
): Promise<RateLimitCheck> {
  let result: RateLimitResult;
  try {
    result = await checkRateLimit(key, limit, windowSeconds);
  } catch (error) {
    logPortfolioDbError(`${scope} rate limit`, error);
    return { ok: false, response: portfolioUnavailable() };
  }
  if (!result.allowed) {
    return {
      ok: false,
      response: portfolioError("Too many portfolio updates. Try again shortly.", 429, {
        "Retry-After": String(Math.max(1, result.retryAfterSeconds)),
      }),
    };
  }
  return { ok: true };
}

export type JsonObjectResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export async function readJsonObject(request: Request): Promise<JsonObjectResult> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: portfolioError("Invalid request body.", 400) };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, response: portfolioError("Invalid request body.", 400) };
  }
  return { ok: true, value: raw as Record<string, unknown> };
}

/**
 * Public origin used for portfolio and badge URLs. Prefer the configured
 * canonical site URL when present, otherwise derive the origin from the request
 * (including proxy headers).
 */
export function resolveRequestOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return normalizeOrigin(configured);

  try {
    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || request.headers.get("host")?.trim() || requestUrl.host;
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const protocol = forwardedProto ? `${forwardedProto}:` : requestUrl.protocol;
    const origin = new URL(`${protocol}//${host}`).origin;
    return normalizeOrigin(origin);
  } catch {
    return normalizeOrigin(siteConfig.url);
  }
}

export function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export const PORTFOLIO_COLUMNS =
  "user_id, handle, display_name, headline, bio, show_mastery, show_certificates, show_reports, show_notes, featured_certificate_ids, report_links, notes_snippet, created_at, updated_at";
