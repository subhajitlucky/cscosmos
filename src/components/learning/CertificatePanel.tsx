"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, ExternalLink, ShieldCheck } from "lucide-react";

export interface CertificatePanelItem {
  id: string;
  title: string;
  issued_at: string;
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

export default function CertificatePanel({
  completed,
  certificates,
}: {
  completed: number;
  certificates: CertificatePanelItem[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const eligible = completed >= 10;

  const claim = async () => {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/user/certificates", { method: "POST" });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        setStatus("error");
        setMessage(payload.error || "Could not issue the certificate.");
        return;
      }
      router.refresh();
    } catch {
      setStatus("error");
      setMessage("Network error. Try again.");
    } finally {
      setStatus("idle");
    }
  };

  return (
    <div className="csc-surface p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium text-[var(--csc-muted)]">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Certificate
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--csc-muted)]">
            {eligible
              ? `${completed} topics complete. You can claim a certificate.`
              : `${completed}/10 topics complete to unlock a certificate.`}
          </p>
        </div>
        {eligible && (
          <button
            type="button"
            onClick={claim}
            disabled={status === "loading"}
            className="csc-btn csc-btn-primary focus-ring h-10 min-h-0 shrink-0 px-4 text-xs disabled:opacity-60"
          >
            {status === "loading" ? "Issuing…" : "Claim certificate"}
          </button>
        )}
      </div>

      {certificates.length > 0 && (
        <div className="mt-5 divide-y divide-[var(--csc-line)] border-t border-[var(--csc-line)]">
          {certificates.map((certificate) => {
            const isAssessment = certificate.certificate_type === "assessment";
            const score = isAssessment ? parseOptionalInteger(certificate.score) : null;
            const maxScore = isAssessment ? parseOptionalInteger(certificate.max_score) : null;
            const hasScore = score !== null && maxScore !== null && maxScore > 0;
            const scoreLabel = hasScore
              ? `${score}/${maxScore} (${Math.round((score / maxScore) * 100)}%)`
              : null;

            return (
              <div
                key={certificate.id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <Link
                      href={`/certificate/${certificate.id}`}
                      className="focus-ring min-w-0 break-words rounded-sm text-sm font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {certificate.title}
                    </Link>
                    {isAssessment && (
                      <span className="shrink-0 text-xs font-medium text-[var(--csc-muted)]">
                        Assessment
                      </span>
                    )}
                  </div>
                  {isAssessment && (
                    <p className="mt-0.5 text-xs text-[var(--csc-muted)]">
                      {scoreLabel ? `Score ${scoreLabel} · Passed` : "Passed assessment"}
                    </p>
                  )}
                </div>
                <span className="flex shrink-0 items-center gap-5 text-xs font-medium text-[var(--csc-muted)]">
                  <Link
                    href={`/verify/certificate/${certificate.id}`}
                    className="focus-ring inline-flex min-h-[40px] items-center gap-1 rounded-sm transition-colors hover:text-foreground"
                    aria-label={`Verify ${certificate.title}`}
                  >
                    Verify
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/certificate/${certificate.id}`}
                    className="focus-ring inline-flex min-h-[40px] items-center gap-1 rounded-sm transition-colors hover:text-foreground"
                    aria-label={`View ${certificate.title}`}
                  >
                    View
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {message && (
        <p role="alert" className="mt-3 text-xs text-red-700 dark:text-red-400">
          {message}
        </p>
      )}
    </div>
  );
}
