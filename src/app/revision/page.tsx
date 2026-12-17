import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { RevisionWorkspace } from "@/components/revision/RevisionWorkspace";
import { REVISION_PRINT_CSS } from "@/components/revision/print-styles";
import { REVISION_CATALOG, getActiveRevisionTopicOptions } from "@/lib/revision";

export const metadata: Metadata = {
  title: "Revision Sheets - CSCosmos",
  description:
    "Free personalized revision sheets built from your local mastery, due reviews, bookmarks, and notes — print-ready, downloadable as Markdown, and synced to spaced repetition.",
  alternates: { canonical: "/revision" },
};

const HERO_PILLS = [
  "Personalized picks",
  "Print / Save as PDF",
  "Markdown export",
  "Local-first & free",
];

export default function RevisionPage() {
  const topicOptions = getActiveRevisionTopicOptions();

  return (
    <div className="revision-page py-10 md:py-12">
      <style>{REVISION_PRINT_CSS}</style>
      <div className="page-container space-y-6 md:space-y-8">
        <header className="revision-hero relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-8 md:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 print:hidden">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-400/10" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/20 to-transparent" />
          </div>

          <div className="relative max-w-3xl space-y-4">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <FileText className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
              Personalized Revision
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Revision{" "}
              <span className="bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground bg-clip-text text-transparent">
                Sheets.
              </span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Focused revision sheets for the topics you are most likely to forget — ranked
              from your local mastery, due reviews, bookmarks, and notes. Print them, save a
              PDF, or export clean Markdown. Free, private, and stored only in this browser.
            </p>
            <ul className="flex list-none flex-wrap gap-2 p-0 text-[11px] font-medium text-muted-foreground print:hidden">
              {HERO_PILLS.map((label) => (
                <li
                  key={label}
                  className="inline-flex items-center rounded-full border border-border bg-background/60 px-2.5 py-1"
                >
                  {label}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2.5 pt-2 print:hidden">
              <a
                href="#revision-adder"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
              >
                Add or customize a sheet
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                href="/mastery"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-background/60 px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-ring"
              >
                Open mastery
              </Link>
              <Link
                href="/topics"
                className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-ring"
              >
                Browse all topics
              </Link>
            </div>
          </div>
        </header>

        <RevisionWorkspace catalog={REVISION_CATALOG} topicOptions={topicOptions} />
      </div>
    </div>
  );
}
