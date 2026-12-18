import { createHash, randomBytes, timingSafeEqual } from "crypto";

export const GOOGLE_OAUTH_COOKIE = "cscosmos_google_oauth";
export const GOOGLE_OAUTH_COOKIE_PATH = "/api/auth/google";
export const GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS = 600;
export const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";
export const GOOGLE_SCOPES = "openid email profile";

export type GoogleOAuthContext = {
  state: string;
  codeVerifier: string;
  redirectUri: string;
};

export type GoogleUserInfo = {
  sub: string;
  email: string;
};

type EnvLike = Record<string, string | undefined>;

export function googleAuthConfigured(env: EnvLike = process.env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
}

export function createOAuthState(): string {
  return randomBytes(32).toString("base64url");
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function buildGoogleAuthUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: "code",
    scope: GOOGLE_SCOPES,
    state: input.state,
    code_challenge: input.codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
    access_type: "online",
  });
  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
}

export function encodeOAuthCookie(context: GoogleOAuthContext): string {
  return Buffer.from(
    JSON.stringify({
      s: context.state,
      v: context.codeVerifier,
      r: context.redirectUri,
    }),
    "utf8"
  ).toString("base64url");
}

export function decodeOAuthCookie(value: string | null | undefined): GoogleOAuthContext | null {
  if (!value) return null;
  try {
    const raw = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8")
    ) as Record<string, unknown>;
    if (
      typeof raw.s !== "string" ||
      typeof raw.v !== "string" ||
      typeof raw.r !== "string" ||
      raw.s.length < 20 ||
      raw.s.length > 256 ||
      raw.v.length < 20 ||
      raw.v.length > 256 ||
      raw.r.length < 8 ||
      raw.r.length > 500
    ) {
      return null;
    }
    const redirect = new URL(raw.r);
    if (redirect.protocol !== "https:" && redirect.protocol !== "http:") return null;
    return { state: raw.s, codeVerifier: raw.v, redirectUri: raw.r };
  } catch {
    return null;
  }
}

export function statesMatch(expected: string, actual: string | null | undefined): boolean {
  if (!actual) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(actual, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function normalizeGoogleEmail(
  value: unknown
): { ok: true; value: string } | { ok: false } {
  if (typeof value !== "string") return { ok: false };
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false };
  }
  return { ok: true, value: email };
}

export function parseGoogleUserInfo(
  value: unknown
):
  | { ok: true; value: GoogleUserInfo }
  | { ok: false; reason: "unverified" | "invalid" } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, reason: "invalid" };
  }
  const record = value as Record<string, unknown>;
  const verified = record.email_verified === true || record.email_verified === "true";
  if (!verified) return { ok: false, reason: "unverified" };
  const sub = typeof record.sub === "string" ? record.sub.trim() : "";
  if (!sub || sub.length > 255) return { ok: false, reason: "invalid" };
  const email = normalizeGoogleEmail(record.email);
  if (!email.ok) return { ok: false, reason: "invalid" };
  return { ok: true, value: { sub, email: email.value } };
}

export function resolveGoogleRedirectUri(
  requestOrigin: string,
  env: EnvLike = process.env
): string {
  const configured = env.GOOGLE_REDIRECT_URI?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
      // Fall back to the request origin if the override is malformed.
    }
  }
  return `${requestOrigin.replace(/\/+$/, "")}/api/auth/google/callback`;
}

export function googleAuthCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: GOOGLE_OAUTH_COOKIE_PATH,
    maxAge,
  };
}

type OriginHeaders = {
  host?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
};

export function resolveRequestOrigin(requestUrl: string, headers: OriginHeaders): string {
  let fallback: string;
  try {
    fallback = new URL(requestUrl).origin;
  } catch {
    fallback = "http://localhost";
  }
  const first = (value: string | null | undefined) =>
    value?.split(",")[0]?.trim() || null;
  const host = first(headers.forwardedHost) ?? first(headers.host);
  if (!host) return fallback;
  const protoHeader = first(headers.forwardedProto)?.replace(/:$/, "").toLowerCase();
  const protocol =
    protoHeader === "http" || protoHeader === "https"
      ? protoHeader
      : fallback.startsWith("https:")
        ? "https"
        : "http";
  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return fallback;
  }
}
