"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Copy,
  Download,
  ExternalLink,
  Printer,
  RotateCcw,
} from "lucide-react";
import {
  buildReportMarkdownFilename,
  copyTextToClipboard,
  downloadTextFile,
} from "./studio-helpers";
import {
  buildReportPath,
  buildReportShareUrl,
  decodeReport,
  reportToMarkdown,
  type StudioReport,
} from "@/lib/interview-studio";

interface ReportActionsProps {
  report: StudioReport;
  /** Encoded `#r=` token; null if the report could not be encoded. */
  token: string | null;
  mode: "owner" | "shared";
  onRetake?: () => void;
  onBackToHub?: () => void;
}

const PRIMARY_BUTTON =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--csc-accent)] px-4 text-xs font-bold text-[var(--csc-accent-ink)] transition-[transform,filter] hover:-translate-y-px hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const SECONDARY_BUTTON =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--csc-line-strong)] px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";

interface ActionStatus {
  tone: "ok" | "error";
  text: string;
}

export function ReportActions({
  report,
  token,
  mode,
  onRetake,
  onBackToHub,
}: ReportActionsProps) {
  const [status, setStatus] = useState<ActionStatus | null>(null);

  const handleCopy = async () => {
    if (!token) {
      setStatus({
        tone: "error",
        text: "This report could not be encoded into a share link.",
      });
      return;
    }
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = buildReportShareUrl(origin, token);
    const copied = await copyTextToClipboard(url);
    if (!copied) {
      setStatus({
        tone: "error",
        text: "Could not copy automatically. Use the browser's share or copy-address option on the shared report page.",
      });
      return;
    }
    const shared = decodeReport(token);
    let trimmedForShare = false;
    if (shared) {
      trimmedForShare = report.answers.some((answer, index) => {
        const sharedAnswer = shared.answers[index];
        if (!sharedAnswer) return false;
        return (
          (sharedAnswer.notesTruncated === true && answer.notesTruncated !== true) ||
          (sharedAnswer.reflectionTruncated === true && answer.reflectionTruncated !== true) ||
          (sharedAnswer.aiFeedbackTruncated === true && answer.aiFeedbackTruncated !== true)
        );
      });
    }
    setStatus({
      tone: "ok",
      text: trimmedForShare
        ? "Shareable link copied — long notes were trimmed to fit the URL."
        : "Shareable link copied to clipboard.",
    });
  };

  const handleDownload = () => {
    const markdown = reportToMarkdown(report);
    const filename = buildReportMarkdownFilename(report);
    const ok = downloadTextFile(filename, markdown, "text/markdown;charset=utf-8");
    setStatus(
      ok
        ? { tone: "ok", text: `Downloaded ${filename}.` }
        : { tone: "error", text: "Could not start the Markdown download in this browser." },
    );
  };

  const handlePrint = () => {
    if (typeof window === "undefined") return;
    window.print();
  };

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          disabled={!token}
          className={PRIMARY_BUTTON}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          {mode === "owner" ? "Copy shareable link" : "Copy link"}
        </button>

        {mode === "owner" && token ? (
          <a
            href={buildReportPath(token)}
            target="_blank"
            rel="noreferrer"
            className={SECONDARY_BUTTON}
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Open shared report
          </a>
        ) : null}

        <button type="button" onClick={handleDownload} className={SECONDARY_BUTTON}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download Markdown
        </button>

        <button type="button" onClick={handlePrint} className={SECONDARY_BUTTON}>
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print
        </button>

        {mode === "owner" && onRetake ? (
          <button type="button" onClick={onRetake} className={SECONDARY_BUTTON}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retake this round
          </button>
        ) : null}

        {mode === "owner" && onBackToHub ? (
          <button type="button" onClick={onBackToHub} className={SECONDARY_BUTTON}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to hub
          </button>
        ) : null}
      </div>

      <p
        role="status"
        aria-live="polite"
        className={`min-h-[1rem] text-xs leading-relaxed ${
          status?.tone === "error"
            ? "text-rose-600 dark:text-rose-300"
            : status?.tone === "ok"
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-muted-foreground"
        }`}
      >
        {status?.text ?? ""}
      </p>
    </div>
  );
}
