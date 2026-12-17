"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ArenaCatalogMeta, ArenaSettings, ArenaWeakHints } from "@/lib/arena";
import {
  LEARNING_EVENT,
  LEARNING_STORAGE_KEY,
  NOTES_EVENT,
  NOTES_STORAGE_KEY,
  readLearningState,
  readNotes,
  type LearningState,
} from "@/lib/local-learning";
import {
  MASTERY_REVIEW_EVENT,
  MASTERY_REVIEW_STORAGE_KEY,
  readReviewStore,
  type ReviewStore,
} from "@/lib/mastery";
import {
  ARENA_HISTORY_EVENT,
  ARENA_HISTORY_STORAGE_KEY,
  appendArenaHistory,
  clearArenaHistory,
  readArenaHistory,
  type ArenaHistoryEntry,
} from "./arena-storage";
import { computeWeakAreas } from "./weakness";
import ArenaSetup from "./ArenaSetup";
import ArenaSession from "./ArenaSession";
import ArenaSummary from "./ArenaSummary";
import type { ArenaStartResponse, ArenaStartSession } from "./types";

interface ArenaExperienceProps {
  meta: ArenaCatalogMeta;
}

interface LocalSnapshot {
  mounted: boolean;
  learning: LearningState;
  reviews: ReviewStore;
  notes: Record<string, string>;
  history: ArenaHistoryEntry[];
  now: number;
}

const EMPTY_LEARNING: LearningState = { bookmarks: [], completed: [], visited: {} };
const EMPTY_REVIEWS: ReviewStore = { reviews: {}, daily: {} };

const INITIAL_SNAPSHOT: LocalSnapshot = {
  mounted: false,
  learning: EMPTY_LEARNING,
  reviews: EMPTY_REVIEWS,
  notes: {},
  history: [],
  now: 0,
};

type ArenaView = "setup" | "session" | "summary";

interface SessionConfig {
  settings: ArenaSettings;
  hints: ArenaWeakHints;
}

export default function ArenaExperience({ meta }: ArenaExperienceProps) {
  const [view, setView] = useState<ArenaView>("setup");
  const [snapshot, setSnapshot] = useState<LocalSnapshot>(INITIAL_SNAPSHOT);
  const [activeSession, setActiveSession] = useState<ArenaStartSession | null>(null);
  const [activeConfig, setActiveConfig] = useState<SessionConfig | null>(null);
  const [summary, setSummary] = useState<ArenaHistoryEntry | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const startingRef = useRef(false);

  const syncLocal = useCallback(() => {
    setSnapshot({
      mounted: true,
      learning: readLearningState(),
      reviews: readReviewStore(),
      notes: readNotes(),
      history: readArenaHistory(),
      now: Date.now(),
    });
  }, []);

  useEffect(() => {
    syncLocal();

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === LEARNING_STORAGE_KEY ||
        event.key === MASTERY_REVIEW_STORAGE_KEY ||
        event.key === NOTES_STORAGE_KEY ||
        event.key === ARENA_HISTORY_STORAGE_KEY
      ) {
        syncLocal();
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(LEARNING_EVENT, syncLocal);
    window.addEventListener(MASTERY_REVIEW_EVENT, syncLocal);
    window.addEventListener(NOTES_EVENT, syncLocal);
    window.addEventListener(ARENA_HISTORY_EVENT, syncLocal);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(LEARNING_EVENT, syncLocal);
      window.removeEventListener(MASTERY_REVIEW_EVENT, syncLocal);
      window.removeEventListener(NOTES_EVENT, syncLocal);
      window.removeEventListener(ARENA_HISTORY_EVENT, syncLocal);
    };
  }, [syncLocal]);

  const weakAreas = useMemo(
    () =>
      computeWeakAreas({
        topics: meta.topics,
        domains: meta.domains,
        learning: snapshot.learning,
        reviews: snapshot.reviews,
        notes: snapshot.notes,
        history: snapshot.history,
        now: snapshot.now,
      }),
    [meta.domains, meta.topics, snapshot]
  );

  const startSession = useCallback(
    async (settings: ArenaSettings, hints: ArenaWeakHints) => {
      if (startingRef.current) return;
      startingRef.current = true;
      setStarting(true);
      setStartError(null);

      try {
        const response = await fetch("/api/arena/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            settings,
            weakTopics: hints.weakTopics,
            weakDomains: hints.weakDomains,
          }),
        });

        let payload: ArenaStartResponse | null = null;
        try {
          payload = (await response.json()) as ArenaStartResponse;
        } catch {
          payload = null;
        }

        if (!response.ok || !payload || !payload.ok) {
          throw new Error(
            payload && !payload.ok
              ? payload.error
              : "Could not start a session. Please try again."
          );
        }

        setActiveSession(payload.session);
        setActiveConfig({ settings: payload.session.settings, hints: payload.session.hints });
        setSummary(null);
        setView("session");
      } catch (error) {
        setStartError(
          error instanceof Error ? error.message : "Could not start a session. Please try again."
        );
      } finally {
        startingRef.current = false;
        setStarting(false);
      }
    },
    []
  );

  const handleComplete = useCallback(
    (entry: ArenaHistoryEntry) => {
      appendArenaHistory(entry);
      setSummary(entry);
      setStartError(null);
      setView("summary");
      syncLocal();
    },
    [syncLocal]
  );

  const handleExit = useCallback(() => {
    setActiveSession(null);
    setStartError(null);
    setView("setup");
  }, []);

  const handleRetake = useCallback(() => {
    if (!activeConfig) {
      setView("setup");
      return;
    }
    void startSession(activeConfig.settings, activeConfig.hints);
  }, [activeConfig, startSession]);

  const handleNewSession = useCallback(() => {
    setSummary(null);
    setStartError(null);
    setActiveSession(null);
    setView("setup");
  }, []);

  const handleClearHistory = useCallback(() => {
    clearArenaHistory();
    syncLocal();
  }, [syncLocal]);

  if (view === "session" && activeSession) {
    return (
      <ArenaSession
        key={activeSession.seed}
        session={activeSession}
        onComplete={handleComplete}
        onExit={handleExit}
      />
    );
  }

  if (view === "summary" && summary) {
    return (
      <ArenaSummary
        entry={summary}
        onRetake={handleRetake}
        onNewSession={handleNewSession}
        retaking={starting}
        startError={startError}
      />
    );
  }

  return (
    <ArenaSetup
      meta={meta}
      weakAreas={weakAreas}
      history={snapshot.history}
      mounted={snapshot.mounted}
      starting={starting}
      startError={startError}
      initialSettings={activeConfig?.settings ?? null}
      onStart={startSession}
      onClearHistory={handleClearHistory}
    />
  );
}
