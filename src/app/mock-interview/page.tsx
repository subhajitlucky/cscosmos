import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, TimerReset } from "lucide-react";
import { MockInterview } from "@/components/learning/MockInterview";

export const metadata: Metadata = {
  title: "Mock Interview - CSCosmos",
  description:
    "Run a timed, self-scored mock interview from the CSCosmos question bank. No account required.",
};

export default function MockInterviewPage() {
  return (
    <div className="py-12">
      <div className="page-container space-y-8">
        <header className="space-y-3">
          <p className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
            <TimerReset className="h-3.5 w-3.5" aria-hidden="true" />
            Mock interview
          </p>
          <h1 className="text-4xl font-black tracking-tight text-foreground md:text-5xl">
            Practice the pressure.
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Pick a category and a timer. Answer out loud or in writing, then reveal the
            mental model and score yourself honestly.
          </p>
        </header>

        <Link
          href="/mock-interview/studio"
          className="glass-card card-hover group flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                New · Free · Local-first
              </p>
              <h2 className="mt-1 text-lg font-semibold text-foreground">
                Mock Interview Studio
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Role-based tracks, coding / system design / behavioral rounds, a real countdown,
                anchored self-scoring rubrics and shareable reports — stored in your browser, no
                account needed.
              </p>
            </div>
          </div>
          <span className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-xs font-semibold text-background transition-opacity group-hover:opacity-90">
            Open Mock Interview Studio
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </span>
        </Link>

        <MockInterview />
      </div>
    </div>
  );
}
