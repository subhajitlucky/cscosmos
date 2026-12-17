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
    <div className="rounded-xl border border-border bg-card/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Certificate
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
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
            className="inline-flex h-9 items-center rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background disabled:opacity-50"
          >
            {status === "loading" ? "Issuing…" : "Claim certificate"}
          </button>
        )}
      </div>

      {certificates.length > 0 && (
        <div className="mt-3 divide-y divide-border/60 border-t border-border pt-2">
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
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-2 text-xs text-foreground"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/certificate/${certificate.id}`}
                      className="min-w-0 truncate hover:text-primary"
                    >
                      {certificate.title}
                    </Link>
                    {isAssessment && (
                      <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        Assessment
                      </span>
                    )}
                  </div>
                  {isAssessment && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {scoreLabel ? `Score ${scoreLabel} · Passed` : "Passed assessment"}
                    </p>
                  )}
                </div>
                <span className="flex shrink-0 items-center gap-3 text-muted-foreground">
                  <Link
                    href={`/verify/certificate/${certificate.id}`}
                    className="inline-flex items-center gap-1 hover:text-primary"
                    aria-label={`Verify ${certificate.title}`}
                  >
                    Verify
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/certificate/${certificate.id}`}
                    className="inline-flex items-center gap-1 hover:text-primary"
                    aria-label={`View ${certificate.title}`}
                  >
                    View
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {message && <p className="mt-2 text-xs text-red-500">{message}</p>}
    </div>
  );
}
