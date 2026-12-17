"use client";

import { Mic } from "lucide-react";
import {
  formatVoiceDuration,
  getPacingFeedback,
  getTopFillers,
  type PacingTone,
  type VoiceMetrics,
} from "@/lib/interview-voice";
import { STUDIO_EYEBROW_CLASS } from "./studio-helpers";

const PACING_TONE_CLASSES: Record<PacingTone, string> = {
  steady: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  slow: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  brisk: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  unknown: "border-border bg-secondary/50 text-muted-foreground",
};

interface VoiceDeliveryCardProps {
  metrics: VoiceMetrics;
  heading?: string;
}

export function VoiceDeliveryCard({
  metrics,
  heading = "Voice delivery",
}: VoiceDeliveryCardProps) {
  const pacing = getPacingFeedback(metrics.wordsPerMinute);
  const topFillers = getTopFillers(metrics.fillerCounts, 3);

  return (
    <div className="rounded-xl border border-border/80 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className={STUDIO_EYEBROW_CLASS}>{heading}</h4>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${PACING_TONE_CLASSES[pacing.tone]}`}
        >
          {pacing.label}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Words
          </dt>
          <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
            {metrics.wordCount}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Pace
          </dt>
          <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
            {metrics.wordsPerMinute > 0 ? `${metrics.wordsPerMinute}` : "—"}
            <span className="ml-1 text-[11px] font-medium text-muted-foreground">wpm</span>
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Speaking time
          </dt>
          <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
            {formatVoiceDuration(metrics.speakingSeconds)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Fillers
          </dt>
          <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
            {metrics.fillerTotal}
          </dd>
        </div>
      </dl>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {topFillers.length > 0 ? (
          <>
            Top fillers:{" "}
            <span className="font-medium text-foreground">
              {topFillers.map((filler) => `${filler.label} ×${filler.count}`).join(", ")}
            </span>
          </>
        ) : (
          "No common filler words detected."
        )}
      </p>

      {metrics.pauseCount !== undefined || metrics.longestSentenceWords !== undefined ? (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {metrics.pauseCount !== undefined
            ? `${metrics.pauseCount} ${metrics.pauseCount === 1 ? "pause" : "pauses"} between segments`
            : ""}
          {metrics.pauseCount !== undefined && metrics.longestSentenceWords !== undefined
            ? " · "
            : ""}
          {metrics.longestSentenceWords !== undefined
            ? `Longest sentence: ${metrics.longestSentenceWords} ${metrics.longestSentenceWords === 1 ? "word" : "words"}`
            : ""}
        </p>
      ) : null}

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{pacing.message}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        Local browser speech-to-text estimate — transcription can miss or mishear words.
      </p>
    </div>
  );
}

export function PracticeOutLoudCard({ variant = "scoring" }: { variant?: "scoring" | "report" }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-background/50 p-4">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-foreground">
          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
          Practice out loud
        </h4>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {variant === "report"
          ? "No voice delivery metrics were recorded for this session. Speaking answers aloud is a quick way to rehearse pacing and structure."
          : "No voice take was recorded for this answer. Speaking it aloud is a quick way to rehearse pacing and structure."}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
        <li>
          Use the &ldquo;Record voice answer&rdquo; button during a live session; speech is
          transcribed in your browser and CSCosmos never stores or uploads audio.
        </li>
        <li>Aim for a conversational pace of about 110–170 words per minute.</li>
        <li>
          Replace filler words like &ldquo;um&rdquo;, &ldquo;like&rdquo;, or &ldquo;you
          know&rdquo; with a short pause.
        </li>
        <li>Say your opening and closing sentence out loud before typing notes.</li>
      </ul>
    </div>
  );
}

export function AiFeedbackCard({
  feedback,
  truncated,
}: {
  feedback: string;
  truncated?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border/80 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className={STUDIO_EYEBROW_CLASS}>AI feedback (BYO key)</h4>
        <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          Provider-generated
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
        {feedback}
      </p>
      {truncated ? (
        <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
          Shortened to fit report limits.
        </p>
      ) : null}
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        AI-generated feedback can be inaccurate; use your own judgment.
      </p>
    </div>
  );
}
