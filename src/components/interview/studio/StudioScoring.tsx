"use client";

import { useMemo } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Flag,
  TimerReset,
} from "lucide-react";
import {
  MAX_REPORT_REFLECTION_LENGTH,
  SCORE_ANCHOR_LABELS,
  STUDIO_ROUND_LABELS,
  STUDIO_SCORES,
  computeOverallScore,
  computeWeightedScore,
  formatDuration,
  getRubric,
  getTrack,
  isAnswerScoreComplete,
  type StudioScore,
  type StudioSession,
} from "@/lib/interview-studio";
import { DifficultyBadge, RoundBadge } from "./StudioVisuals";
import { countNoteWords, scrollPageToTop } from "./studio-helpers";
import type { DraftStatus, FinishReason } from "./studio-draft";
import { recomputeVoiceMetrics, type VoiceMetrics } from "@/lib/interview-voice";
import { VoiceDeliveryCard, PracticeOutLoudCard } from "./VoiceDeliveryCard";
import { AiFeedbackPanel } from "./AiFeedbackPanel";

interface StudioScoringProps {
  session: StudioSession;
  nickname: string;
  answers: Record<string, string>;
  voice: Record<string, VoiceMetrics>;
  aiFeedback: Record<string, string>;
  scores: Record<string, Partial<Record<string, StudioScore>>>;
  reflections: Record<string, string>;
  scoringIndex: number;
  finishReason: FinishReason;
  elapsedSeconds: number;
  draftStatus: DraftStatus;
  onScoreChange: (questionId: string, criterionId: string, score: StudioScore) => void;
  onReflectionChange: (questionId: string, value: string) => void;
  onAiFeedbackChange: (questionId: string, feedback: string | null) => void;
  onScoringIndexChange: (index: number) => void;
  onSave: () => void;
  errorMessage?: string | null;
}

const PRIMARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--csc-accent)] px-5 text-sm font-bold text-[var(--csc-accent-ink)] transition-[transform,filter] hover:-translate-y-px hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const SECONDARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--csc-line-strong)] px-4 text-sm font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";

export function StudioScoring({
  session,
  nickname,
  answers,
  voice,
  aiFeedback,
  scores,
  reflections,
  scoringIndex,
  finishReason,
  elapsedSeconds,
  draftStatus,
  onScoreChange,
  onReflectionChange,
  onAiFeedbackChange,
  onScoringIndexChange,
  onSave,
  errorMessage = null,
}: StudioScoringProps) {
  const currentIndex = Math.min(Math.max(scoringIndex, 0), session.questions.length - 1);
  const question = session.questions[currentIndex];
  const rubric = getRubric(question.round);
  const track = getTrack(session.trackId);
  const currentScores = scores[question.id] ?? {};
  const currentComplete = isAnswerScoreComplete(question.round, currentScores);
  const currentWeighted = currentComplete
    ? computeWeightedScore(question.round, currentScores as Record<string, number>)
    : null;
  const isLast = currentIndex === session.questions.length - 1;

  const scoredCount = useMemo(
    () =>
      session.questions.filter((item) => isAnswerScoreComplete(item.round, scores[item.id] ?? {}))
        .length,
    [scores, session.questions],
  );
  const allComplete = scoredCount === session.questions.length;
  const pendingNumbers = session.questions
    .map((item, itemIndex) => ({ item, itemIndex }))
    .filter(({ item }) => !isAnswerScoreComplete(item.round, scores[item.id] ?? {}))
    .map(({ itemIndex }) => itemIndex + 1);
  const overallPreview = allComplete
    ? computeOverallScore(
        session.questions.map((item) =>
          computeWeightedScore(item.round, (scores[item.id] ?? {}) as Record<string, number>),
        ),
      )
    : null;

  const answerText = answers[question.id] ?? "";
  const answerWords = countNoteWords(answerText);
  const reflection = reflections[question.id] ?? "";
  const storedVoice = voice[question.id];
  const currentVoice = storedVoice
    ? recomputeVoiceMetrics(storedVoice, answerText)
    : undefined;
  const currentAiFeedback = aiFeedback[question.id];

  const draftLabel =
    draftStatus === "saved"
      ? "Draft saved in this browser."
      : draftStatus === "saving"
        ? "Saving draft…"
        : draftStatus === "error"
          ? "Could not save this draft in this browser."
          : "";

  const changeIndex = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= session.questions.length) return;
    onScoringIndexChange(nextIndex);
    scrollPageToTop();
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-7 sm:space-y-9">
      <header>
        <p className="csc-kicker">Self-score</p>
        <h1 className="csc-display mt-4 text-[clamp(2.4rem,5.6vw,4.2rem)] leading-[0.92]">
          Score your answers
        </h1>
        <p className="csc-lede mt-5">
          Rate each answer against its 1–5 anchors. Weights turn your ratings into a 0–100
          self-assessment.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {track.name} · {STUDIO_ROUND_LABELS[session.round]}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {session.questions.length}{" "}
            {session.questions.length === 1 ? "question" : "questions"}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDuration(elapsedSeconds)} spent of {formatDuration(session.totalMinutes * 60)}
          </span>
          {nickname ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="max-w-full break-words text-foreground">{nickname}</span>
            </>
          ) : null}
        </div>
      </header>

      <div
        role="status"
        aria-live="polite"
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${
          finishReason === "expired"
            ? "border-amber-500/35 bg-amber-500/10"
            : "border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_65%,transparent)]"
        }`}
      >
        {finishReason === "expired" ? (
          <TimerReset
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300"
            aria-hidden="true"
          />
        ) : (
          <Flag className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground">
            {finishReason === "expired"
              ? "Time's up — your notes were kept."
              : "Session finished early — your notes are kept."}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {finishReason === "expired"
              ? "The countdown reached 00:00 and wrapped up gracefully. Rate each answer against its round rubric to generate your report."
              : "You stopped the clock early. Score each question against its rubric to see your weighted report."}
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--csc-line)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            Question {currentIndex + 1} of {session.questions.length} · {scoredCount} of{" "}
            {session.questions.length} scored
          </p>
          <p
            role="status"
            aria-live="polite"
            className={`inline-flex min-h-[1rem] items-center gap-1.5 text-xs ${
              draftStatus === "error" ? "text-rose-600 dark:text-rose-300" : "text-muted-foreground"
            }`}
          >
            {draftStatus === "saved" ? (
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : null}
            {draftLabel}
          </p>
        </div>

        <nav aria-label="Scoring navigator" className="mt-3">
          <ol className="flex flex-wrap gap-1.5">
            {session.questions.map((item, itemIndex) => {
              const isCurrent = itemIndex === currentIndex;
              const complete = isAnswerScoreComplete(item.round, scores[item.id] ?? {});
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => changeIndex(itemIndex)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Question ${itemIndex + 1}${
                      isCurrent ? ", current" : ""
                    }${complete ? ", scored" : ", not scored yet"}: ${item.title}`}
                    className={`inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none ${
                      isCurrent
                        ? "border-foreground bg-foreground text-background"
                        : complete
                          ? "border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-surface)_60%,transparent)] text-foreground hover:bg-[var(--csc-surface-2)]"
                          : "border-[var(--csc-line)] text-muted-foreground hover:bg-[var(--csc-surface-2)] hover:text-foreground"
                    }`}
                  >
                    {complete && !isCurrent ? (
                      <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                    ) : null}
                    {itemIndex + 1}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div
          role="progressbar"
          aria-label="Questions scored"
          aria-valuemin={0}
          aria-valuemax={session.questions.length}
          aria-valuenow={scoredCount}
          className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[var(--csc-line)]"
        >
          <div
            className="h-full rounded-full bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(scoredCount / session.questions.length) * 100}%` }}
          />
        </div>
      </div>

      <section
        className="min-w-0 border-t border-[var(--csc-line)] pt-6"
        aria-labelledby="scoring-question-title"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <RoundBadge round={question.round} />
          <span aria-hidden="true" className="text-muted-foreground/50">
            ·
          </span>
          <DifficultyBadge difficulty={question.difficulty} />
          <span aria-hidden="true" className="text-muted-foreground/50">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--csc-muted)]">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />~{question.timeMinutes} min budget
          </span>
          <span className="ml-auto font-mono text-[11px] tabular-nums text-muted-foreground">
            Q{currentIndex + 1} / {session.questions.length}
          </span>
        </div>

        <h2
          id="scoring-question-title"
          className="mt-4 text-[clamp(1.65rem,3.2vw,2.4rem)] font-bold leading-[1.08] tracking-[-0.04em] text-foreground"
        >
          {question.title}
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          {question.prompt}
        </p>

        <details className="group mt-5 border-y border-[var(--csc-line)]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-3.5 text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-2">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Review your answer notes{" "}
                <span className="font-normal text-muted-foreground">
                  ({answerWords} {answerWords === 1 ? "word" : "words"})
                </span>
              </span>
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-[var(--csc-line)] py-4">
            {answerText.trim() ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                {answerText}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">
                No notes were recorded for this question. Score it based on how you would answer it
                now.
              </p>
            )}
          </div>
        </details>

        <div className="mt-5">
          {currentVoice ? (
            <VoiceDeliveryCard metrics={currentVoice} />
          ) : (
            <PracticeOutLoudCard variant="scoring" />
          )}
        </div>

        <div className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--csc-line)] pb-4">
            <div>
              <h3 className="text-xl font-bold tracking-[-0.03em] text-foreground">
                {rubric.label}
              </h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                {rubric.description}
              </p>
            </div>
            <span className="text-xs text-muted-foreground">
              {rubric.criteria.length} criteria
            </span>
          </div>

          <div className="divide-y divide-[var(--csc-line)]">
            {rubric.criteria.map((criterion) => {
              const selectedScore = currentScores[criterion.id] ?? null;
              return (
                <fieldset key={criterion.id} className="min-w-0 py-6">
                  <legend className="w-full">
                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {criterion.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {Math.round(criterion.weight * 100)}% weight
                      </span>
                    </span>
                  </legend>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {criterion.description}
                  </p>

                  <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
                    {STUDIO_SCORES.map((score) => (
                      <label key={score} className="relative block min-w-0 cursor-pointer">
                        <input
                          type="radio"
                          name={`studio-score-${question.id}-${criterion.id}`}
                          value={score}
                          checked={selectedScore === score}
                          onChange={() => onScoreChange(question.id, criterion.id, score)}
                          className="peer sr-only"
                        />
                        <span
                          className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-2.5 text-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none sm:px-1 ${
                            selectedScore === score
                              ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                              : "border-[var(--csc-line)] bg-transparent text-muted-foreground hover:border-[var(--csc-line-strong)] hover:text-foreground"
                          }`}
                        >
                          <span className="font-mono text-sm font-bold leading-none">
                            {score}
                          </span>
                          <span className="text-[9px] font-medium leading-tight sm:text-[10px]">
                            {SCORE_ANCHOR_LABELS[score]}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>

                  <div
                    aria-live="polite"
                    className="mt-3 min-h-[3rem] border-l-2 border-[var(--csc-line)] pl-3 text-xs leading-relaxed text-muted-foreground"
                  >
                    {selectedScore !== null ? (
                      <>
                        <span className="font-semibold text-foreground">
                          {SCORE_ANCHOR_LABELS[selectedScore]} · {selectedScore}/5:
                        </span>{" "}
                        {criterion.anchors[selectedScore]}
                      </>
                    ) : (
                      "Pick the anchor that best matches your answer — selecting a level shows its full description here."
                    )}
                  </div>
                </fieldset>
              );
            })}
          </div>

          <div className="mt-2 flex flex-col gap-3 border-y border-[var(--csc-line)] py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                {currentWeighted !== null
                  ? `Weighted score for this answer: ${currentWeighted}/100`
                  : `Score all ${rubric.criteria.length} criteria to see this answer's weighted total.`}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Anchors map 1 → 0% and 5 → 100%, blended by each criterion&apos;s weight.
              </p>
            </div>
            {currentWeighted !== null ? (
              <div className="w-full sm:w-48">
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--csc-line)]">
                  <div
                    className="h-full rounded-full bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${currentWeighted}%` }}
                  />
                </div>
                <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                  {currentWeighted}%
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          <label
            htmlFor={`studio-reflection-${question.id}`}
            className="text-sm font-bold text-foreground"
          >
            Reflection notes (optional)
          </label>
          <p
            id={`studio-reflection-help-${question.id}`}
            className="mt-1 text-xs leading-relaxed text-muted-foreground"
          >
            What went well? What would you change next time? Included in your report.
          </p>
          <textarea
            id={`studio-reflection-${question.id}`}
            value={reflection}
            onChange={(event) => onReflectionChange(question.id, event.target.value)}
            maxLength={MAX_REPORT_REFLECTION_LENGTH}
            rows={3}
            placeholder="One thing to keep, one thing to change…"
            aria-describedby={`studio-reflection-help-${question.id} studio-reflection-count-${question.id}`}
            className="mt-2 w-full resize-y rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-surface)_65%,transparent)] p-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-[var(--csc-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
          <p
            id={`studio-reflection-count-${question.id}`}
            className="mt-1 text-right font-mono text-[10px] tabular-nums text-muted-foreground"
          >
            {reflection.length}/{MAX_REPORT_REFLECTION_LENGTH}
          </p>
        </div>

        <AiFeedbackPanel
          questionId={question.id}
          trackName={track.name}
          roundLabel={STUDIO_ROUND_LABELS[question.round]}
          questionTitle={question.title}
          questionPrompt={question.prompt}
          rubric={rubric}
          answer={answerText}
          metrics={currentVoice ?? null}
          feedback={currentAiFeedback}
          onFeedbackChange={onAiFeedbackChange}
        />

        <div className="mt-8 space-y-3 border-t border-[var(--csc-line)] pt-5">
          {errorMessage ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-200"
            >
              {errorMessage}
            </p>
          ) : null}
          {isLast && !allComplete ? (
            <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300" role="status">
              Still unscored: {pendingNumbers.map((number) => `Q${number}`).join(", ")}. Use the
              navigator above to finish those questions, then save your report.
            </p>
          ) : null}
          {allComplete && overallPreview !== null ? (
            <p className="border-l-2 border-[var(--csc-accent)] pl-3 text-xs leading-relaxed text-foreground">
              All {session.questions.length}{" "}
              {session.questions.length === 1 ? "question is" : "questions are"} scored · weighted
              overall preview{" "}
              <span className="font-semibold tabular-nums">{overallPreview}/100</span>.
              {!isLast ? " Save when you are ready, or keep refining your ratings." : ""}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => changeIndex(currentIndex - 1)}
              disabled={currentIndex === 0}
              className={`${SECONDARY_BUTTON} w-full sm:w-auto`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous question
            </button>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {!isLast ? (
                <button
                  type="button"
                  onClick={() => changeIndex(currentIndex + 1)}
                  disabled={!currentComplete}
                  className={`${allComplete ? SECONDARY_BUTTON : PRIMARY_BUTTON} w-full sm:w-auto`}
                >
                  Next question
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
              {isLast || allComplete ? (
                <button
                  type="button"
                  onClick={onSave}
                  disabled={!allComplete}
                  className={`${PRIMARY_BUTTON} w-full sm:w-auto`}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Save &amp; view report
                </button>
              ) : null}
            </div>
          </div>
          {!currentComplete && !isLast ? (
            <p className="text-xs text-muted-foreground sm:text-right">
              Select a score for every criterion above to unlock the next question.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
