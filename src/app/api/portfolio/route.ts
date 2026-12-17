import { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/rate-limit";
import {
  buildPortfolioPublicPath,
  buildPortfolioPublicUrl,
  normalizeCertificateRow,
  rowToPortfolioSettings,
  validatePortfolioInput,
  type NormalizedCertificate,
  type PortfolioCertificateRow,
  type PortfolioRow,
} from "@/lib/portfolio";
import {
  PORTFOLIO_COLUMNS,
  authenticatePortfolioUser,
  enforcePortfolioRateLimit,
  isUniqueViolation,
  logPortfolioDbError,
  portfolioError,
  portfolioJson,
  portfolioUnavailable,
  readJsonObject,
  resolveRequestOrigin,
  toIsoOrNull,
} from "./_helpers";

export const dynamic = "force-dynamic";

const SAVE_RATE_LIMIT = 60;
const SAVE_RATE_WINDOW_SECONDS = 10 * 60;
const CERTIFICATE_SELECT =
  "id, title, completed_count, issued_at, certificate_type, score, max_score, assessment_slug";

export async function GET(request: NextRequest) {
  const auth = await authenticatePortfolioUser();
  if (!auth.ok) return auth.response;
  const user = auth.user;

  let portfolioRow: PortfolioRow | undefined;
  let certificateRows: PortfolioCertificateRow[] = [];
  try {
    const pool = getPool();
    const [portfolioResult, certificateResult] = await Promise.all([
      pool.query<PortfolioRow>(
        `SELECT ${PORTFOLIO_COLUMNS} FROM cscosmos_portfolios WHERE user_id = $1`,
        [user.id]
      ),
      pool.query<PortfolioCertificateRow>(
        `SELECT ${CERTIFICATE_SELECT}
         FROM cscosmos_certificates
         WHERE user_id = $1
         ORDER BY issued_at DESC, id ASC`,
        [user.id]
      ),
    ]);
    portfolioRow = portfolioResult.rows[0];
    certificateRows = certificateResult.rows;
  } catch (error) {
    logPortfolioDbError("load", error);
    return portfolioUnavailable();
  }

  const origin = resolveRequestOrigin(request);
  const portfolio = portfolioRow ? rowToPortfolioSettings(portfolioRow) : null;
  const certificates: NormalizedCertificate[] = [];
  for (const row of certificateRows) {
    const normalized = normalizeCertificateRow(row);
    if (normalized) certificates.push(normalized);
  }

  const hasHandle = Boolean(portfolio && portfolio.handle);
  return portfolioJson({
    ok: true,
    portfolio,
    published: Boolean(portfolio),
    publicUrl: hasHandle ? buildPortfolioPublicUrl(origin, portfolio!.handle) : null,
    publicPath: hasHandle ? buildPortfolioPublicPath(portfolio!.handle) : null,
    origin,
    certificates,
    updatedAt: toIsoOrNull(portfolioRow?.updated_at),
  });
}

async function savePortfolio(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return portfolioError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticatePortfolioUser();
  if (!auth.ok) return auth.response;
  const user = auth.user;

  const limited = await enforcePortfolioRateLimit(
    `portfolio:save:${user.id}`,
    SAVE_RATE_LIMIT,
    SAVE_RATE_WINDOW_SECONDS,
    "save"
  );
  if (!limited.ok) return limited.response;

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;

  const validated = validatePortfolioInput(parsed.value);
  if (!validated.ok) {
    return portfolioError(validated.error, 400);
  }
  const settings = validated.value;

  const pool = getPool();

  if (settings.featuredCertificateIds.length > 0) {
    try {
      const owned = await pool.query<{ id: string }>(
        `SELECT id FROM cscosmos_certificates
         WHERE user_id = $1 AND id = ANY($2::uuid[])`,
        [user.id, settings.featuredCertificateIds]
      );
      const ownedIds = new Set(owned.rows.map((row) => row.id.toLowerCase()));
      const missing = settings.featuredCertificateIds.some((id) => !ownedIds.has(id));
      if (missing) {
        return portfolioError(
          "One or more featured certificates don't belong to your account.",
          400
        );
      }
    } catch (error) {
      logPortfolioDbError("featured certificate check", error);
      return portfolioUnavailable();
    }
  }

  try {
    const result = await pool.query<PortfolioRow>(
      `INSERT INTO cscosmos_portfolios
         (user_id, handle, display_name, headline, bio,
          show_mastery, show_certificates, show_reports, show_notes,
          featured_certificate_ids, report_links, notes_snippet, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::uuid[], $11::jsonb, $12, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         handle = EXCLUDED.handle,
         display_name = EXCLUDED.display_name,
         headline = EXCLUDED.headline,
         bio = EXCLUDED.bio,
         show_mastery = EXCLUDED.show_mastery,
         show_certificates = EXCLUDED.show_certificates,
         show_reports = EXCLUDED.show_reports,
         show_notes = EXCLUDED.show_notes,
         featured_certificate_ids = EXCLUDED.featured_certificate_ids,
         report_links = EXCLUDED.report_links,
         notes_snippet = EXCLUDED.notes_snippet,
         updated_at = NOW()
       RETURNING ${PORTFOLIO_COLUMNS}`,
      [
        user.id,
        settings.handle,
        settings.displayName,
        settings.headline,
        settings.bio,
        settings.showMastery,
        settings.showCertificates,
        settings.showReports,
        settings.showNotes,
        settings.featuredCertificateIds,
        JSON.stringify(settings.reportLinks),
        settings.notesSnippet,
      ]
    );
    const savedRow = result.rows[0];
    if (!savedRow) return portfolioUnavailable();

    const saved = rowToPortfolioSettings(savedRow);
    const origin = resolveRequestOrigin(request);
    return portfolioJson({
      ok: true,
      portfolio: saved,
      published: true,
      publicUrl: buildPortfolioPublicUrl(origin, saved.handle),
      publicPath: buildPortfolioPublicPath(saved.handle),
      origin,
      updatedAt: toIsoOrNull(savedRow.updated_at),
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return portfolioError("That handle is already taken. Try another one.", 409);
    }
    logPortfolioDbError("save", error);
    return portfolioUnavailable();
  }
}

export async function PUT(request: NextRequest) {
  return savePortfolio(request);
}

export async function POST(request: NextRequest) {
  return savePortfolio(request);
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return portfolioError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticatePortfolioUser();
  if (!auth.ok) return auth.response;

  try {
    const result = await getPool().query(
      "DELETE FROM cscosmos_portfolios WHERE user_id = $1",
      [auth.user.id]
    );
    return portfolioJson({
      ok: true,
      deleted: (result.rowCount ?? 0) > 0,
      published: false,
    });
  } catch (error) {
    logPortfolioDbError("unpublish", error);
    return portfolioUnavailable();
  }
}
