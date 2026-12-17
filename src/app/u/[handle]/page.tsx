import type { Metadata } from "next";
import { cache } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  Download,
  ExternalLink,
  FileText,
  Globe,
  History,
  ServerOff,
  ShieldCheck,
  Sparkles,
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

const DOMAIN_BAR_CLASSES: Record<string, string> = {
  fullstack: "bg-blue-500",
  dsa: "bg-green-500",
  web3: "bg-purple-500",
  security: "bg-rose-600",
  ai: "bg-red-500",
  corecs: "bg-yellow-500",
  devops: "bg-orange-500",
  advanced: "bg-indigo-500",
};

function PortfolioUnavailable() {
  return (
    <div className="py-12 md:py-16">
      <div className="page-container max-w-3xl">
        <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-6 md:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">
            <ServerOff className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 break-words text-2xl font-black tracking-tight text-foreground md:text-3xl">
            This portfolio is temporarily unavailable
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            We couldn&apos;t load this public portfolio right now. Please try again in a moment.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Back to CSCosmos
            </Link>
            <Link
              href="/portfolio"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
            >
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
    <div className="min-w-0 py-8 md:py-12 print:py-0">
      <div className="page-container max-w-5xl space-y-6 md:space-y-8 print:max-w-none print:px-0">
        {/* Verified banner */}
        <section
          aria-label="Portfolio banner"
          className="relative min-w-0 overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-card via-card to-emerald-500/[0.08] p-5 shadow-sm sm:p-6 print:border-neutral-300 print:bg-white print:bg-none print:shadow-none"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent print:hidden"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-800 dark:text-emerald-300 print:text-neutral-800">
              <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Verified Skill Portfolio · CSCosmos
            </p>
            <Link
              href="/portfolio"
              className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-secondary/60 print:hidden"
            >
              Create your free portfolio
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Hero + actions */}
        <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-5 sm:p-6 md:p-8 print:border-neutral-300 print:bg-white print:shadow-none">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl print:hidden"
          />
          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
            <div className="min-w-0 space-y-3">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-2.5 py-1 font-mono text-[11px] text-muted-foreground print:border-neutral-300 print:text-neutral-700">
                <Globe className="h-3 w-3" aria-hidden="true" />@{projection.handle}
              </p>
              <h1 className="break-words font-display text-3xl font-black leading-tight tracking-tight text-foreground sm:text-4xl md:text-5xl print:text-neutral-900">
                {projection.displayName}
              </h1>
              {projection.headline ? (
                <p className="break-words text-base font-medium leading-relaxed text-foreground/80 sm:text-lg print:text-neutral-800">
                  {projection.headline}
                </p>
              ) : null}
              {projection.bio ? (
                <p className="max-w-3xl whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground print:text-neutral-700">
                  {projection.bio}
                </p>
              ) : null}
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-muted-foreground print:text-neutral-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 print:text-neutral-700"
                    aria-hidden="true"
                  />
                  CSCosmos public skill portfolio
                </span>
                {updatedLabel ? <span>Updated {updatedLabel}</span> : null}
              </p>
            </div>

            <div className="min-w-0 rounded-xl border border-border bg-background/60 p-4 print:hidden">
              <div className="mb-3 min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                  Share this portfolio
                </p>
                <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-foreground">
                  {projection.publicUrl}
                </p>
              </div>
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
          <section aria-labelledby="credentials-heading" className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Credentials
                </p>
                <h2
                  id="credentials-heading"
                  className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  <Award
                    className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  Verified Credentials
                </h2>
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">
                {projection.certificates.length} featured
              </span>
            </div>
            <ul className="grid gap-4 md:grid-cols-2">
              {projection.certificates.map((cert) => {
                const isAssessment = cert.certificateType === "assessment";
                const scoreLine =
                  cert.score !== null && cert.maxScore !== null
                    ? `${cert.score} / ${cert.maxScore}${
                        cert.scorePercent !== null ? ` (${cert.scorePercent}%)` : ""
                      }`
                    : null;
                return (
                  <li key={cert.id} className="min-w-0 print:break-inside-avoid">
                    <article className="glass-card flex h-full min-w-0 flex-col gap-3 rounded-2xl p-5 print:border-neutral-300 print:bg-white print:shadow-none">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
                            isAssessment
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 print:border-neutral-400 print:bg-white print:text-neutral-800"
                              : "border-border bg-secondary/40 text-muted-foreground print:border-neutral-400 print:bg-white print:text-neutral-700"
                          }`}
                        >
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          {isAssessment ? "Verified assessment" : "Completion certificate"}
                        </span>
                        <span className="text-[11px] text-muted-foreground print:text-neutral-600">
                          Issued {formatIsoDate(cert.issuedAt)}
                        </span>
                      </div>
                      <h3 className="break-words text-lg font-bold leading-snug tracking-tight text-foreground print:text-neutral-900">
                        {cert.title}
                      </h3>
                      {isAssessment ? (
                        <div className="space-y-1.5">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 print:text-neutral-900">
                            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Passed assessment{scoreLine ? ` · ${scoreLine}` : ""}
                          </p>
                          <p className="text-xs leading-relaxed text-muted-foreground print:text-neutral-700">
                            Timed CSCosmos assessment credential recorded in the public
                            verification registry; not a proctored exam.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <p className="text-sm font-semibold text-foreground print:text-neutral-900">
                            Completed {cert.completedCount} curated topics
                          </p>
                          <p className="text-xs leading-relaxed text-muted-foreground print:text-neutral-700">
                            Completion certificate recorded in the CSCosmos public verification
                            registry; not a proctored exam.
                          </p>
                        </div>
                      )}
                      <p className="break-all font-mono text-[10px] text-muted-foreground print:text-neutral-600">
                        ID {cert.id}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs print:border-neutral-300">
                        <Link
                          href={cert.verifyUrl}
                          className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3 font-semibold text-background transition-opacity hover:opacity-90 print:hidden"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Verify credential
                        </Link>
                        <Link
                          href={cert.certificateUrl}
                          className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 font-semibold text-foreground transition-colors hover:bg-secondary/60 print:hidden"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          View certificate
                        </Link>
                        <a
                          href={cert.badgeUrl}
                          download={`cscosmos-badge-${cert.id}.json`}
                          className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 font-semibold text-foreground transition-colors hover:bg-secondary/60 print:hidden"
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
        {projection.mastery ? (
          <section aria-labelledby="mastery-heading" className="min-w-0 space-y-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Learning snapshot
              </p>
              <h2
                id="mastery-heading"
                className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                <BarChart3
                  className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400"
                  aria-hidden="true"
                />
                Mastery Snapshot
              </h2>
            </div>

            {projection.mastery.completedCount === 0 ? (
              <div className="glass-card rounded-2xl border border-dashed p-5 text-sm leading-relaxed text-muted-foreground print:border-neutral-300 print:bg-white print:text-neutral-700">
                No completed topics are shared yet. Once topics are marked complete, counts and
                domain coverage appear here.
              </div>
            ) : (
              <div className="glass-card min-w-0 space-y-5 rounded-2xl p-5 sm:p-6 print:border-neutral-300 print:bg-white print:shadow-none">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="min-w-0 rounded-xl border border-border bg-background/60 p-3.5 print:border-neutral-300 print:bg-white">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground print:text-neutral-600">
                      Completed
                    </p>
                    <p className="mt-1 text-2xl font-black tabular-nums text-foreground print:text-neutral-900">
                      {projection.mastery.completedCount}
                      <span className="text-sm font-semibold text-muted-foreground print:text-neutral-700">
                        {" "}
                        / {projection.mastery.totalTopics}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground print:text-neutral-600">
                      curated topics
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-border bg-background/60 p-3.5 print:border-neutral-300 print:bg-white">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground print:text-neutral-600">
                      Catalog coverage
                    </p>
                    <p className="mt-1 text-2xl font-black tabular-nums text-foreground print:text-neutral-900">
                      {projection.mastery.percent}%
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground print:text-neutral-600">
                      of the topic registry
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-border bg-background/60 p-3.5 print:border-neutral-300 print:bg-white">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground print:text-neutral-600">
                      Active domains
                    </p>
                    <p className="mt-1 text-2xl font-black tabular-nums text-foreground print:text-neutral-900">
                      {
                        projection.mastery.domains.filter((domain) => domain.completed > 0)
                          .length
                      }
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground print:text-neutral-600">
                      with completed topics
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  <div className="min-w-0 space-y-3">
                    <h3 className="text-sm font-bold text-foreground print:text-neutral-900">
                      Domain coverage
                    </h3>
                    <ul className="space-y-3">
                      {projection.mastery.domains.map((domain) => (
                        <li key={domain.domainKey} className="min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="min-w-0 break-words font-medium text-foreground print:text-neutral-900">
                              {domain.name}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground print:text-neutral-700">
                              {domain.completed}/{domain.total} · {domain.percent}%
                            </span>
                          </div>
                          <div
                            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary print:border print:border-neutral-300 print:bg-white"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={domain.percent}
                            aria-label={`${domain.name}: ${domain.completed} of ${domain.total} topics completed`}
                          >
                            <div
                              className={`h-full rounded-full ${
                                DOMAIN_BAR_CLASSES[domain.domainKey] ?? "bg-slate-500"
                              } print:bg-neutral-700`}
                              style={{ width: `${domain.percent}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="min-w-0 space-y-3">
                    <h3 className="text-sm font-bold text-foreground print:text-neutral-900">
                      Top completed topics
                    </h3>
                    <ul className="flex flex-wrap gap-2">
                      {projection.mastery.topTopics.map((topic) => (
                        <li key={topic.slug} className="min-w-0 max-w-full">
                          <Link
                            href={topic.canonicalPath}
                            className="focus-ring inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 print:border-neutral-400 print:bg-white print:text-neutral-900"
                          >
                            <span className="min-w-0 break-words">{topic.name}</span>
                            <ExternalLink
                              className="h-3 w-3 shrink-0 text-muted-foreground print:hidden"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] leading-relaxed text-muted-foreground print:text-neutral-600">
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
          <section aria-labelledby="reports-heading" className="min-w-0 space-y-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Practice
              </p>
              <h2
                id="reports-heading"
                className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                <History
                  className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                Mock Interview Reports
              </h2>
            </div>
            <p className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:text-amber-100 print:border-neutral-400 print:bg-white print:text-neutral-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Self-reported practice links shared by the portfolio owner. Mock interview scores are
              self-assessed practice and are not verified CSCosmos credentials.
            </p>
            <ul className="grid gap-3 md:grid-cols-2">
              {projection.reports.map((link, index) => (
                <li
                  key={`${link.url.slice(0, 64)}-${index}`}
                  className="min-w-0 print:break-inside-avoid"
                >
                  <article className="glass-card flex h-full min-w-0 flex-col gap-2.5 rounded-2xl p-4 print:border-neutral-300 print:bg-white print:shadow-none">
                    <h3 className="break-words text-base font-bold leading-snug text-foreground print:text-neutral-900">
                      {link.title}
                    </h3>
                    {link.score || link.track || link.date ? (
                      <div className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                        {link.score ? (
                          <span className="rounded-full border border-border bg-secondary/40 px-2 py-0.5 print:border-neutral-400 print:bg-white print:text-neutral-700">
                            Score {link.score}
                          </span>
                        ) : null}
                        {link.track ? (
                          <span className="rounded-full border border-border bg-secondary/40 px-2 py-0.5 print:border-neutral-400 print:bg-white print:text-neutral-700">
                            {link.track}
                          </span>
                        ) : null}
                        {link.date ? (
                          <span className="rounded-full border border-border bg-secondary/40 px-2 py-0.5 print:border-neutral-400 print:bg-white print:text-neutral-700">
                            {link.date}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    <p className="break-all font-mono text-[10px] leading-relaxed text-muted-foreground print:text-neutral-600">
                      {describeReportLinkUrl(link.url)}
                    </p>
                    <div className="mt-auto pt-1">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 print:hidden"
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
          <section aria-labelledby="notes-heading" className="min-w-0 space-y-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                From the notebook
              </p>
              <h2
                id="notes-heading"
                className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                <FileText
                  className="h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400"
                  aria-hidden="true"
                />
                Notes Excerpt
              </h2>
            </div>
            <article className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-5 sm:p-6 print:border-neutral-300 print:bg-white print:shadow-none">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-violet-500/70 to-emerald-500/50 print:hidden"
              />
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90 print:text-neutral-900">
                {notesSnippet}
              </p>
              <p className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground print:border-neutral-300 print:text-neutral-600">
                Plain-text excerpt shared by the portfolio owner.
              </p>
            </article>
          </section>
        ) : null}

        {!hasAnySection ? (
          <section className="glass-card rounded-2xl border border-dashed p-6 text-center print:border-neutral-300 print:bg-white">
            <Sparkles className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold tracking-tight text-foreground">
              Nothing shared publicly yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
              This portfolio owner hasn&apos;t enabled any public sections. Check back soon, or
              create your own free CSCosmos portfolio.
            </p>
            <Link
              href="/portfolio"
              className="focus-ring mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 print:hidden"
            >
              Create your free portfolio
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>
        ) : null}

        <footer className="flex flex-col gap-2 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between print:border-neutral-300 print:text-neutral-600">
          <p className="min-w-0 break-words">
            Verified credentials link to the CSCosmos registry. Mock interview reports and notes
            are self-reported and unverified.
          </p>
          <p className="break-all font-mono">{projection.publicUrl}</p>
        </footer>
      </div>
    </div>
  );
}
