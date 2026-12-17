"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, ExternalLink, Printer, QrCode, Share2 } from "lucide-react";
import {
  copyTextToClipboard,
  downloadPortfolioQrSvg,
  qrPreviewDataUrl,
} from "./share-utils";

export interface PortfolioActionBadge {
  id: string;
  title: string;
  href: string;
}

export function PortfolioActions({
  publicUrl,
  handle,
  displayName,
  badges = [],
}: {
  publicUrl: string;
  handle: string;
  displayName: string;
  badges?: PortfolioActionBadge[];
}) {
  const [statusMessage, setStatusMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const qrDataUrl = useMemo(() => qrPreviewDataUrl(publicUrl, 4), [publicUrl]);

  const handlePrint = () => {
    if (typeof window === "undefined") return;
    window.print();
  };

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(publicUrl);
    if (succeeded) {
      setCopied(true);
      setStatusMessage("Portfolio link copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setStatusMessage("Could not copy the link. Copy it from the address bar instead.");
    }
  };

  const handleShare = async () => {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: `${displayName} — CSCosmos Skill Portfolio`,
          text: `View ${displayName}'s verified skill portfolio on CSCosmos.`,
          url: publicUrl,
        });
        setStatusMessage("Share sheet opened.");
        return;
      } catch (error) {
        if ((error as { name?: string } | null)?.name === "AbortError") return;
      }
    }
    const succeeded = await copyTextToClipboard(publicUrl);
    setStatusMessage(
      succeeded
        ? "Link copied — paste it anywhere to share."
        : "Could not share automatically. Copy the link from the address bar."
    );
  };

  const handleDownloadQr = () => {
    const succeeded = downloadPortfolioQrSvg({ publicUrl, handle, displayName });
    setStatusMessage(
      succeeded
        ? "QR code SVG downloaded."
        : "Could not generate the QR code. Try again."
    );
  };

  const buttonClass =
    "focus-ring inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] bg-transparent px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-[var(--csc-ink)] hover:bg-[var(--csc-surface)]";

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={handlePrint} className={buttonClass}>
          <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Print / Save PDF
        </button>
        <button type="button" onClick={() => void handleShare()} className={buttonClass}>
          <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Share
        </button>
        <button type="button" onClick={() => void handleCopy()} className={buttonClass}>
          {copied ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          {copied ? "Copied!" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={handleDownloadQr}
          disabled={!qrDataUrl}
          className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Download QR SVG
        </button>
      </div>

      <div role="status" aria-live="polite" className="min-h-[1.1rem] text-xs text-muted-foreground">
        {statusMessage}
      </div>

      {qrDataUrl ? (
        <details className="group border-t border-[var(--csc-line)] pt-3 print:hidden">
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-2 rounded-sm text-xs font-semibold text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <QrCode className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Show QR code
            </span>
            <span className="text-[11px] font-medium text-muted-foreground group-open:hidden">
              Show
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground group-open:inline">
              Hide
            </span>
          </summary>
          <div className="mt-4 flex flex-col items-center gap-2">
            <img
              src={qrDataUrl}
              alt={`QR code linking to ${publicUrl}`}
              width={176}
              height={176}
              className="h-44 w-44 rounded-2xl border border-[var(--csc-line)] bg-white p-2"
            />
            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              Scan to open this portfolio on a phone.
            </p>
          </div>
        </details>
      ) : null}

      {badges.length > 0 ? (
        <details className="group border-t border-[var(--csc-line)] pt-3 print:hidden">
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-2 rounded-sm text-xs font-semibold text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Download className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Open Badge JSON
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">{badges.length}</span>
          </summary>
          <ul className="mt-3 space-y-2">
            {badges.map((badge) => (
              <li key={badge.id} className="min-w-0">
                <a
                  href={badge.href}
                  target="_blank"
                  rel="noreferrer"
                  className="focus-ring inline-flex min-w-0 items-center gap-1.5 break-words rounded-sm text-xs font-medium text-foreground underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-primary"
                >
                  <span className="min-w-0 break-words">{badge.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">JSON</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
            Open Badges 2.0 assertions. Recipient emails are hashed and never shown.
          </p>
        </details>
      ) : null}
    </div>
  );
}
