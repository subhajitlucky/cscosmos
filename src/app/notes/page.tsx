import type { Metadata } from "next";
import Link from "next/link";
import { NotesClient } from "@/components/notes/NotesClient";

export const metadata: Metadata = {
  alternates: { canonical: "/notes" },
  title: "Notes - CSCosmos",
  description:
    "Your personal CSCosmos knowledge base: search, filter, and export topic notes stored locally on this device.",
};

export default function NotesPage() {
  return (
    <main className="csc-page">
      <div className="space-y-10 sm:space-y-14">
        <header className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-16">
          <div className="min-w-0">
            <p className="csc-kicker csc-rise">Personal knowledge base</p>
            <h1 className="csc-display csc-rise csc-rise-1 mt-6 text-[clamp(2.25rem,4.8vw,3.6rem)] leading-[1.02]">
              Your <span className="text-primary">notes</span>
            </h1>
            <p className="csc-lede csc-rise csc-rise-2 mt-7">
              Everything you write in topic Notes panels, gathered here. Notes stay in this browser
              and are never uploaded.
            </p>
          </div>

          <div className="csc-rise csc-rise-3 flex flex-col gap-2 sm:flex-row lg:justify-end">
            <Link
              href="/topics"
              className="csc-btn csc-btn-primary w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
            >
              Browse all topics
            </Link>
            <Link
              href="/bookmarks"
              className="csc-btn csc-btn-ghost w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
            >
              View bookmarks
            </Link>
          </div>
        </header>

        <NotesClient />
      </div>
    </main>
  );
}
