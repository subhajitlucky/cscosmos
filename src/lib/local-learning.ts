export interface LearningState {
  bookmarks: string[];
  completed: string[];
  visited: Record<string, number>;
}

export const LEARNING_STORAGE_KEY = "cscosmos:learning:v1";
export const LEARNING_EVENT = "cscosmos:learning-updated";
export const NOTES_STORAGE_KEY = "cscosmos:notes:v1";
export const NOTES_EVENT = "cscosmos:notes-updated";
export const SYNC_VERSION_STORAGE_KEY = "cscosmos:learning:sync-version";
export const SYNC_AT_STORAGE_KEY = "cscosmos:learning:sync-at";
export const SYNC_EVENT = "cscosmos:learning-sync-updated";

const EMPTY_STATE: LearningState = {
  bookmarks: [],
  completed: [],
  visited: {},
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readLearningState(): LearningState {
  if (!canUseStorage()) return EMPTY_STATE;

  try {
    const raw = window.localStorage.getItem(LEARNING_STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<LearningState>;
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      visited:
        parsed.visited && typeof parsed.visited === "object"
          ? (parsed.visited as Record<string, number>)
          : {},
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function writeLearningState(state: LearningState): void {
  if (!canUseStorage()) return;

  try {
    window.localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(LEARNING_EVENT));
  } catch {
    // Storage can be unavailable (private mode/quota); the UI stays usable.
  }
}

export function readNotes(): Record<string, string> {
  if (!canUseStorage()) return {};

  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const notes: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") notes[key] = value;
    }
    return notes;
  } catch {
    return {};
  }
}

export function writeNotes(notes: Record<string, string>): void {
  if (!canUseStorage()) return;

  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    window.dispatchEvent(new Event(NOTES_EVENT));
  } catch {
    // Storage can be unavailable (private mode/quota); notes stay usable.
  }
}

export function readSyncVersion(): number | null {
  if (!canUseStorage()) return null;

  try {
    const raw = window.localStorage.getItem(SYNC_VERSION_STORAGE_KEY);
    if (raw === null || raw.trim() === "") return null;
    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSyncVersion(version: number): void {
  if (!canUseStorage()) return;
  if (!Number.isSafeInteger(version) || version < 0) return;

  try {
    window.localStorage.setItem(SYNC_VERSION_STORAGE_KEY, String(version));
  } catch {
    // Storage can be unavailable; sync still works for this session.
  }
}

export function readSyncAt(): string | null {
  if (!canUseStorage()) return null;

  try {
    const raw = window.localStorage.getItem(SYNC_AT_STORAGE_KEY);
    if (raw === null || raw.trim() === "") return null;
    return Number.isFinite(Date.parse(raw)) ? raw : null;
  } catch {
    return null;
  }
}

export function writeSyncAt(value: string): void {
  if (!canUseStorage()) return;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return;

  try {
    window.localStorage.setItem(SYNC_AT_STORAGE_KEY, new Date(parsed).toISOString());
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Storage can be unavailable; sync status still works for this session.
  }
}

export function toggleBookmark(slug: string): LearningState {
  const state = readLearningState();
  const bookmarks = state.bookmarks.includes(slug)
    ? state.bookmarks.filter((id) => id !== slug)
    : [...state.bookmarks, slug];
  const next = { ...state, bookmarks };
  writeLearningState(next);
  return next;
}

export function toggleCompleted(slug: string): LearningState {
  const state = readLearningState();
  const completed = state.completed.includes(slug)
    ? state.completed.filter((id) => id !== slug)
    : [...state.completed, slug];
  const next = { ...state, completed };
  writeLearningState(next);
  return next;
}

/** Idempotently set a topic's completed state (used by engine progress sync). */
export function setTopicCompleted(slug: string, completed: boolean): LearningState {
  const state = readLearningState();
  const isCompleted = state.completed.includes(slug);
  if (isCompleted === completed) return state;

  const next = {
    ...state,
    completed: completed
      ? [...state.completed, slug]
      : state.completed.filter((id) => id !== slug),
  };
  writeLearningState(next);
  return next;
}

export function markVisited(slug: string): LearningState {
  const state = readLearningState();
  const next = {
    ...state,
    visited: { ...state.visited, [slug]: Date.now() },
  };
  writeLearningState(next);
  return next;
}

function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function getCurrentStreak(visited: Record<string, number>): number {
  const days = new Set(Object.values(visited).map(dayKey));
  if (days.size === 0) return 0;

  const cursor = new Date();
  let streak = 0;

  for (let i = 0; i < 3650; i += 1) {
    if (!days.has(dayKey(cursor.getTime()))) {
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function getLongestStreak(visited: Record<string, number>): number {
  const days = [...new Set(Object.values(visited).map(dayKey))].sort();
  if (days.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < days.length; i += 1) {
    const prev = new Date(days[i - 1]).getTime();
    const next = new Date(days[i]).getTime();
    if (next - prev === 24 * 60 * 60 * 1000) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }

  return longest;
}
