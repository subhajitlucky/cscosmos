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
  CARD,
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PRIMARY_BUTTON,
  cx,
  difficultyBadgeClass,
  modeBadgeClass,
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
    <div className="space-y-5">
      <h1 className="sr-only">Adaptive Problem Arena session</h1>
      <section className={cx(CARD, "min-w-0 space-y-4 p-4 sm:p-5")} aria-label="Session progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              className={cx(
                "rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em]",
                modeBadgeClass(session.settings.mode)
              )}
            >
              {MODE_LABELS[session.settings.mode]}
            </span>
            <span
              className={cx(
                "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
                difficultyBadgeClass(question.difficulty)
              )}
            >
              {DIFFICULTY_LABELS[question.difficulty]}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              Question {step + 1} of {session.total}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Streak {displayStreak}
            </span>
            <span className="text-xs font-semibold text-foreground">
              {correctCount}/{answeredCount} correct
            </span>
            <button
              type="button"
              onClick={onExit}
              disabled={submitting}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Exit
            </button>
          </div>
        </div>

        <div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-label="Session completion"
            aria-valuemin={0}
            aria-valuemax={session.total}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full rounded-full bg-foreground transition-all duration-300"
              style={{ width: `${(answeredCount / session.total) * 100}%` }}
            />
          </div>
          <ol className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Step dots">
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
                      "block h-2.5 w-2.5 rounded-full border transition-colors",
                      status === "correct"
                        ? "border-emerald-500 bg-emerald-500"
                        : status === "incorrect"
                          ? "border-rose-500 bg-rose-500"
                          : status === "current"
                            ? "border-foreground bg-background ring-2 ring-foreground/20"
                            : "border-border bg-secondary"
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
        className={cx(CARD, "min-w-0 space-y-5 p-5 sm:p-6")}
        aria-labelledby="arena-question-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="min-w-0 break-words">
            <span className="font-semibold text-foreground">{question.topicTitle}</span>
            {" · "}
            {question.domainName}
          </span>
          {question.category && (
            <span className="max-w-full truncate rounded-full border border-border bg-secondary/30 px-2.5 py-0.5 text-[10px]">
              {question.category}
            </span>
          )}
        </div>

        <h2
          id="arena-question-heading"
          ref={questionHeadingRef}
          tabIndex={-1}
          className="break-words text-xl font-bold leading-snug tracking-tight text-foreground outline-none sm:text-2xl"
        >
          {question.prompt}
        </h2>

        {question.context && (
          <div className="break-words rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            {question.context}
          </div>
        )}

        {question.code && (
          <pre className="max-w-full overflow-x-auto rounded-xl border border-border bg-secondary/50 p-3 font-mono text-xs leading-relaxed text-foreground">
            <code>{question.code}</code>
          </pre>
        )}

        <fieldset className="min-w-0 space-y-2.5" disabled={locked}>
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
                  : "border-border bg-card opacity-70"
              : selected
                ? "border-foreground bg-secondary/60"
                : "border-border bg-card hover:bg-secondary/30";

            return (
              <label
                key={index}
                className={cx(
                  "flex min-w-0 items-start gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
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
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-secondary/40 text-muted-foreground"
                  )}
                >
                  {optionLetter(index)}
                </span>
                <span className="min-w-0 flex-1 break-words text-sm leading-relaxed text-foreground">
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
              "space-y-4 rounded-2xl border p-4 sm:p-5",
              result.correct
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-rose-500/40 bg-rose-500/10"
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
                    "text-base font-bold outline-none",
                    result.correct
                      ? "text-emerald-800 dark:text-emerald-200"
                      : "text-rose-800 dark:text-rose-200"
                  )}
                >
                  {result.correct ? "Correct!" : "Not quite"}
                </h3>
                {!result.correct && (
                  <p className="break-words text-sm leading-relaxed text-foreground">
                    Correct answer:{" "}
                    <span className="font-semibold">
                      {optionLetter(result.correctIndex)}.{" "}
                      {question.options[result.correctIndex]}
                    </span>
                  </p>
                )}
                {result.correct && (
                  <p className="break-words text-sm text-muted-foreground">
                    You picked {optionLetter(result.correctIndex)}.{" "}
                    {question.options[result.correctIndex]}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-card/70 p-3.5">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Explanation
              </p>
              <p className="mt-1.5 break-words text-sm leading-relaxed text-foreground">
                {result.explanation}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <Link
                href={result.topicPath}
                className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-foreground underline underline-offset-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">Open {result.topicTitle} lab</span>
              </Link>
              <span className="text-muted-foreground">{result.domainName}</span>
              {result.nextDifficulty !== adaptiveDifficulty && (
                <span className="inline-flex min-w-0 flex-wrap items-center gap-1 text-muted-foreground">
                  {DIFFICULTY_RANK[result.nextDifficulty] >
                  DIFFICULTY_RANK[adaptiveDifficulty] ? (
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  Adaptive difficulty:{" "}
                  <span className="font-semibold text-foreground">
                    {DIFFICULTY_LABELS[adaptiveDifficulty]} →{" "}
                    {DIFFICULTY_LABELS[result.nextDifficulty]}
                  </span>
                </span>
              )}
            </div>

            {!result.correct && (
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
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
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
          >
            <div className="flex min-w-0 items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="min-w-0 break-words font-medium">{error}</p>
            </div>
            <button
              type="button"
              onClick={submitAnswer}
              disabled={submitting || selectedIndex === null}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-card px-2.5 text-[11px] font-semibold text-foreground hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          {result ? (
            <>
              <button type="button" onClick={goNext} className={PRIMARY_BUTTON}>
                {result.done ? "View session summary" : "Next question"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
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
                className={PRIMARY_BUTTON}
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
              <p className="text-[11px] leading-relaxed text-muted-foreground">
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
