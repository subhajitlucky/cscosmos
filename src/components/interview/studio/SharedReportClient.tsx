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
import { STUDIO_EYEBROW_CLASS } from "./studio-helpers";

type LoadState = "loading" | "ready" | "empty" | "invalid";

const PRIMARY_LINK =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const SECONDARY_LINK =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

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
      <div className="py-12 sm:py-16">
        <div className="page-container">
          <div
            className="glass-card mx-auto max-w-2xl rounded-3xl p-8 text-center"
            aria-busy="true"
          >
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-secondary/50 text-muted-foreground">
              <Link2
                className="h-5 w-5 animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
            </span>
            <p role="status" className="mt-4 text-sm font-medium text-foreground">
              Opening shared report…
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Decoding on this device — nothing is sent to a server.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (state === "empty" || state === "invalid" || !report) {
    const isEmpty = state === "empty";
    return (
      <div className="py-12 sm:py-16">
        <div className="page-container">
          <div className="glass-card mx-auto max-w-2xl rounded-3xl p-6 text-center sm:p-10">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">
              {isEmpty ? (
                <Link2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <p className={`${STUDIO_EYEBROW_CLASS} mt-5`}>Shared report</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {isEmpty
                ? "No report attached to this link"
                : "This shared report couldn't be read"}
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
              {isEmpty ? (
                <>
                  Shared mock interview reports are self-contained in the link&apos;s{" "}
                  <code className="rounded bg-secondary px-1 py-0.5 font-mono text-xs">#r=</code>{" "}
                  fragment, so there is nothing stored on a server to look up. Open the complete
                  link you were sent, or run your own session.
                </>
              ) : (
                <>
                  The link may be incomplete, edited, oversized, or created by an older version of
                  Mock Interview Studio. Chat apps sometimes trim long URLs — copy the whole link,
                  including everything after{" "}
                  <code className="rounded bg-secondary px-1 py-0.5 font-mono text-xs">#r=</code>.
                  Nothing expired on a server: report data lives entirely in the link.
                </>
              )}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/mock-interview/studio" className={PRIMARY_LINK}>
                Take your own mock interview
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/mock-interview" className={SECONDARY_LINK}>
                Classic mock interview
              </Link>
            </div>
            <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Reports are decoded only in your browser.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12">
      <div className="page-container space-y-5">
        <div className="studio-no-print mx-auto w-full max-w-5xl rounded-2xl border border-border/80 bg-card/60 p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Read-only shared report</p>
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
