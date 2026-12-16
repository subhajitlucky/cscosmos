import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, isValidCertificateId, toPublicCertificate } from "./route";

const VALID_ID = "123e4567-e89b-42d3-a456-426614174000";

describe("public certificate verification helpers", () => {
  it("validates UUID certificate identifiers", () => {
    expect(isValidCertificateId(VALID_ID)).toBe(true);
    expect(isValidCertificateId(VALID_ID.toUpperCase())).toBe(true);
    expect(isValidCertificateId("")).toBe(false);
    expect(isValidCertificateId("not-a-uuid")).toBe(false);
    expect(isValidCertificateId("123e4567-e89b-42d3-a456-42661417400")).toBe(false);
    expect(isValidCertificateId(`${VALID_ID}/../admin`)).toBe(false);
    expect(isValidCertificateId("00000000-0000-0000-0000-000000000000")).toBe(false);
  });

  it("maps only public certificate fields and normalizes timestamps", () => {
    const certificate = toPublicCertificate({
      id: VALID_ID,
      title: "CSCosmos Learning Certificate",
      completed_count: 12,
      issued_at: "2026-12-16T10:00:00.000Z",
    });

    expect(certificate).toEqual({
      id: VALID_ID,
      title: "CSCosmos Learning Certificate",
      completedCount: 12,
      issuedAt: "2026-12-16T10:00:00.000Z",
      verified: true,
    });
    expect(Object.keys(certificate ?? {})).not.toContain("email");
    expect(Object.keys(certificate ?? {})).not.toContain("userId");
  });

  it("accepts Date instances and numeric strings from the database", () => {
    expect(
      toPublicCertificate({
        id: VALID_ID,
        title: "Certificate",
        completed_count: "10",
        issued_at: new Date("2026-01-02T03:04:05.000Z"),
      })
    ).toEqual({
      id: VALID_ID,
      title: "Certificate",
      completedCount: 10,
      issuedAt: "2026-01-02T03:04:05.000Z",
      verified: true,
    });
  });

  it("rejects invalid timestamps or counts", () => {
    expect(
      toPublicCertificate({
        id: VALID_ID,
        title: "Certificate",
        completed_count: 10,
        issued_at: "not-a-date",
      })
    ).toBeNull();
    expect(
      toPublicCertificate({
        id: VALID_ID,
        title: "Certificate",
        completed_count: "abc",
        issued_at: "2026-01-02T03:04:05.000Z",
      })
    ).toBeNull();
    expect(
      toPublicCertificate({
        id: VALID_ID,
        title: "Certificate",
        completed_count: -1,
        issued_at: "2026-01-02T03:04:05.000Z",
      })
    ).toBeNull();
  });

  it("returns a no-store 404 for malformed certificate ids", async () => {
    const response = await GET(new NextRequest("http://localhost/api/certificates/bad"), {
      params: Promise.resolve({ id: "bad" }),
    });
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Certificate not found",
    });
  });

  it("returns a generic no-store 503 when the database is not configured", async () => {
    const previous = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const response = await GET(
        new NextRequest(`http://localhost/api/certificates/${VALID_ID}`),
        { params: Promise.resolve({ id: VALID_ID }) }
      );
      expect(response.status).toBe(503);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({
        ok: false,
        error: "Certificate verification is temporarily unavailable.",
      });
    } finally {
      if (previous === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previous;
      }
    }
  });
});
