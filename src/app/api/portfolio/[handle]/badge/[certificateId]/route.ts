import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import {
  UUID_PATTERN,
  buildOpenBadgeAssertion,
  normalizeCertificateRow,
  sanitizeFeaturedCertificateIds,
  validateHandle,
  type PortfolioCertificateRow,
} from "@/lib/portfolio";
import {
  logPortfolioDbError,
  resolveRequestOrigin,
} from "@/app/api/portfolio/_helpers";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

interface BadgeJoinRow extends PortfolioCertificateRow {
  user_id: string;
  handle: string;
  show_certificates: boolean;
  featured_certificate_ids: string[] | null;
  recipient_email: string;
}

function badgeNotFound(): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Badge assertion not found" },
    { status: 404, headers: NO_STORE_HEADERS }
  );
}

function badgeUnavailable(): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Badge verification is temporarily unavailable." },
    { status: 503, headers: NO_STORE_HEADERS }
  );
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ handle: string; certificateId: string }> }
) {
  const { handle: rawHandle, certificateId: rawCertificateId } = await params;

  const handleResult = validateHandle(rawHandle);
  if (!handleResult.ok) return badgeNotFound();

  const certificateId =
    typeof rawCertificateId === "string" ? rawCertificateId.trim().toLowerCase() : "";
  if (!UUID_PATTERN.test(certificateId)) return badgeNotFound();

  if (!isDatabaseConfigured()) return badgeUnavailable();

  const handle = handleResult.value;
  let row: BadgeJoinRow | undefined;
  try {
    const result = await getPool().query<BadgeJoinRow>(
      `SELECT p.user_id, p.handle, p.show_certificates, p.featured_certificate_ids,
              c.id, c.title, c.completed_count, c.issued_at,
              c.certificate_type, c.score, c.max_score, c.assessment_slug,
              u.email AS recipient_email
       FROM cscosmos_portfolios p
       JOIN cscosmos_certificates c ON c.user_id = p.user_id AND c.id = $2
       JOIN cscosmos_users u ON u.id = p.user_id
       WHERE p.handle = $1`,
      [handle, certificateId]
    );
    row = result.rows[0];
  } catch (error) {
    logPortfolioDbError("badge lookup", error);
    return badgeUnavailable();
  }

  if (!row) return badgeNotFound();
  if (row.show_certificates !== true) return badgeNotFound();

  const featuredIds = sanitizeFeaturedCertificateIds(row.featured_certificate_ids);
  if (!featuredIds.includes(certificateId)) return badgeNotFound();

  const certificate = normalizeCertificateRow(row);
  if (!certificate || certificate.id !== certificateId) return badgeNotFound();

  try {
    const assertion = buildOpenBadgeAssertion({
      origin: resolveRequestOrigin(request),
      handle,
      certificate,
      recipientEmail: row.recipient_email,
    });
    return new NextResponse(JSON.stringify(assertion), {
      status: 200,
      headers: {
        "Content-Type": "application/ld+json; charset=utf-8",
        ...NO_STORE_HEADERS,
      },
    });
  } catch (error) {
    // Generic 404 so malformed stored data never leaks internals.
    logPortfolioDbError("badge assertion build", error);
    return badgeNotFound();
  }
}
