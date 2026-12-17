"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Loader2,
  LogOut,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import type {
  ArenaAnswerResult,
  ArenaDifficulty,
  PublicArenaQuestion,
} from "@/lib/arena";
import { queueTopicForReview } from "@/lib/mastery";
import type {
  ArenaDomainBreakdown,
  ArenaHistoryEntry,
  ArenaMissedConcept,
} from "./arena-storage";
import type { ArenaAnswerResponse, ArenaStartSession } from "./types";
import {
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PRIMARY_BUTTON,
  cx,
  difficultyDotClass,
  difficultyTextClass,
  optionLetter,
  percent,
} from "./ui";

interface ArenaSessionProps {
  session: ArenaStartSession;
  onComplete: (entry: ArenaHistoryEntry) => void;
  onExit: () => void;
}

interface AnsweredRecord {
  question: PublicArenaQuestion;
  result: ArenaAnswerResult;
  correctAnswer: string;
  selectedAnswer: string | null;
}

type ReviewNote = "added" | "existing" | "failed" | null;

const DIFFICULTY_RANK: Record<ArenaDifficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
};

export default function ArenaSession({
  session,
  onComplete,
  onExit,
}: ArenaSessionProps) {
  const [question, setQuestion] = useState<PublicArenaQuestion>(session.question);
  const [step, setStep] = useState(session.step);
  const [adaptiveDifficulty, setAdaptiveDifficulty] = useState<ArenaDifficulty>(
    session.settings.startDifficulty
  );
  const [askedIds, setAskedIds] = useState<string[]>([]);
  const [streakBefore, setStreakBefore] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnsweredRecord[]>([]);
  const [result, setResult] = useState<ArenaAnswerResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState<ReviewNote>(null);

  const submittingRef = useRef(false);
  const finalizedRef = useRef(false);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const feedbackHeadingRef = useRef<HTMLHeadingElement>(null);

  const correctCount = answers.filter((entry) => entry.result.correct).length;
  const answeredCount = answers.length;
  const displayStreak = result ? result.streak : streakBefore;
  const locked = submitting || result !== null;

  useEffect(() => {
    questionHeadingRef.current?.focus({ preventScroll: true });
  }, [question.id]);

  useEffect(() => {
    if (result) feedbackHeadingRef.current?.focus({ preventScroll: true });
  }, [result]);

  const submitAnswer = async () => {
    if (submittingRef.current || result) return;
    if (selectedIndex === null) {
      setError("Choose an answer before submitting.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    const currentQuestion = question;
    const currentSelected = selectedIndex;

    try {
      const response = await fetch("/api/arena/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          seed: session.seed,
          settings: session.settings,
          step,
          questionId: currentQuestion.id,
          selectedIndex: currentSelected,
          askedIds,
          currentDifficulty: adaptiveDifficulty,
          streak: streakBefore,
          weakTopics: session.hints.weakTopics,
          weakDomains: session.hints.weakDomains,
        }),
      });

      let payload: ArenaAnswerResponse | null = null;
      try {
        payload = (await response.json()) as ArenaAnswerResponse;
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.ok) {
        throw new Error(
          payload && !payload.ok
            ? payload.error
            : "Could not check your answer. Please try again."
        );
      }

      const outcome = payload.result;
      if (outcome.questionId !== currentQuestion.id) {
        throw new Error("The arena response did not match this question. Please try again.");
      }

      const correctAnswer = currentQuestion.options[outcome.correctIndex] ?? "";
      const selectedAnswer =
        outcome.selectedIndex !== null
          ? currentQuestion.options[outcome.selectedIndex] ?? null
          : null;

      if (!outcome.correct) {
        try {
          const queued = queueTopicForReview(outcome.topicSlug);
          setReviewNote(queued.added ? "added" : "existing");
        } catch {
          setReviewNote("failed");
        }
      } else {
        setReviewNote(null);
      }

      const record: AnsweredRecord = {
        question: currentQuestion,
        result: outcome,
        correctAnswer,
        selectedAnswer,
      };
      setAnswers((previous) => [...previous, record]);
      setResult(outcome);
      setStreakBefore(outcome.streak);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not check your answer. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const goNext = () => {
    if (!result) return;
    if (result.done || !result.nextQuestion) {
      if (finalizedRef.current) return;
      finalizedRef.current = true;

      const total = session.total;
      const correct = answers.filter((entry) => entry.result.correct).length;
      const startDifficulty = session.settings.startDifficulty;
      const finalDifficulty = result.nextDifficulty;

      let highestDifficulty = answers[0]?.question.difficulty ?? startDifficulty;
      const domainMap = new Map<string, ArenaDomainBreakdown>();
      const missed: ArenaMissedConcept[] = [];

      for (const entry of answers) {
        const currentQuestion = entry.question;
        if (DIFFICULTY_RANK[currentQuestion.difficulty] > DIFFICULTY_RANK[highestDifficulty]) {
          highestDifficulty = currentQuestion.difficulty;
        }
        const existing = domainMap.get(currentQuestion.domain) ?? {
          domain: currentQuestion.domain,
          domainName: currentQuestion.domainName,
          correct: 0,
          total: 0,
        };
        existing.total += 1;
        if (entry.result.correct) existing.correct += 1;
        domainMap.set(currentQuestion.domain, existing);

        if (!entry.result.correct) {
          missed.push({
            questionId: currentQuestion.id,
            prompt: currentQuestion.prompt,
            topicSlug: currentQuestion.topicSlug,
            topicTitle: currentQuestion.topicTitle,
            topicPath: currentQuestion.topicPath,
            domain: currentQuestion.domain,
            domainName: currentQuestion.domainName,
            correctIndex: entry.result.correctIndex,
            correctAnswer: entry.correctAnswer,
            selectedIndex: entry.result.selectedIndex,
            selectedAnswer: entry.selectedAnswer,
            explanation: entry.result.explanation,
          });
        }
      }

      const entry: ArenaHistoryEntry = {
        id: `${session.seed}:${Date.now()}`,
        completedAt: Date.now(),
        mode: session.settings.mode,
        count: total,
        correct,
        percent: percent(correct, total),
        startDifficulty,
        finalDifficulty,
        highestDifficulty,
        domains: [...domainMap.values()].sort(
          (a, b) => b.total - a.total || a.domainName.localeCompare(b.domainName)
        ),
        missed,
      };
      onComplete(entry);
      return;
    }

    const nextQuestion = result.nextQuestion;
    setAskedIds((previous) => [...previous, question.id]);
    setQuestion(nextQuestion);
    setStep((previous) => previous + 1);
    setAdaptiveDifficulty(result.nextDifficulty);
    setSelectedIndex(null);
    setResult(null);
    setReviewNote(null);
    setError(null);
  };

  const scorePercent = answeredCount > 0 ? percent(correctCount, answeredCount) : 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <h1 className="sr-only">Adaptive Problem Arena session</h1>

      <section className="min-w-0 space-y-4" aria-label="Session progress">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--csc-muted)]">
            <span className="font-semibold text-[var(--csc-ink)]">
              {MODE_LABELS[session.settings.mode]}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cx(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  difficultyDotClass(question.difficulty)
                )}
                aria-hidden="true"
              />
              <span className={cx("font-semibold", difficultyTextClass(question.difficulty))}>
                {DIFFICULTY_LABELS[question.difficulty]}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[var(--csc-ink)]">
              Question {step + 1} of {session.total}
            </span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--csc-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Streak <span className="font-semibold text-[var(--csc-ink)]">{displayStreak}</span>
            </span>
            <span className="tabular-nums">
              <span className="font-semibold text-[var(--csc-ink)]">
                {correctCount}/{answeredCount}
              </span>{" "}
              correct
            </span>
            <button
              type="button"
              onClick={onExit}
              disabled={submitting}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--csc-line)] px-3 text-[11px] font-semibold text-[var(--csc-muted)] transition-colors hover:border-[var(--csc-line-strong)] hover:text-[var(--csc-ink)] focus-ring disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Exit
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div
            className="h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
            role="progressbar"
            aria-label="Session completion"
            aria-valuemin={0}
            aria-valuemax={session.total}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${(answeredCount / session.total) * 100}%` }}
            />
          </div>
          <ol className="flex flex-wrap items-center gap-2" aria-label="Step dots">
            {Array.from({ length: session.total }, (_, index) => {
              const record = answers[index];
              const isCurrent = index === step;
              const status = record
                ? record.result.correct
                  ? "correct"
                  : "incorrect"
                : isCurrent
                  ? "current"
                  : "upcoming";
              return (
                <li
                  key={index}
                  aria-current={isCurrent ? "step" : undefined}
                  className="flex items-center"
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      "block h-2 w-2 rounded-full border transition-colors",
                      status === "correct"
                        ? "border-emerald-500 bg-emerald-500"
                        : status === "incorrect"
                          ? "border-rose-500 bg-rose-500"
                          : status === "current"
                            ? "border-[var(--csc-ink)] bg-transparent ring-2 ring-[var(--csc-line-strong)]"
                            : "border-[var(--csc-line-strong)] bg-transparent"
                    )}
                  />
                  <span className="sr-only">
                    Question {index + 1}: {status}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <article
        className="min-w-0 space-y-6 rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 text-[var(--csc-ink)] sm:p-8"
        aria-labelledby="arena-question-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[var(--csc-muted)]">
          <span className="min-w-0 break-words">
            <span className="font-semibold text-[var(--csc-ink)]">{question.topicTitle}</span>
            {" · "}
            {question.domainName}
          </span>
          {question.category && (
            <span className="max-w-full truncate text-[11px]">{question.category}</span>
          )}
        </div>

        <h2
          id="arena-question-heading"
          ref={questionHeadingRef}
          tabIndex={-1}
          className="break-words text-[1.55rem] font-bold leading-[1.15] tracking-[-0.035em] text-[var(--csc-ink)] outline-none sm:text-[2rem]"
        >
          {question.prompt}
        </h2>

        {question.context && (
          <div className="break-words rounded-2xl border-l-2 border-[var(--csc-line-strong)] bg-[var(--csc-bg)] px-4 py-3 text-sm leading-relaxed text-[var(--csc-muted)]">
            {question.context}
          </div>
        )}

        {question.code && (
          <pre className="max-w-full overflow-x-auto rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--csc-ink)]">
            <code>{question.code}</code>
          </pre>
        )}

        <fieldset className="min-w-0 space-y-2.5 sm:space-y-3" disabled={locked}>
          <legend className="sr-only">Choose one answer</legend>
          {question.options.map((option, index) => {
            const selected = selectedIndex === index;
            const isCorrectOption = result !== null && result.correctIndex === index;
            const isWrongSelected =
              result !== null && !result.correct && selected && !isCorrectOption;
            const stateClasses = result
              ? isCorrectOption
                ? "border-emerald-500/60 bg-emerald-500/10"
                : isWrongSelected
                  ? "border-rose-500/60 bg-rose-500/10"
                  : "border-[var(--csc-line)] bg-transparent"
              : selected
                ? "border-[var(--csc-ink)] bg-[var(--csc-surface-2)]"
                : "border-[var(--csc-line)] bg-transparent hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-bg)]";

            return (
              <label
                key={index}
                className={cx(
                  "flex min-w-0 items-start gap-3 rounded-2xl border px-3.5 py-3.5 transition-colors duration-200 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background sm:px-5 sm:py-4",
                  locked ? "cursor-default" : "cursor-pointer",
                  stateClasses
                )}
              >
                <input
                  type="radio"
                  name="arena-answer"
                  value={index}
                  checked={selected}
                  onChange={() => {
                    setSelectedIndex(index);
                    if (error) setError(null);
                  }}
                  disabled={locked}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cx(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold",
                    result && isCorrectOption
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : result && isWrongSelected
                        ? "border-rose-600 bg-rose-600 text-white"
                        : selected
                          ? "border-transparent bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                          : "border-[var(--csc-line-strong)] bg-transparent text-[var(--csc-muted)]"
                  )}
                >
                  {optionLetter(index)}
                </span>
                <span className="min-w-0 flex-1 break-words text-sm leading-relaxed text-[var(--csc-ink)] sm:text-[0.95rem]">
                  {option}
                </span>
                {result && isCorrectOption && (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                {result && isWrongSelected && (
                  <XCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                )}
              </label>
            );
          })}
        </fieldset>

        {result && (
          <section
            aria-live="polite"
            className={cx(
              "space-y-4 rounded-2xl border bg-[var(--csc-bg)] p-4 sm:p-5",
              result.correct ? "border-emerald-500/45" : "border-rose-500/45"
            )}
          >
            <div className="flex items-start gap-3">
              {result.correct ? (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 space-y-1">
                <h3
                  ref={feedbackHeadingRef}
                  tabIndex={-1}
                  className={cx(
                    "text-lg font-bold outline-none",
                    result.correct
                      ? "text-emerald-800 dark:text-emerald-200"
                      : "text-rose-800 dark:text-rose-200"
                  )}
                >
                  {result.correct ? "Correct!" : "Not quite"}
                </h3>
                {!result.correct && (
                  <p className="break-words text-sm leading-relaxed text-[var(--csc-ink)]">
                    Correct answer:{" "}
                    <span className="font-semibold">
                      {optionLetter(result.correctIndex)}.{" "}
                      {question.options[result.correctIndex]}
                    </span>
                  </p>
                )}
                {result.correct && (
                  <p className="break-words text-sm text-[var(--csc-muted)]">
                    You picked {optionLetter(result.correctIndex)}.{" "}
                    {question.options[result.correctIndex]}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[var(--csc-line)] pt-4">
              <p className="text-[11px] font-semibold text-[var(--csc-muted)]">Explanation</p>
              <p className="mt-1.5 break-words text-sm leading-relaxed text-[var(--csc-ink)]">
                {result.explanation}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <Link
                href={result.topicPath}
                className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-ink)] focus-ring"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">Open {result.topicTitle} lab</span>
              </Link>
              <span className="text-[var(--csc-muted)]">{result.domainName}</span>
              {result.nextDifficulty !== adaptiveDifficulty && (
                <span className="inline-flex min-w-0 flex-wrap items-center gap-1 text-[var(--csc-muted)]">
                  {DIFFICULTY_RANK[result.nextDifficulty] >
                  DIFFICULTY_RANK[adaptiveDifficulty] ? (
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  Adaptive difficulty:{" "}
                  <span className="font-semibold text-[var(--csc-ink)]">
                    {DIFFICULTY_LABELS[adaptiveDifficulty]} →{" "}
                    {DIFFICULTY_LABELS[result.nextDifficulty]}
                  </span>
                </span>
              )}
            </div>

            {!result.correct && (
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
                <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {reviewNote === "existing"
                    ? `${result.topicTitle} was already in your spaced-review queue — it stays queued.`
                    : reviewNote === "failed"
                      ? `${result.topicTitle} could not be saved to local review storage, but you can revisit it from the link above.`
                      : `${result.topicTitle} was queued for spaced review.`}
                </span>
              </p>
            )}
          </section>
        )}

        {error && !result && (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
          >
            <div className="flex min-w-0 items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="min-w-0 break-words font-medium">{error}</p>
            </div>
            <button
              type="button"
              onClick={submitAnswer}
              disabled={submitting || selectedIndex === null}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-rose-500/40 bg-transparent px-3 text-[11px] font-semibold text-[var(--csc-ink)] hover:bg-rose-500/10 focus-ring disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        <div className="flex flex-col gap-4 border-t border-[var(--csc-line)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          {result ? (
            <>
              <button
                type="button"
                onClick={goNext}
                className={cx(PRIMARY_BUTTON, "w-full sm:w-auto")}
              >
                {result.done ? "View session summary" : "Next question"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-xs leading-relaxed text-[var(--csc-muted)] sm:text-right">
                {result.done
                  ? "One more step to your results."
                  : "The next question is already prepared on the server."}
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={submitAnswer}
                disabled={selectedIndex === null || submitting}
                aria-busy={submitting}
                className={cx(PRIMARY_BUTTON, "w-full sm:w-auto")}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Checking…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {error ? "Retry answer" : "Submit answer"}
                  </>
                )}
              </button>
              <p className="text-xs leading-relaxed text-[var(--csc-muted)] sm:text-right">
                {selectedIndex === null
                  ? "Choose an option above, then submit."
                  : `Selected ${optionLetter(selectedIndex)} · answered ${answeredCount} of ${session.total} at ${scorePercent}%`}
              </p>
            </>
          )}
        </div>
      </article>
    </div>
  );
}
