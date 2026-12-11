'use client';

import { useCallback, useEffect, useState } from 'react';

export interface MemProgress {
  completedChapters: string[];
  solvedProblems: string[];
}

const STORAGE_KEY = 'cscosmos:memviz:progress:v1';
const UPDATE_EVENT = 'cscosmos:memviz:progress-updated';

const EMPTY_PROGRESS: MemProgress = {
  completedChapters: [],
  solvedProblems: [],
};

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readMemProgress(): MemProgress {
  if (!canUseStorage()) return EMPTY_PROGRESS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<MemProgress>;
    return {
      completedChapters: Array.isArray(parsed.completedChapters)
        ? parsed.completedChapters
        : [],
      solvedProblems: Array.isArray(parsed.solvedProblems) ? parsed.solvedProblems : [],
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function writeMemProgress(progress: MemProgress): void {
  if (!canUseStorage()) return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // Storage can be unavailable; the UI stays usable.
  }
}

export function useMemProgress() {
  const [progress, setProgress] = useState<MemProgress>(EMPTY_PROGRESS);

  useEffect(() => {
    const sync = () => setProgress(readMemProgress());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(UPDATE_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(UPDATE_EVENT, sync);
    };
  }, []);

  const markChapterComplete = useCallback((chapterId: string) => {
    const current = readMemProgress();
    if (current.completedChapters.includes(chapterId)) return;
    writeMemProgress({
      ...current,
      completedChapters: [...current.completedChapters, chapterId],
    });
  }, []);

  const markProblemSolved = useCallback((problemId: string) => {
    const current = readMemProgress();
    if (current.solvedProblems.includes(problemId)) return;
    writeMemProgress({
      ...current,
      solvedProblems: [...current.solvedProblems, problemId],
    });
  }, []);

  const resetProgress = useCallback(() => writeMemProgress(EMPTY_PROGRESS), []);

  return { progress, markChapterComplete, markProblemSolved, resetProgress };
}
