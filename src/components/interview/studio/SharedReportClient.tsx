"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Link2, Lock } from "lucide-react";
import {
  decodeReport,
  extractReportToken,
  type StudioReport,
} from "@/lib/interview-studio";
import { ReportDocument } from "./ReportDocument";
import { ReportActions } from "./ReportActions";

type LoadState = "loading" | "ready" | "empty" | "invalid";

const PRIMARY_LINK =
  "csc-btn csc-btn-primary w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto";
const SECONDARY_LINK =
  "csc-btn csc-btn-ghost w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto";

export function SharedReportClient() {
  const [state, setState] = useState<LoadState>("loading");
  const [report, setReport] = useState<StudioReport | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const readLocation = () => {
      const hash = window.location.hash;
      const search = window.location.search;
      const foundToken = extractReportToken(hash, search);
      if (!foundToken) {
        const hadPayload =
          hash.startsWith("#r=") || hash.includes("r=") || /[?&]r=/.test(search);
        setReport(null);
        setToken(null);
        setState(hadPayload ? "invalid" : "empty");
        return;
      }
      const decoded = decodeReport(foundToken);
      if (!decoded) {
        setReport(null);
        setToken(null);
        setState("invalid");
        return;
      }
      setReport(decoded);
      setToken(foundToken);
      setState("ready");
    };

    readLocation();
    window.addEventListener("hashchange", readLocation);
    window.addEventListener("popstate", readLocation);
    return () => {
      window.removeEventListener("hashchange", readLocation);
      window.removeEventListener("popstate", readLocation);
    };
  }, []);

  if (state === "loading") {
    return (
      <div className="csc-page">
        <div className="mx-auto max-w-2xl py-10 sm:py-16" aria-busy="true">
          <p className="csc-kicker">Shared report</p>
          <div className="mt-6 flex items-center gap-3">
            <Link2
              className="h-5 w-5 shrink-0 animate-pulse text-primary motion-reduce:animate-none"
              aria-hidden="true"
            />
            <p role="status" className="text-lg font-bold tracking-[-0.02em] text-foreground">
              Opening shared report…
            </p>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Decoding on this device — nothing is sent to a server.
          </p>
        </div>
      </div>
    );
  }

  if (state === "empty" || state === "invalid" || !report) {
    const isEmpty = state === "empty";
    return (
      <div className="csc-page">
        <div className="mx-auto max-w-2xl py-10 sm:py-16">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--csc-line-strong)] text-primary">
            {isEmpty ? (
              <Link2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <p className="csc-kicker mt-6">Shared report</p>
          <h1 className="csc-display mt-4 text-[clamp(2.3rem,5.5vw,3.6rem)] leading-[0.95]">
            {isEmpty ? "No report attached to this link" : "This shared report couldn't be read"}
          </h1>
          <p className="csc-lede mt-5 text-base">
            {isEmpty ? (
              <>
                Shared reports are self-contained in the link&apos;s{" "}
                <code className="rounded bg-[var(--csc-surface-2)] px-1 py-0.5 font-mono text-xs">
                  #r=
                </code>{" "}
                fragment, so there is nothing stored on a server. Open the complete link you were
                sent, or run your own session.
              </>
            ) : (
              <>
                The link may be incomplete, edited, or created by an older version. Copy the whole
                link, including everything after{" "}
                <code className="rounded bg-[var(--csc-surface-2)] px-1 py-0.5 font-mono text-xs">
                  #r=
                </code>{" "}
                — nothing expired on a server.
              </>
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/mock-interview/studio" className={PRIMARY_LINK}>
              Take your own mock interview
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/mock-interview" className={SECONDARY_LINK}>
              Classic mock interview
            </Link>
          </div>
          <p className="mt-6 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Reports are decoded only in your browser.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="csc-page">
      <div className="space-y-8 sm:space-y-10">
        <div className="studio-no-print mx-auto w-full max-w-5xl border-b border-[var(--csc-line)] pb-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="csc-kicker">Shared report</p>
              <p className="mt-2 text-sm font-bold text-foreground">Read-only shared report</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Decoded in your browser · nothing was sent to a server · noindex preview
              </p>
            </div>
            <ReportActions report={report} token={token} mode="shared" />
          </div>
        </div>

        <ReportDocument report={report} variant="shared" />
      </div>
    </div>
  );
}
