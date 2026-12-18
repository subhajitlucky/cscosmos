'use client';

import { useEffect, useState } from 'react';
import { CSS_CURRICULUM } from '../data/curriculum';

const STORAGE_KEY = 'csscosmos:concepts:v1';
const UPDATE_EVENT = 'csscosmos:concepts-updated';

export type ConceptCompletion = Record<string, boolean>;

function readCompletion(): ConceptCompletion {
  if (typeof window === 'undefined') return {};

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, boolean] => entry[1] === true,
      ),
    );
  } catch {
    return {};
  }
}

function writeCompletion(next: ConceptCompletion) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

export function useConceptProgress() {
  const [completed, setCompleted] = useState<ConceptCompletion>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setCompleted(readCompletion());
    sync();
    setMounted(true);
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isComplete = (path: string) => completed[path] === true;

  const toggle = (path: string): boolean => {
    const next = { ...readCompletion() };
    if (next[path]) {
      delete next[path];
    } else {
      next[path] = true;
    }
    writeCompletion(next);
    setCompleted(next);
    return next[path] === true;
  };

  return {
    completed,
    mounted,
    isComplete,
    toggle,
    completedCount: Object.keys(completed).filter((path) =>
      CSS_CURRICULUM.some((item) => item.path === path),
    ).length,
  };
}
