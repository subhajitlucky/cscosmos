import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ShieldCheck, ShieldX } from "lucide-react";
import { getPool, isDatabaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Verify Certificate - CSCosmos",
  description: "Verify a public CSCosmos learning certificate or assessment credential.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9-]+$/;

type CertificateRow = {
  id: string;
  title: string;
  completed_count: number;
  issued_at: Date | string;
  certificate_type?: string | null;
  score?: number | string | null;
  max_score?: number | string | null;
  assessment_slug?: string | null;
};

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

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  let certificate: CertificateRow | undefined;
  let unavailable = false;

  if (!isDatabaseConfigured()) {
    unavailable = true;
  } else {
    try {
      const result = await getPool().query<CertificateRow>(
        `SELECT id, title, completed_count, issued_at,
                certificate_type, score, max_score, assessment_slug
         FROM cscosmos_certificates
         WHERE id = $1`,
        [id]
      );
      certificate = result.rows[0];
    } catch (error) {
      console.error("[verify-certificate] lookup failed:", error);
      unavailable = true;
    }
  }

  if (unavailable) {
    return (
      <div className="py-12">
        <div className="page-container max-w-3xl space-y-4">
          <div className="rounded-xl border border-border bg-card/60 p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldX className="h-4 w-4 text-amber-500" aria-hidden="true" />
              Verification unavailable
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Certificate verification is temporarily unavailable. Please try again later.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex text-xs font-semibold text-foreground underline underline-offset-4 hover:text-primary"
            >
              Back to CSCosmos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!certificate) {
    notFound();
  }

  const issuedDate = new Date(certificate.issued_at);
  const issued = Number.isNaN(issuedDate.getTime())
    ? "Unknown date"
    : issuedDate.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
  const completedCount = Number(certificate.completed_count);
  const isAssessment = certificate.certificate_type === "assessment";
  const score = isAssessment ? parseOptionalInteger(certificate.score) : null;
  const maxScore = isAssessment ? parseOptionalInteger(certificate.max_score) : null;
  const assessmentSlug =
    isAssessment &&
    typeof certificate.assessment_slug === "string" &&
    SLUG_REGEX.test(certificate.assessment_slug.trim())
      ? certificate.assessment_slug.trim()
      : null;
  const hasScore = score !== null && maxScore !== null && maxScore > 0;
  const scorePercent = hasScore ? Math.round((score / maxScore) * 100) : null;

  return (
    <div className="py-12">
      <div className="page-container max-w-3xl space-y-6">
        <Link
          href={isAssessment ? "/assessments" : "/progress"}
          className="inline-flex text-sm text-muted-foreground hover:text-foreground print:hidden"
        >
          {isAssessment ? "Back to assessments" : "Back to progress"}
        </Link>

        <article className="rounded-2xl border-2 border-emerald-500/50 bg-card p-8 sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            {isAssessment ? "Verified assessment credential" : "Verified certificate"}
          </div>

          <h1 className="mt-6 text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            {certificate.title}
          </h1>

          {isAssessment ? (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              This credential was issued by CSCosmos for passing a timed assessment
              {hasScore ? ` with a score of ${score} / ${maxScore} (${scorePercent}%)` : ""}. Verification
              confirms that this assessment result exists in the CSCosmos registry; it is not a
              proctored exam.
            </p>
          ) : (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              This certificate was issued by CSCosmos for completing {completedCount} curated
              learning modules across computer science domains. Verification confirms that this
              certificate record exists in the CSCosmos registry; it is not a proctored exam.
            </p>
          )}

          <dl className="mt-8 grid gap-6 border-t border-border pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Issued
              </dt>
              <dd className="mt-1 font-medium text-foreground">{issued}</dd>
            </div>
            {isAssessment ? (
              <>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Assessment score
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {hasScore ? `${score} / ${maxScore} (${scorePercent}%)` : "Score not recorded"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Result
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    Passed assessment
                  </dd>
                </div>
                {assessmentSlug && (
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      Assessment track
                    </dt>
                    <dd className="mt-1 font-medium">
                      <Link
                        href={`/assessments/${assessmentSlug}`}
                        className="text-foreground underline underline-offset-4 hover:text-primary"
                      >
                        {assessmentSlug}
                      </Link>
                    </dd>
                  </div>
                )}
              </>
            ) : (
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Topics completed
                </dt>
                <dd className="mt-1 font-medium text-foreground">{completedCount}</dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Verification ID
              </dt>
              <dd className="mt-1 break-all font-mono text-[11px] text-foreground">
                {certificate.id}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              {isAssessment ? "Assessment credential verified" : "Certificate record verified"}
            </span>
            <Link
              href={`/certificate/${certificate.id}`}
              className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
            >
              View certificate
            </Link>
            {isAssessment && assessmentSlug && (
              <Link
                href={`/assessments/${assessmentSlug}`}
                className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
              >
                Open assessment
              </Link>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
