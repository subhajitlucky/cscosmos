import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MasteryDashboard } from "@/components/learning/mastery/MasteryDashboard";

export const metadata: Metadata = {
  alternates: { canonical: "/mastery" },
  title: "Mastery & Daily Plan - CSCosmos",
  description:
    "Adaptive mastery scoring, a three-topic daily plan, and spaced-repetition reviews stored locally in your browser.",
};

export default function MasteryPage() {
  return (
    <div className="csc-page">
      <header className="pb-10 sm:pb-12">
        <p className="csc-kicker csc-rise">Adaptive mastery</p>
        <h1 className="csc-page-title csc-rise csc-rise-1 mt-5">
          <span className="block">Mastery,</span>{" "}
          <span className="block text-primary">planned daily.</span>
        </h1>
        <p className="csc-lede csc-rise csc-rise-2 mt-5">
          Three focus topics a day, spaced review, and a transparent score — stored locally in this
          browser.
        </p>
        <div className="csc-rise csc-rise-3 mt-8 flex flex-wrap items-center gap-x-3 gap-y-3">
          <a href="#daily-plan" className="csc-btn csc-btn-primary focus-ring">
            Open today&apos;s plan
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link href="/topics" className="csc-btn csc-btn-ghost focus-ring">
            Browse all topics
          </Link>
          <Link
            href="/progress"
            className="inline-flex min-h-10 items-center gap-1 px-1 text-sm font-semibold text-[var(--csc-muted)] underline decoration-transparent underline-offset-[6px] transition-colors hover:text-[var(--csc-ink)] hover:decoration-[var(--csc-line-strong)] focus-ring"
          >
            Progress dashboard
          </Link>
          <Link
            href="/review"
            className="inline-flex min-h-10 items-center gap-1 px-1 text-sm font-semibold text-[var(--csc-muted)] underline decoration-transparent underline-offset-[6px] transition-colors hover:text-[var(--csc-ink)] hover:decoration-[var(--csc-line-strong)] focus-ring"
          >
            Interview review
          </Link>
        </div>
      </header>

      <MasteryDashboard />
    </div>
  );
}
