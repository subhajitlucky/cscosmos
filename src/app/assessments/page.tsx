import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Clock,
  Database,
  Layers3,
  ListChecks,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";
import { getPublicAssessmentTracks } from "@/lib/assessments";

export const metadata: Metadata = {
  title: "Verified Assessments - CSCosmos",
  description:
    "Free timed computer science assessments with instant scoring, detailed answer explanations, and shareable verified credentials.",
};

const TRACK_ICONS: Record<string, LucideIcon> = {
  "core-cs-foundations": Layers3,
  "operating-systems-networks": Server,
  "programming-databases": Database,
  "web-security-protocols": ShieldCheck,
};

function minutesLabel(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return `${minutes} min`;
}

const STEPS = [
  {
    number: "01",
    title: "Take a timed set",
    description:
      "Each track draws 10 questions from existing CSCosmos question banks. Question order and options are shuffled for every attempt.",
    icon: ListChecks,
  },
  {
    number: "02",
    title: "Review every answer",
    description:
      "Submit to see your score, pass/fail against the track pass mark, and a per-question review with the correct answer and explanation.",
    icon: Target,
  },
  {
    number: "03",
    title: "Save a verified credential",
    description:
      "Sign in before submitting and a passing score issues a certificate with a public verification link that never exposes your email.",
    icon: BadgeCheck,
  },
];

export default function AssessmentsPage() {
  const tracks = getPublicAssessmentTracks();

  return (
    <div className="py-12 md:py-16">
      <div className="page-container space-y-10">
        <header className="max-w-3xl space-y-4">
          <p className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified assessments
          </p>
          <h1 className="text-4xl font-black tracking-tight text-foreground md:text-5xl">
            Prove what you know.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            Short, timed assessments built from CSCosmos question banks. Get an instant score,
            unlock explanations for every question, and turn a passing result into a shareable
            verified credential.
          </p>
          <ul className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Free to take
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
              <ListChecks className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              10 questions per track
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Timed with auto-submit
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
              <Award className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Shareable certificate on pass
            </li>
          </ul>
        </header>

        <section aria-labelledby="tracks-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="tracks-heading" className="text-xl font-bold text-foreground">
                Choose a track
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                No account required to practice. Sign in before submitting to save a passing
                credential.
              </p>
            </div>
            <Link
              href="/progress"
              className="text-xs font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              View your progress &amp; certificates
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {tracks.map((track, index) => {
              const Icon = TRACK_ICONS[track.slug] ?? Award;
              return (
                <article
                  key={track.slug}
                  className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-foreground/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-secondary/40">
                      <Icon className="h-5 w-5 text-foreground" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      Track {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    {track.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {track.description}
                  </p>

                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {track.topics.map((topic) => (
                      <li
                        key={topic}
                        className="rounded-full border border-border bg-secondary/30 px-2.5 py-1 text-[11px] text-muted-foreground"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-border bg-background/50 p-3 text-center">
                    <div>
                      <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        Questions
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-foreground">
                        {track.questionCount}
                      </dd>
                    </div>
                    <div className="border-x border-border">
                      <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        Time
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-foreground">
                        {minutesLabel(track.timeLimitSeconds)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        Pass mark
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-foreground">
                        {track.passPercent}%
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5">
                    <Link
                      href={`/assessments/${track.slug}`}
                      aria-label={`Start ${track.title} assessment`}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      Start assessment
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="how-it-works-heading"
          className="rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              How it works
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-2 text-2xl font-black tracking-tight text-foreground"
            >
              From question to credential in three steps.
            </h2>
          </div>
          <ol className="mt-6 grid gap-5 md:grid-cols-3">
            {STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <li
                  key={step.number}
                  className="rounded-xl border border-border bg-background/50 p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card">
                      <StepIcon className="h-4 w-4 text-foreground" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
            Verification confirms that a credential record exists in the CSCosmos registry; these
            assessments are timed and auto-scored, not proctored exams.
          </p>
        </section>
      </div>
    </div>
  );
}
