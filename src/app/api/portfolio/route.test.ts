import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getPool: vi.fn(),
  getSessionUser: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/lib/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/db")>();
  return {
    ...actual,
    getPool: mocks.getPool,
  };
});

vi.mock("@/lib/auth-server", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/lib/rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rate-limit")>();
  return {
    ...actual,
    checkRateLimit: mocks.checkRateLimit,
  };
});

import { DELETE, GET, POST, PUT } from "./route";

const CERT_A = "123e4567-e89b-42d3-a456-426614174000";
const CERT_B = "223e4567-e89b-42d3-a456-426614174001";

const ORIGINAL_DB_URL = process.env.DATABASE_URL;
const ORIGINAL_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

const PORTFOLIO_ROW = {
  user_id: "42",
  handle: "ada-lovelace",
  display_name: "Ada Lovelace",
  headline: "Explorer",
  bio: "Bio line",
  show_mastery: true,
  show_certificates: true,
  show_reports: false,
  show_notes: true,
  featured_certificate_ids: [CERT_B, CERT_A],
  report_links: [{ title: "Mock", url: "/mock-interview/studio/report#r=AAAA" }],
  notes_snippet: "Notes excerpt",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-16T10:00:00.000Z",
};

const CERTIFICATE_ROWS = [
  {
    id: CERT_B,
    title: "Core CS Foundations — Assessment",
    completed_count: 0,
    issued_at: "2026-12-05T12:00:00.000Z",
    certificate_type: "assessment",
    score: 9,
    max_score: 10,
    assessment_slug: "core-cs-foundations",
  },
  {
    id: CERT_A,
    title: "CSCosmos Learning Certificate",
    completed_count: 12,
    issued_at: "2026-11-01T00:00:00.000Z",
    certificate_type: "completion",
    score: null,
    max_score: null,
    assessment_slug: null,
  },
];

const VALID_BODY = {
  handle: " Ada-Lovelace ",
  displayName: " Ada Lovelace ",
  headline: "Explorer",
  bio: "Bio line",
  showMastery: true,
  showCertificates: true,
  showReports: false,
  showNotes: true,
  featuredCertificateIds: [CERT_B],
  reportLinks: [{ title: "Mock", url: "/mock-interview/studio/report#r=AAAA" }],
  notesSnippet: "Notes excerpt",
};

const SAVED_ROW = {
  ...PORTFOLIO_ROW,
  featured_certificate_ids: [CERT_B],
};

function jsonRequest(method: string, body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/portfolio", {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mocks.getPool.mockReset();
  mocks.getSessionUser.mockReset();
  mocks.checkRateLimit.mockReset();
  process.env.DATABASE_URL = "postgres://test";
  delete process.env.NEXT_PUBLIC_SITE_URL;
  mocks.getSessionUser.mockResolvedValue({ id: "42", email: "secret-owner@example.com" });
  mocks.checkRateLimit.mockResolvedValue({
    allowed: true,
    limit: 60,
    remaining: 59,
    resetAt: new Date(),
    retryAfterSeconds: 0,
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  if (ORIGINAL_DB_URL === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = ORIGINAL_DB_URL;
  if (ORIGINAL_SITE_URL === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = ORIGINAL_SITE_URL;
});

describe("GET /api/portfolio", () => {
  it("returns a friendly no-store 503 when the database is not configured", async () => {
    delete process.env.DATABASE_URL;
    const response = await GET(new NextRequest("http://localhost/api/portfolio"));
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = await response.json();
    expect(payload.ok).toBe(false);
    expect(payload.error).toContain("not configured");
    expect(mocks.getSessionUser).not.toHaveBeenCalled();
  });

  it("returns a no-store 401 when signed out", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await GET(new NextRequest("http://localhost/api/portfolio"));
    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({ ok: false });
    expect(mocks.getPool).not.toHaveBeenCalled();
  });

  it("returns settings, available certificates and the resolved public URL without email", async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("FROM cscosmos_portfolios")) return { rows: [PORTFOLIO_ROW] };
      if (sql.includes("FROM cscosmos_certificates")) return { rows: CERTIFICATE_ROWS };
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);

    const response = await GET(new NextRequest("http://localhost/api/portfolio"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = await response.json();
    expect(payload).toMatchObject({
      ok: true,
      published: true,
      portfolio: {
        handle: "ada-lovelace",
        displayName: "Ada Lovelace",
        showMastery: true,
        showCertificates: true,
        showReports: false,
        showNotes: true,
        featuredCertificateIds: [CERT_B, CERT_A],
        notesSnippet: "Notes excerpt",
      },
      publicUrl: "http://localhost/u/ada-lovelace",
      publicPath: "/u/ada-lovelace",
      origin: "http://localhost",
    });
    expect(payload.certificates).toHaveLength(2);
    expect(payload.certificates[0]).toMatchObject({
      id: CERT_B,
      certificateType: "assessment",
      score: 9,
      maxScore: 10,
      scorePercent: 90,
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("secret-owner@example.com");
    expect(serialized).not.toContain("user_id");
    expect(serialized).not.toContain("email");
    expect(serialized).not.toContain("created_at");
  });

  it("returns unpublished settings when no portfolio row exists yet", async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("FROM cscosmos_portfolios")) return { rows: [] };
      if (sql.includes("FROM cscosmos_certificates")) return { rows: [] };
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);

    const response = await GET(new NextRequest("http://localhost/api/portfolio"));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload).toMatchObject({
      ok: true,
      published: false,
      portfolio: null,
      publicUrl: null,
      publicPath: null,
      certificates: [],
    });
  });

  it("returns a friendly 503 when the portfolio table is missing", async () => {
    const missingTable = Object.assign(new Error("relation does not exist"), { code: "42P01" });
    mocks.getPool.mockReturnValue({
      query: vi.fn().mockRejectedValue(missingTable),
    } as never);
    const response = await GET(new NextRequest("http://localhost/api/portfolio"));
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Portfolio service is temporarily unavailable. Try again later.",
    });
  });
});

describe("PUT /api/portfolio", () => {
  it("rejects cross-origin mutations with 403", async () => {
    const response = await PUT(
      jsonRequest("PUT", VALID_BODY, { Origin: "https://evil.example" })
    );
    expect(response.status).toBe(403);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.getSessionUser).not.toHaveBeenCalled();
  });

  it("returns 401 when signed out and 503 when the database is unavailable", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const signedOut = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(signedOut.status).toBe(401);

    delete process.env.DATABASE_URL;
    const unavailable = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(unavailable.status).toBe(503);
    expect(await unavailable.json()).toMatchObject({ ok: false });
  });

  it("returns 429 with Retry-After when rate limited", async () => {
    mocks.checkRateLimit.mockResolvedValue({
      allowed: false,
      limit: 60,
      remaining: 0,
      resetAt: new Date(Date.now() + 30_000),
      retryAfterSeconds: 30,
    });
    const response = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("30");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.getPool).not.toHaveBeenCalled();
  });

  it("rejects invalid payloads before touching the database", async () => {
    const badHandle = await PUT(jsonRequest("PUT", { ...VALID_BODY, handle: "api" }));
    expect(badHandle.status).toBe(400);
    expect((await badHandle.json()).error).toContain("reserved");

    const badLink = await PUT(
      jsonRequest("PUT", {
        ...VALID_BODY,
        reportLinks: [{ title: "Bad", url: "javascript:alert(1)" }],
      })
    );
    expect(badLink.status).toBe(400);
    expect((await badLink.json()).ok).toBe(false);
    expect(mocks.getPool).not.toHaveBeenCalled();
  });

  it("rejects featured certificates that do not belong to the user", async () => {
    const query = vi.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes("SELECT id FROM cscosmos_certificates")) return { rows: [] };
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);

    const response = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(response.status).toBe(400);
    const payload = await response.json();
    expect(payload).toEqual({
      ok: false,
      error: "One or more featured certificates don't belong to your account.",
    });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]).toContain("ANY($2::uuid[])");
    expect(query.mock.calls[0]?.[1]).toEqual(["42", [CERT_B]]);
  });

  it("returns 409 with a friendly message when the handle is taken", async () => {
    const uniqueViolation = Object.assign(new Error("duplicate key"), {
      code: "23505",
      constraint: "cscosmos_portfolios_handle_key",
    });
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("SELECT id FROM cscosmos_certificates")) return { rows: [{ id: CERT_B }] };
      if (sql.includes("INSERT INTO cscosmos_portfolios")) throw uniqueViolation;
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);

    const response = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(response.status).toBe(409);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "That handle is already taken. Try another one.",
    });
  });

  it("upserts normalized settings and returns the public URL", async () => {
    const query = vi.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes("SELECT id FROM cscosmos_certificates")) return { rows: [{ id: CERT_B }] };
      if (sql.includes("INSERT INTO cscosmos_portfolios")) return { rows: [SAVED_ROW] };
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);

    const response = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = await response.json();
    expect(payload).toMatchObject({
      ok: true,
      published: true,
      publicUrl: "http://localhost/u/ada-lovelace",
      publicPath: "/u/ada-lovelace",
      portfolio: {
        handle: "ada-lovelace",
        displayName: "Ada Lovelace",
        featuredCertificateIds: [CERT_B],
        showReports: false,
        showNotes: true,
      },
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("secret-owner@example.com");
    expect(serialized).not.toContain("email");

    const upsertCall = query.mock.calls.find(([sql]) =>
      String(sql).includes("INSERT INTO cscosmos_portfolios")
    );
    expect(upsertCall).toBeTruthy();
    expect(String(upsertCall?.[0])).toContain("ON CONFLICT (user_id) DO UPDATE SET");
    expect(String(upsertCall?.[0])).toContain("updated_at = NOW()");
    expect(upsertCall?.[1]).toEqual([
      "42",
      "ada-lovelace",
      "Ada Lovelace",
      "Explorer",
      "Bio line",
      true,
      true,
      false,
      true,
      [CERT_B],
      JSON.stringify([{ title: "Mock", url: "/mock-interview/studio/report#r=AAAA" }]),
      "Notes excerpt",
    ]);
  });

  it("exports POST as an equivalent save handler", async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("SELECT id FROM cscosmos_certificates")) return { rows: [{ id: CERT_B }] };
      if (sql.includes("INSERT INTO cscosmos_portfolios")) return { rows: [SAVED_ROW] };
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);
    const response = await POST(jsonRequest("POST", VALID_BODY));
    expect(response.status).toBe(200);
    expect((await response.json()).portfolio.handle).toBe("ada-lovelace");
  });

  it("returns 503 when the save query fails due to a missing table", async () => {
    const missingTable = Object.assign(new Error("relation does not exist"), { code: "42P01" });
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("SELECT id FROM cscosmos_certificates")) return { rows: [{ id: CERT_B }] };
      if (sql.includes("INSERT INTO cscosmos_portfolios")) throw missingTable;
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    mocks.getPool.mockReturnValue({ query } as never);
    const response = await PUT(jsonRequest("PUT", VALID_BODY));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      ok: false,
      error: "Portfolio service is temporarily unavailable. Try again later.",
    });
  });
});

describe("DELETE /api/portfolio", () => {
  it("rejects cross-origin requests and signed-out users", async () => {
    const crossOrigin = await DELETE(
      new NextRequest("http://localhost/api/portfolio", {
        method: "DELETE",
        headers: { Origin: "https://evil.example" },
      })
    );
    expect(crossOrigin.status).toBe(403);

    mocks.getSessionUser.mockResolvedValue(null);
    const signedOut = await DELETE(
      new NextRequest("http://localhost/api/portfolio", { method: "DELETE" })
    );
    expect(signedOut.status).toBe(401);
    expect(mocks.getPool).not.toHaveBeenCalled();
  });

  it("deletes the current user's portfolio row and returns no-store JSON", async () => {
    const query = vi.fn().mockResolvedValue({ rowCount: 1 });
    mocks.getPool.mockReturnValue({ query } as never);
    const response = await DELETE(
      new NextRequest("http://localhost/api/portfolio", { method: "DELETE" })
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: true,
      deleted: true,
      published: false,
    });
    expect(query).toHaveBeenCalledWith(
      "DELETE FROM cscosmos_portfolios WHERE user_id = $1",
      ["42"]
    );
  });

  it("returns 503 when the table is missing", async () => {
    const missingTable = Object.assign(new Error("relation does not exist"), { code: "42P01" });
    mocks.getPool.mockReturnValue({
      query: vi.fn().mockRejectedValue(missingTable),
    } as never);
    const response = await DELETE(
      new NextRequest("http://localhost/api/portfolio", { method: "DELETE" })
    );
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
