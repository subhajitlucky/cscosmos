"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import {
  addHistoryReport,
  buildSession,
  createReport,
  createReportId,
  encodeReport,
  isAnswerScoreComplete,
  isDeadlineExpired,
  loadHistory,
  removeHistoryReport,
  sanitizeNickname,
  saveHistory,
  type StudioReport,
  type StudioScore,
  type StudioSession,
} from "@/lib/interview-studio";
import { StudioSetup, type StudioStartConfig } from "./StudioSetup";
import { StudioActive } from "./StudioActive";
import { StudioScoring } from "./StudioScoring";
import { ReportDocument } from "./ReportDocument";
import { ReportActions } from "./ReportActions";
import {
  DRAFT_VERSION,
  buildDraftSession,
  clearDraft,
  readDraft,
  writeDraft,
  type DraftPhase,
  type DraftStatus,
  type FinishReason,
  type StudioDraft,
} from "./studio-draft";
import { createStudioSeed, scrollPageToTop, STUDIO_EYEBROW_CLASS } from "./studio-helpers";
import { recomputeVoiceMetrics, type VoiceMetrics } from "@/lib/interview-voice";

type Phase = "setup" | "active" | "scoring" | "report";

interface ActiveState {
  session: StudioSession;
  nickname: string;
  answers: Record<string, string>;
  voice: Record<string, VoiceMetrics>;
  aiFeedback: Record<string, string>;
  scores: Record<string, Partial<Record<string, StudioScore>>>;
  reflections: Record<string, string>;
  index: number;
  scoringIndex: number;
  startedAtMs: number;
  deadlineMs: number;
  elapsedSeconds: number;
  finishReason: FinishReason | null;
}

const SECONDARY_BUTTON =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function StudioApp() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [active, setActive] = useState<ActiveState | null>(null);
  const [report, setReport] = useState<StudioReport | null>(null);
  const [reportSaved, setReportSaved] = useState(true);
  const [history, setHistory] = useState<StudioReport[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<{
    draft: StudioDraft;
    session: StudioSession;
  } | null>(null);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const finishingRef = useRef(false);
  const savingRef = useRef(false);

  // Load local history and any in-progress draft after mount (SSR-safe).
  useEffect(() => {
    setHistory(loadHistory());
    setHistoryLoaded(true);
    const draft = readDraft();
    if (draft) {
      const session = buildDraftSession(draft);
      if (session) setPendingDraft({ draft, session });
      else clearDraft();
    }
  }, []);

  // Debounced draft autosave while answering or scoring.
  useEffect(() => {
    if (!active || (phase !== "active" && phase !== "scoring")) return;
    const draftPhase: DraftPhase = phase === "scoring" ? "scoring" : "active";
    setDraftStatus("saving");
    const timer = window.setTimeout(() => {
      const ok = writeDraft({
        version: DRAFT_VERSION,
        seed: active.session.seed,
        trackId: active.session.trackId,
        round: active.session.round,
        count: active.session.requestedCount,
        budgetMinutes: active.session.timeBudgetMinutes,
        phase: draftPhase,
        questionIds: active.session.questions.map((question) => question.id),
        answers: active.answers,
        voice: active.voice,
        aiFeedback: active.aiFeedback,
        scores: active.scores,
        reflections: active.reflections,
        index: active.index,
        scoringIndex: active.scoringIndex,
        startedAtMs: active.startedAtMs,
        deadlineMs: active.deadlineMs,
        elapsedSeconds: active.elapsedSeconds,
        finishReason: active.finishReason,
        nickname: active.nickname,
        updatedAtMs: Date.now(),
      });
      setDraftStatus(ok ? "saved" : "error");
    }, 600);
    return () => window.clearTimeout(timer);
  }, [active, phase]);

  const startSession = useCallback((config: StudioStartConfig) => {
    const seed = createStudioSeed();
    const session = buildSession({
      trackId: config.trackId,
      round: config.round,
      count: config.count,
      seed,
    });
    const now = Date.now();
    const answers: Record<string, string> = {};
    const scores: Record<string, Partial<Record<string, StudioScore>>> = {};
    const reflections: Record<string, string> = {};
    for (const question of session.questions) {
      answers[question.id] = "";
      scores[question.id] = {};
      reflections[question.id] = "";
    }
    clearDraft();
    setPendingDraft(null);
    setReport(null);
    setReportSaved(true);
    setSaveError(null);
    finishingRef.current = false;
    savingRef.current = false;
    setDraftStatus("idle");
    setActive({
      session,
      nickname: sanitizeNickname(config.nickname) ?? "",
      answers,
      voice: {},
      aiFeedback: {},
      scores,
      reflections,
      index: 0,
      scoringIndex: 0,
      startedAtMs: now,
      deadlineMs: now + session.totalMinutes * 60 * 1000,
      elapsedSeconds: 0,
      finishReason: null,
    });
    setPhase("active");
    scrollPageToTop();
  }, []);

  const retakeReport = useCallback(
    (source: StudioReport) => {
      startSession({
        trackId: source.trackId,
        round: source.round,
        count: source.questions.length,
        nickname: source.nickname ?? "",
      });
    },
    [startSession],
  );

  const continueDraft = () => {
    if (!pendingDraft) return;
    const { draft } = pendingDraft;
    const session = buildDraftSession(draft);
    if (!session) {
      clearDraft();
      setPendingDraft(null);
      return;
    }
    const now = Date.now();
    let nextPhase: "active" | "scoring" = draft.phase;
    let finishReason: FinishReason | null = draft.finishReason;
    let elapsedSeconds = draft.elapsedSeconds;
    let scoringIndex = draft.scoringIndex;

    if (draft.phase === "active" && isDeadlineExpired(draft.deadlineMs, now)) {
      // Time ran out while the tab was closed: keep every note and go straight to scoring.
      nextPhase = "scoring";
      finishReason = "expired";
      elapsedSeconds = session.totalMinutes * 60;
      scoringIndex = 0;
    }

    finishingRef.current = false;
    savingRef.current = false;
    setSaveError(null);
    setDraftStatus("idle");
    setReport(null);
    setReportSaved(true);
    setPendingDraft(null);
    setActive({
      session,
      nickname: draft.nickname,
      answers: draft.answers,
      voice: draft.voice,
      aiFeedback: draft.aiFeedback,
      scores: draft.scores,
      reflections: draft.reflections,
      index: draft.index,
      scoringIndex,
      startedAtMs: draft.startedAtMs,
      deadlineMs: draft.deadlineMs,
      elapsedSeconds,
      finishReason,
    });
    setPhase(nextPhase);
    scrollPageToTop();
  };

  const discardDraft = () => {
    clearDraft();
    setPendingDraft(null);
  };

  const finishActive = useCallback((reason: FinishReason) => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setActive((current) => {
      if (!current) return current;
      const now = Date.now();
      const budgetSeconds = current.session.totalMinutes * 60;
      const elapsed =
        reason === "expired"
          ? budgetSeconds
          : Math.min(budgetSeconds, Math.max(0, Math.floor((now - current.startedAtMs) / 1000)));
      return {
        ...current,
        elapsedSeconds: Math.max(current.elapsedSeconds, elapsed),
        finishReason: reason,
        scoringIndex: 0,
      };
    });
    setDraftStatus("idle");
    setSaveError(null);
    setPhase("scoring");
    scrollPageToTop();
  }, []);

  const handleAnswerChange = useCallback((questionId: string, value: string) => {
    setActive((current) =>
      current
        ? { ...current, answers: { ...current.answers, [questionId]: value } }
        : current,
    );
  }, []);

  const handleVoiceChange = useCallback(
    (questionId: string, metrics: VoiceMetrics | null) => {
      setActive((current) => {
        if (!current) return current;
        const nextVoice = { ...current.voice };
        if (metrics) nextVoice[questionId] = metrics;
        else delete nextVoice[questionId];
        return { ...current, voice: nextVoice };
      });
    },
    [],
  );

  const handleAiFeedbackChange = useCallback(
    (questionId: string, feedback: string | null) => {
      setActive((current) => {
        if (!current) return current;
        const nextFeedback = { ...current.aiFeedback };
        if (feedback && feedback.trim().length > 0) nextFeedback[questionId] = feedback;
        else delete nextFeedback[questionId];
        return { ...current, aiFeedback: nextFeedback };
      });
    },
    [],
  );

  const handleIndexChange = useCallback((index: number) => {
    setActive((current) => (current ? { ...current, index } : current));
  }, []);

  const handleScoreChange = useCallback(
    (questionId: string, criterionId: string, score: StudioScore) => {
      setActive((current) => {
        if (!current) return current;
        const existing = current.scores[questionId] ?? {};
        return {
          ...current,
          scores: { ...current.scores, [questionId]: { ...existing, [criterionId]: score } },
        };
      });
    },
    [],
  );

  const handleReflectionChange = useCallback((questionId: string, value: string) => {
    setActive((current) =>
      current
        ? { ...current, reflections: { ...current.reflections, [questionId]: value } }
        : current,
    );
  }, []);

  const handleScoringIndexChange = useCallback((scoringIndex: number) => {
    setActive((current) => (current ? { ...current, scoringIndex } : current));
  }, []);

  const saveReport = useCallback(() => {
    if (savingRef.current) return;
    const current = active;
    if (!current) return;
    const { session } = current;
    const incomplete = session.questions.some(
      (question) => !isAnswerScoreComplete(question.round, current.scores[question.id] ?? {}),
    );
    if (incomplete) {
      setSaveError("Score every criterion on every question before saving your report.");
      return;
    }
    savingRef.current = true;
    setSaveError(null);
    try {
      const now = Date.now();
      const nextReport = createReport({
        id: createReportId(session.seed, now, session.trackId),
        createdAt: new Date(now).toISOString(),
        trackId: session.trackId,
        round: session.round,
        nickname: current.nickname,
        questions: session.questions,
        answers: session.questions.map((question) => {
          const notes = current.answers[question.id] ?? "";
          const storedVoice = current.voice[question.id];
          return {
            questionId: question.id,
            notes,
            reflection: current.reflections[question.id],
            ...(storedVoice
              ? { voice: recomputeVoiceMetrics(storedVoice, notes) }
              : {}),
            ...(current.aiFeedback[question.id]
              ? { aiFeedback: current.aiFeedback[question.id] }
              : {}),
            scores: (current.scores[question.id] ?? {}) as Record<string, number>,
          };
        }),
        durationSeconds: current.elapsedSeconds,
      });
      const nextHistory = addHistoryReport(history, nextReport);
      const persisted = saveHistory(nextHistory);
      setHistory(nextHistory);
      setReportSaved(persisted);
      setReport(nextReport);
      setActive(null);
      clearDraft();
      setDraftStatus("idle");
      finishingRef.current = false;
      setPhase("report");
      scrollPageToTop();
    } catch {
      setSaveError(
        "Could not build the report. Check that every question is scored, then try again.",
      );
    } finally {
      savingRef.current = false;
    }
  }, [active, history]);

  const handleDeleteReport = useCallback(
    (reportId: string) => {
      const next = removeHistoryReport(history, reportId);
      saveHistory(next);
      setHistory(next);
    },
    [history],
  );

  const openReport = (source: StudioReport) => {
    setSaveError(null);
    setReport(source);
    setReportSaved(true);
    setActive(null);
    setPhase("report");
    scrollPageToTop();
  };

  const backToHub = () => {
    setSaveError(null);
    setActive(null);
    setReport(null);
    setPhase("setup");
    scrollPageToTop();
  };

  const reportToken = useMemo(() => {
    if (!report) return null;
    try {
      return encodeReport(report);
    } catch {
      return null;
    }
  }, [report]);

  if (phase === "report" && report) {
    return (
      <div className="py-8 sm:py-12">
        <div className="page-container space-y-5">
          <div className="studio-no-print mx-auto w-full max-w-5xl rounded-2xl border border-border/80 bg-card/60 p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <p className={STUDIO_EYEBROW_CLASS}>Session complete</p>
                <p className="mt-1 text-sm font-medium leading-relaxed text-foreground">
                  {reportSaved
                    ? "Saved to this browser's history — only you can see it unless you share the link."
                    : "Report ready, but browser storage is unavailable, so it was not saved to history. Download the Markdown to keep a copy."}
                </p>
              </div>
              <ReportActions
                report={report}
                token={reportToken}
                mode="owner"
                onRetake={() => retakeReport(report)}
                onBackToHub={backToHub}
              />
            </div>
          </div>

          <ReportDocument report={report} variant="owner" />

          <div className="studio-no-print mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-t border-border/60 pb-4 pt-2">
            <button type="button" onClick={backToHub} className={SECONDARY_BUTTON}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to hub
            </button>
            <button type="button" onClick={() => retakeReport(report)} className={SECONDARY_BUTTON}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retake this round
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "scoring" && active) {
    return (
      <div className="py-8 sm:py-11">
        <div className="page-container">
          <StudioScoring
            session={active.session}
            nickname={active.nickname}
            answers={active.answers}
            voice={active.voice}
            aiFeedback={active.aiFeedback}
            scores={active.scores}
            reflections={active.reflections}
            scoringIndex={active.scoringIndex}
            finishReason={active.finishReason ?? "manual"}
            elapsedSeconds={active.elapsedSeconds}
            draftStatus={draftStatus}
            onScoreChange={handleScoreChange}
            onReflectionChange={handleReflectionChange}
            onAiFeedbackChange={handleAiFeedbackChange}
            onScoringIndexChange={handleScoringIndexChange}
            onSave={saveReport}
            errorMessage={saveError}
          />
        </div>
      </div>
    );
  }

  if (phase === "active" && active) {
    return (
      <div className="py-6 sm:py-10">
        <div className="page-container">
          <StudioActive
            session={active.session}
            nickname={active.nickname}
            index={active.index}
            answers={active.answers}
            voice={active.voice}
            deadlineMs={active.deadlineMs}
            draftStatus={draftStatus}
            onIndexChange={handleIndexChange}
            onAnswerChange={handleAnswerChange}
            onVoiceChange={handleVoiceChange}
            onFinish={finishActive}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12">
      <div className="page-container">
        <StudioSetup
          onStart={startSession}
          history={history}
          historyLoaded={historyLoaded}
          onOpenReport={openReport}
          onRetakeReport={retakeReport}
          onDeleteReport={handleDeleteReport}
          pendingDraft={pendingDraft}
          onResumeDraft={continueDraft}
          onDiscardDraft={discardDraft}
        />
      </div>
    </div>
  );
}
