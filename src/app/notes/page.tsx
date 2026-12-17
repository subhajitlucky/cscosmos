import type { Metadata } from "next";
import Link from "next/link";
import { NotesClient } from "@/components/notes/NotesClient";

export const metadata: Metadata = {
  title: "Notes - CSCosmos",
  description:
    "Your personal CSCosmos knowledge base: search, filter, and export topic notes stored locally on this device.",
};

export default function NotesPage() {
  return (
    <div className="py-12">
      <div className="page-container space-y-8">
        <div className="space-y-3">
          <p className="text-sm uppercase tracking-[0.18em] text-primary/70">
            Personal Knowledge Base
          </p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Your notes
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Everything you write in topic Notes panels, gathered in one place. Search by keyword,
            filter with #tags, jump back to the topic, or export a JSON backup. Notes stay in this
            browser and are never uploaded.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/topics"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/50"
          >
            Browse all topics
          </Link>
          <Link
            href="/bookmarks"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/50"
          >
            View bookmarks
          </Link>
        </div>

        <NotesClient />
      </div>
    </div>
  );
}
