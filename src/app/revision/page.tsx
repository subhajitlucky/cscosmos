import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { RevisionWorkspace } from "@/components/revision/RevisionWorkspace";
import { REVISION_PRINT_CSS } from "@/components/revision/print-styles";
import { REVISION_CATALOG, getActiveRevisionTopicOptions } from "@/lib/revision";

export const metadata: Metadata = {
  title: "Revision Sheets - CSCosmos",
  description:
    "Free personalized revision sheets built from your local mastery, due reviews, bookmarks, and notes — print-ready, downloadable as Markdown, and synced to spaced repetition.",
  alternates: { canonical: "/revision" },
};

export default function RevisionPage() {
  const topicOptions = getActiveRevisionTopicOptions();

  return (
    <div className="revision-page py-8 md:py-12">
      <style>{REVISION_PRINT_CSS}</style>
      <div className="page-container space-y-8 md:space-y-10">
        <header className="revision-hero relative border-b border-[var(--csc-line)] pb-8 md:pb-10">
          <p className="csc-kicker">Personalized revision</p>
          <h1 className="csc-page-title mt-5 max-w-4xl">
            Revision <span className="text-primary">Sheets.</span>
          </h1>
          <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <p className="csc-lede">
              Printable study sheets ranked by what you&apos;re most likely to forget —
              built from your local mastery, reviews, bookmarks, and notes.
            </p>
            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-3 print:hidden"
              data-print-hidden="true"
            >
              <a href="#revision-adder" className="csc-btn csc-btn-primary">
                Add or customize a sheet
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link href="/mastery" className="csc-btn csc-btn-ghost">
                Open mastery
              </Link>
              <Link
                href="/topics"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-[6px] transition-colors hover:decoration-[var(--csc-accent)] focus-ring"
              >
                Browse all topics
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <RevisionWorkspace catalog={REVISION_CATALOG} topicOptions={topicOptions} />
      </div>
    </div>
  );
}
