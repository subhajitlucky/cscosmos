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
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  cx,
  difficultyTextClass,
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
    background: `conic-gradient(var(--csc-ink) ${entry.percent * 3.6}deg, var(--csc-surface-2) 0deg)`,
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="min-w-0 border-b border-[var(--csc-line)] pb-8 sm:pb-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 space-y-4">
            <p className="csc-kicker">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              Session complete
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="display max-w-3xl break-words text-[clamp(2.4rem,5.5vw,4.5rem)] font-extrabold leading-[0.95] text-[var(--csc-ink)] outline-none"
            >
              {entry.percent >= 80
                ? "Strong session."
                : entry.percent >= 50
                  ? "Solid progress."
                  : "Good practice — keep going."}
            </h1>
            <p className="csc-lede">
              You answered{" "}
              <span className="font-semibold text-[var(--csc-ink)]">
                {entry.correct} of {entry.count}
              </span>{" "}
              correctly ({entry.percent}%). Missed concepts are queued for spaced review.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--csc-muted)]">
              <span className="font-semibold text-[var(--csc-ink)]">{MODE_LABELS[entry.mode]}</span>
              <span>{entry.count} questions</span>
              <span aria-hidden="true">·</span>
              <span>
                Finished at{" "}
                <span className={cx("font-semibold", difficultyTextClass(entry.finalDifficulty))}>
                  {DIFFICULTY_LABELS[entry.finalDifficulty]}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Peak{" "}
                <span
                  className={cx("font-semibold", difficultyTextClass(entry.highestDifficulty))}
                >
                  {DIFFICULTY_LABELS[entry.highestDifficulty]}
                </span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 justify-start md:justify-end">
            <div
              className="flex h-32 w-32 items-center justify-center rounded-full p-2 sm:h-40 sm:w-40"
              style={ringStyle}
              role="img"
              aria-label={`Score ${entry.percent} percent, ${entry.correct} of ${entry.count} correct`}
            >
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[var(--csc-bg)]">
                <span className="display text-4xl font-extrabold leading-none text-[var(--csc-ink)] tabular-nums sm:text-5xl">
                  {entry.percent}%
                </span>
                <span className="mt-1.5 text-[11px] font-medium text-[var(--csc-muted)]">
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
          className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">Could not start another session</p>
            <p className="mt-0.5 break-words">{startError}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
        <button
          type="button"
          onClick={onRetake}
          disabled={retaking}
          aria-busy={retaking}
          className={cx(PRIMARY_BUTTON, "w-full sm:w-auto")}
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
          className={cx(SECONDARY_BUTTON, "w-full sm:w-auto")}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          New session
        </button>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 sm:ml-1">
          <Link
            href="/review"
            className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-ink)] focus-ring"
          >
            Open spaced review
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/mastery"
            className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-ink)] focus-ring"
          >
            Mastery dashboard
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-8">
        <section
          className="min-w-0 space-y-5 rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 text-[var(--csc-ink)] sm:p-7"
          aria-labelledby="arena-summary-domains"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="arena-summary-domains" className="display text-xl font-bold leading-none">
                Domain breakdown
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--csc-muted)]">
                Accuracy per domain.
              </p>
            </div>
            <Layers3 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--csc-muted)]" aria-hidden="true" />
          </div>

          {entry.domains.length === 0 ? (
            <p className="text-xs text-[var(--csc-muted)]">No domain data was recorded.</p>
          ) : (
            <ul className="space-y-4">
              {entry.domains.map((domain) => {
                const pct = percent(domain.correct, domain.total);
                return (
                  <li key={domain.domain} className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="min-w-0 break-words text-sm font-medium text-[var(--csc-ink)]">
                        {domain.domainName}
                      </span>
                      <span className="shrink-0 text-xs text-[var(--csc-muted)] tabular-nums">
                        {domain.correct}/{domain.total} ·{" "}
                        <span className="font-semibold text-[var(--csc-ink)]">{pct}%</span>
                      </span>
                    </div>
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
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

          <div className="space-y-1.5 border-t border-[var(--csc-line)] pt-4 text-xs leading-relaxed text-[var(--csc-muted)]">
            <p>
              <span className="font-semibold text-[var(--csc-ink)]">Difficulty path:</span> started{" "}
              {DIFFICULTY_LABELS[entry.startDifficulty]} → finished{" "}
              {DIFFICULTY_LABELS[entry.finalDifficulty]} · peak{" "}
              {DIFFICULTY_LABELS[entry.highestDifficulty]}.
            </p>
            <p>
              {entry.mode === "mixed"
                ? "Mixed mode balanced questions across your selected scope."
                : "Adaptive difficulty rises after two correct answers and eases after a miss."}
            </p>
          </div>
        </section>

        <section
          className="min-w-0 space-y-5 rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 text-[var(--csc-ink)] sm:p-7"
          aria-labelledby="arena-summary-missed"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="arena-summary-missed"
              className="display flex items-baseline gap-2 text-xl font-bold leading-none"
            >
              Missed concepts
              {entry.missed.length > 0 && (
                <span className="text-sm font-semibold text-[var(--csc-muted)] tabular-nums">
                  {entry.missed.length}
                </span>
              )}
            </h2>
            {entry.missed.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--csc-muted)]">
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Queued for spaced review
              </span>
            )}
          </div>

          {entry.missed.length === 0 ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    Flawless run — no missed concepts.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--csc-muted)]">
                    Every answer was correct. Try a longer or harder session to keep pushing.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-[var(--csc-muted)]">
                Every miss is in your local spaced-repetition queue so it resurfaces at the right
                time.
              </p>
              <ul className="divide-y divide-[var(--csc-line)]">
                {entry.missed.map((missed, index) => (
                  <li
                    key={`${missed.questionId}-${index}`}
                    className="min-w-0 space-y-3 py-5 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={missed.topicPath}
                          className="inline-flex min-w-0 items-start gap-1 break-words text-sm font-semibold text-[var(--csc-ink)] underline underline-offset-4 hover:opacity-80 focus-ring"
                        >
                          <span className="min-w-0 break-words">{missed.topicTitle}</span>
                          <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                        <p className="text-[11px] text-[var(--csc-muted)]">{missed.domainName}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--csc-muted)]">
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Queued for spaced review
                      </span>
                    </div>

                    {missed.prompt && (
                      <p className="break-words text-sm leading-relaxed text-[var(--csc-ink)]">
                        {missed.prompt}
                      </p>
                    )}

                    <div className="grid gap-2 text-xs sm:grid-cols-2">
                      <div className="min-w-0 rounded-xl bg-emerald-500/10 px-3.5 py-2.5 text-emerald-800 dark:text-emerald-200">
                        <span className="block text-[11px] font-semibold">
                          Correct answer
                        </span>
                        <span className="mt-0.5 block break-words font-medium">
                          {missed.correctAnswer || "—"}
                        </span>
                      </div>
                      <div className="min-w-0 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-rose-800 dark:text-rose-200">
                        <span className="block text-[11px] font-semibold">
                          Your answer
                        </span>
                        <span className="mt-0.5 block break-words font-medium">
                          {missed.selectedAnswer ?? "No answer"}
                        </span>
                      </div>
                    </div>

                    {missed.explanation && (
                      <details className="rounded-xl border border-[var(--csc-line)] px-3.5 py-2.5">
                        <summary className="cursor-pointer text-xs font-semibold text-[var(--csc-ink)] outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          Why this is the answer
                        </summary>
                        <p className="mt-2 break-words text-xs leading-relaxed text-[var(--csc-muted)]">
                          {missed.explanation}
                        </p>
                      </details>
                    )}

                    <Link
                      href={missed.topicPath}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--csc-ink)] underline underline-offset-4 hover:opacity-80 focus-ring"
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
