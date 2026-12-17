"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  LockKeyhole,
  Play,
  RefreshCw,
  ShieldCheck,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import type {
  AssessmentReviewItem,
  PublicAssessmentQuestion,
  PublicAssessmentSession,
  PublicAssessmentTrack,
} from "@/lib/assessments";

type Phase =
  | "intro"
  | "loading"
  | "active"
  | "submitting"
  | "submitError"
  | "result"
  | "loadError";

interface SubmissionResult {
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  passPercent: number;
  review: AssessmentReviewItem[];
  certificateIssued: boolean;
  certificateId: string | null;
  needsSignIn: boolean;
}

const PRIMARY_BUTTON =
  "csc-btn csc-btn-primary disabled:pointer-events-none disabled:opacity-50";
const SECONDARY_BUTTON =
  "csc-btn csc-btn-ghost disabled:pointer-events-none disabled:opacity-50";

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

function QuestionBody({ question }: { question: PublicAssessmentQuestion }) {
  if (!question.context && !question.code) return null;
  return (
    <div className="space-y-4">
      {question.context && (
        <div className="border-l-2 border-[var(--csc-line-strong)] pl-4 text-sm leading-relaxed text-[var(--csc-muted)]">
          <span className="font-semibold text-[var(--csc-ink)]">Context: </span>
          {question.context}
        </div>
      )}
      {question.code && (
        <pre className="max-w-full overflow-x-auto rounded-xl border border-[var(--csc-line)] bg-[var(--csc-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--csc-ink)]">
          <code>{question.code}</code>
        </pre>
      )}
    </div>
  );
}

export default function AssessmentRunner({ track }: { track: PublicAssessmentTrack }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [session, setSession] = useState<PublicAssessmentSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(track.timeLimitSeconds);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const submittingRef = useRef(false);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  const questions = useMemo(() => session?.questions ?? [], [session]);
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((question) => {
    const value = answers[question.id];
    return typeof value === "number";
  }).length;
  const unansweredCount = questions.length - answeredCount;

  const startAssessment = useCallback(async () => {
    setPhase("loading");
    setError(null);
    setShowConfirm(false);
    setResult(null);
    setTimedOut(false);
    submittingRef.current = false;

    try {
      const response = await fetch(`/api/assessments/${track.slug}`, { cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok || !payload.assessment) {
        throw new Error(payload?.error || "Could not load this assessment. Please try again.");
      }
      const loaded = payload.assessment as PublicAssessmentSession;
      setSession(loaded);
      setAnswers(Object.fromEntries(loaded.questions.map((question) => [question.id, null])));
      setCurrentIndex(0);
      setRemaining(track.timeLimitSeconds);
      setDeadline(Date.now() + track.timeLimitSeconds * 1000);
      setPhase("active");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not load this assessment. Please try again."
      );
      setPhase("loadError");
    }
  }, [track.slug, track.timeLimitSeconds]);

  const submitAssessment = useCallback(
    async (auto: boolean) => {
      if (!session || submittingRef.current) return;
      submittingRef.current = true;
      setShowConfirm(false);
      setError(null);
      setTimedOut(auto);
      setPhase("submitting");

      const payloadAnswers = session.questions.map((question) => ({
        questionId: question.id,
        selectedIndex: answers[question.id] ?? null,
      }));

      try {
        const response = await fetch(`/api/assessments/${track.slug}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ seed: session.seed, answers: payloadAnswers }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.ok) {
          throw new Error(
            payload?.error || "We could not score your submission. Please try again."
          );
        }

        const parsedPassPercent = Number(payload.passPercent);
        setResult({
          score: Number(payload.score) || 0,
          total: Number(payload.total) || session.questions.length,
          percent: Number(payload.percent) || 0,
          passed: Boolean(payload.passed),
          passPercent: Number.isFinite(parsedPassPercent)
            ? parsedPassPercent
            : track.passPercent,
          review: Array.isArray(payload.review)
            ? (payload.review as AssessmentReviewItem[])
            : [],
          certificateIssued: Boolean(payload.certificateIssued),
          certificateId:
            typeof payload.certificateId === "string" ? payload.certificateId : null,
          needsSignIn: Boolean(payload.needsSignIn),
        });
        setDeadline(null);
        setPhase("result");
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "We could not score your submission. Please try again."
        );
        setPhase("submitError");
      } finally {
        submittingRef.current = false;
      }
    },
    [answers, session, track.passPercent, track.slug]
  );

  // Tick the countdown while the assessment is active.
  useEffect(() => {
    if (phase !== "active" || deadline === null) return;

    const tick = () => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(next);
    };
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [phase, deadline]);

  // Auto-submit exactly once when the countdown reaches zero.
  useEffect(() => {
    if (phase !== "active" || deadline === null) return;
    if (remaining <= 0 && Date.now() >= deadline) {
      void submitAssessment(true);
    }
  }, [phase, deadline, remaining, submitAssessment]);

  useEffect(() => {
    if (phase === "result") {
      window.scrollTo(0, 0);
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    if (!showConfirm) return;
    cancelButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowConfirm(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showConfirm]);

  const selectOption = (questionId: string, optionIndex: number) => {
    setAnswers((previous) => ({ ...previous, [questionId]: optionIndex }));
  };

  const goToQuestion = (index: number) => {
    if (index < 0 || index >= questions.length) return;
    setCurrentIndex(index);
  };

  if (phase === "intro" || phase === "loading" || phase === "loadError") {
    return (
      <section className="border-t border-[var(--csc-line)] pt-8">
        <p className="csc-kicker">Timed assessment</p>
        <h2 className="csc-display mt-4 text-[clamp(2rem,3.6vw,2.8rem)]">
          Assessment overview
        </h2>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-[var(--csc-line)] py-6 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[var(--csc-line)]">
          <div className="min-w-0 sm:px-6 sm:pl-0">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">Questions</dt>
            <dd className="mt-2 font-display text-3xl font-bold leading-none tabular-nums tracking-[-0.04em] text-[var(--csc-ink)]">
              {track.questionCount}
            </dd>
          </div>
          <div className="min-w-0 sm:px-6">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">Time limit</dt>
            <dd className="mt-2 font-display text-3xl font-bold leading-none tabular-nums tracking-[-0.04em] text-[var(--csc-ink)]">
              {formatTime(track.timeLimitSeconds)}
            </dd>
          </div>
          <div className="min-w-0 sm:px-6">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">Pass mark</dt>
            <dd className="mt-2 font-display text-3xl font-bold leading-none tabular-nums tracking-[-0.04em] text-[var(--csc-ink)]">
              {track.passPercent}%
            </dd>
          </div>
          <div className="min-w-0 sm:px-6 sm:pr-0">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">Format</dt>
            <dd className="mt-3 font-display text-lg font-bold leading-tight tracking-[-0.03em] text-[var(--csc-ink)]">
              Multiple choice
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-4">
          <p className="shrink-0 text-xs font-semibold text-[var(--csc-muted)]">Covers</p>
          <p className="text-sm leading-relaxed text-[var(--csc-ink)]">
            {track.topics.join(" · ")}
          </p>
        </div>

        <div className="mt-8">
          <h3 className="font-display text-lg font-bold tracking-[-0.025em] text-[var(--csc-ink)]">
            Before you start
          </h3>
          <ul className="mt-3 grid gap-x-8 gap-y-2.5 text-sm leading-relaxed text-[var(--csc-muted)] sm:grid-cols-2">
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-primary"
              />
              <span className="min-w-0">
                The timer starts on Start and submits automatically at 00:00.
              </span>
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-primary"
              />
              <span className="min-w-0">
                Questions and options are shuffled; each has one best answer. Move
                freely and change answers until you submit.
              </span>
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-primary"
              />
              <span className="min-w-0">
                Correct answers and explanations unlock after submission.
              </span>
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-primary"
              />
              <span className="min-w-0">
                Sign in before submitting to save a passing score as a verified
                certificate.
              </span>
            </li>
          </ul>
        </div>

        {phase === "loadError" && error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void startAssessment()}
            disabled={phase === "loading"}
            className={PRIMARY_BUTTON}
          >
            {phase === "loading" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Preparing assessment…
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                {phase === "loadError" ? "Try again" : "Start assessment"}
              </>
            )}
          </button>
          <Link href="/assessments" className={SECONDARY_BUTTON}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All assessments
          </Link>
        </div>
      </section>
    );
  }

  if (phase === "submitting") {
    return (
      <section
        aria-live="polite"
        className="flex min-h-[340px] flex-col items-center justify-center gap-4 border-y border-[var(--csc-line)] px-4 py-16 text-center"
      >
        <span
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
          aria-hidden="true"
        >
          <Loader2 className="h-5 w-5 animate-spin" />
        </span>
        <h2 className="csc-display text-[clamp(2rem,4vw,3rem)]">
          Scoring your answers…
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-[var(--csc-muted)]">
          Checking your responses against the answer key. Your review and
          explanations will appear in a moment.
        </p>
      </section>
    );
  }

  if (phase === "submitError") {
    return (
      <section
        role="alert"
        className="border-y border-rose-500/30 bg-rose-500/[0.04] px-5 py-8 sm:px-8"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-1 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="csc-display text-[clamp(1.9rem,3.6vw,2.6rem)]">
              Submission did not go through
            </h2>
            <p className="mt-2 max-w-2xl break-words text-sm leading-relaxed text-[var(--csc-muted)]">
              {error || "We could not score your submission. Please try again."} Your
              answers are still saved here, so nothing is lost.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3 sm:pl-8">
          <button
            type="button"
            onClick={() => void submitAssessment(timedOut)}
            className={PRIMARY_BUTTON}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry submission
          </button>
          <Link href="/assessments" className={SECONDARY_BUTTON}>
            Back to assessments
          </Link>
        </div>
      </section>
    );
  }

  if (phase === "result" && result) {
    const reviewByQuestionId = new Map(result.review.map((item) => [item.questionId, item]));
    const passed = result.passed;

    return (
      <div className="space-y-10">
        <section
          aria-labelledby="result-heading"
          className="border-y border-[var(--csc-line)] py-8 sm:py-10"
        >
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p
                className={cx(
                  "inline-flex items-center gap-2 text-xs font-semibold",
                  passed ? "text-primary" : "text-amber-700 dark:text-amber-300"
                )}
              >
                {passed ? (
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Target className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {passed ? "Assessment passed" : "Assessment complete"}
              </p>
              <h2
                id="result-heading"
                ref={resultHeadingRef}
                tabIndex={-1}
                className="csc-display mt-4 text-[clamp(2.25rem,5vw,4rem)] focus:outline-none"
              >
                {passed ? "You passed." : "Not quite at the pass mark yet."}
              </h2>
              <p className="mt-4 text-sm text-[var(--csc-muted)]">
                {track.title} · Pass mark {result.passPercent}%
              </p>
              {timedOut && (
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Time ran out — your answers were submitted automatically.
                </p>
              )}
            </div>

            <dl className="grid shrink-0 grid-cols-2 gap-6 sm:gap-8 lg:border-l lg:border-[var(--csc-line)] lg:pl-10">
              <div>
                <dt className="text-xs font-medium text-[var(--csc-muted)]">Score</dt>
                <dd
                  className={cx(
                    "mt-2 font-display text-[clamp(2.5rem,9vw,3.75rem)] font-bold leading-none tabular-nums tracking-[-0.05em]",
                    passed ? "text-primary" : "text-[var(--csc-ink)]"
                  )}
                >
                  {result.percent}%
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--csc-muted)]">Correct</dt>
                <dd className="mt-2 font-display text-[clamp(2.5rem,9vw,3.75rem)] font-bold leading-none tabular-nums tracking-[-0.05em] text-[var(--csc-ink)]">
                  {result.score}
                  <span className="text-[0.55em] text-[var(--csc-muted)]">
                    /{result.total}
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)]">
            {passed
              ? `You cleared the ${result.passPercent}% pass mark. Review each question below to lock in what you got right.`
              : `You answered ${result.score} of ${result.total} correctly. Read the explanations below, then retake the assessment when you're ready.`}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void startAssessment()}
              className={passed ? SECONDARY_BUTTON : PRIMARY_BUTTON}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retake assessment
            </button>
            <Link href="/assessments" className={SECONDARY_BUTTON}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All assessments
            </Link>
          </div>
        </section>

        {passed && result.certificateIssued && result.certificateId && (
          <section className="flex flex-col gap-5 border-l-2 border-[var(--csc-accent)] pl-5 sm:flex-row sm:items-center sm:justify-between sm:pl-6">
            <div className="flex items-start gap-3">
              <BadgeCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold tracking-[-0.025em] text-[var(--csc-ink)]">
                  Verified credential issued
                </h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)]">
                  Saved to your account. Share the public verification link — it shows
                  the track, pass result, and score without exposing your email.
                </p>
              </div>
            </div>
            <Link
              href={`/verify/certificate/${result.certificateId}`}
              className={cx(PRIMARY_BUTTON, "shrink-0 self-start sm:self-center")}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              View verified credential
            </Link>
          </section>
        )}

        {passed && !result.certificateIssued && result.needsSignIn && (
          <section className="flex flex-col gap-5 border-l-2 border-[var(--csc-line-strong)] pl-5 sm:flex-row sm:items-center sm:justify-between sm:pl-6">
            <div className="flex items-start gap-3">
              <LockKeyhole
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--csc-muted)]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold tracking-[-0.025em] text-[var(--csc-ink)]">
                  Sign in to save a shareable certificate
                </h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)]">
                  Your score and full review are shown above with no account needed. A
                  publicly verifiable certificate is issued only when you are signed in
                  at submission — sign in and retake this assessment to earn yours.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className={cx(PRIMARY_BUTTON, "shrink-0 self-start sm:self-center")}
            >
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        )}

        {passed && !result.certificateIssued && !result.needsSignIn && (
          <section className="flex items-start gap-3 border-l-2 border-amber-500/60 pl-5 sm:pl-6">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold tracking-[-0.025em] text-[var(--csc-ink)]">
                Passed — certificate not saved yet
              </h3>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)]">
                Your score is verified and shown above, but the certificate record could
                not be saved right now. Please try again in a moment or retake the
                assessment while signed in.
              </p>
            </div>
          </section>
        )}

        <section aria-labelledby="review-heading" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h2
              id="review-heading"
              className="csc-display text-[clamp(2rem,3.8vw,3rem)]"
            >
              Answer review
            </h2>
            <p className="text-xs text-[var(--csc-muted)]">
              Correct answers and explanations are shown only after submission.
            </p>
          </div>

          <ol className="divide-y divide-[var(--csc-line)] border-b border-[var(--csc-line)]">
            {questions.map((question, questionIndex) => {
              const review = reviewByQuestionId.get(question.id);
              if (!review) return null;

              const notAnswered = review.selectedIndex === null;
              const statusLabel = notAnswered
                ? "Not answered"
                : review.correct
                  ? "Correct"
                  : "Incorrect";

              return (
                <li key={question.id} className="min-w-0 py-7 sm:py-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] text-[var(--csc-muted)]">
                      Question {questionIndex + 1}
                    </p>
                    <span
                      className={cx(
                        "inline-flex items-center gap-1.5 text-xs font-semibold",
                        notAnswered
                          ? "text-[var(--csc-muted)]"
                          : review.correct
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {review.correct ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {statusLabel}
                    </span>
                  </div>

                  <h3 className="mt-3 break-words text-base font-semibold leading-relaxed tracking-[-0.015em] text-[var(--csc-ink)] sm:text-lg">
                    {question.prompt}
                  </h3>
                  {(question.context || question.code) && (
                    <div className="mt-3">
                      <QuestionBody question={question} />
                    </div>
                  )}

                  <ul className="mt-5 space-y-2">
                    {question.options.map((option, optionIndex) => {
                      const isCorrect = optionIndex === review.correctIndex;
                      const isSelected = optionIndex === review.selectedIndex;
                      let answerNote: string | null = null;
                      if (isSelected && isCorrect) answerNote = "Your answer · Correct";
                      else if (isSelected) answerNote = "Your answer";
                      else if (isCorrect) answerNote = "Correct answer";

                      return (
                        <li
                          key={optionIndex}
                          className={cx(
                            "flex min-w-0 flex-col gap-1.5 rounded-xl border px-3.5 py-3 text-sm",
                            isCorrect
                              ? "border-emerald-500/40 bg-emerald-500/[0.07]"
                              : isSelected
                                ? "border-rose-500/40 bg-rose-500/[0.07]"
                                : "border-[var(--csc-line)] bg-transparent"
                          )}
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span
                              aria-hidden="true"
                              className={cx(
                                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                                isCorrect
                                  ? "border-emerald-600/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                                  : isSelected
                                    ? "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                    : "border-[var(--csc-line-strong)] text-[var(--csc-muted)]"
                              )}
                            >
                              {optionLetter(optionIndex)}
                            </span>
                            <span className="min-w-0 flex-1 break-words leading-relaxed text-[var(--csc-ink)]">
                              {option}
                            </span>
                          </div>
                          {answerNote && (
                            <p
                              className={cx(
                                "pl-8 text-[10px] font-semibold uppercase tracking-[0.1em]",
                                isCorrect
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-rose-700 dark:text-rose-300"
                              )}
                            >
                              {answerNote}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 border-l-2 border-[var(--csc-accent)] pl-4 text-sm leading-relaxed text-[var(--csc-muted)]">
                    <span className="font-semibold text-[var(--csc-ink)]">
                      Explanation:{" "}
                    </span>
                    {review.explanation}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  // Active assessment.
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--csc-muted)]">{track.title}</p>
          <p aria-live="polite" className="mt-1.5 text-sm text-[var(--csc-muted)]">
            Question {currentIndex + 1} of {questions.length} · {answeredCount} answered
          </p>
        </div>
        <div
          role="timer"
          aria-label={`Time remaining ${formatTime(remaining)}`}
          className="flex shrink-0 items-center gap-3"
        >
          <span
            aria-hidden="true"
            className={cx(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              remaining <= 60
                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                : "bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
            )}
          >
            <Clock className="h-4 w-4" />
          </span>
          <span className="flex flex-col items-end leading-none">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
              Time left
            </span>
            <span
              className={cx(
                "mt-1.5 font-mono text-2xl font-semibold tabular-nums sm:text-3xl",
                remaining <= 60
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-[var(--csc-ink)]"
              )}
            >
              {formatTime(remaining)}
            </span>
          </span>
        </div>
      </div>

      <div
        className="h-1 w-full overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
        role="progressbar"
        aria-label="Question progress"
        aria-valuemin={1}
        aria-valuemax={questions.length}
        aria-valuenow={currentIndex + 1}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-200"
          style={{ width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%` }}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-start">
        <section
          aria-labelledby="active-question-heading"
          className="min-w-0 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 sm:p-7 md:p-8"
        >
          {currentQuestion && (
            <>
              <p className="font-mono text-[11px] text-[var(--csc-muted)]">
                Question {String(currentIndex + 1).padStart(2, "0")}
              </p>
              <fieldset className="mt-3 min-w-0">
                <legend
                  id="active-question-heading"
                  className="break-words text-xl font-semibold leading-[1.3] tracking-[-0.025em] text-[var(--csc-ink)] sm:text-2xl"
                >
                  {currentQuestion.prompt}
                </legend>

                {(currentQuestion.context || currentQuestion.code) && (
                  <div className="mt-5">
                    <QuestionBody question={currentQuestion} />
                  </div>
                )}

                <div className="mt-6 space-y-2.5">
                  {currentQuestion.options.map((option, optionIndex) => {
                    const selected = answers[currentQuestion.id] === optionIndex;
                    const inputId = `option-${currentQuestion.id}-${optionIndex}`.replace(
                      /[^a-zA-Z0-9_-]/g,
                      "-"
                    );
                    return (
                      <label
                        key={optionIndex}
                        htmlFor={inputId}
                        className={cx(
                          "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                          selected
                            ? "border-[var(--csc-ink)] bg-[color-mix(in_srgb,var(--csc-accent)_14%,var(--csc-surface))]"
                            : "border-[var(--csc-line)] bg-transparent hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-surface-2)]"
                        )}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value={optionIndex}
                          checked={selected}
                          onChange={() => selectOption(currentQuestion.id, optionIndex)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cx(
                            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors",
                            selected
                              ? "border-transparent bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                              : "border-[var(--csc-line-strong)] text-[var(--csc-muted)]"
                          )}
                        >
                          {optionLetter(optionIndex)}
                        </span>
                        <span className="min-w-0 flex-1 break-words leading-relaxed text-[var(--csc-ink)]">
                          {option}
                        </span>
                        {selected && (
                          <Check
                            className="mt-1 h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--csc-line)] pt-5">
            <button
              type="button"
              onClick={() => goToQuestion(currentIndex - 1)}
              disabled={currentIndex === 0}
              className={SECONDARY_BUTTON}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => goToQuestion(currentIndex + 1)}
                className={PRIMARY_BUTTON}
              >
                Next question
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                className={PRIMARY_BUTTON}
              >
                Review &amp; submit
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        <aside className="min-w-0 space-y-5">
          <div className="rounded-[24px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-bold tracking-[-0.02em] text-[var(--csc-ink)]">
                Question palette
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-[var(--csc-muted)]">
                {answeredCount}/{questions.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--csc-muted)]">
              Jump to any question.
            </p>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((question, index) => {
                const isCurrent = index === currentIndex;
                const isAnswered = typeof answers[question.id] === "number";
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => goToQuestion(index)}
                    aria-label={`Question ${index + 1}${isCurrent ? ", current" : ""}, ${
                      isAnswered ? "answered" : "not answered"
                    }`}
                    aria-current={isCurrent ? "step" : undefined}
                    className={cx(
                      "flex h-9 items-center justify-center rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      isCurrent
                        ? "border-[var(--csc-ink)] bg-[var(--csc-ink)] text-[var(--csc-bg)]"
                        : isAnswered
                          ? "border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-accent)_28%,var(--csc-surface))] text-[var(--csc-ink)]"
                          : "border-[var(--csc-line)] bg-transparent text-[var(--csc-muted)] hover:border-[var(--csc-line-strong)] hover:text-[var(--csc-ink)]"
                    )}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[var(--csc-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full bg-[var(--csc-ink)]"
                  aria-hidden="true"
                />
                Current
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full border border-[var(--csc-line-strong)]"
                  aria-hidden="true"
                />
                Unanswered
              </span>
            </div>
          </div>

          <div className="rounded-[24px] border border-[var(--csc-line)] p-5">
            <h2 className="font-display text-base font-bold tracking-[-0.02em] text-[var(--csc-ink)]">
              Ready to submit?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
              {unansweredCount > 0
                ? `${unansweredCount} question${unansweredCount === 1 ? " is" : "s are"} still unanswered. Unanswered questions count as incorrect.`
                : "All questions answered. You can still go back and change responses."}
            </p>
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              className={cx(SECONDARY_BUTTON, "mt-4 w-full")}
            >
              Submit assessment
            </button>
          </div>
        </aside>
      </div>

      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070906]/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowConfirm(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
            aria-describedby="submit-confirm-description"
            className="w-full max-w-md rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6 shadow-2xl sm:p-7"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id="submit-confirm-title"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--csc-ink)]"
                >
                  Submit assessment?
                </h2>
                <p
                  id="submit-confirm-description"
                  className="mt-2 text-sm leading-relaxed text-[var(--csc-muted)]"
                >
                  {unansweredCount > 0
                    ? `You still have ${unansweredCount} unanswered question${
                        unansweredCount === 1 ? "" : "s"
                      }. ${unansweredCount === 1 ? "It counts" : "They count"} as incorrect.`
                    : "All questions are answered."}{" "}
                  You cannot change responses after submitting, and your score plus full
                  answer review will appear next.
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={() => setShowConfirm(false)}
                className={cx(SECONDARY_BUTTON, "w-full sm:w-auto")}
              >
                Keep working
              </button>
              <button
                type="button"
                onClick={() => void submitAssessment(false)}
                className={cx(PRIMARY_BUTTON, "w-full sm:w-auto")}
              >
                Submit assessment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
