import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BrainCircuit } from "lucide-react";
import { MasteryDashboard } from "@/components/learning/mastery/MasteryDashboard";

export const metadata: Metadata = {
  title: "Mastery & Daily Plan - CSCosmos",
  description:
    "Adaptive mastery scoring, a three-topic daily plan, and spaced-repetition reviews stored locally in your browser.",
};

const HERO_PILLS = [
  "4 transparent levels",
  "3-topic daily plan",
  "Again / Hard / Good / Easy",
  "Local-first & free",
];

export default function MasteryPage() {
  return (
    <div className="py-10 md:py-12">
      <div className="page-container space-y-6 md:space-y-8">
        <header className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-8 md:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl dark:bg-sky-400/10" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/20 to-transparent" />
          </div>

          <div className="relative max-w-3xl space-y-4">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <BrainCircuit className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
              Adaptive Mastery
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Mastery, planned{" "}
              <span className="bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground bg-clip-text text-transparent">
                daily.
              </span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every topic earns a transparent mastery score from what you complete, visit, and
              review. Get three deterministic focus topics each day, then lock them in with a
              1 → 3 → 7 → 14 → 30 day spaced-repetition ladder — all local-first, free, and
              private to this browser.
            </p>
            <ul className="flex list-none flex-wrap gap-2 p-0 text-[11px] font-medium text-muted-foreground">
              {HERO_PILLS.map((label) => (
                <li
                  key={label}
                  className="inline-flex items-center rounded-full border border-border bg-background/60 px-2.5 py-1"
                >
                  {label}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <a
                href="#daily-plan"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
              >
                Open today&apos;s plan
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                href="/topics"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-background/60 px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-ring"
              >
                Browse all topics
              </Link>
              <Link
                href="/progress"
                className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-ring"
              >
                Progress dashboard
              </Link>
              <Link
                href="/review"
                className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-ring"
              >
                Interview review
              </Link>
            </div>
          </div>
        </header>

        <MasteryDashboard />
      </div>
    </div>
  );
}
