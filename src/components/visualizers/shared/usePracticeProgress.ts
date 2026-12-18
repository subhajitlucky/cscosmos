'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * Local-first progress for per-topic practice/clinic pages.
 *
 * Every topic keeps its own storage key and its own visible experience; this
 * hook only handles the invisible persistence mechanics so results survive a
 * refresh and are SSR-safe (the first client render matches the server).
 */
export function usePracticeProgress(storageKey: string) {
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const next: Record<string, boolean> = {};
          for (const item of parsed) {
            if (typeof item === 'string' && item.length > 0) next[item] = true;
          }
          setSolved(next);
        }
      }
    } catch {
      // Storage can be blocked (private mode / quota); practice stays usable.
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  const persist = useCallback(
    (next: Record<string, boolean>) => {
      try {
        const ids = Object.keys(next).filter((id) => next[id]);
        window.localStorage.setItem(storageKey, JSON.stringify(ids));
      } catch {
        // Ignore storage failures; this session still reflects the answer.
      }
    },
    [storageKey],
  );

  const markSolved = useCallback(
    (id: string) => {
      setSolved((prev) => {
        if (prev[id]) return prev;
        const next = { ...prev, [id]: true };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const toggleSolved = useCallback(
    (id: string) => {
      setSolved((prev) => {
        const next = { ...prev };
        if (next[id]) delete next[id];
        else next[id] = true;
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const resetProgress = useCallback(() => {
    setSolved({});
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage failures.
    }
  }, [storageKey]);

  const solvedCount = useMemo(
    () => Object.values(solved).filter(Boolean).length,
    [solved],
  );

  return {
    solved,
    hydrated,
    markSolved,
    toggleSolved,
    resetProgress,
    solvedCount,
  };
}

export default usePracticeProgress;
