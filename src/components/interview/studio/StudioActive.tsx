"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Mic,
  Save,
  Square,
  X,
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
import { countNoteWords, scrollPageToTop } from "./studio-helpers";
import type { DraftStatus, FinishReason } from "./studio-draft";
import {
  DEFAULT_VOICE_LANGUAGE,
  INITIAL_VOICE_STATE,
  VOICE_LANGUAGES,
  appendTranscript,
  applyTranscriptEvent,
  computeVoiceMetrics,
  createSpeechRecognition,
  createTranscriptState,
  formatVoiceDuration,
  formatVoiceMetricsSummary,
  getFinalTranscript,
  getInterimTranscript,
  getPreviewTranscript,
  isSpeechRecognitionSupported,
  recomputeVoiceMetrics,
  reduceVoiceState,
  type SpeechRecognitionLike,
  type TranscriptState,
  type VoiceAction,
  type VoiceMetrics,
  type VoiceSegment,
  type VoiceState,
} from "@/lib/interview-voice";

interface StudioActiveProps {
  session: StudioSession;
  nickname: string;
  index: number;
  answers: Record<string, string>;
  voice: Record<string, VoiceMetrics>;
  deadlineMs: number;
  draftStatus: DraftStatus;
  onIndexChange: (index: number) => void;
  onAnswerChange: (questionId: string, value: string) => void;
  onVoiceChange: (questionId: string, metrics: VoiceMetrics | null) => void;
  onFinish: (reason: FinishReason) => void;
}

const PRIMARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--csc-accent)] px-5 text-sm font-bold text-[var(--csc-accent-ink)] transition-[transform,filter] hover:-translate-y-px hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:hover:translate-y-0";
const SECONDARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--csc-line-strong)] px-4 text-sm font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";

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
  voice,
  deadlineMs,
  draftStatus,
  onIndexChange,
  onAnswerChange,
  onVoiceChange,
  onFinish,
}: StudioActiveProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tipsOpen, setTipsOpen] = useState<Record<string, boolean>>({});
  const [confirmFinish, setConfirmFinish] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [voiceState, setVoiceState] = useState<VoiceState>(INITIAL_VOICE_STATE);
  const [recognitionSupported, setRecognitionSupported] = useState<boolean | null>(null);
  const [language, setLanguage] = useState(DEFAULT_VOICE_LANGUAGE);
  const [previewFinal, setPreviewFinal] = useState("");
  const [previewInterim, setPreviewInterim] = useState("");
  const [liveElapsed, setLiveElapsed] = useState(0);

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

  /* --------------------------- Voice dictation --------------------------- */
  const voiceStateRef = useRef<VoiceState>(INITIAL_VOICE_STATE);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef<TranscriptState>(createTranscriptState());
  const preRecordingTextRef = useRef("");
  const stopIntentRef = useRef<"keep" | "discard" | null>(null);
  const stopRequestedAtRef = useRef(0);
  const failedRef = useRef(false);
  const segmentStartMsRef = useRef(0);
  const segmentTimelineStartRef = useRef(0);
  const stopTimerRef = useRef<number | null>(null);
  const recordingLogRef = useRef<
    Record<string, { originMs: number; segments: VoiceSegment[] }>
  >({});
  const lastPromptIdRef = useRef(prompt.id);
  const languageRef = useRef(language);
  languageRef.current = language;
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const promptRef = useRef(prompt);
  promptRef.current = prompt;
  const onAnswerChangeRef = useRef(onAnswerChange);
  onAnswerChangeRef.current = onAnswerChange;
  const onVoiceChangeRef = useRef(onVoiceChange);
  onVoiceChangeRef.current = onVoiceChange;

  const transitionVoice = useCallback((action: VoiceAction) => {
    const next = reduceVoiceState(voiceStateRef.current, action);
    voiceStateRef.current = next;
    setVoiceState(next);
  }, []);

  const clearStopTimer = useCallback(() => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  const cancelActiveRecognition = useCallback(
    (resetUi: boolean) => {
      const rec = recognitionRef.current;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.onstart = null;
        try {
          if (typeof rec.abort === "function") rec.abort();
          else rec.stop();
        } catch {
          // The recognition instance may already be closed.
        }
        recognitionRef.current = null;
      }
      clearStopTimer();
      stopIntentRef.current = null;
      stopRequestedAtRef.current = 0;
      failedRef.current = false;
      transcriptRef.current = createTranscriptState();
      if (resetUi) {
        setPreviewFinal("");
        setPreviewInterim("");
        setLiveElapsed(0);
        const status = voiceStateRef.current.status;
        if (status === "listening" || status === "stopping") {
          transitionVoice({ type: "stopped" });
        } else if (status === "error") {
          transitionVoice({ type: "dismiss" });
        }
      }
    },
    [clearStopTimer, transitionVoice],
  );

  const finishSegment = useCallback(
    (intent: "keep" | "discard", questionId: string) => {
      clearStopTimer();
      const rec = recognitionRef.current;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.onstart = null;
        try {
          if (typeof rec.abort === "function") rec.abort();
        } catch {
          // Ignore cleanup failures.
        }
      }
      recognitionRef.current = null;

      const stopAt = stopRequestedAtRef.current > 0 ? stopRequestedAtRef.current : Date.now();
      const segSeconds = Math.max(0, (stopAt - segmentStartMsRef.current) / 1000);
      const voiceText = getPreviewTranscript(transcriptRef.current);

      if (intent === "keep") {
        const existing = answersRef.current[questionId] ?? "";
        const appended = appendTranscript(existing, voiceText);
        if (appended !== existing) {
          onAnswerChangeRef.current(questionId, appended);
        }
        const priorMetrics = voiceRef.current[questionId];
        const priorSpeaking = priorMetrics?.speakingSeconds ?? 0;
        let log = recordingLogRef.current[questionId];
        if (!log) {
          log = { originMs: segmentStartMsRef.current, segments: [] };
          recordingLogRef.current[questionId] = log;
        }
        if (segSeconds > 0) {
          const start = segmentTimelineStartRef.current;
          log.segments.push({ startSeconds: start, endSeconds: start + segSeconds });
        }
        if (segSeconds >= 0.1 || voiceText.trim().length > 0) {
          const totalSpeaking = priorSpeaking + segSeconds;
          const metrics = computeVoiceMetrics({
            transcript: appended,
            recordingSeconds: totalSpeaking,
            segments: log.segments,
          });
          onVoiceChangeRef.current(questionId, metrics);
        }
      } else {
        const current = answersRef.current[questionId] ?? "";
        if (current !== preRecordingTextRef.current) {
          onAnswerChangeRef.current(questionId, preRecordingTextRef.current);
        }
      }

      transcriptRef.current = createTranscriptState();
      stopIntentRef.current = null;
      stopRequestedAtRef.current = 0;
      failedRef.current = false;
      setPreviewFinal("");
      setPreviewInterim("");
      setLiveElapsed(0);
      transitionVoice({ type: "stopped" });
    },
    [clearStopTimer, transitionVoice],
  );

  const handleStartRecording = useCallback(() => {
    const status = voiceStateRef.current.status;
    if (status === "listening" || status === "stopping") return;
    const rec = createSpeechRecognition(languageRef.current);
    if (!rec) {
      transitionVoice({ type: "sync-support", supported: false });
      return;
    }

    const questionId = promptRef.current.id;
    preRecordingTextRef.current = answersRef.current[questionId] ?? "";
    transcriptRef.current = createTranscriptState();
    stopIntentRef.current = null;
    stopRequestedAtRef.current = 0;
    failedRef.current = false;
    clearStopTimer();
    setPreviewFinal("");
    setPreviewInterim("");
    setLiveElapsed(0);

    const now = Date.now();
    const priorSpeaking = voiceRef.current[questionId]?.speakingSeconds ?? 0;
    let log = recordingLogRef.current[questionId];
    if (!log) {
      log =
        priorSpeaking > 0
          ? {
              originMs: now - priorSpeaking * 1000,
              segments: [{ startSeconds: 0, endSeconds: priorSpeaking }],
            }
          : { originMs: now, segments: [] };
      recordingLogRef.current[questionId] = log;
    }
    segmentStartMsRef.current = now;
    segmentTimelineStartRef.current = Math.max(0, (now - log.originMs) / 1000);

    rec.onresult = (event) => {
      if (recognitionRef.current !== rec) return;
      transcriptRef.current = applyTranscriptEvent(transcriptRef.current, event);
      setPreviewFinal(getFinalTranscript(transcriptRef.current));
      setPreviewInterim(getInterimTranscript(transcriptRef.current));
    };
    rec.onerror = (event) => {
      if (recognitionRef.current !== rec) return;
      const code = typeof event?.error === "string" ? event.error : "unknown";
      if (code === "aborted" && stopIntentRef.current) return;
      failedRef.current = true;
      clearStopTimer();
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.onstart = null;
      try {
        if (typeof rec.abort === "function") rec.abort();
        else rec.stop();
      } catch {
        // Ignore cleanup failures.
      }
      recognitionRef.current = null;
      stopIntentRef.current = null;
      stopRequestedAtRef.current = 0;
      transcriptRef.current = createTranscriptState();
      setPreviewFinal("");
      setPreviewInterim("");
      setLiveElapsed(0);
      transitionVoice({ type: "error", code });
    };
    rec.onend = () => {
      if (recognitionRef.current !== rec) return;
      if (failedRef.current) return;
      const intent = stopIntentRef.current === "discard" ? "discard" : "keep";
      finishSegment(intent, questionId);
    };

    recognitionRef.current = rec;
    transitionVoice({ type: "start" });
    try {
      rec.start();
    } catch {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.onstart = null;
      recognitionRef.current = null;
      transcriptRef.current = createTranscriptState();
      setPreviewFinal("");
      setPreviewInterim("");
      setLiveElapsed(0);
      transitionVoice({ type: "error", code: "unknown" });
    }
  }, [clearStopTimer, finishSegment, transitionVoice]);

  const handleStopRecording = useCallback(
    (intent: "keep" | "discard") => {
      const status = voiceStateRef.current.status;
      if (status !== "listening" && status !== "stopping") return;
      if (stopIntentRef.current) return;
      const questionId = promptRef.current.id;
      stopIntentRef.current = intent;
      stopRequestedAtRef.current = Date.now();
      transitionVoice({ type: "stop" });
      const rec = recognitionRef.current;
      if (!rec) {
        finishSegment(intent, questionId);
        return;
      }
      clearStopTimer();
      try {
        rec.stop();
      } catch {
        finishSegment(intent, questionId);
        return;
      }
      stopTimerRef.current = window.setTimeout(() => {
        stopTimerRef.current = null;
        if (recognitionRef.current === rec) finishSegment(intent, questionId);
      }, 1500);
    },
    [clearStopTimer, finishSegment, transitionVoice],
  );

  useEffect(() => {
    const supported = isSpeechRecognitionSupported();
    setRecognitionSupported(supported);
    transitionVoice({ type: "sync-support", supported });
  }, [transitionVoice]);

  useEffect(() => {
    if (voiceState.status !== "listening" && voiceState.status !== "stopping") return;
    const tick = () => {
      const now = Date.now();
      const end =
        stopRequestedAtRef.current > 0
          ? Math.min(now, stopRequestedAtRef.current)
          : now;
      setLiveElapsed(Math.max(0, (end - segmentStartMsRef.current) / 1000));
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [voiceState.status]);

  useEffect(() => {
    if (lastPromptIdRef.current === prompt.id) return;
    lastPromptIdRef.current = prompt.id;
    cancelActiveRecognition(true);
  }, [prompt.id, cancelActiveRecognition]);

  useEffect(() => {
    return () => {
      cancelActiveRecognition(false);
    };
  }, [cancelActiveRecognition]);

  const isListening = voiceState.status === "listening";
  const isStopping = voiceState.status === "stopping";
  const isRecording = isListening || isStopping;
  const storedVoiceMetrics = voice[prompt.id];
  const savedVoiceMetrics = storedVoiceMetrics
    ? recomputeVoiceMetrics(storedVoiceMetrics, notes)
    : undefined;

  const timerIsCritical = expired || remaining <= 10;
  const timerIsWarning = !timerIsCritical && remaining <= 60;
  const timerTextClass = timerIsCritical
    ? "text-rose-600 dark:text-rose-300"
    : timerIsWarning
      ? "text-amber-600 dark:text-amber-300"
      : "text-foreground";
  const timerBoxClass = timerIsCritical
    ? "border-rose-500/40 bg-rose-500/10"
    : timerIsWarning
      ? "border-amber-500/40 bg-amber-500/10"
      : "border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_65%,transparent)]";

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
    <div className="mx-auto w-full max-w-5xl space-y-7 sm:space-y-9">
      <header className="border-b border-[var(--csc-line)] pb-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <p className="csc-kicker">Live session</p>
            <h1 className="csc-display mt-4 text-[clamp(2rem,4.6vw,3.2rem)] leading-[0.95]">
              {track.name}
              <span className="mt-1.5 block text-base font-semibold tracking-[-0.02em] text-muted-foreground sm:text-lg">
                {STUDIO_ROUND_LABELS[session.round]} round
              </span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>
                {session.questions.length} {session.questions.length === 1 ? "question" : "questions"}
              </span>
              <span aria-hidden="true">·</span>
              <span>Planned {formatDuration(totalBudgetSeconds)}</span>
              {nickname ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="max-w-full break-words text-foreground">{nickname}</span>
                </>
              ) : null}
            </p>
          </div>

          <div
            className={`flex shrink-0 items-center gap-3 rounded-2xl border px-4 py-3 ${timerBoxClass}`}
          >
            <Clock3 className={`h-5 w-5 shrink-0 ${timerTextClass}`} aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Time remaining</p>
              <p
                role="timer"
                aria-live="off"
                aria-label={`Time remaining: ${formatDuration(remaining)}`}
                className={`font-mono text-3xl font-bold leading-none tabular-nums sm:text-4xl ${timerTextClass}`}
              >
                {formatDuration(remaining)}
              </p>
            </div>
            <span className="ml-1 self-end pb-0.5 text-[11px] leading-tight text-muted-foreground">
              of {formatDuration(totalBudgetSeconds)}
            </span>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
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
              className="h-1 w-full overflow-hidden rounded-full bg-[var(--csc-line)] sm:w-48"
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
            <ol className="flex flex-wrap gap-1.5">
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
                      className={`inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none ${
                        isCurrent
                          ? "border-foreground bg-foreground text-background"
                          : isAnswered
                            ? "border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-surface)_60%,transparent)] text-foreground hover:bg-[var(--csc-surface-2)]"
                            : "border-[var(--csc-line)] text-muted-foreground hover:bg-[var(--csc-surface-2)] hover:text-foreground"
                      }`}
                    >
                      {isAnswered && !isCurrent ? (
                        <Check className="h-3 w-3 text-primary" aria-hidden="true" />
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

      <article className="min-w-0" aria-labelledby="active-prompt-title">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <RoundBadge round={prompt.round} />
          <span aria-hidden="true" className="text-muted-foreground/50">
            ·
          </span>
          <DifficultyBadge difficulty={prompt.difficulty} />
          <span aria-hidden="true" className="text-muted-foreground/50">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--csc-muted)]">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />~{prompt.timeMinutes} min budget
          </span>
          <span className="ml-auto font-mono text-[11px] tabular-nums text-muted-foreground">
            Q{currentIndex + 1} / {session.questions.length}
          </span>
        </div>

        <h2
          id="active-prompt-title"
          className="mt-4 text-[clamp(1.65rem,3.2vw,2.4rem)] font-bold leading-[1.08] tracking-[-0.04em] text-foreground"
        >
          {prompt.title}
        </h2>
        <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
          {prompt.prompt}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Focus areas</span>
          {prompt.focusAreas.map((area, areaIndex) => (
            <span key={area} className="inline-flex items-center gap-2.5">
              {areaIndex > 0 ? (
                <span aria-hidden="true" className="text-muted-foreground/50">
                  /
                </span>
              ) : null}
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
              className="inline-flex items-center gap-1.5 rounded-sm font-medium text-foreground underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Full walkthrough in the CSCosmos question bank
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </p>
        ) : null}

        <div className="mt-6 border-t border-[var(--csc-line)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--csc-muted)]">Hints &amp; tips</p>
            <button
              type="button"
              onClick={() =>
                setTipsOpen((current) => ({ ...current, [prompt.id]: !isTipsOpen }))
              }
              aria-expanded={isTipsOpen}
              aria-controls={`studio-tips-${prompt.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Lightbulb className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {isTipsOpen ? "Hide tips" : "Show tips"}
              {isTipsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <div id={`studio-tips-${prompt.id}`} hidden={!isTipsOpen} className="mt-3">
            <ul className="divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)]">
              {prompt.hints.map((hint, hintIndex) => (
                <li key={hint} className="flex gap-3 py-3 text-sm leading-relaxed text-muted-foreground">
                  <span className="shrink-0 pt-0.5 font-mono text-[11px] font-semibold text-[var(--csc-muted)]">
                    {String(hintIndex + 1).padStart(2, "0")}
                  </span>
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
          </div>
          {!isTipsOpen ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Try the prompt first; open tips when you want a nudge.
            </p>
          ) : null}
        </div>
      </article>

      <section className="min-w-0 border-t border-[var(--csc-line)] pt-6" aria-labelledby="active-answer-label">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <label
              id="active-answer-label"
              htmlFor={`studio-answer-${prompt.id}`}
              className="text-base font-bold tracking-[-0.02em] text-foreground"
            >
              {answerLabelForPlaceholder(prompt.round)}
            </label>
            <p id="studio-answer-help" className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Speak it out loud or type your plan — notes autosave here. Avoid personal details
              in shared links.
            </p>
          </div>
        </div>

        <div role="group" aria-label="Voice dictation" className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                disabled={recognitionSupported !== true}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:border-[var(--csc-accent)] hover:bg-[color-mix(in_srgb,var(--csc-accent)_12%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Mic className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Record voice answer
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleStopRecording("keep")}
                  disabled={isStopping}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--csc-accent)] px-4 text-xs font-bold text-[var(--csc-accent-ink)] transition-[filter] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop &amp; keep
                </button>
                <button
                  type="button"
                  onClick={() => handleStopRecording("discard")}
                  disabled={isStopping}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop &amp; discard
                </button>
              </>
            )}

            <div className="flex min-w-0 items-center gap-2">
              <label
                htmlFor={`studio-voice-lang-${prompt.id}`}
                className="text-[11px] font-medium text-muted-foreground"
              >
                Language
              </label>
              <select
                id={`studio-voice-lang-${prompt.id}`}
                aria-label="Dictation language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={recognitionSupported !== true || isRecording}
                className="h-10 max-w-[10.5rem] rounded-full border border-[var(--csc-line)] bg-transparent px-3 text-xs font-medium text-foreground focus:border-[var(--csc-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
              >
                {VOICE_LANGUAGES.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {isRecording ? (
              <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-[var(--csc-accent)] bg-[color-mix(in_srgb,var(--csc-accent)_16%,transparent)] px-3 py-1.5 text-xs font-semibold text-foreground">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-[var(--csc-accent)] motion-reduce:animate-none"
                />
                <span role="status" aria-live="polite">
                  {isStopping ? "Finishing…" : "Listening…"}
                </span>
                <span
                  className="font-mono tabular-nums"
                  aria-label={`Elapsed recording time ${formatVoiceDuration(liveElapsed)}`}
                >
                  {formatVoiceDuration(liveElapsed)}
                </span>
              </span>
            ) : null}
          </div>

          {recognitionSupported === false ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Voice input works in Chrome/Edge/Safari; you can keep typing.
            </p>
          ) : null}

          {voiceState.status === "error" && voiceState.message ? (
            <p
              role="alert"
              className="mt-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700 dark:text-rose-200"
            >
              {voiceState.message}
            </p>
          ) : null}

          {isRecording || previewFinal || previewInterim ? (
            <div
              className="mt-3 border-l-2 border-[var(--csc-accent)] pl-3"
              aria-live="polite"
              aria-atomic="true"
            >
              <p className="text-[11px] font-medium text-[var(--csc-muted)]">
                Live transcript preview
              </p>
              <p className="mt-1 min-h-[1.25rem] whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                {previewFinal || previewInterim ? (
                  <>
                    {previewFinal}
                    {previewFinal && previewInterim ? " " : ""}
                    {previewInterim ? (
                      <span className="text-muted-foreground">{previewInterim}</span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    Speak your answer — words appear here as they are recognized.
                  </span>
                )}
              </p>
            </div>
          ) : null}

          {!isRecording && savedVoiceMetrics ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Voice take saved:{" "}
              <span className="font-medium text-foreground">
                {formatVoiceMetricsSummary(savedVoiceMetrics)}
              </span>
              . Record again to add another segment.
            </p>
          ) : null}

          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Browser speech recognition only — CSCosmos never records, saves, or uploads audio.
            Transcript text is added to your answer and saved in this browser&apos;s draft.
          </p>
        </div>

        <textarea
          id={`studio-answer-${prompt.id}`}
          value={notes}
          onChange={(event) => onAnswerChange(prompt.id, event.target.value)}
          placeholder={answerPlaceholder(prompt.round)}
          aria-describedby="studio-answer-help studio-draft-status"
          readOnly={isRecording}
          spellCheck
          autoComplete="off"
          className="mt-4 min-h-[240px] w-full resize-y rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-surface)_70%,transparent)] p-4 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-[var(--csc-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-[300px] sm:p-5"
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
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : null}
            {draftLabel}
          </p>
        </div>
      </section>

      {confirmFinish ? (
        <div
          role="region"
          aria-label="Confirm finish session"
          className="rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-surface)_82%,transparent)] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">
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

      <div className="flex flex-col gap-3 border-t border-[var(--csc-line)] pt-5 sm:flex-row sm:items-center sm:justify-between">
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
          className={`${PRIMARY_BUTTON} w-full sm:w-auto`}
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
