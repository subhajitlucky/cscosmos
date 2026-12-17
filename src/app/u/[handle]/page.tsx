import type { Metadata } from "next";
import { cache } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Download,
  ExternalLink,
  ServerOff,
  ShieldCheck,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { PortfolioActions } from "@/components/portfolio/PortfolioActions";
import { describeReportLinkUrl, formatIsoDate } from "@/components/portfolio/share-utils";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import {
  buildPortfolioProjection,
  normalizeOrigin,
  validateHandle,
  type PortfolioCertificateRow,
  type PortfolioRow,
} from "@/lib/portfolio";

export const dynamic = "force-dynamic";

type PortfolioLoadResult =
  | {
      status: "ok";
      row: PortfolioRow;
      completedSlugs: string[];
      certificates: PortfolioCertificateRow[];
    }
  | { status: "not-found" }
  | { status: "unavailable" };

const loadPortfolioForHandle = cache(
  async (handle: string): Promise<PortfolioLoadResult> => {
    if (!isDatabaseConfigured()) return { status: "unavailable" };

    try {
      const pool = getPool();
      const portfolioResult = await pool.query<PortfolioRow & { user_id: string | number }>(
        `SELECT user_id, handle, display_name, headline, bio,
                show_mastery, show_certificates, show_reports, show_notes,
                featured_certificate_ids, report_links, notes_snippet,
                created_at, updated_at
         FROM cscosmos_portfolios
         WHERE handle = $1
         LIMIT 1`,
        [handle]
      );
      const row = portfolioResult.rows[0];
      if (!row) return { status: "not-found" };

      const [learningResult, certificateResult] = await Promise.all([
        pool.query<{ completed: string[] | null }>(
          "SELECT completed FROM cscosmos_learning WHERE user_id = $1",
          [row.user_id]
        ),
        pool.query<PortfolioCertificateRow>(
          `SELECT id, title, completed_count, issued_at,
                  certificate_type, score, max_score, assessment_slug
           FROM cscosmos_certificates
           WHERE user_id = $1
           ORDER BY issued_at DESC, id ASC`,
          [row.user_id]
        ),
      ]);

      const completedRaw = learningResult.rows[0]?.completed;
      const completedSlugs = Array.isArray(completedRaw)
        ? completedRaw.filter((slug): slug is string => typeof slug === "string")
        : [];

      return {
        status: "ok",
        row,
        completedSlugs,
        certificates: certificateResult.rows,
      };
    } catch (error) {
      console.error("[portfolio] public page load failed:", error);
      return { status: "unavailable" };
    }
  }
);

async function resolvePageOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return normalizeOrigin(configured);
  try {
    const store = await headers();
    const forwardedHost = store.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || store.get("host")?.trim();
    const forwardedProto = store.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (host) {
      const protocol =
        forwardedProto ||
        (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
      return normalizeOrigin(new URL(`${protocol}://${host}`).origin);
    }
  } catch {
    // headers() is unavailable outside a request context; fall back to site config.
  }
  return normalizeOrigin(siteConfig.url);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handleResult = validateHandle(rawHandle);
  if (!handleResult.ok) {
    return {
      title: "Portfolio not found — CSCosmos",
      description: "This CSCosmos skill portfolio could not be found.",
      robots: { index: false, follow: false },
    };
  }
  const handle = handleResult.value;
  const result = await loadPortfolioForHandle(handle);
  if (result.status !== "ok") {
    return {
      title:
        result.status === "unavailable"
          ? "Skill Portfolio — CSCosmos"
          : "Portfolio not found — CSCosmos",
      description:
        result.status === "unavailable"
          ? "Public CSCosmos skill portfolio."
          : "This CSCosmos skill portfolio could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const displayName = (result.row.display_name || handle).trim().slice(0, 80);
  const title = `${displayName} (@${handle}) — Skill Portfolio · CSCosmos`;
  const headline = typeof result.row.headline === "string" ? result.row.headline.trim() : "";
  const bio = typeof result.row.bio === "string" ? result.row.bio.replace(/\s+/g, " ").trim() : "";
  const fallback = `Explore ${displayName}'s public skill portfolio on CSCosmos: verified credentials, a learning snapshot, and mock interview practice.`;
  let description = headline || bio || fallback;
  if (description.length > 160) description = `${description.slice(0, 159).trimEnd()}…`;

  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: `/u/${handle}` },
    openGraph: {
      title,
      description,
      type: "profile",
      url: `/u/${handle}`,
      siteName: "CSCosmos",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

function PortfolioUnavailable() {
  return (
    <div className="csc-page">
      <div className="mx-auto w-full max-w-3xl">
        <section className="min-w-0 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6 md:p-10">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--csc-line)] text-primary">
            <ServerOff className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-5 break-words text-3xl font-extrabold tracking-[-0.04em] text-foreground md:text-4xl">
            This portfolio is temporarily unavailable
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            We couldn&apos;t load this public portfolio right now. Please try again in a moment.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/" className="csc-btn csc-btn-primary">
              Back to CSCosmos
            </Link>
            <Link href="/portfolio" className="csc-btn csc-btn-ghost">
              Create your free portfolio
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle: rawHandle } = await params;
  const handleResult = validateHandle(rawHandle);
  if (!handleResult.ok) notFound();
  const handle = handleResult.value;

  const result = await loadPortfolioForHandle(handle);
  if (result.status === "not-found") notFound();
  if (result.status === "unavailable") return <PortfolioUnavailable />;

  const origin = await resolvePageOrigin();
  const projection = buildPortfolioProjection({
    row: result.row,
    certificates: result.certificates,
    completedSlugs: result.completedSlugs,
    origin,
  });

  const hasCredentials =
    projection.visibility.certificates && projection.certificates.length > 0;
  const hasReports = projection.visibility.reports && projection.reports.length > 0;
  const notesSnippet = projection.visibility.notes ? projection.notesSnippet : null;
  const hasNotes = Boolean(notesSnippet);
  const hasMasterySection = projection.visibility.mastery && projection.mastery !== null;
  const hasAnySection = hasCredentials || hasReports || hasNotes || hasMasterySection;
  const updatedLabel = projection.updatedAt ? formatIsoDate(projection.updatedAt) : "";
  const badges = projection.certificates.map((cert) => ({
    id: cert.id,
    title: cert.title,
    href: cert.badgeUrl,
  }));

  return (
    <div className="min-w-0 print:bg-white">
      <div className="csc-page print:!px-0 print:!py-0">
        <div className="mx-auto w-full max-w-5xl space-y-12 md:space-y-16 print:max-w-none print:space-y-8">
          {/* Verified top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--csc-line)] pb-5 print:border-neutral-300">
            <p className="flex min-w-0 items-center gap-2 text-xs font-semibold text-muted-foreground print:text-neutral-700">
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-primary print:text-neutral-800"
                aria-hidden="true"
              />
              Verified skill portfolio · CSCosmos
            </p>
            <Link
              href="/portfolio"
              className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface)] print:hidden"
            >
              Create your free portfolio
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Masthead */}
          <header className="min-w-0">
            <p className="font-mono text-xs tracking-[0.08em] text-muted-foreground print:text-neutral-600">
              @{projection.handle}
            </p>
            <h1 className="csc-display mt-4 break-words text-[clamp(2.4rem,5.4vw,4.2rem)] leading-[1.02] text-foreground print:text-neutral-900">
              {projection.displayName}
            </h1>
            {projection.headline ? (
              <p className="mt-5 max-w-2xl break-words text-lg font-medium leading-snug text-foreground/85 sm:text-xl print:text-neutral-800">
                {projection.headline}
              </p>
            ) : null}
            {projection.bio ? (
              <p className="mt-4 max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground sm:text-[15px] print:text-neutral-700">
                {projection.bio}
              </p>
            ) : null}
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground print:text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-primary print:text-neutral-700"
                  aria-hidden="true"
                />
                CSCosmos public skill portfolio
              </span>
              {updatedLabel ? <span>Updated {updatedLabel}</span> : null}
            </p>
          </header>

          {/* Action row */}
          <section
            aria-label="Share this portfolio"
            className="min-w-0 border-y border-[var(--csc-line)] py-6 print:hidden"
          >
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 md:max-w-[38%]">
                <p className="text-[11px] font-semibold text-muted-foreground">Public link</p>
                <p className="mt-1 break-all font-mono text-xs leading-relaxed text-foreground">
                  {projection.publicUrl}
                </p>
              </div>
              <div className="min-w-0 flex-1 md:max-w-2xl">
                <PortfolioActions
                  publicUrl={projection.publicUrl}
                  handle={projection.handle}
                  displayName={projection.displayName}
                  badges={badges}
                />
              </div>
            </div>
          </section>

          {/* Verified credentials */}
          {hasCredentials ? (
            <section aria-labelledby="credentials-heading" className="min-w-0 space-y-8">
              <div className="min-w-0">
                <p className="csc-kicker print:!text-neutral-600">Credentials</p>
                <h2
                  id="credentials-heading"
                  className="csc-display mt-3 text-[clamp(1.65rem,3vw,2.3rem)] leading-[1.08] text-foreground print:text-neutral-900"
                >
                  Verified Credentials
                </h2>
                <p className="mt-2 text-xs text-muted-foreground print:text-neutral-600">
                  {projection.certificates.length} featured
                </p>
              </div>
              <ul className="grid gap-x-8 gap-y-9 md:grid-cols-2">
                {projection.certificates.map((cert) => {
                  const isAssessment = cert.certificateType === "assessment";
                  const hasScore = cert.score !== null && cert.maxScore !== null;
                  return (
                    <li key={cert.id} className="min-w-0 print:break-inside-avoid">
                      <article className="flex h-full min-w-0 flex-col border-t border-[var(--csc-line-strong)] pt-5 print:border-neutral-400">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground print:text-neutral-800">
                            <BadgeCheck
                              className="h-3.5 w-3.5 shrink-0 text-primary print:text-neutral-700"
                              aria-hidden="true"
                            />
                            {isAssessment ? "Verified assessment" : "Completion certificate"}
                          </span>
                          <span className="text-[11px] text-muted-foreground print:text-neutral-600">
                            Issued {formatIsoDate(cert.issuedAt)}
                          </span>
                        </div>
                        <h3 className="mt-4 break-words text-xl font-bold leading-snug tracking-[-0.03em] text-foreground sm:text-2xl print:text-neutral-900">
                          {cert.title}
                        </h3>
                        {isAssessment ? (
                          <div className="mt-4 space-y-2">
                            {hasScore ? (
                              <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                <span className="font-display text-4xl font-extrabold leading-none tracking-[-0.05em] text-foreground tabular-nums print:text-neutral-900">
                                  {cert.score}
                                  <span className="text-xl font-bold text-muted-foreground print:text-neutral-600">
                                    {" "}
                                    / {cert.maxScore}
                                  </span>
                                </span>
                                {cert.scorePercent !== null ? (
                                  <span className="text-xs font-semibold text-primary print:text-neutral-800">
                                    {cert.scorePercent}%
                                  </span>
                                ) : null}
                              </p>
                            ) : null}
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground print:text-neutral-900">
                              <ShieldCheck
                                className="h-4 w-4 shrink-0 text-primary print:text-neutral-700"
                                aria-hidden="true"
                              />
                              Passed assessment
                            </p>
                            <p className="text-xs leading-relaxed text-muted-foreground print:text-neutral-700">
                              Recorded in the public verification registry; not a proctored exam.
                            </p>
                          </div>
                        ) : (
                          <div className="mt-4 space-y-2">
                            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <span className="font-display text-4xl font-extrabold leading-none tracking-[-0.05em] text-foreground tabular-nums print:text-neutral-900">
                                {cert.completedCount}
                              </span>
                              <span className="text-sm font-semibold text-foreground print:text-neutral-900">
                                curated topics completed
                              </span>
                            </p>
                            <p className="text-xs leading-relaxed text-muted-foreground print:text-neutral-700">
                              Recorded in the CSCosmos public verification registry; not a
                              proctored exam.
                            </p>
                          </div>
                        )}
                        <p className="mt-4 break-all font-mono text-[10px] text-muted-foreground print:text-neutral-600">
                          ID {cert.id}
                        </p>
                        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[var(--csc-line)] pt-4 text-xs print:border-neutral-300">
                          <Link
                            href={cert.verifyUrl}
                            className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-foreground px-3.5 font-semibold text-background transition-opacity hover:opacity-90 print:hidden"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Verify credential
                          </Link>
                          <Link
                            href={cert.certificateUrl}
                            className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3.5 font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] print:hidden"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            View certificate
                          </Link>
                          <a
                            href={cert.badgeUrl}
                            download={`cscosmos-badge-${cert.id}.json`}
                            className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3.5 font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] print:hidden"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            Open Badge JSON
                          </a>
                          <span className="hidden break-all font-mono text-[10px] text-neutral-600 print:inline">
                            Verify: {origin}
                            {cert.verifyUrl}
                          </span>
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {/* Learning snapshot */}
          {hasMasterySection && projection.mastery ? (
            <section aria-labelledby="mastery-heading" className="min-w-0 space-y-8">
              <div className="min-w-0">
                <p className="csc-kicker print:!text-neutral-600">Learning snapshot</p>
                <h2
                  id="mastery-heading"
                  className="csc-display mt-3 text-[clamp(1.65rem,3vw,2.3rem)] leading-[1.08] text-foreground print:text-neutral-900"
                >
                  Mastery Snapshot
                </h2>
              </div>

              {projection.mastery.completedCount === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--csc-line-strong)] px-5 py-6 text-sm leading-relaxed text-muted-foreground print:border-neutral-300 print:text-neutral-700">
                  No completed topics are shared yet. Once topics are marked complete, counts and
                  domain coverage appear here.
                </p>
              ) : (
                <div className="min-w-0 space-y-10">
                  <dl className="grid grid-cols-1 gap-6 border-y border-[var(--csc-line)] py-6 sm:grid-cols-3 sm:divide-x sm:divide-[var(--csc-line)] sm:gap-0 print:border-neutral-300">
                    <div className="min-w-0 sm:px-6 sm:first:pl-0">
                      <dt className="text-[11px] font-semibold text-muted-foreground print:text-neutral-600">
                        Completed
                      </dt>
                      <dd className="mt-2 font-display text-4xl font-extrabold leading-none tracking-[-0.05em] text-foreground tabular-nums sm:text-5xl print:text-neutral-900">
                        {projection.mastery.completedCount}
                        <span className="text-lg font-bold text-muted-foreground print:text-neutral-600">
                          {" "}
                          / {projection.mastery.totalTopics}
                        </span>
                      </dd>
                      <dd className="mt-1.5 text-xs text-muted-foreground print:text-neutral-600">
                        curated topics
                      </dd>
                    </div>
                    <div className="min-w-0 sm:px-6">
                      <dt className="text-[11px] font-semibold text-muted-foreground print:text-neutral-600">
                        Catalog coverage
                      </dt>
                      <dd className="mt-2 font-display text-4xl font-extrabold leading-none tracking-[-0.05em] text-foreground tabular-nums sm:text-5xl print:text-neutral-900">
                        {projection.mastery.percent}%
                      </dd>
                      <dd className="mt-1.5 text-xs text-muted-foreground print:text-neutral-600">
                        of the topic registry
                      </dd>
                    </div>
                    <div className="min-w-0 sm:px-6 sm:last:pr-0">
                      <dt className="text-[11px] font-semibold text-muted-foreground print:text-neutral-600">
                        Active domains
                      </dt>
                      <dd className="mt-2 font-display text-4xl font-extrabold leading-none tracking-[-0.05em] text-foreground tabular-nums sm:text-5xl print:text-neutral-900">
                        {
                          projection.mastery.domains.filter((domain) => domain.completed > 0)
                            .length
                        }
                      </dd>
                      <dd className="mt-1.5 text-xs text-muted-foreground print:text-neutral-600">
                        with completed topics
                      </dd>
                    </div>
                  </dl>

                  <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-foreground print:text-neutral-900">
                        Domain coverage
                      </h3>
                      <ul className="mt-5 space-y-4">
                        {projection.mastery.domains.map((domain) => (
                          <li key={domain.domainKey} className="min-w-0">
                            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                              <span className="min-w-0 break-words font-medium text-foreground print:text-neutral-900">
                                {domain.name}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground print:text-neutral-700">
                                {domain.completed}/{domain.total} · {domain.percent}%
                              </span>
                            </div>
                            <div
                              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--csc-surface-2)] print:border print:border-neutral-300 print:bg-white"
                              role="progressbar"
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={domain.percent}
                              aria-label={`${domain.name}: ${domain.completed} of ${domain.total} topics completed`}
                            >
                              <div
                                className="h-full rounded-full bg-primary print:bg-neutral-700"
                                style={{ width: `${domain.percent}%` }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-foreground print:text-neutral-900">
                        Top completed topics
                      </h3>
                      <ul className="mt-4 divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)] print:border-neutral-300">
                        {projection.mastery.topTopics.map((topic) => (
                          <li key={topic.slug} className="min-w-0">
                            <Link
                              href={topic.canonicalPath}
                              className="group flex min-w-0 items-center justify-between gap-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:text-primary print:text-neutral-900"
                            >
                              <span className="min-w-0 break-words">{topic.name}</span>
                              <ExternalLink
                                className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 print:hidden"
                                aria-hidden="true"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground print:text-neutral-600">
                        Showing {projection.mastery.topTopics.length} of{" "}
                        {projection.mastery.completedCount} completed topics from the public
                        CSCosmos topic registry.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {/* Mock interview reports */}
          {hasReports ? (
            <section aria-labelledby="reports-heading" className="min-w-0 space-y-8">
              <div className="min-w-0">
                <p className="csc-kicker print:!text-neutral-600">Practice</p>
                <h2
                  id="reports-heading"
                  className="csc-display mt-3 text-[clamp(1.65rem,3vw,2.3rem)] leading-[1.08] text-foreground print:text-neutral-900"
                >
                  Mock Interview Reports
                </h2>
                <p className="mt-4 flex max-w-2xl items-start gap-2 text-xs leading-relaxed text-muted-foreground print:text-neutral-700">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Self-reported practice links shared by the portfolio owner. Scores are
                  self-assessed and not verified CSCosmos credentials.
                </p>
              </div>
              <ul className="grid gap-x-8 gap-y-7 md:grid-cols-2">
                {projection.reports.map((link, index) => (
                  <li
                    key={`${link.url.slice(0, 64)}-${index}`}
                    className="min-w-0 print:break-inside-avoid"
                  >
                    <article className="flex h-full min-w-0 flex-col border-t border-[var(--csc-line-strong)] pt-5 print:border-neutral-400">
                      <h3 className="break-words text-lg font-bold leading-snug tracking-[-0.025em] text-foreground print:text-neutral-900">
                        {link.title}
                      </h3>
                      {link.score || link.track || link.date ? (
                        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground print:text-neutral-600">
                          {link.score ? (
                            <span className="font-semibold text-foreground print:text-neutral-800">
                              Score {link.score}
                            </span>
                          ) : null}
                          {link.score && (link.track || link.date) ? (
                            <span aria-hidden="true">·</span>
                          ) : null}
                          {link.track ? <span>{link.track}</span> : null}
                          {link.track && link.date ? <span aria-hidden="true">·</span> : null}
                          {link.date ? <span>{link.date}</span> : null}
                        </p>
                      ) : null}
                      <p className="mt-3 break-all font-mono text-[10px] leading-relaxed text-muted-foreground print:text-neutral-600">
                        {describeReportLinkUrl(link.url)}
                      </p>
                      <div className="mt-4 pt-1">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-foreground underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-primary print:hidden"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open report
                        </a>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Notes excerpt */}
          {notesSnippet ? (
            <section aria-labelledby="notes-heading" className="min-w-0 space-y-8">
              <div className="min-w-0">
                <p className="csc-kicker print:!text-neutral-600">From the notebook</p>
                <h2
                  id="notes-heading"
                  className="csc-display mt-3 text-[clamp(1.65rem,3vw,2.3rem)] leading-[1.08] text-foreground print:text-neutral-900"
                >
                  Notes Excerpt
                </h2>
              </div>
              <article className="min-w-0 border-l-2 border-[var(--csc-accent)] pl-5 sm:pl-8 print:border-neutral-400">
                <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-foreground/90 sm:text-lg print:text-neutral-900">
                  {notesSnippet}
                </p>
                <p className="mt-4 text-[11px] text-muted-foreground print:text-neutral-600">
                  Plain-text excerpt shared by the portfolio owner.
                </p>
              </article>
            </section>
          ) : null}

          {!hasAnySection ? (
            <section className="rounded-[28px] border border-dashed border-[var(--csc-line-strong)] px-6 py-12 text-center print:border-neutral-300">
              <h2 className="csc-display text-3xl font-extrabold tracking-[-0.04em] text-foreground print:text-neutral-900">
                Nothing shared publicly yet
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground print:text-neutral-700">
                This portfolio owner hasn&apos;t enabled any public sections. Check back soon, or
                create your own free CSCosmos portfolio.
              </p>
              <Link href="/portfolio" className="csc-btn csc-btn-primary mt-6 print:hidden">
                Create your free portfolio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          ) : null}

          <footer className="flex flex-col gap-2 border-t border-[var(--csc-line)] pt-5 text-[11px] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between print:border-neutral-300 print:text-neutral-600">
            <p className="min-w-0 break-words">
              Verified credentials link to the CSCosmos registry. Reports and notes are
              self-reported and unverified.
            </p>
            <p className="break-all font-mono">{projection.publicUrl}</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
