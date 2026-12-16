import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export function isValidCertificateId(value: string): boolean {
  return UUID_REGEX.test(value);
}

export interface PublicCertificate {
  id: string;
  title: string;
  completedCount: number;
  issuedAt: string;
  verified: true;
}

export function toPublicCertificate(row: {
  id: string;
  title: string;
  completed_count: number | string;
  issued_at: Date | string;
}): PublicCertificate | null {
  const issued = row.issued_at instanceof Date ? row.issued_at : new Date(row.issued_at);
  if (Number.isNaN(issued.getTime())) return null;

  const completedCount =
    typeof row.completed_count === "number" ? row.completed_count : Number(row.completed_count);
  if (!Number.isFinite(completedCount) || completedCount < 0) return null;

  return {
    id: row.id,
    title: row.title,
    completedCount,
    issuedAt: issued.toISOString(),
    verified: true,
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
    const result = await getPool().query<{
      id: string;
      title: string;
      completed_count: number;
      issued_at: Date | string;
    }>(
      `SELECT id, title, completed_count, issued_at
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
