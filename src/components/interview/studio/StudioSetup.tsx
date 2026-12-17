"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  History,
  Play,
  RotateCcw,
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
import { formatStudioDate, scoreToneClass } from "./studio-helpers";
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

const PRIMARY_BUTTON =
  "csc-btn csc-btn-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const SECONDARY_BUTTON =
  "csc-btn csc-btn-ghost disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const SMALL_PRIMARY_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[var(--csc-accent)] px-4 text-xs font-bold text-[var(--csc-accent-ink)] transition-[transform,filter] hover:-translate-y-px hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const SMALL_SECONDARY_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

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
      return "Mixed sessions use each question's own round rubric.";
    }
    return `Scored on ${getRubric(round).criteria.map((criterion) => criterion.label).join(" · ")}.`;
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

  const heroStats = [
    { label: "Tracks", value: STUDIO_TRACKS.length },
    { label: "Prompts", value: STUDIO_PROMPTS.length },
    { label: "Rounds", value: STUDIO_ROUND_CHOICES.length },
  ];

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Hero */}
      <section aria-labelledby="studio-hero-title">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end lg:gap-16">
          <div className="min-w-0">
            <p className="csc-kicker csc-rise">Interview practice, local-first</p>
            <h1
              id="studio-hero-title"
              className="csc-display csc-rise csc-rise-1 mt-5 text-[clamp(2.1rem,4.1vw,3.3rem)] leading-[1.08]"
            >
              Mock Interview <span className="text-primary">Studio</span>
            </h1>
            <p className="csc-lede csc-rise csc-rise-2 mt-7">
              Rehearse role-specific rounds against the clock, then score yourself on an anchored
              rubric.
            </p>
            <div className="csc-rise csc-rise-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#studio-setup" className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
                Build your session
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link href="/mock-interview" className={`${SECONDARY_BUTTON} w-full sm:w-auto`}>
                Classic timed practice
              </Link>
            </div>
          </div>

          <dl className="csc-rise csc-rise-2 grid grid-cols-3 gap-5 border-t border-[var(--csc-line)] pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {heroStats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="csc-display mt-1.5 text-3xl tabular-nums sm:text-4xl">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Resume in-progress draft */}
      {pendingDraft && draftInfo ? (
        <section
          aria-labelledby="studio-resume-title"
          className="border-y border-[var(--csc-line)] py-6 sm:py-7"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]">
                <TimerReset className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-primary">In progress</p>
                <h2
                  id="studio-resume-title"
                  className="mt-1 text-xl font-bold tracking-[-0.03em] text-foreground"
                >
                  Pick up where you left off
                </h2>
                <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">
                  {draftInfo.track.name} · {draftInfo.roundLabel} · {draftInfo.answered} of{" "}
                  {draftInfo.questionCount} answered · {draftInfo.remainingLabel}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onResumeDraft}
                className={`${PRIMARY_BUTTON} w-full sm:w-auto`}
              >
                Resume session
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onDiscardDraft}
                className={`${SECONDARY_BUTTON} w-full sm:w-auto`}
              >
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
        className="scroll-mt-24"
      >
        <div className="flex flex-col gap-4 border-b border-[var(--csc-line)] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="csc-kicker">Session builder</p>
            <h2
              id="studio-setup-title"
              className="csc-display mt-4 text-[clamp(2.2rem,4.6vw,3.6rem)]"
            >
              Build your session
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Pick a track, a round and a length. Drafts and reports stay in this browser.
          </p>
        </div>

        <div className="mt-9 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
          <div className="min-w-0 space-y-10">
            {/* Track */}
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold text-foreground">Choose your track</legend>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
                      <span
                        className={`flex h-full flex-col rounded-2xl border p-4 transition-[border-color,background-color,box-shadow] duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none sm:p-5 ${
                          selected
                            ? "border-foreground bg-[var(--csc-surface)] shadow-[0_24px_50px_-40px_var(--csc-glow)]"
                            : "border-[var(--csc-line)] bg-transparent hover:border-[var(--csc-line-strong)] hover:bg-[color-mix(in_srgb,var(--csc-surface)_50%,transparent)]"
                        }`}
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-3">
                            <span
                              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                selected
                                  ? "border-transparent bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                                  : "border-[var(--csc-line)] text-muted-foreground"
                              }`}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[15px] font-bold leading-tight text-foreground">
                                {track.name}
                              </span>
                              <span className="mt-1 block text-xs text-muted-foreground">
                                {track.style} · {track.styleNote}
                              </span>
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              selected
                                ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                                : "border-[var(--csc-line-strong)] bg-transparent text-transparent"
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        </span>
                        <span className="mt-3 block text-xs leading-relaxed text-muted-foreground">
                          {track.tagline}
                        </span>
                        <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          <span>{track.rounds.coding.length} coding</span>
                          <span aria-hidden="true">·</span>
                          <span>{track.rounds["system-design"].length} design</span>
                          <span aria-hidden="true">·</span>
                          <span>{track.rounds.behavioral.length} behavioral</span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {TRACK_STYLE_DISCLAIMER}
              </p>
            </fieldset>

            {/* Round */}
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold text-foreground">Pick a round type</legend>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
                      <span
                        className={`flex h-full flex-col rounded-2xl border p-4 transition-[border-color,background-color] duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none ${
                          selected
                            ? "border-foreground bg-[var(--csc-surface)]"
                            : "border-[var(--csc-line)] bg-transparent hover:border-[var(--csc-line-strong)] hover:bg-[color-mix(in_srgb,var(--csc-surface)_50%,transparent)]"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                selected ? "text-primary" : "text-muted-foreground"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-bold text-foreground">
                              {STUDIO_ROUND_LABELS[choice]}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              selected
                                ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                                : "border-[var(--csc-line-strong)] text-transparent"
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        </span>
                        <span className="mt-2.5 block text-xs leading-relaxed text-muted-foreground">
                          {STUDIO_ROUND_DESCRIPTIONS[choice]}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{rubricPreview}</p>
            </fieldset>

            {/* Count + nickname */}
            <div className="grid gap-8 sm:grid-cols-2">
              <fieldset className="min-w-0">
                <legend className="text-sm font-semibold text-foreground">
                  Number of questions
                </legend>
                <div className="mt-4 flex flex-wrap gap-2">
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
                        <span
                          className={`inline-flex h-11 min-w-11 items-center justify-center rounded-full border px-4 text-sm font-bold tabular-nums transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none ${
                            selected
                              ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                              : "border-[var(--csc-line-strong)] bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                          }`}
                        >
                          {value}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {count} {count === 1 ? "question" : "questions"} · about{" "}
                  <span className="font-semibold text-foreground">{estimateLabel}</span> ·{" "}
                  {poolSize} prompts in this pool.
                </p>
              </fieldset>

              <div className="min-w-0">
                <label htmlFor="studio-nickname" className="text-sm font-semibold text-foreground">
                  Nickname (optional)
                </label>
                <input
                  id="studio-nickname"
                  type="text"
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  maxLength={MAX_NICKNAME_LENGTH}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Shown on your report"
                  aria-describedby="studio-nickname-help studio-nickname-count"
                  className="mt-4 h-11 w-full rounded-full border border-[var(--csc-line-strong)] bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-[var(--csc-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
                <div className="mt-2 flex items-start justify-between gap-3">
                  <p id="studio-nickname-help" className="text-xs leading-relaxed text-muted-foreground">
                    Optional — appears on reports and share links.
                  </p>
                  <p
                    id="studio-nickname-count"
                    className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground"
                  >
                    {nickname.length}/{MAX_NICKNAME_LENGTH}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Summary + start */}
          <aside
            aria-label="Session summary"
            className="min-w-0 rounded-3xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_72%,transparent)] p-5 backdrop-blur-sm lg:sticky lg:top-24 lg:self-start lg:p-6"
          >
            <p className="csc-kicker">Your session</p>
            <p className="mt-4 text-xs text-muted-foreground">
              {STUDIO_ROUND_LABELS[round]} round
            </p>
            <p className="mt-1 text-2xl font-bold leading-tight tracking-[-0.03em] text-foreground">
              {selectedTrack.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedTrack.style} · {selectedTrack.styleNote}
            </p>

            <dl className="mt-5 divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)] text-sm">
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Questions</dt>
                <dd className="font-semibold tabular-nums text-foreground">{count}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Estimated time</dt>
                <dd className="font-semibold tabular-nums text-foreground">{estimateLabel}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Prompt pool</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {poolSize} prompts
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Rubric</dt>
                <dd className="max-w-[11rem] text-right text-xs leading-snug text-foreground">
                  {round === "mixed"
                    ? "Per-question round"
                    : `${getRubric(round).criteria.length} criteria`}
                </dd>
              </div>
            </dl>

            <button type="button" onClick={handleStart} className={`${PRIMARY_BUTTON} mt-5 w-full`}>
              <Play className="h-4 w-4" aria-hidden="true" />
              Start mock session
            </button>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The countdown is the sum of your question budgets.
            </p>
          </aside>
        </div>
      </section>

      {/* Saved sessions */}
      <section
        id="studio-history"
        aria-labelledby="studio-history-title"
        className="border-t border-[var(--csc-line)] pt-9"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="csc-kicker">Local archive</p>
            <h2
              id="studio-history-title"
              className="csc-display mt-4 text-[clamp(2rem,4vw,3rem)]"
            >
              Saved sessions
            </h2>
          </div>
          {historyLoaded && history.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Last {history.length} of 10 · stored in this browser
            </p>
          ) : null}
        </div>

        {!historyLoaded ? (
          <p className="mt-6 text-sm text-muted-foreground">Loading saved sessions…</p>
        ) : history.length === 0 ? (
          <div className="mt-6 flex flex-col gap-3 border-t border-[var(--csc-line)] pt-6 sm:flex-row sm:items-center">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] text-muted-foreground">
              <History className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground">No saved sessions yet</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Finish a session and its private report lands here.
              </p>
            </div>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)]">
            {history.map((report) => {
              const track = getTrack(report.trackId);
              const pendingDelete = deleteCandidateId === report.id;
              return (
                <li key={report.id} className="py-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] text-foreground">
                        <TrackIcon trackId={report.trackId} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h3 className="text-base font-bold tracking-[-0.02em] text-foreground">
                            {track.name}
                          </h3>
                          <RoundBadge round={report.round} />
                          {report.nickname ? (
                            <span className="max-w-full break-words text-xs text-muted-foreground">
                              · {report.nickname}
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
                        className={`mr-1 inline-flex items-baseline gap-1.5 text-sm font-bold tabular-nums ${scoreToneClass(
                          report.overall,
                        )}`}
                      >
                        <span className="csc-display text-2xl leading-none">{report.overall}%</span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          self-scored
                        </span>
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
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:text-rose-300"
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
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--csc-line)] text-muted-foreground transition-colors hover:border-rose-500/40 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:hover:text-rose-300"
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
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Reports stay on this device, shared only when you copy a link.
        </p>
      </section>
    </div>
  );
}
