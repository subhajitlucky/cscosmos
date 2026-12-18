'use client';

import { useEffect, useState } from 'react';
import { topics } from '../data/topics';
import {
  JSVIZ_LEGACY_STORAGE_KEY,
  JSVIZ_MIGRATION_KEY,
  JSVIZ_PROGRESS_EVENT,
  JSVIZ_PROGRESS_KEY,
  mergeCompletion,
  parseCompletionRecord,
  parseLegacyCompletedTopics,
  type JsvizCompletion,
} from '../lib/jsvizProgress';

const KNOWN_TOPIC_IDS = new Set(topics.flatMap((module) => module.items.map((item) => item.id)));

function readCompletion(): JsvizCompletion {
  if (typeof window === 'undefined') return {};
  try {
    return parseCompletionRecord(window.localStorage.getItem(JSVIZ_PROGRESS_KEY));
  } catch {
    return {};
  }
}

function writeCompletion(next: JsvizCompletion) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JSVIZ_PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(JSVIZ_PROGRESS_EVENT));
  } catch {
    // Storage can be unavailable (private mode/quota); UI remains usable for this session.
  }
}

function migrateLegacyProgress() {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(JSVIZ_MIGRATION_KEY)) return;
    const legacyIds = parseLegacyCompletedTopics(window.localStorage.getItem(JSVIZ_LEGACY_STORAGE_KEY));
    const current = parseCompletionRecord(window.localStorage.getItem(JSVIZ_PROGRESS_KEY));
    const merged = mergeCompletion(current, legacyIds);
    window.localStorage.setItem(JSVIZ_PROGRESS_KEY, JSON.stringify(merged));
    window.localStorage.setItem(JSVIZ_MIGRATION_KEY, '1');
  } catch {
    // If storage is blocked, the hook still works with an empty in-memory completion map.
  }
}

export function useJsvizConceptProgress() {
  const [completed, setCompleted] = useState<JsvizCompletion>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    migrateLegacyProgress();
    const sync = () => setCompleted(readCompletion());
    sync();
    setMounted(true);
    window.addEventListener(JSVIZ_PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(JSVIZ_PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isComplete = (topicId: string) => completed[topicId] === true;

  const toggle = (topicId: string): boolean => {
    const next = { ...readCompletion() };
    if (next[topicId]) {
      delete next[topicId];
    } else {
      next[topicId] = true;
    }
    writeCompletion(next);
    setCompleted(next);
    return next[topicId] === true;
  };

  return {
    completed,
    mounted,
    isComplete,
    toggle,
    completedCount: Object.keys(completed).filter((id) => KNOWN_TOPIC_IDS.has(id)).length,
  };
}
