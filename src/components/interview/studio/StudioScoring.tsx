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
import { countNoteWords, scrollPageToTop, STUDIO_EYEBROW_CLASS } from "./studio-helpers";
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
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";
const SECONDARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";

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
    <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-5">
      <header>
        <p className={STUDIO_EYEBROW_CLASS}>Mock Interview Studio · Self-score</p>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Score your answers
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Be honest and specific. Every criterion uses a 1–5 anchored scale; weights turn your
          ratings into a 0–100 self-assessment for{" "}
          <span className="font-semibold text-foreground">{track.name}</span> ·{" "}
          {STUDIO_ROUND_LABELS[session.round]}.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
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
              <span className="max-w-full truncate rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-foreground">
                {nickname}
              </span>
            </>
          ) : null}
        </div>
      </header>

      <div
        role="status"
        aria-live="polite"
        className={`flex items-start gap-3 rounded-2xl border p-4 ${
          finishReason === "expired"
            ? "border-amber-500/35 bg-amber-500/10"
            : "border-border bg-card/70"
        }`}
      >
        {finishReason === "expired" ? (
          <TimerReset
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300"
            aria-hidden="true"
          />
        ) : (
          <Flag className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {finishReason === "expired"
              ? "Time's up — your notes were kept."
              : "Session finished early — your notes are kept."}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {finishReason === "expired"
              ? "The countdown reached 00:00 and wrapped up gracefully. Now rate each answer against its round rubric to generate your report."
              : "You stopped the clock before it ran out. Score each question against its rubric to see your weighted report."}
          </p>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 sm:p-5">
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
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : null}
            {draftLabel}
          </p>
        </div>

        <nav aria-label="Scoring navigator" className="mt-3">
          <ol className="flex flex-wrap gap-2">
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
                    className={`inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none ${
                      isCurrent
                        ? "border-foreground bg-foreground text-background"
                        : complete
                          ? "border-emerald-500/40 bg-emerald-500/10 text-foreground hover:bg-emerald-500/15"
                          : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    }`}
                  >
                    {complete && !isCurrent ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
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
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full rounded-full bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(scoredCount / session.questions.length) * 100}%` }}
          />
        </div>
      </div>

      <section className="glass-card rounded-2xl p-5 sm:p-7" aria-labelledby="scoring-question-title">
        <div className="flex flex-wrap items-center gap-2">
          <RoundBadge round={question.round} />
          <DifficultyBadge difficulty={question.difficulty} />
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            <Clock3 className="h-3 w-3" aria-hidden="true" />~{question.timeMinutes} min budget
          </span>
          <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Q{currentIndex + 1} / {session.questions.length}
          </span>
        </div>

        <h2
          id="scoring-question-title"
          className="mt-4 font-display text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl"
        >
          {question.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{question.prompt}</p>

        <details className="group mt-5 rounded-xl border border-border/80 bg-background/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-details-marker]:hidden">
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
          <div className="border-t border-border/70 px-4 py-3">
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

        <div className="mt-4">
          {currentVoice ? (
            <VoiceDeliveryCard metrics={currentVoice} />
          ) : (
            <PracticeOutLoudCard variant="scoring" />
          )}
        </div>

        <div className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
                {rubric.label}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {rubric.description}
              </p>
            </div>
            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {rubric.criteria.length} criteria
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {rubric.criteria.map((criterion) => {
              const selectedScore = currentScores[criterion.id] ?? null;
              return (
                <fieldset
                  key={criterion.id}
                  className="min-w-0 rounded-2xl border border-border/80 bg-background/50 p-4 sm:p-5"
                >
                  <legend className="w-full">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {criterion.label}
                      </span>
                      <span className="rounded-full border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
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
                        <span className="flex h-full flex-col items-center justify-center gap-0.5 rounded-xl border border-border bg-background px-0.5 py-2.5 text-center text-muted-foreground transition-colors hover:border-foreground/40 peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none sm:px-1">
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
                    className="mt-3 min-h-[3.5rem] rounded-xl border border-border/60 bg-card/60 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground"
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

          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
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
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${currentWeighted}%` }}
                  />
                </div>
                <p className="mt-1 text-right font-mono text-[11px] text-muted-foreground">
                  {currentWeighted}%
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor={`studio-reflection-${question.id}`}
            className="text-sm font-semibold text-foreground"
          >
            Reflection notes (optional)
          </label>
          <p
            id={`studio-reflection-help-${question.id}`}
            className="mt-1 text-xs leading-relaxed text-muted-foreground"
          >
            What went well? What would you change next time? Included in your report — keep it free
            of personal details if you might share the link.
          </p>
          <textarea
            id={`studio-reflection-${question.id}`}
            value={reflection}
            onChange={(event) => onReflectionChange(question.id, event.target.value)}
            maxLength={MAX_REPORT_REFLECTION_LENGTH}
            rows={3}
            placeholder="One thing to keep, one thing to change…"
            aria-describedby={`studio-reflection-help-${question.id} studio-reflection-count-${question.id}`}
            className="mt-2 w-full resize-y rounded-xl border border-border bg-background p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
          <p
            id={`studio-reflection-count-${question.id}`}
            className="mt-1 text-right font-mono text-[10px] text-muted-foreground"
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

        <div className="mt-6 space-y-3 border-t border-border/70 pt-5">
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
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-800 dark:text-emerald-200">
              All {session.questions.length}{" "}
              {session.questions.length === 1 ? "question is" : "questions are"} scored · weighted
              overall preview{" "}
              <span className="font-semibold tabular-nums">{overallPreview}/100</span>.
              {!isLast ? " Save when you are ready, or keep refining your ratings." : ""}
            </div>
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
