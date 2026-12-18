import { NextRequest, NextResponse } from "next/server";
import { signInWithGoogle } from "@/lib/auth-server";
import { isDatabaseConfigured } from "@/lib/db";
import {
  GOOGLE_OAUTH_COOKIE,
  GOOGLE_TOKEN_ENDPOINT,
  GOOGLE_USERINFO_ENDPOINT,
  decodeOAuthCookie,
  googleAuthConfigured,
  googleAuthCookieOptions,
  parseGoogleUserInfo,
  resolveRequestOrigin,
  statesMatch,
} from "@/lib/google-auth";

export const dynamic = "force-dynamic";

function requestOrigin(request: NextRequest): string {
  return resolveRequestOrigin(request.url, {
    host: request.headers.get("host"),
    forwardedHost: request.headers.get("x-forwarded-host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
  });
}

function clearOAuthCookie(response: NextResponse): void {
  response.cookies.set(GOOGLE_OAUTH_COOKIE, "", {
    ...googleAuthCookieOptions(0),
    maxAge: 0,
  });
}

function loginError(request: NextRequest, code: string): NextResponse {
  const response = NextResponse.redirect(
    new URL(`/login?error=${encodeURIComponent(code)}`, requestOrigin(request)),
    302
  );
  clearOAuthCookie(response);
  return response;
}

export async function GET(request: NextRequest) {
  if (!googleAuthConfigured() || !isDatabaseConfigured()) {
    return loginError(request, "google_unavailable");
  }

  const params = request.nextUrl.searchParams;
  if (params.get("error")) return loginError(request, "google_cancelled");

  const code = params.get("code")?.trim() ?? "";
  const state = params.get("state");
  const context = decodeOAuthCookie(request.cookies.get(GOOGLE_OAUTH_COOKIE)?.value);
  if (!code || !context || !statesMatch(context.state, state)) {
    return loginError(request, "google_failed");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return loginError(request, "google_unavailable");

  let info: { sub: string; email: string };
  try {
    const tokenResponse = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: context.redirectUri,
        grant_type: "authorization_code",
        code_verifier: context.codeVerifier,
      }).toString(),
      signal: AbortSignal.timeout(12_000),
    });
    if (!tokenResponse.ok) {
      console.error(`[auth/google] token exchange failed with HTTP ${tokenResponse.status}`);
      return loginError(request, "google_failed");
    }
    const tokenPayload = (await tokenResponse.json()) as { access_token?: unknown };
    if (typeof tokenPayload.access_token !== "string" || !tokenPayload.access_token) {
      return loginError(request, "google_failed");
    }

    const userInfoResponse = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: {
        Authorization: `Bearer ${tokenPayload.access_token}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!userInfoResponse.ok) {
      console.error(`[auth/google] userinfo failed with HTTP ${userInfoResponse.status}`);
      return loginError(request, "google_failed");
    }
    const parsed = parseGoogleUserInfo(await userInfoResponse.json());
    if (!parsed.ok) {
      return loginError(
        request,
        parsed.reason === "unverified" ? "google_email_unverified" : "google_failed"
      );
    }
    info = parsed.value;
  } catch (error) {
    console.error(
      "[auth/google] exchange failed:",
      error instanceof Error ? error.message : error
    );
    return loginError(request, "google_failed");
  }

  try {
    await signInWithGoogle(info.sub, info.email);
  } catch (error) {
    console.error(
      "[auth/google] account link failed:",
      error instanceof Error ? error.message : error
    );
    return loginError(request, "google_failed");
  }

  const response = NextResponse.redirect(
    new URL("/progress?login=1", requestOrigin(request)),
    302
  );
  clearOAuthCookie(response);
  return response;
}
