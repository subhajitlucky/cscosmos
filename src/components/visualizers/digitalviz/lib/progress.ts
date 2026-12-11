'use client';

import { useCallback, useEffect, useState } from 'react';

export interface DigitalProgress {
  completedChapters: string[];
  solvedProblems: string[];
}

const STORAGE_KEY = 'cscosmos:digitalviz:progress:v1';
const UPDATE_EVENT = 'cscosmos:digitalviz:progress-updated';

const EMPTY_PROGRESS: DigitalProgress = {
  completedChapters: [],
  solvedProblems: [],
};

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readDigitalProgress(): DigitalProgress {
  if (!canUseStorage()) return EMPTY_PROGRESS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<DigitalProgress>;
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

export function writeDigitalProgress(progress: DigitalProgress): void {
  if (!canUseStorage()) return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // Storage can be unavailable; the UI stays usable.
  }
}

export function useDigitalProgress() {
  const [progress, setProgress] = useState<DigitalProgress>(EMPTY_PROGRESS);

  useEffect(() => {
    const sync = () => setProgress(readDigitalProgress());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(UPDATE_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(UPDATE_EVENT, sync);
    };
  }, []);

  const markChapterComplete = useCallback((chapterId: string) => {
    const current = readDigitalProgress();
    if (current.completedChapters.includes(chapterId)) return;
    writeDigitalProgress({
      ...current,
      completedChapters: [...current.completedChapters, chapterId],
    });
  }, []);

  const markProblemSolved = useCallback((problemId: string) => {
    const current = readDigitalProgress();
    if (current.solvedProblems.includes(problemId)) return;
    writeDigitalProgress({
      ...current,
      solvedProblems: [...current.solvedProblems, problemId],
    });
  }, []);

  const resetProgress = useCallback(() => writeDigitalProgress(EMPTY_PROGRESS), []);

  return { progress, markChapterComplete, markProblemSolved, resetProgress };
}
