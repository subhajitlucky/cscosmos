"use client";

import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { getStepLabel, type RoomStateDto } from "@/lib/study-rooms";

const controlButtonClass =
  "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] bg-transparent px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] disabled:pointer-events-none disabled:opacity-40";
const errorClass =
  "mt-2 rounded-xl border border-red-500/30 bg-red-500/[0.06] px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300";

export function RoomTopicPanel({
  room,
  isHost,
  pending,
  error,
  onStepAction,
}: {
  room: RoomStateDto;
  isHost: boolean;
  pending: boolean;
  error: string;
  onStepAction: (body: { type: "step"; stepIndex?: number; delta?: number }) => void;
}) {
  const stepCount = Math.max(1, room.stepCount);
  const stepIndex = Math.min(stepCount - 1, Math.max(0, room.stepIndex));
  const stepLabel = getStepLabel(stepIndex, stepCount);
  const stepSuffix = stepLabel !== `Step ${stepIndex + 1}` ? stepLabel : "";
  const progressPercent = Math.round(((stepIndex + 1) / stepCount) * 100);

  return (
    <section
      aria-labelledby="room-topic-heading"
      className="relative min-w-0 overflow-hidden rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="csc-kicker">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Shared topic &amp; steps
          </p>
          <h2
            id="room-topic-heading"
            className="mt-3 break-words text-2xl font-extrabold leading-[0.98] tracking-[-0.04em] text-foreground sm:text-[1.75rem]"
          >
            {room.topicTitle}
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
            <span className="font-medium">{room.topicDomain ?? "Custom topic"}</span>
            <span aria-hidden="true">·</span>
            <span className="min-w-0 break-all font-mono">{room.topicPath}</span>
          </p>
        </div>
        <a
          href={room.topicPath}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)]"
        >
          Open topic
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">
            Step {stepIndex + 1} of {stepCount}
            {stepSuffix ? (
              <span className="ml-1.5 font-normal text-muted-foreground">· {stepSuffix}</span>
            ) : null}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {progressPercent}%
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Session step progress"
          aria-valuemin={1}
          aria-valuemax={stepCount}
          aria-valuenow={stepIndex + 1}
          aria-valuetext={`Step ${stepIndex + 1} of ${stepCount}`}
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          Step {stepIndex + 1} of {stepCount}: {stepLabel}
        </p>

        <div
          role={isHost ? "group" : undefined}
          aria-label={isHost ? "Jump to a step" : undefined}
          className="mt-4 flex flex-wrap items-center gap-1.5"
        >
          {Array.from({ length: stepCount }, (_, index) => {
            const current = index === stepIndex;
            const completed = index < stepIndex;
            const stateClass = current
              ? "border-foreground bg-foreground text-background"
              : completed
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-[var(--csc-line-strong)] bg-transparent text-muted-foreground";
            if (isHost) {
              return (
                <button
                  key={index}
                  type="button"
                  disabled={pending}
                  aria-current={current ? "step" : undefined}
                  aria-label={`Go to step ${index + 1}: ${getStepLabel(index, stepCount)}`}
                  onClick={() => onStepAction({ type: "step", stepIndex: index })}
                  className={`focus-ring flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[11px] font-semibold transition-colors hover:bg-[var(--csc-surface-2)] disabled:pointer-events-none disabled:opacity-50 ${stateClass}`}
                >
                  {index + 1}
                </button>
              );
            }
            return (
              <span
                key={index}
                aria-hidden="true"
                className={`flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[11px] font-semibold ${stateClass}`}
              >
                {index + 1}
              </span>
            );
          })}
        </div>
      </div>

      {isHost ? (
        <div className="mt-6 space-y-3 border-t border-[var(--csc-line)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Crown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Host controls
            </p>
            {pending ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Loader2
                  className="h-3 w-3 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                Syncing…
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || stepIndex <= 0}
              onClick={() => onStepAction({ type: "step", delta: -1 })}
              className={controlButtonClass}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={pending || stepIndex >= stepCount - 1}
              onClick={() => onStepAction({ type: "step", delta: 1 })}
              className={controlButtonClass}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={pending || stepIndex === 0}
              onClick={() => onStepAction({ type: "step", stepIndex: 0 })}
              className={controlButtonClass}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Everyone in the room follows the step you pick. Changes sync within a couple of seconds.
          </p>
          {error ? (
            <p role="alert" className={errorClass}>
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-6 border-t border-[var(--csc-line)] pt-5 text-xs text-muted-foreground">
          The host controls the shared step. It updates for everyone automatically.
        </p>
      )}
    </section>
  );
}
