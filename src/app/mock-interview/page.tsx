import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MockInterview } from "@/components/learning/MockInterview";

export const metadata: Metadata = {
  title: "Mock Interview - CSCosmos",
  description:
    "Run a timed, self-scored mock interview from the CSCosmos question bank. No account required.",
};

export default function MockInterviewPage() {
  return (
    <main className="csc-page">
      <div className="space-y-12 sm:space-y-16">
        <header className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-16">
          <div className="min-w-0">
            <p className="csc-kicker csc-rise">Mock interview</p>
            <h1 className="csc-display csc-rise csc-rise-1 mt-6 text-[clamp(2.25rem,4.8vw,3.6rem)] leading-[1.02]">
              Practice the <span className="text-primary">pressure.</span>
            </h1>
            <p className="csc-lede csc-rise csc-rise-2 mt-7">
              Pick a category and a timer. Answer out loud or in writing, then score yourself
              honestly.
            </p>
          </div>

          <div className="min-w-0 border-t border-[var(--csc-line)] pt-5 lg:pb-1">
            <p className="text-xs font-medium text-[var(--csc-muted)]">Full studio sessions</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Role tracks, timed rounds, anchored rubrics and a private scorecard.
            </p>
            <Link
              href="/mock-interview/studio"
              className="csc-btn csc-btn-primary mt-5 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
            >
              Open Mock Interview Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <MockInterview />
      </div>
    </main>
  );
}
