'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

export const MLAI_PROGRESS_KEY = 'mlai_progress';
export const MLAI_PROBLEMS_KEY = 'mlai_problem_progress';
export const MLAI_FLASHCARDS_KEY = 'mlai_flashcard_progress';
export const MLAI_PROGRESS_EVENT = 'mlai:progress';

export interface MlaiProgress {
  reviewed: string[];
  clearedChapters: string[];
  quizPassed: string[];
}

export const EMPTY_PROGRESS: MlaiProgress = {
  reviewed: [],
  clearedChapters: [],
  quizPassed: [],
};

export interface ProblemProgress {
  solved: string[];
  answers: Record<string, number>;
}

export const EMPTY_PROBLEM_PROGRESS: ProblemProgress = {
  solved: [],
  answers: {},
};

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function normalizeProgress(value: unknown): MlaiProgress {
  if (!value || typeof value !== 'object') return { ...EMPTY_PROGRESS };
  const rec = value as Record<string, unknown>;
  return {
    reviewed: uniqueStrings(rec.reviewed),
    clearedChapters: uniqueStrings(rec.clearedChapters),
    quizPassed: uniqueStrings(rec.quizPassed),
  };
}

export function parseProgress(raw: string | null): MlaiProgress {
  if (!raw) return { ...EMPTY_PROGRESS };
  try {
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function serializeProgress(progress: MlaiProgress): string {
  return JSON.stringify(normalizeProgress(progress));
}

export function readProgress(): MlaiProgress {
  if (typeof window === 'undefined') return { ...EMPTY_PROGRESS };
  try {
    return parseProgress(window.localStorage.getItem(MLAI_PROGRESS_KEY));
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function writeProgress(progress: MlaiProgress): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeProgress(progress);
  try {
    window.localStorage.setItem(MLAI_PROGRESS_KEY, serializeProgress(normalized));
  } catch {
    // Ignore storage failures; the session still keeps in-memory state.
  }
  window.dispatchEvent(new CustomEvent(MLAI_PROGRESS_EVENT, { detail: normalized }));
}

export function useMlaiProgress() {
  const [progress, setProgress] = useState<MlaiProgress>(EMPTY_PROGRESS);

  useEffect(() => {
    setProgress(readProgress());
    const sync = (event: Event) => {
      if (event instanceof CustomEvent && event.detail) {
        setProgress(normalizeProgress(event.detail));
      } else {
        setProgress(readProgress());
      }
    };
    window.addEventListener(MLAI_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(MLAI_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback(
    (updater: (current: MlaiProgress) => MlaiProgress) => {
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

export function normalizeProblemProgress(value: unknown): ProblemProgress {
  if (!value || typeof value !== 'object') return { ...EMPTY_PROBLEM_PROGRESS };
  const rec = value as Record<string, unknown>;
  const answers: Record<string, number> = {};
  if (rec.answers && typeof rec.answers === 'object') {
    for (const [key, val] of Object.entries(rec.answers as Record<string, unknown>)) {
      if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < 8) {
        answers[key] = val;
      }
    }
  }
  return {
    solved: uniqueStrings(rec.solved),
    answers,
  };
}

export function parseProblemProgress(raw: string | null): ProblemProgress {
  if (!raw) return { ...EMPTY_PROBLEM_PROGRESS };
  try {
    return normalizeProblemProgress(JSON.parse(raw));
  } catch {
    return { ...EMPTY_PROBLEM_PROGRESS };
  }
}

export function readProblemProgress(): ProblemProgress {
  if (typeof window === 'undefined') return { ...EMPTY_PROBLEM_PROGRESS };
  try {
    return parseProblemProgress(window.localStorage.getItem(MLAI_PROBLEMS_KEY));
  } catch {
    return { ...EMPTY_PROBLEM_PROGRESS };
  }
}

export function writeProblemProgress(progress: ProblemProgress): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeProblemProgress(progress);
  try {
    window.localStorage.setItem(MLAI_PROBLEMS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage failures.
  }
  window.dispatchEvent(new CustomEvent(MLAI_PROGRESS_EVENT, { detail: null }));
}

export function useProblemProgress() {
  const [progress, setProgress] = useState<ProblemProgress>(EMPTY_PROBLEM_PROGRESS);

  useEffect(() => {
    setProgress(readProblemProgress());
    const sync = () => setProgress(readProblemProgress());
    window.addEventListener(MLAI_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(MLAI_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const answerProblem = useCallback(
    (problemId: string, choice: number, correct: boolean) => {
      const current = readProblemProgress();
      const next: ProblemProgress = {
        solved:
          correct && !current.solved.includes(problemId)
            ? [...current.solved, problemId]
            : current.solved,
        answers: { ...current.answers, [problemId]: choice },
      };
      writeProblemProgress(next);
      setProgress(normalizeProblemProgress(next));
    },
    [],
  );

  const resetProblems = useCallback(() => {
    writeProblemProgress(EMPTY_PROBLEM_PROGRESS);
    setProgress({ ...EMPTY_PROBLEM_PROGRESS });
  }, []);

  return { progress, answerProblem, resetProblems };
}

export function normalizeKnownCards(value: unknown): string[] {
  return uniqueStrings(value);
}

export function readKnownCards(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MLAI_FLASHCARDS_KEY);
    if (!raw) return [];
    return normalizeKnownCards(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeKnownCards(cards: string[]): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeKnownCards(cards);
  try {
    window.localStorage.setItem(MLAI_FLASHCARDS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage failures.
  }
  window.dispatchEvent(new CustomEvent(MLAI_PROGRESS_EVENT, { detail: null }));
}

export function useKnownCards() {
  const [known, setKnown] = useState<string[]>([]);

  useEffect(() => {
    setKnown(readKnownCards());
    const sync = () => setKnown(readKnownCards());
    window.addEventListener(MLAI_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(MLAI_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleKnown = useCallback((cardId: string) => {
    const current = readKnownCards();
    const next = current.includes(cardId)
      ? current.filter((id) => id !== cardId)
      : [...current, cardId];
    writeKnownCards(next);
    setKnown(next);
  }, []);

  const resetKnown = useCallback(() => {
    writeKnownCards([]);
    setKnown([]);
  }, []);

  const knownSet = useMemo(() => new Set(known), [known]);

  return { known, knownSet, toggleKnown, resetKnown };
}
