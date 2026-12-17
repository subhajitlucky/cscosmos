import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getPool: vi.fn(),
}));

vi.mock("@/lib/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db")>();
  return {
    ...actual,
    getPool: mocks.getPool,
  };
});

import { GET } from "./route";

const CERT_ID = "223e4567-e89b-42d3-a456-426614174001";
const OTHER_CERT_ID = "323e4567-e89b-42d3-a456-426614174002";
const NULL_FEATURED = null as unknown as string[];
const ORIGINAL_DB_URL = process.env.DATABASE_URL;
const ORIGINAL_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

const BASE_ROW = {
  user_id: "42",
  handle: "ada-lovelace",
  show_certificates: true,
  featured_certificate_ids: [CERT_ID],
  id: CERT_ID,
  title: "Core CS Foundations — Assessment",
  completed_count: 0,
  issued_at: "2026-12-05T12:00:00.000Z",
  certificate_type: "assessment",
  score: 9,
  max_score: 10,
  assessment_slug: "core-cs-foundations",
  recipient_email: "Secret.Owner@Example.com",
};

function badgeRequest(handle = "ada-lovelace", certificateId = CERT_ID) {
  return new NextRequest(`http://localhost/api/portfolio/${handle}/badge/${certificateId}`);
}

function callGet(handle = "ada-lovelace", certificateId = CERT_ID) {
  return GET(badgeRequest(handle, certificateId), {
    params: Promise.resolve({ handle, certificateId }),
  });
}

beforeEach(() => {
  mocks.getPool.mockReset();
  process.env.DATABASE_URL = "postgres://test";
  delete process.env.NEXT_PUBLIC_SITE_URL;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  if (ORIGINAL_DB_URL === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = ORIGINAL_DB_URL;
  if (ORIGINAL_SITE_URL === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = ORIGINAL_SITE_URL;
});

describe("GET /api/portfolio/[handle]/badge/[certificateId]", () => {
  it("returns a generic no-store 404 for invalid handles and certificate ids", async () => {
    for (const [handle, certId] of [
      ["api", CERT_ID],
      ["-bad", CERT_ID],
      ["ada-lovelace", "not-a-uuid"],
      ["ada-lovelace", "00000000-0000-0000-0000-000000000000"],
    ] as const) {
      const response = await callGet(handle, certId);
      expect(response.status).toBe(404);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({
        ok: false,
        error: "Badge assertion not found",
      });
    }
    expect(mocks.getPool).not.toHaveBeenCalled();
  });

  it("returns a no-store 503 when the database is not configured", async () => {
    delete process.env.DATABASE_URL;
    const response = await callGet();
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json()).ok).toBe(false);
  });

  it("returns the same generic 404 when hidden, unfeatured or missing", async () => {
    const cases = [
      [],
      [{ ...BASE_ROW, show_certificates: false }],
      [{ ...BASE_ROW, featured_certificate_ids: [OTHER_CERT_ID] }],
      [{ ...BASE_ROW, featured_certificate_ids: NULL_FEATURED }],
    ];
    for (const rows of cases) {
      mocks.getPool.mockReturnValue({
        query: vi.fn().mockResolvedValue({ rows }),
      } as never);
      const response = await callGet();
      expect(response.status).toBe(404);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({
        ok: false,
        error: "Badge assertion not found",
      });
    }
  });

  it("serves a hosted Open Badges 2.0 assertion for a featured assessment certificate without exposing email", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [BASE_ROW] });
    mocks.getPool.mockReturnValue({ query } as never);

    const response = await callGet("Ada-Lovelace", CERT_ID.toUpperCase());
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Type")).toMatch(/^application\/ld\+json/);

    const text = await response.text();
    expect(text).not.toContain("Secret.Owner@Example.com");
    expect(text.toLowerCase()).not.toContain("secret.owner@example.com");
    expect(text).not.toContain("recipient_email");

    const assertion = JSON.parse(text);
    const expectedHash = createHash("sha256")
      .update("secret.owner@example.com")
      .digest("hex");
    expect(assertion).toMatchObject({
      "@context": "https://w3id.org/openbadges/v2",
      type: "Assertion",
      id: `http://localhost/api/portfolio/ada-lovelace/badge/${CERT_ID}`,
      recipient: {
        type: "email",
        hashed: true,
        identity: `sha256$${expectedHash}`,
      },
      issuedOn: "2026-12-05T12:00:00.000Z",
      badge: {
        type: "BadgeClass",
        name: "Core CS Foundations — Assessment",
        issuer: { type: "Profile", name: "CSCosmos" },
        criteria: {
          id: `http://localhost/verify/certificate/${CERT_ID}`,
        },
      },
      evidence: [{ id: `http://localhost/verify/certificate/${CERT_ID}` }],
      verification: { type: "hosted" },
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("JOIN cscosmos_users"),
      ["ada-lovelace", CERT_ID]
    );
  });

  it("also serves completion certificates with a completion badge description", async () => {
    const row = {
      ...BASE_ROW,
      id: OTHER_CERT_ID,
      featured_certificate_ids: [OTHER_CERT_ID],
      title: "CSCosmos Learning Certificate",
      completed_count: 12,
      certificate_type: "completion",
      score: null,
      max_score: null,
      assessment_slug: null,
    };
    mocks.getPool.mockReturnValue({
      query: vi.fn().mockResolvedValue({ rows: [row] }),
    } as never);

    const response = await callGet("ada-lovelace", OTHER_CERT_ID);
    expect(response.status).toBe(200);
    const assertion = await response.json();
    expect(assertion.badge.name).toBe("CSCosmos Learning Certificate");
    expect(assertion.badge.description).toContain("completing 12 curated computer science topics");
    expect(assertion.issuedOn).toBe("2026-12-05T12:00:00.000Z");
    expect(JSON.stringify(assertion)).not.toContain("secret.owner@example.com");
  });

  it("returns 503 when the database lookup fails", async () => {
    mocks.getPool.mockReturnValue({
      query: vi.fn().mockRejectedValue(new Error("connection failed")),
    } as never);
    const response = await callGet();
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Badge verification is temporarily unavailable.",
    });
  });
});
