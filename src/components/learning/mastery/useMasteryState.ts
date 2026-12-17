"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LEARNING_EVENT,
  LEARNING_STORAGE_KEY,
  readLearningState,
  type LearningState,
} from "@/lib/local-learning";
import {
  MASTERY_REVIEW_EVENT,
  MASTERY_REVIEW_STORAGE_KEY,
  readReviewStore,
  type ReviewStore,
} from "@/lib/mastery";

export interface MasteryStateSnapshot {
  mounted: boolean;
  learning: LearningState;
  reviews: ReviewStore;
  now: number;
}

const INITIAL_SNAPSHOT: MasteryStateSnapshot = {
  mounted: false,
  learning: { bookmarks: [], completed: [], visited: {} },
  reviews: { reviews: {}, daily: {} },
  now: 0,
};

/**
 * Client-only snapshot of local learning + mastery review state.
 * Starts identical on the server and first client render (mounted: false),
 * then hydrates in an effect and stays in sync via events, storage, and a
 * 60-second tick so due queues roll over at midnight.
 */
export function useMasteryState(): MasteryStateSnapshot {
  const [snapshot, setSnapshot] = useState<MasteryStateSnapshot>(INITIAL_SNAPSHOT);

  const sync = useCallback(() => {
    setSnapshot({
      mounted: true,
      learning: readLearningState(),
      reviews: readReviewStore(),
      now: Date.now(),
    });
  }, []);

  useEffect(() => {
    sync();

    window.addEventListener(LEARNING_EVENT, sync);
    window.addEventListener(MASTERY_REVIEW_EVENT, sync);

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === LEARNING_STORAGE_KEY ||
        event.key === MASTERY_REVIEW_STORAGE_KEY
      ) {
        sync();
      }
    };
    window.addEventListener("storage", onStorage);

    const interval = window.setInterval(sync, 60_000);

    return () => {
      window.removeEventListener(LEARNING_EVENT, sync);
      window.removeEventListener(MASTERY_REVIEW_EVENT, sync);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(interval);
    };
  }, [sync]);

  return snapshot;
}
