'use client';

import { useCallback, useEffect, useState } from 'react';

export const CLOUD_PROGRESS_KEY = 'cloudcosmos_progress';
export const CLOUD_LAB_MISSIONS_KEY = 'cloudcosmos_lab_missions';
export const PROGRESS_EVENT = 'cloudcosmos:progress';
export const LAB_MISSIONS_EVENT = 'cloudcosmos:lab-missions';

export interface CloudProgress {
  reviewed: string[];
  clearedChapters: string[];
  quizPassed: string[];
}

export const EMPTY_PROGRESS: CloudProgress = {
  reviewed: [],
  clearedChapters: [],
  quizPassed: [],
};

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

export function normalizeProgress(value: unknown): CloudProgress {
  if (!value || typeof value !== 'object') return { ...EMPTY_PROGRESS };
  const record = value as Record<string, unknown>;
  return {
    reviewed: uniqueStrings(record.reviewed),
    clearedChapters: uniqueStrings(record.clearedChapters),
    quizPassed: uniqueStrings(record.quizPassed),
  };
}

export function parseProgress(raw: string | null): CloudProgress {
  if (!raw) return { ...EMPTY_PROGRESS };
  try {
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function serializeProgress(progress: CloudProgress): string {
  return JSON.stringify(normalizeProgress(progress));
}

export function readProgress(): CloudProgress {
  if (typeof window === 'undefined') return { ...EMPTY_PROGRESS };
  try {
    return parseProgress(window.localStorage.getItem(CLOUD_PROGRESS_KEY));
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function writeProgress(progress: CloudProgress): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeProgress(progress);
  try {
    window.localStorage.setItem(
      CLOUD_PROGRESS_KEY,
      serializeProgress(normalized),
    );
  } catch {
    // Storage can be blocked in private modes; progress simply stays in memory.
  }
  window.dispatchEvent(
    new CustomEvent(PROGRESS_EVENT, { detail: normalized }),
  );
}

export function useCloudProgress() {
  const [progress, setProgress] = useState<CloudProgress>(EMPTY_PROGRESS);

  useEffect(() => {
    setProgress(readProgress());
    const sync = (event: Event) => {
      if (event instanceof CustomEvent && event.detail) {
        setProgress(normalizeProgress(event.detail));
      } else {
        setProgress(readProgress());
      }
    };
    window.addEventListener(PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback(
    (updater: (current: CloudProgress) => CloudProgress) => {
      const next = normalizeProgress(updater(readProgress()));
      writeProgress(next);
      setProgress(next);
    },
    [],
  );

  const toggleReviewed = useCallback(
    (conceptId: string) => {
      update((current) => ({
        ...current,
        reviewed: current.reviewed.includes(conceptId)
          ? current.reviewed.filter((id) => id !== conceptId)
          : [...current.reviewed, conceptId],
      }));
    },
    [update],
  );

  const markQuizPassed = useCallback(
    (conceptId: string) => {
      update((current) => ({
        ...current,
        quizPassed: current.quizPassed.includes(conceptId)
          ? current.quizPassed
          : [...current.quizPassed, conceptId],
      }));
    },
    [update],
  );

  const clearChapter = useCallback(
    (chapterId: string) => {
      update((current) => ({
        ...current,
        clearedChapters: current.clearedChapters.includes(chapterId)
          ? current.clearedChapters
          : [...current.clearedChapters, chapterId],
      }));
    },
    [update],
  );

  return {
    progress,
    update,
    toggleReviewed,
    markQuizPassed,
    clearChapter,
  };
}

export function normalizeMissionIds(value: unknown): string[] {
  return uniqueStrings(value);
}

export function readLabMissions(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CLOUD_LAB_MISSIONS_KEY);
    if (!raw) return [];
    return normalizeMissionIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeLabMissions(missions: string[]): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeMissionIds(missions);
  try {
    window.localStorage.setItem(
      CLOUD_LAB_MISSIONS_KEY,
      JSON.stringify(normalized),
    );
  } catch {
    // Ignore storage errors — missions still show in the current session.
  }
  window.dispatchEvent(
    new CustomEvent(LAB_MISSIONS_EVENT, { detail: normalized }),
  );
}
