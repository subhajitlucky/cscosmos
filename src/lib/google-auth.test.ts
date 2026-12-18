import { describe, expect, it } from "vitest";
import {
  buildGoogleAuthUrl,
  createOAuthState,
  createPkcePair,
  decodeOAuthCookie,
  encodeOAuthCookie,
  googleAuthConfigured,
  parseGoogleUserInfo,
  resolveGoogleRedirectUri,
  resolveRequestOrigin,
  statesMatch,
} from "./google-auth";

describe("Google OAuth helpers", () => {
  it("checks configuration from env", () => {
    expect(googleAuthConfigured({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" })).toBe(
      true
    );
    expect(googleAuthConfigured({ GOOGLE_CLIENT_ID: "id" })).toBe(false);
    expect(googleAuthConfigured({})).toBe(false);
  });

  it("generates PKCE pairs and state values", () => {
    const pair = createPkcePair();
    expect(pair.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(pair.challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(pair.verifier).not.toBe(pair.challenge);
    const state = createOAuthState();
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(statesMatch(state, state)).toBe(true);
    expect(statesMatch(state, createOAuthState())).toBe(false);
    expect(statesMatch(state, null)).toBe(false);
  });

  it("builds the authorization URL with required parameters", () => {
    const url = new URL(
      buildGoogleAuthUrl({
        clientId: "client-123",
        redirectUri: "https://cscosmos.vercel.app/api/auth/google/callback",
        state: "state-abc",
        codeChallenge: "challenge-xyz",
      })
    );
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("client_id")).toBe("client-123");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://cscosmos.vercel.app/api/auth/google/callback"
    );
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("scope")).toBe("openid email profile");
    expect(url.searchParams.get("state")).toBe("state-abc");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-xyz");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("prompt")).toBe("select_account");
  });

  it("round-trips and validates the OAuth cookie", () => {
    const context = {
      state: "x".repeat(43),
      codeVerifier: "y".repeat(43),
      redirectUri: "https://cscosmos.vercel.app/api/auth/google/callback",
    };
    const encoded = encodeOAuthCookie(context);
    expect(decodeOAuthCookie(encoded)).toEqual(context);
    expect(decodeOAuthCookie(null)).toBeNull();
    expect(decodeOAuthCookie("not-base64")).toBeNull();
    expect(
      decodeOAuthCookie(
        Buffer.from(JSON.stringify({ s: "short", v: "short", r: "ftp://bad" })).toString(
          "base64url"
        )
      )
    ).toBeNull();
  });

  it("parses only verified Google user info", () => {
    expect(
      parseGoogleUserInfo({
        sub: "google-sub-1",
        email: " Learner@Example.com ",
        email_verified: true,
      })
    ).toEqual({ ok: true, value: { sub: "google-sub-1", email: "learner@example.com" } });
    expect(
      parseGoogleUserInfo({ sub: "s", email: "a@example.com", email_verified: false })
    ).toEqual({ ok: false, reason: "unverified" });
    expect(parseGoogleUserInfo({ sub: "s", email: "bad", email_verified: true })).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(parseGoogleUserInfo(null)).toEqual({ ok: false, reason: "invalid" });
  });

  it("resolves the callback URI from env or request origin", () => {
    expect(
      resolveGoogleRedirectUri("https://cscosmos.vercel.app", {
        GOOGLE_REDIRECT_URI: "https://example.com/api/auth/google/callback",
      })
    ).toBe("https://example.com/api/auth/google/callback");
    expect(resolveGoogleRedirectUri("https://cscosmos.vercel.app/", {})).toBe(
      "https://cscosmos.vercel.app/api/auth/google/callback"
    );
    expect(
      resolveGoogleRedirectUri("http://localhost:3000", { GOOGLE_REDIRECT_URI: "bad-url" })
    ).toBe("http://localhost:3000/api/auth/google/callback");
  });

  it("resolves the request origin from forwarded headers", () => {
    expect(
      resolveRequestOrigin("http://localhost:3000/api/auth/google", {
        host: "127.0.0.1:3100",
        forwardedHost: null,
        forwardedProto: null,
      })
    ).toBe("http://127.0.0.1:3100");
    expect(
      resolveRequestOrigin("http://localhost:3000/api/auth/google", {
        host: "internal:3000",
        forwardedHost: "cscosmos.vercel.app",
        forwardedProto: "https,http",
      })
    ).toBe("https://cscosmos.vercel.app");
  });
});
