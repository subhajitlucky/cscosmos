"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Share2, Sparkles, Target, TrendingUp } from "lucide-react";
import {
  STUDIO_ROUND_LABELS,
  formatDuration,
  getTrack,
  summarizeReport,
  type StudioReport,
} from "@/lib/interview-studio";
import { aggregateVoiceMetrics, type VoiceMetrics } from "@/lib/interview-voice";
import { RoundBadge, ScoreRing } from "./StudioVisuals";
import {
  AiFeedbackCard,
  PracticeOutLoudCard,
  VoiceDeliveryCard,
} from "./VoiceDeliveryCard";
import {
  formatStudioDate,
  formatStudioDateTime,
  STUDIO_EYEBROW_CLASS,
} from "./studio-helpers";

const REPORT_PRINT_STYLES = `
@media print {
  @page { margin: 14mm; }
  html, body { background: #ffffff !important; }
  nav, footer, .studio-no-print { display: none !important; }
  .studio-report-doc {
    --background: 0 0% 100%;
    --foreground: 240 12% 7%;
    --card: 0 0% 100%;
    --card-foreground: 240 12% 7%;
    --secondary: 240 14% 95.5%;
    --muted: 240 14% 95.5%;
    --muted-foreground: 240 6% 38%;
    --border: 240 12% 88%;
    --input: 240 12% 86%;
    --primary: 240 12% 9%;
    --primary-foreground: 0 0% 99%;
    --accent: 240 14% 94.5%;
    --accent-foreground: 240 12% 9%;
    background: #ffffff !important;
    color: hsl(240 12% 7%) !important;
    max-width: none !important;
    width: 100% !important;
    padding: 0 !important;
  }
  .studio-report-doc .glass-card,
  .studio-report-doc .studio-print-card {
    background: #ffffff !important;
    color: hsl(240 12% 7%) !important;
    border-color: #d4d4d8 !important;
    box-shadow: none !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .studio-report-doc [class*="text-emerald"] { color: #047857 !important; }
  .studio-report-doc [class*="text-amber"] { color: #b45309 !important; }
  .studio-report-doc [class*="text-rose"] { color: #be123c !important; }
  .studio-report-doc [class*="text-sky"] { color: #0369a1 !important; }
  .studio-report-doc [class*="text-violet"] { color: #6d28d9 !important; }
  .studio-report-doc [class*="text-teal"] { color: #0f766e !important; }
  .studio-report-doc [class*="text-fuchsia"] { color: #a21caf !important; }
  .studio-report-doc [class*="stroke-emerald"] { stroke: #047857 !important; }
  .studio-report-doc [class*="stroke-amber"] { stroke: #b45309 !important; }
  .studio-report-doc [class*="stroke-rose"] { stroke: #be123c !important; }
  .studio-report-doc .studio-bar-fill {
    background-color: #18181b !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .studio-report-doc .studio-print-avoid {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;

interface ReportDocumentProps {
  report: StudioReport;
  variant: "owner" | "shared";
}

export function ReportDocument({ report, variant }: ReportDocumentProps) {
  const summary = useMemo(() => summarizeReport(report), [report]);
  const track = getTrack(report.trackId);
  const isMixed = report.round === "mixed";
  const voiceAnswerCount = report.answers.filter((answer) => answer.voice).length;
  const sessionVoice = useMemo(() => {
    const metrics = report.answers
      .map((answer) => answer.voice)
      .filter((item): item is VoiceMetrics => Boolean(item));
    return aggregateVoiceMetrics(metrics);
  }, [report]);

  return (
    <article
      className="studio-report-doc mx-auto w-full max-w-5xl space-y-5 sm:space-y-6"
      aria-labelledby="report-title"
    >
      <style dangerouslySetInnerHTML={{ __html: REPORT_PRINT_STYLES }} />

      {variant === "shared" ? (
        <div className="studio-no-print flex flex-col gap-4 rounded-2xl border border-sky-500/30 bg-sky-500/[0.07] p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">
              <Share2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Shared self-assessed mock report
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Read-only · Scores are the candidate&apos;s own ratings. Report data lives only in
                this link&apos;s{" "}
                <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-[11px]">
                  #r=
                </code>{" "}
                fragment and was never sent to a server.
              </p>
            </div>
          </div>
          <Link
            href="/mock-interview/studio"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Take your own mock interview
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* Hero */}
      <header className="studio-print-card glass-card relative overflow-hidden rounded-3xl p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(hsl(var(--foreground)/0.06)_1px,transparent_1px)] [background-size:22px_22px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
        />
        <div className="relative">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 space-y-4">
              <p className={STUDIO_EYEBROW_CLASS}>
                {variant === "shared" ? "Shared mock interview report" : "Mock interview report"} ·{" "}
                {track.style}
              </p>
              <h1
                id="report-title"
                className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl"
              >
                {track.name}
                <span className="mt-1 block text-lg font-medium text-muted-foreground sm:text-xl">
                  {STUDIO_ROUND_LABELS[report.round]} round · self-assessment
                </span>
              </h1>

              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span
                  className="inline-flex items-center rounded-full border border-border bg-background/70 px-2.5 py-1"
                  title={formatStudioDateTime(report.createdAt)}
                >
                  {formatStudioDate(report.createdAt)}
                </span>
                {report.nickname ? (
                  <span className="inline-flex max-w-full items-center truncate rounded-full border border-border bg-background/70 px-2.5 py-1 text-foreground">
                    Prepared for {report.nickname}
                  </span>
                ) : null}
                <span className="inline-flex items-center rounded-full border border-border bg-background/70 px-2.5 py-1">
                  {report.questions.length}{" "}
                  {report.questions.length === 1 ? "question" : "questions"}
                </span>
                <span className="inline-flex items-center rounded-full border border-border bg-background/70 px-2.5 py-1">
                  Planned {formatDuration(report.totalMinutes * 60)} · spent{" "}
                  {formatDuration(report.durationSeconds)}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center gap-4 md:flex-col md:items-end md:gap-2">
              <ScoreRing score={summary.overall} label="Overall self-assessed score" />
              <p className="max-w-[12rem] text-xs leading-relaxed text-muted-foreground md:text-right">
                Self-assessed practice score — not a hiring prediction.
              </p>
            </div>
          </div>

          <div
            className={`mt-6 grid gap-3 border-t border-border/70 pt-5 ${
              summary.rounds.length === 1
                ? "grid-cols-1"
                : summary.rounds.length === 2
                  ? "sm:grid-cols-2"
                  : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {summary.rounds.map((round) => (
              <div
                key={round.round}
                className="studio-print-card rounded-2xl border border-border/80 bg-background/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    {round.label} round
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {round.count} {round.count === 1 ? "question" : "questions"}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl font-bold tabular-nums text-foreground">
                    {round.score}
                  </span>
                  <span className="text-xs text-muted-foreground">/ 100 self-scored</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="studio-bar-fill h-full rounded-full bg-foreground"
                    style={{ width: `${round.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Voice delivery */}
      <section
        aria-labelledby="report-voice-title"
        className="studio-print-card glass-card rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-start gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className={STUDIO_EYEBROW_CLASS}>Delivery</p>
            <h2
              id="report-voice-title"
              className="mt-0.5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Voice delivery
            </h2>
          </div>
        </div>
        {sessionVoice ? (
          <>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Voice metrics were recorded for {voiceAnswerCount} of {report.answers.length}{" "}
              {report.answers.length === 1 ? "answer" : "answers"}. Metrics are computed locally
              from browser speech-to-text transcripts; audio is never stored.
            </p>
            <div className="mt-4">
              <VoiceDeliveryCard metrics={sessionVoice} heading="Session voice totals" />
            </div>
          </>
        ) : (
          <div className="mt-3">
            <PracticeOutLoudCard variant="report" />
          </div>
        )}
      </section>

      {/* Strengths & growth */}
      <section aria-labelledby="report-insights-title" className="grid gap-4 md:grid-cols-2">
        <h2 id="report-insights-title" className="sr-only">
          Strengths and growth areas
        </h2>

        <div className="studio-print-card glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
              Strengths
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Your highest-rated criteria across this session.
          </p>
          <ul className="mt-4 space-y-3.5">
            {summary.strengths.map((item) => (
              <li key={`${item.round}:${item.criterionId}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-foreground">{item.label}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {item.averageScore.toFixed(1)}/5 · {item.percent}%
                    {isMixed ? ` · ${item.roundLabel}` : ""}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="studio-bar-fill h-full rounded-full bg-emerald-500"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-print-card glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <Target className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
              Growth areas
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Where your next practice rep will pay off most.
          </p>
          <ul className="mt-4 space-y-3.5">
            {summary.growthAreas.map((item) => (
              <li key={`${item.round}:${item.criterionId}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-foreground">{item.label}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {item.averageScore.toFixed(1)}/5 · {item.percent}%
                    {isMixed ? ` · ${item.roundLabel}` : ""}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="studio-bar-fill h-full rounded-full bg-foreground"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            Next rep: retake this {STUDIO_ROUND_LABELS[report.round].toLowerCase()} session and
            focus on{" "}
            <span className="font-semibold text-foreground">
              {summary.growthAreas[0]?.label ?? "your lowest-rated criterion"}
            </span>
            .
          </p>
        </div>
      </section>

      {/* Criterion breakdown */}
      <section
        aria-labelledby="report-criteria-title"
        className="studio-print-card glass-card rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className={STUDIO_EYEBROW_CLASS}>Rubric overview</p>
            <h2
              id="report-criteria-title"
              className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Criterion breakdown
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Average self-rating · mapped 1 → 0%, 5 → 100%
          </p>
        </div>
        <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {summary.criteria.map((item) => (
            <li key={`${item.round}:${item.criterionId}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-foreground">
                  {item.label}
                  {isMixed ? (
                    <span className="font-normal text-muted-foreground"> · {item.roundLabel}</span>
                  ) : null}
                </span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {item.averageScore.toFixed(1)}/5 · {item.percent}%
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="studio-bar-fill h-full rounded-full bg-foreground"
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Per-question review */}
      <section aria-labelledby="report-transcript-title" className="space-y-4">
        <div>
          <p className={STUDIO_EYEBROW_CLASS}>Transcript</p>
          <h2
            id="report-transcript-title"
            className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground"
          >
            Question-by-question review
          </h2>
        </div>

        {report.questions.map((question, index) => {
          const answer = report.answers[index];
          const questionSummary = summary.questions[index];
          if (!answer) return null;
          return (
            <article
              key={question.id}
              className="studio-print-card glass-card rounded-2xl p-5 sm:p-6"
            >
              <header className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Question {index + 1}
                </span>
                <RoundBadge round={question.round} />
                <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                  {questionSummary?.score ?? 0}/100
                </span>
              </header>

              <h3 className="mt-3 font-display text-xl font-bold leading-snug tracking-tight text-foreground">
                {question.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{question.prompt}</p>

              <div className="mt-4 grid gap-3">
                <div className="rounded-xl border border-border/80 bg-background/60 p-4">
                  <h4 className={STUDIO_EYEBROW_CLASS}>Your notes</h4>
                  {answer.notes.trim() ? (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                      {answer.notes}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm italic text-muted-foreground">
                      No notes were recorded for this question.
                    </p>
                  )}
                  {answer.notesTruncated ? (
                    <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                      Shortened to fit report limits.
                    </p>
                  ) : null}
                </div>

                {answer.reflection ? (
                  <div className="rounded-xl border border-border/80 bg-background/60 p-4">
                    <h4 className={STUDIO_EYEBROW_CLASS}>Self-assessment reflection</h4>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                      {answer.reflection}
                    </p>
                    {answer.reflectionTruncated ? (
                      <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                        Shortened to fit report limits.
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {answer.voice ? <VoiceDeliveryCard metrics={answer.voice} /> : null}

                {answer.aiFeedback ? (
                  <AiFeedbackCard
                    feedback={answer.aiFeedback}
                    truncated={answer.aiFeedbackTruncated}
                  />
                ) : null}
              </div>

              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className={STUDIO_EYEBROW_CLASS}>Rubric breakdown</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Weighted answer score{" "}
                    <span className="font-semibold text-foreground">
                      {questionSummary?.score ?? 0}/100
                    </span>
                  </p>
                </div>
                <ul className="mt-2 divide-y divide-border/70">
                  {(questionSummary?.criteria ?? []).map((row) => (
                    <li key={row.criterionId} className="py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <span className="font-medium text-foreground">
                          {row.label}{" "}
                          <span className="font-normal text-muted-foreground">
                            · {Math.round(row.weight * 100)}% weight
                          </span>
                        </span>
                        <span className="font-mono text-xs tabular-nums text-foreground">
                          {row.score}/5{" "}
                          <span className="text-muted-foreground">
                            · {row.anchorLabel} · {row.percent}%
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="studio-bar-fill h-full rounded-full bg-foreground"
                          style={{ width: `${row.percent}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {row.anchorDescription}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </section>

      {variant === "shared" ? (
        <div className="studio-no-print flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card/70 p-5 text-center sm:flex-row sm:text-left">
          <div className="min-w-0">
            <p className="font-display text-lg font-bold tracking-tight text-foreground">
              Want your own scorecard?
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Run a free, local-first mock interview in your browser — no account needed.
            </p>
          </div>
          <Link
            href="/mock-interview/studio"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Take your own mock interview
          </Link>
        </div>
      ) : null}

      <footer className="space-y-1 pb-2 text-center text-[11px] leading-relaxed text-muted-foreground">
        <p>Generated with CSCosmos Mock Interview Studio — free, local-first interview practice.</p>
        <p>
          Scores are self-assessed against anchored rubrics and are not a hiring prediction or
          employer evaluation.
        </p>
      </footer>
    </article>
  );
}
