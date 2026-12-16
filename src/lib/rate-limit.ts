import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { getPool } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: Date;
  retryAfterSeconds: number;
}

let rateLimitCalls = 0;

/**
 * Atomic fixed-window limiter backed by cscosmos_rate_limits.
 * The INSERT ... ON CONFLICT ... RETURNING lets Postgres do the read/reset/inc
 * in one statement, so concurrent requests cannot race past the limit.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  if (!key) {
    throw new Error("Rate limit key is required");
  }

  const safeLimit = Math.max(0, Math.floor(limit));
  const safeWindowSeconds = Math.max(1, Math.floor(windowSeconds));
  const pool = getPool();

  const result = await pool.query<{ count: number; reset_at: Date | string }>(
    `INSERT INTO cscosmos_rate_limits (key, count, reset_at, updated_at)
     VALUES ($1, 1, NOW() + ($2::int * INTERVAL '1 second'), NOW())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE
         WHEN cscosmos_rate_limits.reset_at <= NOW() THEN 1
         ELSE cscosmos_rate_limits.count + 1
       END,
       reset_at = CASE
         WHEN cscosmos_rate_limits.reset_at <= NOW()
           THEN NOW() + ($2::int * INTERVAL '1 second')
         ELSE cscosmos_rate_limits.reset_at
       END,
       updated_at = NOW()
     RETURNING count, reset_at`,
    [key, safeWindowSeconds]
  );

  const row = result.rows[0];
  const count = Number(row?.count ?? 1);
  const resetAt =
    row?.reset_at instanceof Date
      ? row.reset_at
      : new Date(row?.reset_at ?? Date.now() + safeWindowSeconds * 1000);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((resetAt.getTime() - Date.now()) / 1000)
  );

  rateLimitCalls += 1;
  if (rateLimitCalls === 1 || rateLimitCalls % 100 === 0) {
    try {
      await pool.query(
        "DELETE FROM cscosmos_rate_limits WHERE reset_at < NOW() - INTERVAL '1 hour'"
      );
    } catch {
      // Cleanup is opportunistic; never change the rate-limit decision.
    }
  }

  return {
    allowed: count <= safeLimit,
    limit: safeLimit,
    remaining: Math.max(0, safeLimit - count),
    resetAt,
    retryAfterSeconds,
  };
}

function parseOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/**
 * Enforce same-origin browser mutations while keeping non-browser clients
 * (no Origin / Sec-Fetch-Site headers) working for server-to-server calls.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin")?.trim();
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase() ?? "";

  if (!origin && !secFetchSite) return true;

  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  if (!origin) return true;

  const originUrl = parseOrigin(origin);
  if (!originUrl || originUrl === "null") return false;

  let requestUrl: URL;
  try {
    requestUrl = new URL(request.url);
  } catch {
    return false;
  }

  const allowedOrigins = new Set<string>([requestUrl.origin]);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto ? `${forwardedProto}:` : requestUrl.protocol;

  if (host) {
    const hostOrigin = parseOrigin(`${protocol}//${host}`);
    if (hostOrigin) allowedOrigins.add(hostOrigin);
  }

  return allowedOrigins.has(originUrl);
}

function normalizeIp(raw: string | null): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end === -1) return null;
    const rest = value.slice(end + 1);
    if (rest && !/^:\d{1,5}$/.test(rest)) return null;
    value = value.slice(1, end);
  }
  return isIP(value) === 0 ? null : value.toLowerCase();
}

/**
 * Deterministic fallback identity derived from request headers. Used only when
 * no IP header is available so header-forwarding deployments do not collapse
 * every client into a single shared "unknown" rate-limit bucket.
 */
export function getClientFingerprint(request: Request): string {
  const headerNames = [
    "user-agent",
    "accept-language",
    "accept-encoding",
    "sec-ch-ua",
    "sec-ch-ua-mobile",
    "sec-ch-ua-platform",
  ];
  const values = headerNames.map((name) => request.headers.get(name)?.trim() ?? "");
  if (values.every((value) => value.length === 0)) return "";

  const digest = createHash("sha256").update(values.join("\n")).digest("hex").slice(0, 24);
  return `fp:${digest}`;
}

export function getClientIp(request: Request): string {
  const realIp = normalizeIp(request.headers.get("x-real-ip"));
  if (realIp) return realIp.slice(0, 100);

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const entries = forwarded.split(",");
    for (let index = entries.length - 1; index >= 0; index -= 1) {
      const candidate = normalizeIp(entries[index] ?? "");
      if (candidate) return candidate.slice(0, 100);
    }
  }

  const fingerprint = getClientFingerprint(request);
  if (fingerprint) return fingerprint;

  return "unknown";
}
