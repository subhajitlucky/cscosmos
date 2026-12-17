import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export function isValidCertificateId(value: string): boolean {
  return UUID_REGEX.test(value);
}

export type PublicCertificateType = "completion" | "assessment";

export interface PublicCertificate {
  id: string;
  title: string;
  completedCount: number;
  issuedAt: string;
  verified: true;
  certificateType: PublicCertificateType;
  score: number | null;
  maxScore: number | null;
  assessmentSlug: string | null;
}

export interface CertificateRowInput {
  id: string;
  title: string;
  completed_count: number | string;
  issued_at: Date | string;
  certificate_type?: string | null;
  score?: number | string | null;
  max_score?: number | string | null;
  assessment_slug?: string | null;
}

function parseOptionalInteger(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export function toPublicCertificate(row: CertificateRowInput): PublicCertificate | null {
  const issued = row.issued_at instanceof Date ? row.issued_at : new Date(row.issued_at);
  if (Number.isNaN(issued.getTime())) return null;

  const completedCount =
    typeof row.completed_count === "number" ? row.completed_count : Number(row.completed_count);
  if (!Number.isFinite(completedCount) || completedCount < 0) return null;

  const certificateType: PublicCertificateType =
    row.certificate_type === "assessment" ? "assessment" : "completion";

  const score = certificateType === "assessment" ? parseOptionalInteger(row.score) : null;
  const maxScore = certificateType === "assessment" ? parseOptionalInteger(row.max_score) : null;
  const assessmentSlug =
    certificateType === "assessment" &&
    typeof row.assessment_slug === "string" &&
    row.assessment_slug.trim().length > 0
      ? row.assessment_slug.trim()
      : null;

  return {
    id: row.id,
    title: row.title,
    completedCount,
    issuedAt: issued.toISOString(),
    verified: true,
    certificateType,
    score,
    maxScore,
    assessmentSlug,
  };
}

function notFoundResponse() {
  return NextResponse.json(
    { ok: false, error: "Certificate not found" },
    { status: 404, headers: NO_STORE_HEADERS }
  );
}

function unavailableResponse() {
  return NextResponse.json(
    { ok: false, error: "Certificate verification is temporarily unavailable." },
    { status: 503, headers: NO_STORE_HEADERS }
  );
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidCertificateId(id)) {
    return notFoundResponse();
  }

  if (!isDatabaseConfigured()) {
    return unavailableResponse();
  }

  try {
    const result = await getPool().query<CertificateRowInput>(
      `SELECT id, title, completed_count, issued_at,
              certificate_type, score, max_score, assessment_slug
       FROM cscosmos_certificates
       WHERE id = $1`,
      [id]
    );

    const row = result.rows[0];
    if (!row) {
      return notFoundResponse();
    }

    const certificate = toPublicCertificate(row);
    if (!certificate) {
      return notFoundResponse();
    }

    return NextResponse.json({ ok: true, certificate }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("[certificates] public verification lookup failed:", error);
    return unavailableResponse();
  }
}
