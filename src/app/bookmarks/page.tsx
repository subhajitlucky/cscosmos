import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BookmarksClient } from "@/components/learning/BookmarksClient";

export const metadata: Metadata = {
  title: "Bookmarks - CSCosmos",
  description: "Your saved CSCosmos topics, stored locally on this device.",
};

export default function BookmarksPage() {
  return (
    <div className="csc-page">
      <header className="max-w-3xl">
        <p className="csc-kicker csc-rise">My learning</p>
        <h1 className="csc-page-title csc-rise csc-rise-1 mt-5">Bookmarks</h1>
        <p className="csc-lede csc-rise csc-rise-2 mt-5 text-base">
          Topics you saved for later, stored on this device and never leaving your browser.
        </p>
      </header>

      <nav aria-label="Related pages" className="mt-8 border-y border-[var(--csc-line)]">
        <div className="flex flex-wrap items-center gap-x-6">
          <Link
            href="/progress"
            className="focus-ring group inline-flex min-h-[48px] items-center gap-1.5 rounded-sm text-sm font-medium text-[var(--csc-muted)] transition-colors hover:text-foreground"
          >
            View progress
            <ArrowUpRight
              className="h-3.5 w-3.5 text-[var(--csc-muted)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/topics"
            className="focus-ring group inline-flex min-h-[48px] items-center gap-1.5 rounded-sm text-sm font-medium text-[var(--csc-muted)] transition-colors hover:text-foreground"
          >
            Browse all topics
            <ArrowUpRight
              className="h-3.5 w-3.5 text-[var(--csc-muted)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </Link>
        </div>
      </nav>

      <div className="mt-10 md:mt-12">
        <BookmarksClient />
      </div>
    </div>
  );
}
