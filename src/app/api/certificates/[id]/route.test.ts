import { describe, expect, it, vi } from "vitest";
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
      certificate_type: "completion",
      score: null,
      max_score: null,
      assessment_slug: null,
    });

    expect(certificate).toEqual({
      id: VALID_ID,
      title: "CSCosmos Learning Certificate",
      completedCount: 12,
      issuedAt: "2026-12-16T10:00:00.000Z",
      verified: true,
      certificateType: "completion",
      score: null,
      maxScore: null,
      assessmentSlug: null,
    });
    expect(Object.keys(certificate ?? {})).not.toContain("email");
    expect(Object.keys(certificate ?? {})).not.toContain("userId");
    expect(JSON.stringify(certificate)).not.toContain("email");
  });

  it("defaults legacy rows without type columns to completion certificates", () => {
    const certificate = toPublicCertificate({
      id: VALID_ID,
      title: "CSCosmos Learning Certificate",
      completed_count: 10,
      issued_at: "2026-12-16T10:00:00.000Z",
    });

    expect(certificate).toMatchObject({
      certificateType: "completion",
      score: null,
      maxScore: null,
      assessmentSlug: null,
    });
  });

  it("maps assessment certificate fields including score and maxScore", () => {
    const certificate = toPublicCertificate({
      id: VALID_ID,
      title: "Core CS Foundations — Assessment",
      completed_count: 0,
      issued_at: "2026-12-16T10:00:00.000Z",
      certificate_type: "assessment",
      score: "9",
      max_score: 10,
      assessment_slug: "core-cs-foundations",
    });

    expect(certificate).toEqual({
      id: VALID_ID,
      title: "Core CS Foundations — Assessment",
      completedCount: 0,
      issuedAt: "2026-12-16T10:00:00.000Z",
      verified: true,
      certificateType: "assessment",
      score: 9,
      maxScore: 10,
      assessmentSlug: "core-cs-foundations",
    });
  });

  it("does not leak assessment metadata on completion certificates", () => {
    const certificate = toPublicCertificate({
      id: VALID_ID,
      title: "CSCosmos Learning Certificate",
      completed_count: 10,
      issued_at: "2026-12-16T10:00:00.000Z",
      certificate_type: "completion",
      score: 10,
      max_score: 10,
      assessment_slug: "core-cs-foundations",
    });

    expect(certificate).toMatchObject({
      certificateType: "completion",
      score: null,
      maxScore: null,
      assessmentSlug: null,
    });
  });

  it("ignores malformed optional assessment numeric fields", () => {
    const certificate = toPublicCertificate({
      id: VALID_ID,
      title: "Core CS Foundations — Assessment",
      completed_count: 0,
      issued_at: "2026-12-16T10:00:00.000Z",
      certificate_type: "assessment",
      score: "abc",
      max_score: -4,
      assessment_slug: "  ",
    });

    expect(certificate).not.toBeNull();
    expect(certificate?.certificateType).toBe("assessment");
    expect(certificate?.score).toBeNull();
    expect(certificate?.maxScore).toBeNull();
    expect(certificate?.assessmentSlug).toBeNull();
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
      certificateType: "completion",
      score: null,
      maxScore: null,
      assessmentSlug: null,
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

  it("returns assessment metadata from the database without exposing email", async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = "postgres://test";
    const query = vi.fn().mockResolvedValue({
      rows: [
        {
          id: VALID_ID,
          title: "Core CS Foundations — Assessment",
          completed_count: 0,
          issued_at: "2026-12-16T10:00:00.000Z",
          certificate_type: "assessment",
          score: 9,
          max_score: 10,
          assessment_slug: "core-cs-foundations",
          email: "hidden@example.com",
        },
      ],
    });
    mocks.getPool.mockReturnValue({ query } as never);

    try {
      const response = await GET(
        new NextRequest(`http://localhost/api/certificates/${VALID_ID}`),
        { params: Promise.resolve({ id: VALID_ID }) }
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      const payload = await response.json();
      expect(payload.certificate).toEqual({
        id: VALID_ID,
        title: "Core CS Foundations — Assessment",
        completedCount: 0,
        issuedAt: "2026-12-16T10:00:00.000Z",
        verified: true,
        certificateType: "assessment",
        score: 9,
        maxScore: 10,
        assessmentSlug: "core-cs-foundations",
      });
      expect(JSON.stringify(payload)).not.toContain("hidden@example.com");
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("certificate_type"),
        [VALID_ID]
      );
    } finally {
      if (previous === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previous;
      }
      mocks.getPool.mockReset();
    }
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
