"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Layers3,
  Loader2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import type { ArenaHistoryEntry } from "./arena-storage";
import {
  CARD,
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SMALL_BUTTON,
  cx,
  difficultyBadgeClass,
  modeBadgeClass,
  percent,
} from "./ui";

interface ArenaSummaryProps {
  entry: ArenaHistoryEntry;
  onRetake: () => void;
  onNewSession: () => void;
  retaking: boolean;
  startError: string | null;
}

export default function ArenaSummary({
  entry,
  onRetake,
  onNewSession,
  retaking,
  startError,
}: ArenaSummaryProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const ringStyle = {
    background: `conic-gradient(hsl(var(--foreground)) ${entry.percent * 3.6}deg, hsl(var(--secondary)) 0deg)`,
  };

  return (
    <div className="space-y-6">
      <section className={cx(CARD, "relative min-w-0 overflow-hidden p-6 sm:p-8")}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-3">
            <p className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              Session complete
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="break-words text-3xl font-black tracking-tight text-foreground outline-none sm:text-4xl"
            >
              {entry.percent >= 80
                ? "Strong session."
                : entry.percent >= 50
                  ? "Solid progress."
                  : "Good practice — keep going."}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              You answered{" "}
              <span className="font-semibold text-foreground">
                {entry.correct} of {entry.count}
              </span>{" "}
              correctly ({entry.percent}%). Missed concepts are already queued for spaced review
              using the topic&apos;s canonical page.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={cx(
                  "rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em]",
                  modeBadgeClass(entry.mode)
                )}
              >
                {MODE_LABELS[entry.mode]} · {entry.count} questions
              </span>
              <span
                className={cx(
                  "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
                  difficultyBadgeClass(entry.finalDifficulty)
                )}
              >
                Finished at {DIFFICULTY_LABELS[entry.finalDifficulty]}
              </span>
              <span
                className={cx(
                  "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
                  difficultyBadgeClass(entry.highestDifficulty)
                )}
              >
                Peak {DIFFICULTY_LABELS[entry.highestDifficulty]}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 justify-center md:justify-end">
            <div
              className="flex h-28 w-28 items-center justify-center rounded-full p-2 sm:h-32 sm:w-32"
              style={ringStyle}
              role="img"
              aria-label={`Score ${entry.percent} percent, ${entry.correct} of ${entry.count} correct`}
            >
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-card">
                <span className="text-2xl font-black text-foreground sm:text-3xl">
                  {entry.percent}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  {entry.correct}/{entry.count} correct
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {startError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">Could not start another session</p>
            <p className="mt-0.5 break-words">{startError}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={onRetake}
          disabled={retaking}
          aria-busy={retaking}
          className={PRIMARY_BUTTON}
        >
          {retaking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Starting…
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retake this setup
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onNewSession}
          disabled={retaking}
          className={SECONDARY_BUTTON}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          New session
        </button>
        <Link href="/review" className={cx(SMALL_BUTTON, "h-11 px-4 text-sm")}>
          Open spaced review
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link href="/mastery" className={cx(SMALL_BUTTON, "h-11 px-4 text-sm")}>
          Mastery dashboard
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <section
          className={cx(CARD, "min-w-0 space-y-4 p-5 sm:p-6")}
          aria-labelledby="arena-summary-domains"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="arena-summary-domains" className="text-sm font-bold text-foreground">
                Domain breakdown
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Accuracy per domain for this session.
              </p>
            </div>
            <Layers3 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>

          {entry.domains.length === 0 ? (
            <p className="text-xs text-muted-foreground">No domain data was recorded.</p>
          ) : (
            <ul className="space-y-4">
              {entry.domains.map((domain) => {
                const pct = percent(domain.correct, domain.total);
                return (
                  <li key={domain.domain} className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="min-w-0 break-words text-sm font-medium text-foreground">
                        {domain.domainName}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {domain.correct}/{domain.total} ·{" "}
                        <span className="font-semibold text-foreground">{pct}%</span>
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-secondary"
                      role="progressbar"
                      aria-label={`${domain.domainName} accuracy`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                    >
                      <div
                        className={cx(
                          "h-full rounded-full transition-all",
                          pct >= 67
                            ? "bg-emerald-500"
                            : pct >= 34
                              ? "bg-amber-500"
                              : "bg-rose-500"
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="rounded-xl border border-border bg-secondary/20 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">Difficulty path:</span> started{" "}
              {DIFFICULTY_LABELS[entry.startDifficulty]} → finished{" "}
              {DIFFICULTY_LABELS[entry.finalDifficulty]} · peak{" "}
              {DIFFICULTY_LABELS[entry.highestDifficulty]}.
            </p>
            <p className="mt-1.5">
              {entry.mode === "mixed"
                ? "Mixed mode balanced questions across your selected domains and topics."
                : "Adaptive difficulty moves up after two correct answers in a row and eases down after a miss."}
            </p>
          </div>
        </section>

        <section
          className={cx(CARD, "min-w-0 space-y-4 p-5 sm:p-6")}
          aria-labelledby="arena-summary-missed"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="arena-summary-missed" className="text-sm font-bold text-foreground">
              Missed concepts
              {entry.missed.length > 0 && (
                <span className="ml-2 rounded-full border border-border bg-secondary/50 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  {entry.missed.length}
                </span>
              )}
            </h2>
            {entry.missed.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Queued for spaced review
              </span>
            )}
          </div>

          {entry.missed.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    Flawless run — no missed concepts.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Everything in this session was answered correctly. Try a longer session or a
                    harder starting difficulty to keep pushing.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Every miss below was added to your local spaced-repetition queue automatically so
                it resurfaces at the right time.
              </p>
              <ul className="space-y-3">
                {entry.missed.map((missed, index) => (
                  <li
                    key={`${missed.questionId}-${index}`}
                    className="min-w-0 space-y-2.5 rounded-xl border border-border bg-secondary/20 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={missed.topicPath}
                          className="inline-flex min-w-0 items-start gap-1 break-words text-sm font-semibold text-foreground underline underline-offset-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="min-w-0 break-words">{missed.topicTitle}</span>
                          <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                        <p className="text-[11px] text-muted-foreground">{missed.domainName}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Queued for spaced review
                      </span>
                    </div>

                    {missed.prompt && (
                      <p className="break-words text-sm leading-relaxed text-foreground">
                        {missed.prompt}
                      </p>
                    )}

                    <div className="grid gap-2 text-xs sm:grid-cols-2">
                      <div className="min-w-0 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-200">
                        <span className="block text-[10px] font-mono uppercase tracking-wider opacity-80">
                          Correct answer
                        </span>
                        <span className="mt-0.5 block break-words font-medium">
                          {missed.correctAnswer || "—"}
                        </span>
                      </div>
                      <div className="min-w-0 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-800 dark:text-rose-200">
                        <span className="block text-[10px] font-mono uppercase tracking-wider opacity-80">
                          Your answer
                        </span>
                        <span className="mt-0.5 block break-words font-medium">
                          {missed.selectedAnswer ?? "No answer"}
                        </span>
                      </div>
                    </div>

                    {missed.explanation && (
                      <details className="rounded-lg border border-border bg-card px-3 py-2">
                        <summary className="cursor-pointer text-xs font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          Why this is the answer
                        </summary>
                        <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">
                          {missed.explanation}
                        </p>
                      </details>
                    )}

                    <Link
                      href={missed.topicPath}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground underline underline-offset-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Review topic
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
