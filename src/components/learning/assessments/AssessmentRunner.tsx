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
  ListChecks,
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
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";
const SECONDARY_BUTTON =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";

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
  return (
    <div className="space-y-4">
      {question.context && (
        <div className="rounded-lg border border-border bg-secondary/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Context: </span>
          {question.context}
        </div>
      )}
      {question.code && (
        <pre className="overflow-x-auto rounded-lg border border-border bg-secondary/50 p-3 font-mono text-xs leading-relaxed text-foreground">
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
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            Timed assessment
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400">
            Free · Instant review
          </span>
        </div>

        <h2 className="mt-4 text-2xl font-black tracking-tight text-foreground sm:text-3xl">
          Assessment overview
        </h2>

        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-background/50 p-4">
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Questions
            </dt>
            <dd className="mt-1 text-xl font-bold text-foreground">{track.questionCount}</dd>
          </div>
          <div className="rounded-xl border border-border bg-background/50 p-4">
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Time limit
            </dt>
            <dd className="mt-1 text-xl font-bold text-foreground">
              {formatTime(track.timeLimitSeconds)}
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-background/50 p-4">
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Pass mark
            </dt>
            <dd className="mt-1 text-xl font-bold text-foreground">{track.passPercent}%</dd>
          </div>
          <div className="rounded-xl border border-border bg-background/50 p-4">
            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Format
            </dt>
            <dd className="mt-1 text-xl font-bold text-foreground">Multiple choice</dd>
          </div>
        </dl>

        <div className="mt-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Covers
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {track.topics.map((topic) => (
              <li
                key={topic}
                className="rounded-full border border-border bg-secondary/30 px-3 py-1 text-xs text-foreground"
              >
                {topic}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 rounded-xl border border-border bg-secondary/30 p-4">
          <h3 className="text-sm font-semibold text-foreground">Before you start</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li>• The timer starts when you press Start and submits automatically at 00:00.</li>
            <li>• Questions and options are shuffled; each question has one best answer.</li>
            <li>• You can move between questions and change answers until you submit.</li>
            <li>• Correct answers and explanations unlock after submission.</li>
            <li>• Sign in before submitting to save a passing score as a verifiable certificate.</li>
          </ul>
        </div>

        {phase === "loadError" && error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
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
        className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center"
      >
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
        <h2 className="text-lg font-bold text-foreground">Scoring your answers…</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Checking your responses against the answer key. Your review and explanations will appear
          in a moment.
        </p>
      </section>
    );
  }

  if (phase === "submitError") {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-rose-500/40 bg-card p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-foreground">Submission did not go through</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {error || "We could not score your submission. Please try again."} Your answers are
              still saved here, so nothing is lost.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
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
      <div className="space-y-6">
        <section
          aria-labelledby="result-heading"
          className={cx(
            "rounded-2xl border p-6 sm:p-8",
            passed
              ? "border-emerald-500/40 bg-emerald-500/[0.06]"
              : "border-amber-500/40 bg-amber-500/[0.06]"
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <p
                className={cx(
                  "inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em]",
                  passed
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-amber-700 dark:text-amber-400"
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
                className="mt-2 text-2xl font-black tracking-tight text-foreground focus:outline-none sm:text-3xl"
              >
                {passed ? "You passed." : "Not quite at the pass mark yet."}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {track.title} · Pass mark {result.passPercent}%
              </p>
              {timedOut && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-800 dark:text-amber-300">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Time ran out — your answers were submitted automatically.
                </p>
              )}
            </div>

            <dl className="flex items-center gap-5 rounded-2xl border border-border bg-card px-5 py-4">
              <div className="text-center">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Score
                </dt>
                <dd className="mt-0.5 text-3xl font-black text-foreground">{result.percent}%</dd>
              </div>
              <div className="h-10 w-px bg-border" aria-hidden="true" />
              <div className="text-center">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Correct
                </dt>
                <dd className="mt-0.5 text-3xl font-black text-foreground">
                  {result.score}/{result.total}
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {passed
              ? `You cleared the ${result.passPercent}% pass mark. Review each question below to lock in what you got right and why the tricky ones work the way they do.`
              : `You answered ${result.score} of ${result.total} correctly. Read the explanations below, then retake the assessment when you're ready — every attempt is newly shuffled.`}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void startAssessment()}
              className={PRIMARY_BUTTON}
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
          <section className="rounded-2xl border border-emerald-500/40 bg-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <BadgeCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Verified credential issued
                </h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Your assessment result is saved to your account. Share the public verification
                  link — it shows the track, pass result, and score without exposing your email.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    href={`/verify/certificate/${result.certificateId}`}
                    className={PRIMARY_BUTTON}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    View verified credential
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {passed && !result.certificateIssued && result.needsSignIn && (
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <LockKeyhole
                className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Sign in to save a shareable certificate
                </h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Your score and full review are shown above with no account needed. A shareable,
                  publicly verifiable certificate is only issued when you are signed in at
                  submission — sign in and retake this assessment to earn yours.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link href="/login" className={PRIMARY_BUTTON}>
                    Sign in
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {passed && !result.certificateIssued && !result.needsSignIn && (
          <section className="rounded-2xl border border-amber-500/40 bg-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Passed — certificate not saved yet
                </h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Your score is verified and shown above, but the certificate record could not be
                  saved right now. Please try again in a moment or retake the assessment while
                  signed in.
                </p>
              </div>
            </div>
          </section>
        )}

        <section aria-labelledby="review-heading" className="space-y-4">
          <div>
            <h2 id="review-heading" className="text-xl font-bold text-foreground">
              Answer review
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Correct answers and explanations are shown only after submission.
            </p>
          </div>

          <ol className="space-y-4">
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
                <li
                  key={question.id}
                  className="rounded-2xl border border-border bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      Question {questionIndex + 1}
                    </p>
                    <span
                      className={cx(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                        notAnswered
                          ? "border-border bg-secondary/40 text-muted-foreground"
                          : review.correct
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {review.correct ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                      )}
                      {statusLabel}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold leading-relaxed text-foreground">
                    {question.prompt}
                  </h3>
                  <div className="mt-3">
                    <QuestionBody question={question} />
                  </div>

                  <ul className="mt-4 space-y-2">
                    {question.options.map((option, optionIndex) => {
                      const isCorrect = optionIndex === review.correctIndex;
                      const isSelected = optionIndex === review.selectedIndex;
                      return (
                        <li
                          key={optionIndex}
                          className={cx(
                            "flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm",
                            isCorrect
                              ? "border-emerald-500/50 bg-emerald-500/10"
                              : isSelected
                                ? "border-rose-500/50 bg-rose-500/10"
                                : "border-border/70 bg-background/30"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cx(
                              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                              isCorrect
                                ? "border-emerald-600/50 bg-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                                : isSelected
                                  ? "border-rose-500/50 bg-rose-500/20 text-rose-700 dark:text-rose-300"
                                  : "border-border bg-card text-muted-foreground"
                            )}
                          >
                            {optionLetter(optionIndex)}
                          </span>
                          <span className="min-w-0 flex-1 leading-relaxed text-foreground">
                            {option}
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1 text-[10px] font-semibold uppercase tracking-wide">
                            {isSelected && isCorrect && (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                Your answer · Correct
                              </span>
                            )}
                            {isSelected && !isCorrect && (
                              <span className="text-rose-700 dark:text-rose-300">Your answer</span>
                            )}
                            {!isSelected && isCorrect && (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                Correct answer
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 rounded-xl border-l-2 border-primary/40 bg-secondary/30 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">Explanation: </span>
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {track.title}
          </p>
          <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">
            Question {currentIndex + 1} of {questions.length} · {answeredCount} answered
          </p>
        </div>
        <div
          role="timer"
          aria-label={`Time remaining ${formatTime(remaining)}`}
          className={cx(
            "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold tabular-nums",
            remaining <= 60
              ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-border bg-card text-foreground"
          )}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          {formatTime(remaining)}
        </div>
      </div>

      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-label="Question progress"
        aria-valuemin={1}
        aria-valuemax={questions.length}
        aria-valuenow={currentIndex + 1}
      >
        <div
          className="h-full rounded-full bg-foreground transition-[width] duration-200"
          style={{ width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%` }}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section
          aria-labelledby="active-question-heading"
          className="rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          {currentQuestion && (
            <>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Question {currentIndex + 1}
              </p>
              <fieldset className="mt-2">
                <legend
                  id="active-question-heading"
                  className="text-lg font-semibold leading-relaxed text-foreground"
                >
                  {currentQuestion.prompt}
                </legend>

                <div className="mt-4">
                  <QuestionBody question={currentQuestion} />
                </div>

                <div className="mt-5 space-y-2.5">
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
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                          selected
                            ? "border-foreground bg-secondary/70"
                            : "border-border bg-background/40 hover:bg-secondary/40"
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
                            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                            selected
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-card text-muted-foreground"
                          )}
                        >
                          {optionLetter(optionIndex)}
                        </span>
                        <span className="min-w-0 flex-1 leading-relaxed text-foreground">
                          {option}
                        </span>
                        {selected && (
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-foreground"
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

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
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

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">Question palette</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Jump to any question. Answered items are highlighted.
            </p>
            <div className="mt-3 grid grid-cols-5 gap-2">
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
                      "flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      isCurrent
                        ? "border-foreground bg-foreground text-background"
                        : isAnswered
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                          : "border-border bg-background text-muted-foreground hover:bg-secondary/40"
                    )}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-foreground" aria-hidden="true" />
                Current
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-border bg-background" aria-hidden="true" />
                Unanswered
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">Ready to submit?</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {unansweredCount > 0
                ? `${unansweredCount} question${unansweredCount === 1 ? " is" : "s are"} still unanswered. Unanswered questions count as incorrect.`
                : "All questions answered. You can still go back and change responses."}
            </p>
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              className={cx(PRIMARY_BUTTON, "mt-3 w-full")}
            >
              Submit assessment
            </button>
          </div>
        </aside>
      </div>

      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowConfirm(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
            aria-describedby="submit-confirm-description"
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/40">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              </span>
              <div>
                <h2 id="submit-confirm-title" className="text-lg font-bold text-foreground">
                  Submit assessment?
                </h2>
                <p
                  id="submit-confirm-description"
                  className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                >
                  {unansweredCount > 0
                    ? `You still have ${unansweredCount} unanswered question${
                        unansweredCount === 1 ? "" : "s"
                      }. ${unansweredCount === 1 ? "It counts" : "They count"} as incorrect.`
                    : "All questions are answered."}{" "}
                  You cannot change responses after submitting, and your score plus full answer
                  review will appear next.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={() => setShowConfirm(false)}
                className={SECONDARY_BUTTON}
              >
                Keep working
              </button>
              <button
                type="button"
                onClick={() => void submitAssessment(false)}
                className={PRIMARY_BUTTON}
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
