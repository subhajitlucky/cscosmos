"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LEARNING_EVENT,
  LEARNING_STORAGE_KEY,
  NOTES_EVENT,
  NOTES_STORAGE_KEY,
  readLearningState,
  type LearningState,
} from "@/lib/local-learning";
import {
  MASTERY_REVIEW_EVENT,
  MASTERY_REVIEW_STORAGE_KEY,
  readReviewStore,
  type ReviewStore,
} from "@/lib/mastery";
import { parseNotes } from "@/lib/notes";
import { createRevisionFingerprint } from "@/lib/revision";

export interface RevisionSnapshot {
  mounted: boolean;
  learning: LearningState;
  reviews: ReviewStore;
  notes: Record<string, string>;
  now: number;
  fingerprint: string;
  updatedAt: number;
}

const INITIAL_SNAPSHOT: RevisionSnapshot = {
  mounted: false,
  learning: { bookmarks: [], completed: [], visited: {} },
  reviews: { reviews: {}, daily: {} },
  notes: {},
  now: 0,
  fingerprint: "",
  updatedAt: 0,
};

function readNotesFromStorage(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return parseNotes(window.localStorage.getItem(NOTES_STORAGE_KEY));
  } catch {
    return {};
  }
}

function readClientSnapshot(): Omit<RevisionSnapshot, "updatedAt"> {
  const now = Date.now();
  const learning = readLearningState();
  const reviews = readReviewStore();
  const notes = readNotesFromStorage();
  const fingerprint = createRevisionFingerprint({
    masteryStore: reviews,
    learning,
    notes,
  });
  return { mounted: true, learning, reviews, notes, now, fingerprint };
}

/**
 * Client-only snapshot of the local revision inputs. Starts identical on the
 * server and first client render (`mounted: false`), then hydrates in an
 * effect and stays in sync with same-tab events, cross-tab storage events,
 * and a 60-second tick so due reviews roll over.
 */
export function useRevisionSnapshot(): {
  snapshot: RevisionSnapshot;
  refresh: () => void;
} {
  const [snapshot, setSnapshot] = useState<RevisionSnapshot>(INITIAL_SNAPSHOT);

  const applySnapshot = useCallback((forceTimestamp: boolean) => {
    const next = readClientSnapshot();
    setSnapshot((previous) => {
      if (!previous.mounted) {
        return { ...next, updatedAt: next.now };
      }
      const changed = previous.fingerprint !== next.fingerprint;
      return {
        ...next,
        updatedAt: changed || forceTimestamp ? next.now : previous.updatedAt,
      };
    });
  }, []);

  const sync = useCallback(() => applySnapshot(false), [applySnapshot]);
  const refresh = useCallback(() => applySnapshot(true), [applySnapshot]);

  useEffect(() => {
    sync();

    window.addEventListener(LEARNING_EVENT, sync);
    window.addEventListener(MASTERY_REVIEW_EVENT, sync);
    window.addEventListener(NOTES_EVENT, sync);

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === LEARNING_STORAGE_KEY ||
        event.key === MASTERY_REVIEW_STORAGE_KEY ||
        event.key === NOTES_STORAGE_KEY
      ) {
        sync();
      }
    };
    window.addEventListener("storage", onStorage);

    const interval = window.setInterval(sync, 60_000);

    return () => {
      window.removeEventListener(LEARNING_EVENT, sync);
      window.removeEventListener(MASTERY_REVIEW_EVENT, sync);
      window.removeEventListener(NOTES_EVENT, sync);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(interval);
    };
  }, [sync]);

  return { snapshot, refresh };
}
