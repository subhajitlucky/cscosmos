import { NextRequest, NextResponse } from "next/server";
import {
  GOOGLE_OAUTH_COOKIE,
  GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS,
  buildGoogleAuthUrl,
  createOAuthState,
  createPkcePair,
  encodeOAuthCookie,
  googleAuthCookieOptions,
  googleAuthConfigured,
  resolveGoogleRedirectUri,
  resolveRequestOrigin,
} from "@/lib/google-auth";
import { isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

function requestOrigin(request: NextRequest): string {
  return resolveRequestOrigin(request.url, {
    host: request.headers.get("host"),
    forwardedHost: request.headers.get("x-forwarded-host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
  });
}

export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!googleAuthConfigured() || !clientId || !isDatabaseConfigured()) {
    return NextResponse.redirect(
      new URL("/login?error=google_unavailable", origin),
      302
    );
  }

  const redirectUri = resolveGoogleRedirectUri(origin);
  const state = createOAuthState();
  const { verifier, challenge } = createPkcePair();

  const response = NextResponse.redirect(
    buildGoogleAuthUrl({
      clientId,
      redirectUri,
      state,
      codeChallenge: challenge,
    }),
    302
  );
  response.cookies.set(
    GOOGLE_OAUTH_COOKIE,
    encodeOAuthCookie({ state, codeVerifier: verifier, redirectUri }),
    googleAuthCookieOptions(GOOGLE_OAUTH_COOKIE_MAX_AGE_SECONDS)
  );
  return response;
}
