import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublicAssessmentTracks } from "@/lib/assessments";
import {
  getTrackSummary,
  minutesLabel,
} from "@/components/learning/assessments/track-copy";

export const metadata: Metadata = {
  alternates: { canonical: "/assessments" },
  title: "Verified Assessments - CSCosmos",
  description:
    "Free timed computer science assessments with instant scoring, detailed answer explanations, and shareable verified credentials.",
};

const STEPS = [
  {
    number: "01",
    title: "Take a timed set",
    description: "Ten shuffled questions, auto-submitted when the clock hits zero.",
  },
  {
    number: "02",
    title: "Review every answer",
    description: "Instant score, pass mark, and an explanation for each question.",
  },
  {
    number: "03",
    title: "Save a verified credential",
    description: "Sign in before submitting and a pass issues a shareable certificate.",
  },
] as const;

export default function AssessmentsPage() {
  const tracks = getPublicAssessmentTracks();

  return (
    <div className="csc-page">
      <div className="space-y-16 md:space-y-24">
        <header className="csc-rise">
          <p className="csc-kicker">Verified assessments</p>
          <h1 className="csc-page-title mt-5 max-w-4xl">
            Prove what <span className="text-primary">you know.</span>
          </h1>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <p className="csc-lede">
              Short timed assessments with instant explanations and a shareable
              certificate when you pass.
            </p>
            <Link
              href="/progress"
              className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-[6px] transition-colors hover:decoration-[var(--csc-accent)] focus-ring sm:self-auto"
            >
              View your progress &amp; certificates
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <section aria-labelledby="tracks-heading" className="csc-rise csc-rise-1">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2
              id="tracks-heading"
              className="csc-display text-[clamp(2rem,3.6vw,3.1rem)]"
            >
              Choose a track
            </h2>
            <p className="text-sm text-[var(--csc-muted)]">
              No account needed to practice.
            </p>
          </div>

          <div className="mt-8 border-t border-[var(--csc-line)]">
            {tracks.map((track, index) => (
              <article
                key={track.slug}
                className="group grid gap-5 border-b border-[var(--csc-line)] py-8 transition-colors hover:border-[var(--csc-line-strong)] md:grid-cols-[3.5rem_minmax(0,1fr)_auto] md:items-center md:gap-8 md:py-10"
              >
                <span className="font-mono text-xs text-[var(--csc-muted)]">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0">
                  <h3 className="display text-[clamp(1.65rem,2.7vw,2.35rem)] font-bold leading-[1.02] tracking-[-0.04em] text-[var(--csc-ink)]">
                    {track.title}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--csc-muted)]">
                    {getTrackSummary(track.slug, track.description)}
                  </p>
                  <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--csc-muted)]">
                    <div className="flex items-baseline gap-1.5">
                      <dt>Questions</dt>
                      <dd className="font-semibold tabular-nums text-[var(--csc-ink)]">
                        {track.questionCount}
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <dt>Time</dt>
                      <dd className="font-semibold tabular-nums text-[var(--csc-ink)]">
                        {minutesLabel(track.timeLimitSeconds)}
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <dt>Pass mark</dt>
                      <dd className="font-semibold tabular-nums text-[var(--csc-ink)]">
                        {track.passPercent}%
                      </dd>
                    </div>
                  </dl>
                </div>

                <Link
                  href={`/assessments/${track.slug}`}
                  aria-label={`Start ${track.title} assessment`}
                  className="inline-flex min-h-11 w-fit items-center gap-3 self-start text-sm font-bold text-[var(--csc-ink)] focus-ring md:self-center"
                >
                  <span className="underline decoration-[var(--csc-line-strong)] underline-offset-[6px] transition-colors group-hover:decoration-[var(--csc-accent)]">
                    Start assessment
                  </span>
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--csc-accent)] text-[var(--csc-accent-ink)] transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="how-it-works-heading" className="csc-rise csc-rise-2">
          <p className="csc-kicker">How it works</p>
          <h2
            id="how-it-works-heading"
            className="csc-display mt-5 max-w-3xl text-[clamp(2rem,3.8vw,3.25rem)]"
          >
            From question to credential in three steps.
          </h2>
          <ol className="mt-10 grid gap-8 border-t border-[var(--csc-line)] pt-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((step) => (
              <li key={step.number} className="min-w-0">
                <span className="font-mono text-xs text-[var(--csc-muted)]">
                  {step.number}
                </span>
                <h3 className="mt-4 text-xl font-bold tracking-[-0.03em] text-[var(--csc-ink)]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--csc-muted)]">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-col gap-3 border-t border-[var(--csc-line)] pt-5 text-xs leading-relaxed text-[var(--csc-muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>
              Timed and auto-scored, not proctored. Verification confirms the
              credential exists in the CSCosmos registry.
            </p>
            <Link
              href="/topics"
              className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-accent)] focus-ring"
            >
              Browse topics
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
