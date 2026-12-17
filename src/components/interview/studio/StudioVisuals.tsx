"use client";

import type { LucideIcon } from "lucide-react";
import {
  Code2,
  GraduationCap,
  Layers,
  MessageSquare,
  Monitor,
  Network,
  Server,
  Shuffle,
} from "lucide-react";
import {
  STUDIO_DIFFICULTY_LABELS,
  STUDIO_ROUND_LABELS,
  type StudioDifficulty,
  type StudioRoundChoice,
  type TrackId,
} from "@/lib/interview-studio";
import { scoreToneClass, scoreToneStrokeClass } from "./studio-helpers";

export const TRACK_ICONS: Record<TrackId, LucideIcon> = {
  "frontend-engineer": Monitor,
  "backend-engineer": Server,
  "systems-infra-engineer": Network,
  "fullstack-engineer": Layers,
  "new-grad-generalist": GraduationCap,
};

export const ROUND_ICONS: Record<StudioRoundChoice, LucideIcon> = {
  coding: Code2,
  "system-design": Network,
  behavioral: MessageSquare,
  mixed: Shuffle,
};

export function TrackIcon({
  trackId,
  className = "h-4 w-4",
}: {
  trackId: TrackId;
  className?: string;
}) {
  const Icon = TRACK_ICONS[trackId];
  return <Icon className={className} aria-hidden="true" />;
}

export function RoundBadge({
  round,
  className = "",
}: {
  round: StudioRoundChoice;
  className?: string;
}) {
  const Icon = ROUND_ICONS[round];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-[var(--csc-muted)] ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {STUDIO_ROUND_LABELS[round]}
    </span>
  );
}

export function DifficultyBadge({
  difficulty,
  className = "",
}: {
  difficulty: StudioDifficulty;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-[var(--csc-muted)] ${className}`}
    >
      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[var(--csc-accent)]" />
      {STUDIO_DIFFICULTY_LABELS[difficulty]}
    </span>
  );
}

export function ScoreRing({
  score,
  label = "Overall self-assessed score",
  size = "lg",
}: {
  score: number;
  label?: string;
  size?: "lg" | "sm";
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(Number.isFinite(score) ? score : 0)));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const isLarge = size === "lg";
  return (
    <div
      role="img"
      aria-label={`${label}: ${clamped} out of 100`}
      className={
        isLarge
          ? "relative h-40 w-40 shrink-0 sm:h-48 sm:w-48"
          : "relative h-16 w-16 shrink-0"
      }
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth={isLarge ? 5 : 8}
          className="stroke-[var(--csc-line)]"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth={isLarge ? 5 : 8}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={`${scoreToneStrokeClass(clamped)} transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`${isLarge ? "csc-display text-4xl sm:text-5xl" : "font-display text-base font-bold"} tabular-nums ${scoreToneClass(clamped)}`}
        >
          {clamped}%
        </span>
        {isLarge ? (
          <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--csc-muted)]">
            Readiness
          </span>
        ) : null}
      </div>
    </div>
  );
}
