"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Flag,
  Lightbulb,
  Save,
} from "lucide-react";
import {
  STUDIO_ROUND_LABELS,
  formatDuration,
  getPromptBankReference,
  getRemainingSeconds,
  getRoundBudgetSeconds,
  getTrack,
  isDeadlineExpired,
  type StudioPrompt,
  type StudioSession,
  type StudioRound,
} from "@/lib/interview-studio";
import { DifficultyBadge, RoundBadge } from "./StudioVisuals";
import {
  countNoteWords,
  scrollPageToTop,
  STUDIO_EYEBROW_CLASS,
} from "./studio-helpers";
import type { DraftStatus, FinishReason } from "./studio-draft";

interface StudioActiveProps {
  session: StudioSession;
  nickname: string;
  index: number;
  answers: Record<string, string>;
  deadlineMs: number;
  draftStatus: DraftStatus;
  onIndexChange: (index: number) => void;
  onAnswerChange: (questionId: string, value: string) => void;
  onFinish: (reason: FinishReason) => void;
}

const PRIMARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";
const SECONDARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";

function answerPlaceholder(round: StudioRound): string {
  if (round === "coding") {
    return "Outline your approach, key invariants, pseudocode, complexity and edge cases…";
  }
  if (round === "system-design") {
    return "Requirements, estimates, API, data flow, storage, tradeoffs and failure modes…";
  }
  return "Situation → Task → Action → Result → Reflection. What did you own and what changed?";
}

export function StudioActive({
  session,
  nickname,
  index,
  answers,
  deadlineMs,
  draftStatus,
  onIndexChange,
  onAnswerChange,
  onFinish,
}: StudioActiveProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tipsOpen, setTipsOpen] = useState<Record<string, boolean>>({});
  const [confirmFinish, setConfirmFinish] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const currentIndex = Math.min(Math.max(index, 0), session.questions.length - 1);
  const prompt = session.questions[currentIndex];
  const track = getTrack(session.trackId);
  const totalBudgetSeconds = useMemo(
    () => getRoundBudgetSeconds(session.questions),
    [session.questions],
  );

  const remaining = getRemainingSeconds(deadlineMs, nowMs);
  const expired = isDeadlineExpired(deadlineMs, nowMs);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [deadlineMs]);

  useEffect(() => {
    if (expired) onFinish("expired");
  }, [expired, onFinish]);

  useEffect(() => {
    if (confirmFinish) confirmRef.current?.focus();
  }, [confirmFinish]);

  const notes = answers[prompt.id] ?? "";
  const words = countNoteWords(notes);
  const answeredCount = session.questions.filter(
    (item) => (answers[item.id] ?? "").trim().length > 0,
  ).length;
  const isTipsOpen = Boolean(tipsOpen[prompt.id]);
  const bankReference = getPromptBankReference(prompt);

  const timerIsCritical = expired || remaining <= 10;
  const timerIsWarning = !timerIsCritical && remaining <= 60;
  const timerTextClass = timerIsCritical
    ? "text-rose-600 dark:text-rose-300"
    : timerIsWarning
      ? "text-amber-600 dark:text-amber-300"
      : "text-foreground";
  const timerBoxClass = timerIsCritical
    ? "border-rose-500/35 bg-rose-500/10"
    : timerIsWarning
      ? "border-amber-500/35 bg-amber-500/10"
      : "border-border bg-background/70";

  const draftLabel =
    draftStatus === "saved"
      ? "Draft saved in this browser."
      : draftStatus === "saving"
        ? "Saving draft…"
        : draftStatus === "error"
          ? "Draft could not be saved in this browser (storage may be full or blocked)."
          : "";

  const goToQuestion = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= session.questions.length) return;
    setConfirmFinish(false);
    onIndexChange(nextIndex);
    scrollPageToTop();
  };

  function answerLabelForPlaceholder(round: StudioRound): string {
    if (round === "behavioral") return "Your story notes";
    if (round === "system-design") return "Your design notes";
    return "Your solution & whiteboard notes";
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-5">
      <header className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <p className={STUDIO_EYEBROW_CLASS}>Mock Interview Studio · Live session</p>
            <h1 className="mt-1.5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {track.name}{" "}
              <span className="font-medium text-muted-foreground">
                · {STUDIO_ROUND_LABELS[session.round]}
              </span>
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>{session.questions.length} {session.questions.length === 1 ? "question" : "questions"}</span>
              <span aria-hidden="true">·</span>
              <span>Planned {formatDuration(totalBudgetSeconds)}</span>
              {nickname ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="max-w-full truncate rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-foreground">
                    {nickname}
                  </span>
                </>
              ) : null}
            </div>
          </div>

          <div
            className={`flex shrink-0 items-center gap-3 rounded-2xl border px-4 py-3 ${timerBoxClass}`}
          >
            <Clock3 className={`h-5 w-5 shrink-0 ${timerTextClass}`} aria-hidden="true" />
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Time remaining
              </p>
              <p
                role="timer"
                aria-live="off"
                aria-label={`Time remaining: ${formatDuration(remaining)}`}
                className={`font-mono text-2xl font-bold leading-tight tabular-nums ${timerTextClass}`}
              >
                {formatDuration(remaining)}
              </p>
            </div>
            <span className="ml-1 text-[11px] leading-tight text-muted-foreground">
              of
              <br />
              {formatDuration(totalBudgetSeconds)}
            </span>
          </div>
        </div>

        <div className="mt-4 border-t border-border/70 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground" aria-live="polite">
              Question {currentIndex + 1} of {session.questions.length} · {answeredCount}{" "}
              {answeredCount === 1 ? "answer" : "answers"} started
            </p>
            <div
              role="progressbar"
              aria-label="Question progress"
              aria-valuemin={1}
              aria-valuemax={session.questions.length}
              aria-valuenow={currentIndex + 1}
              className="h-1.5 w-full overflow-hidden rounded-full bg-secondary sm:w-44"
            >
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
                style={{
                  width: `${((currentIndex + 1) / session.questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <nav aria-label="Question navigator" className="mt-3">
            <ol className="flex flex-wrap gap-2">
              {session.questions.map((item, itemIndex) => {
                const isCurrent = itemIndex === currentIndex;
                const isAnswered = (answers[item.id] ?? "").trim().length > 0;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goToQuestion(itemIndex)}
                      aria-current={isCurrent ? "step" : undefined}
                      aria-label={`Question ${itemIndex + 1}${
                        isCurrent ? ", current" : ""
                      }${isAnswered ? ", answered" : ", not answered yet"}: ${item.title}`}
                      className={`inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none ${
                        isCurrent
                          ? "border-foreground bg-foreground text-background"
                          : isAnswered
                            ? "border-emerald-500/40 bg-emerald-500/10 text-foreground hover:bg-emerald-500/15"
                            : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                      }`}
                    >
                      {isAnswered && !isCurrent ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                      {itemIndex + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </header>

      <article className="glass-card rounded-2xl p-5 sm:p-7" aria-labelledby="active-prompt-title">
        <div className="flex flex-wrap items-center gap-2">
          <RoundBadge round={prompt.round} />
          <DifficultyBadge difficulty={prompt.difficulty} />
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            <Clock3 className="h-3 w-3" aria-hidden="true" />~{prompt.timeMinutes} min budget
          </span>
          <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Q{currentIndex + 1} / {session.questions.length}
          </span>
        </div>

        <h2
          id="active-prompt-title"
          className="mt-4 font-display text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl"
        >
          {prompt.title}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
          {prompt.prompt}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          <span className={`${STUDIO_EYEBROW_CLASS} mr-1`}>Focus areas</span>
          {prompt.focusAreas.map((area) => (
            <span
              key={area}
              className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
            >
              {area}
            </span>
          ))}
        </div>

        {bankReference ? (
          <p className="mt-3 text-xs">
            <Link
              href={bankReference.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Full walkthrough in the CSCosmos question bank
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </p>
        ) : null}

        <div className="mt-5 border-t border-border/70 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={STUDIO_EYEBROW_CLASS}>Hints &amp; tips</p>
            <button
              type="button"
              onClick={() =>
                setTipsOpen((current) => ({ ...current, [prompt.id]: !isTipsOpen }))
              }
              aria-expanded={isTipsOpen}
              aria-controls={`studio-tips-${prompt.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              {isTipsOpen ? "Hide tips" : "Show tips"}
              {isTipsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <div id={`studio-tips-${prompt.id}`} hidden={!isTipsOpen} className="mt-3">
            <ul className="space-y-2 rounded-xl border border-border/70 bg-background/60 p-4">
              {prompt.hints.map((hint, hintIndex) => (
                <li key={hint} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[10px] font-bold text-foreground">
                    {hintIndex + 1}
                  </span>
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
          </div>
          {!isTipsOpen ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Try the prompt without tips first; open them when you want a nudge.
            </p>
          ) : null}
        </div>
      </article>

      <section className="glass-card rounded-2xl p-5 sm:p-7" aria-labelledby="active-answer-label">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <label
              id="active-answer-label"
              htmlFor={`studio-answer-${prompt.id}`}
              className="text-sm font-semibold text-foreground"
            >
              {answerLabelForPlaceholder(prompt.round)}
            </label>
            <p id="studio-answer-help" className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Plain-text whiteboard. Speak it out loud or type your plan — notes autosave as a
              draft in this browser. Avoid personal details you would not want in a shared link.
            </p>
          </div>
        </div>

        <textarea
          id={`studio-answer-${prompt.id}`}
          value={notes}
          onChange={(event) => onAnswerChange(prompt.id, event.target.value)}
          placeholder={answerPlaceholder(prompt.round)}
          aria-describedby="studio-answer-help studio-draft-status"
          spellCheck
          autoComplete="off"
          className="mt-3 min-h-[240px] w-full resize-y rounded-xl border border-border bg-background p-4 font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[280px]"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <p className="tabular-nums">
            {words} {words === 1 ? "word" : "words"} · {notes.length} characters
          </p>
          <p
            id="studio-draft-status"
            role="status"
            aria-live="polite"
            className={`inline-flex min-h-[1rem] items-center gap-1.5 ${
              draftStatus === "error" ? "text-rose-600 dark:text-rose-300" : ""
            }`}
          >
            {draftStatus === "saved" ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : null}
            {draftLabel}
          </p>
        </div>
      </section>

      {confirmFinish ? (
        <div
          role="region"
          aria-label="Confirm finish session"
          className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Finish and self-score now?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Your notes for every question are kept. The clock stops and you&apos;ll rate each
                  answer against its rubric to build your report.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                ref={confirmRef}
                type="button"
                onClick={() => onFinish("manual")}
                className={PRIMARY_BUTTON}
              >
                Finish &amp; self-score
              </button>
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className={SECONDARY_BUTTON}
              >
                Keep going
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => goToQuestion(currentIndex - 1)}
            disabled={currentIndex === 0}
            className={SECONDARY_BUTTON}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => goToQuestion(currentIndex + 1)}
            disabled={currentIndex === session.questions.length - 1}
            className={SECONDARY_BUTTON}
          >
            Next
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setConfirmFinish(true)}
          aria-expanded={confirmFinish}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          Finish session
        </button>
      </div>

      <p className="flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted-foreground">
        <Save className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        When the countdown reaches 00:00 the session wraps up automatically and keeps every note.
      </p>
    </div>
  );
}
