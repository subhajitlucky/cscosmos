"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  History,
  ListChecks,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  TimerReset,
  Trash2,
  X,
} from "lucide-react";
import {
  MAX_NICKNAME_LENGTH,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  STUDIO_PROMPTS,
  STUDIO_ROUND_CHOICES,
  STUDIO_ROUND_DESCRIPTIONS,
  STUDIO_ROUND_LABELS,
  STUDIO_TRACKS,
  TRACK_STYLE_DISCLAIMER,
  estimateSessionMinutes,
  formatDuration,
  getPromptsForTrackRound,
  getRemainingSeconds,
  getRubric,
  getTrack,
  type StudioReport,
  type StudioRoundChoice,
  type StudioSession,
  type TrackId,
} from "@/lib/interview-studio";
import {
  ROUND_ICONS,
  RoundBadge,
  TRACK_ICONS,
  TrackIcon,
} from "./StudioVisuals";
import {
  formatStudioDate,
  scoreToneClass,
  STUDIO_EYEBROW_CLASS,
} from "./studio-helpers";
import type { StudioDraft } from "./studio-draft";

export interface StudioStartConfig {
  trackId: TrackId;
  round: StudioRoundChoice;
  count: number;
  nickname: string;
}

interface StudioSetupProps {
  onStart: (config: StudioStartConfig) => void;
  history: StudioReport[];
  historyLoaded: boolean;
  onOpenReport: (report: StudioReport) => void;
  onRetakeReport: (report: StudioReport) => void;
  onDeleteReport: (id: string) => void;
  pendingDraft: { draft: StudioDraft; session: StudioSession } | null;
  onResumeDraft: () => void;
  onDiscardDraft: () => void;
}

const QUESTION_COUNTS = Array.from(
  { length: MAX_QUESTIONS - MIN_QUESTIONS + 1 },
  (_value, index) => MIN_QUESTIONS + index,
);

const SESSION_STEPS = [
  {
    icon: Target,
    title: "Choose track & round",
    body: "Five role archetypes, each with coding, system design, behavioral or mixed prompts.",
  },
  {
    icon: Clock3,
    title: "Answer against the clock",
    body: "One overall countdown, per-question budgets and notes that autosave in this browser.",
  },
  {
    icon: ListChecks,
    title: "Self-score & share",
    body: "Anchored 1–5 rubrics become a weighted score, strengths, growth areas and a private link.",
  },
] as const;

const PRIMARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";
const SECONDARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const SMALL_PRIMARY_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const SMALL_SECONDARY_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function StudioSetup({
  onStart,
  history,
  historyLoaded,
  onOpenReport,
  onRetakeReport,
  onDeleteReport,
  pendingDraft,
  onResumeDraft,
  onDiscardDraft,
}: StudioSetupProps) {
  const [trackId, setTrackId] = useState<TrackId>("frontend-engineer");
  const [round, setRound] = useState<StudioRoundChoice>("coding");
  const [count, setCount] = useState(3);
  const [nickname, setNickname] = useState("");
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(null);

  const selectedTrack = getTrack(trackId);
  const estimate = useMemo(
    () => estimateSessionMinutes(trackId, round, count),
    [trackId, round, count],
  );
  const poolSize = useMemo(
    () => getPromptsForTrackRound(trackId, round).length,
    [trackId, round],
  );
  const estimateLabel =
    estimate.min === estimate.max ? `${estimate.min} min` : `${estimate.min}–${estimate.max} min`;

  const rubricPreview = useMemo(() => {
    if (round === "mixed") {
      return "Mixed sessions use the rubric for each question's own round — coding, system design or behavioral.";
    }
    return `Scored on: ${getRubric(round).criteria.map((criterion) => criterion.label).join(" · ")}`;
  }, [round]);

  const handleStart = () => {
    onStart({ trackId, round, count, nickname: nickname.trim() });
  };

  const draftInfo = useMemo(() => {
    if (!pendingDraft) return null;
    const { draft, session } = pendingDraft;
    const answered = session.questions.filter(
      (question) => (draft.answers[question.id] ?? "").trim().length > 0,
    ).length;
    const expired =
      draft.phase === "active" && getRemainingSeconds(draft.deadlineMs, Date.now()) === 0;
    return {
      track: getTrack(session.trackId),
      roundLabel: STUDIO_ROUND_LABELS[session.round],
      questionCount: session.questions.length,
      answered,
      expired,
      remainingLabel:
        draft.phase === "active"
          ? expired
            ? "time is up — resume to self-score"
            : `${formatDuration(getRemainingSeconds(draft.deadlineMs, Date.now()))} remaining`
          : `scoring question ${draft.scoringIndex + 1} of ${session.questions.length}`,
      phase: draft.phase,
    };
  }, [pendingDraft]);

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Hero */}
      <section aria-labelledby="studio-hero-title">
        <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card/70 p-6 shadow-[0_30px_80px_-50px_hsl(var(--foreground)/0.45)] sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(hsl(var(--foreground)/0.07)_1px,transparent_1px)] [background-size:22px_22px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl"
          />

          <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div className="min-w-0">
              <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Free · Local-first · No account
              </p>
              <h1
                id="studio-hero-title"
                className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
              >
                Mock Interview{" "}
                <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-600 bg-clip-text text-transparent dark:from-emerald-300 dark:via-teal-200 dark:to-sky-300">
                  Studio
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Walk in ready. Rehearse role-specific coding, system design and behavioral rounds
                with a real countdown, anchored rubrics and a self-assessment report you control.
              </p>

              <ul className="mt-5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {["Free forever", "Runs in this browser", "Share only when you choose"].map(
                  (item) => (
                    <li
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1"
                    >
                      <Check
                        className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ),
                )}
              </ul>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#studio-setup" className={PRIMARY_BUTTON}>
                  Build your session
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link href="/mock-interview" className={SECONDARY_BUTTON}>
                  Classic timed practice
                </Link>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                No paywall and no sign-up. Drafts and reports stay in this browser&apos;s local
                storage unless you choose to copy a share link.
              </p>
            </div>

            <aside
              aria-label="How Mock Interview Studio works"
              className="rounded-2xl border border-border/80 bg-background/75 p-5 backdrop-blur-sm sm:p-6"
            >
              <p className={STUDIO_EYEBROW_CLASS}>The session loop</p>
              <ol className="mt-4 space-y-4">
                {SESSION_STEPS.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <li key={step.title} className="flex gap-3">
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-foreground font-mono text-[9px] font-bold text-background">
                          {index + 1}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{step.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-border/70 pt-4 text-center">
                <div>
                  <dt className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground">
                    Tracks
                  </dt>
                  <dd className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
                    {STUDIO_TRACKS.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground">
                    Prompts
                  </dt>
                  <dd className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
                    {STUDIO_PROMPTS.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground">
                    Rounds
                  </dt>
                  <dd className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
                    {STUDIO_ROUND_CHOICES.length}
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </section>

      {/* Resume in-progress draft */}
      {pendingDraft && draftInfo ? (
        <section
          aria-labelledby="studio-resume-title"
          className="glass-card relative overflow-hidden rounded-2xl border-emerald-500/30 p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <TimerReset className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                  In progress
                </p>
                <h2
                  id="studio-resume-title"
                  className="mt-1 text-lg font-semibold text-foreground"
                >
                  Pick up where you left off
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {draftInfo.track.name} · {draftInfo.roundLabel} · {draftInfo.answered} of{" "}
                  {draftInfo.questionCount} answered · {draftInfo.remainingLabel}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onResumeDraft} className={PRIMARY_BUTTON}>
                Resume session
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={onDiscardDraft} className={SECONDARY_BUTTON}>
                <X className="h-4 w-4" aria-hidden="true" />
                Discard
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Setup */}
      <section
        id="studio-setup"
        aria-labelledby="studio-setup-title"
        className="glass-card scroll-mt-24 rounded-3xl p-5 sm:p-7 lg:p-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={STUDIO_EYEBROW_CLASS}>Session builder</p>
            <h2
              id="studio-setup-title"
              className="mt-1.5 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Build your session
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Pick a track, a round type and how many questions to face. Prompts come from a
              seeded shuffle, so retakes feel fresh while staying reproducible.
            </p>
          </div>
          <p className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-border bg-background px-3 py-1 text-[11px] font-medium text-muted-foreground sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Nothing leaves this device
          </p>
        </div>

        <div className="mt-7 space-y-8">
          {/* Track */}
          <fieldset className="min-w-0">
            <legend className={`${STUDIO_EYEBROW_CLASS} w-full`}>
              1 · Choose your track
            </legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {STUDIO_TRACKS.map((track) => {
                const Icon = TRACK_ICONS[track.id];
                const selected = trackId === track.id;
                return (
                  <label key={track.id} className="relative block min-w-0 cursor-pointer">
                    <input
                      type="radio"
                      name="studio-track"
                      value={track.id}
                      checked={selected}
                      onChange={() => setTrackId(track.id)}
                      className="peer sr-only"
                    />
                    <span className="flex h-full flex-col rounded-2xl border border-border bg-background/60 p-4 transition-all hover:border-foreground/30 peer-checked:border-foreground/70 peer-checked:bg-secondary/60 peer-checked:shadow-[0_10px_30px_-18px_hsl(var(--foreground)/0.5)] peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none">
                      <span className="flex items-start justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-foreground">
                              {track.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                              {track.style} · {track.styleNote}
                            </span>
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-background text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </span>
                      <span className="mt-3 block text-xs leading-relaxed text-muted-foreground">
                        {track.tagline}
                      </span>
                      <span className="mt-3 flex flex-wrap gap-1.5">
                        {track.focus.slice(0, 3).map((item) => (
                          <span
                            key={item}
                            className="rounded-full border border-border/80 bg-card/70 px-2 py-0.5 text-[10px] text-muted-foreground"
                          >
                            {item}
                          </span>
                        ))}
                      </span>
                      <span className="mt-3 block border-t border-border/60 pt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        {track.rounds.coding.length} coding · {track.rounds["system-design"].length}{" "}
                        design · {track.rounds.behavioral.length} behavioral
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
              {TRACK_STYLE_DISCLAIMER}
            </p>
          </fieldset>

          {/* Round */}
          <fieldset className="min-w-0">
            <legend className={`${STUDIO_EYEBROW_CLASS} w-full`}>2 · Pick a round type</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STUDIO_ROUND_CHOICES.map((choice) => {
                const Icon = ROUND_ICONS[choice];
                const selected = round === choice;
                return (
                  <label key={choice} className="relative block min-w-0 cursor-pointer">
                    <input
                      type="radio"
                      name="studio-round"
                      value={choice}
                      checked={selected}
                      onChange={() => setRound(choice)}
                      className="peer sr-only"
                    />
                    <span className="flex h-full flex-col rounded-2xl border border-border bg-background/60 p-4 transition-all hover:border-foreground/30 peer-checked:border-foreground/70 peer-checked:bg-secondary/60 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none">
                      <span className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                            selected
                              ? "border-foreground bg-foreground text-background"
                              : "border-border bg-background text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </span>
                      <span className="mt-3 text-sm font-semibold text-foreground">
                        {STUDIO_ROUND_LABELS[choice]}
                      </span>
                      <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {STUDIO_ROUND_DESCRIPTIONS[choice]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="mt-3 rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              {rubricPreview}
            </p>
          </fieldset>

          {/* Count + nickname */}
          <div className="grid gap-7 lg:grid-cols-2">
            <fieldset className="min-w-0">
              <legend className={`${STUDIO_EYEBROW_CLASS} w-full`}>
                3 · Number of questions
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUESTION_COUNTS.map((value) => {
                  const selected = count === value;
                  return (
                    <label key={value} className="relative cursor-pointer">
                      <input
                        type="radio"
                        name="studio-count"
                        value={value}
                        checked={selected}
                        onChange={() => setCount(value)}
                        className="peer sr-only"
                      />
                      <span className="inline-flex h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-semibold text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none">
                        {value}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                {count} {count === 1 ? "question" : "questions"} · estimated{" "}
                <span className="font-semibold text-foreground">{estimateLabel}</span> total ·{" "}
                {poolSize} curated prompts in this pool. The session countdown is the sum of your
                selected question budgets.
              </p>
            </fieldset>

            <div className="min-w-0">
              <label htmlFor="studio-nickname" className={STUDIO_EYEBROW_CLASS}>
                4 · Nickname (optional)
              </label>
              <input
                id="studio-nickname"
                type="text"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                maxLength={MAX_NICKNAME_LENGTH}
                autoComplete="off"
                spellCheck={false}
                placeholder="e.g. Alex, or leave blank"
                aria-describedby="studio-nickname-help studio-nickname-count"
                className="mt-3 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
              <p
                id="studio-nickname-help"
                className="mt-2 text-xs leading-relaxed text-muted-foreground"
              >
                Shown on your report and in shared links. Leave blank to stay anonymous — never
                enter details you would not want encoded in a link.
              </p>
              <p
                id="studio-nickname-count"
                className="mt-1 text-right font-mono text-[10px] text-muted-foreground"
              >
                {nickname.length}/{MAX_NICKNAME_LENGTH}
              </p>
            </div>
          </div>

          {/* Summary + start */}
          <div className="flex flex-col gap-4 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{selectedTrack.name}</span> ·{" "}
              {STUDIO_ROUND_LABELS[round]} · {count} {count === 1 ? "question" : "questions"} ·{" "}
              {estimateLabel}
            </div>
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-6 text-sm font-semibold text-background shadow-[0_14px_34px_-16px_hsl(var(--foreground)/0.7)] transition-all hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Start mock session
            </button>
          </div>
        </div>
      </section>

      {/* Saved sessions */}
      <section id="studio-history" aria-labelledby="studio-history-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className={STUDIO_EYEBROW_CLASS}>Local archive</p>
            <h2
              id="studio-history-title"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground"
            >
              Saved sessions
            </h2>
          </div>
          {historyLoaded && history.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Showing {history.length} of up to 10 · stored in this browser
            </p>
          ) : null}
        </div>

        {!historyLoaded ? (
          <div className="glass-card rounded-2xl p-6 text-sm text-muted-foreground">
            Loading saved sessions…
          </div>
        ) : history.length === 0 ? (
          <div className="glass-card flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50 text-muted-foreground">
              <History className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground">No saved sessions yet</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Finish a session and its report lands here automatically. Reports stay in this
                browser — nothing is uploaded and there is no account to lose.
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {history.map((report) => {
              const track = getTrack(report.trackId);
              const pendingDelete = deleteCandidateId === report.id;
              return (
                <li key={report.id} className="glass-card rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50 text-foreground">
                        <TrackIcon trackId={report.trackId} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-foreground">{track.name}</h3>
                          <RoundBadge round={report.round} />
                          {report.nickname ? (
                            <span className="max-w-full truncate rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                              {report.nickname}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {formatStudioDate(report.createdAt)} · {report.questions.length}{" "}
                          {report.questions.length === 1 ? "question" : "questions"} · spent{" "}
                          {formatDuration(report.durationSeconds)} of{" "}
                          {formatDuration(report.totalMinutes * 60)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <span
                        aria-label={`Self-assessed score ${report.overall} out of 100`}
                        className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold tabular-nums ${scoreToneClass(
                          report.overall,
                        )}`}
                      >
                        {report.overall}%
                        <span className="font-normal text-muted-foreground">self-scored</span>
                      </span>
                      {pendingDelete ? (
                        <div
                          role="group"
                          aria-label="Confirm delete report"
                          className="flex flex-wrap items-center gap-2"
                        >
                          <span className="text-xs text-muted-foreground">
                            Delete this report?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteReport(report.id);
                              setDeleteCandidateId(null);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteCandidateId(null)}
                            className={SMALL_SECONDARY_BUTTON}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenReport(report)}
                            className={SMALL_PRIMARY_BUTTON}
                          >
                            Open report
                          </button>
                          <button
                            type="button"
                            onClick={() => onRetakeReport(report)}
                            className={SMALL_SECONDARY_BUTTON}
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Retake
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteCandidateId(report.id)}
                            aria-label={`Delete saved report from ${formatStudioDate(report.createdAt)}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-rose-500/40 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Saved reports live under the{" "}
          <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[11px]">
            cscosmos:interview-studio:history:v1
          </code>{" "}
          local key. Deleting a report removes it from this browser only.
        </p>
      </section>

      <footer className="flex flex-col gap-2 border-t border-border/60 pt-6 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>Free, local-first interview practice. No accounts, paywalls, or server-side report storage.</p>
        <p className="flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Stored on this device · shared only when you copy a link.
        </p>
      </footer>
    </div>
  );
}
