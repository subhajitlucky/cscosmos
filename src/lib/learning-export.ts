import type { LearningState } from "./local-learning";

export const LEARNING_EXPORT_APP = "cscosmos";
export const LEARNING_EXPORT_VERSION = 1;
export const LEARNING_EXPORT_MAX_BYTES = 2 * 1024 * 1024;

const SLUG_ARRAY_MAX = 500;
const SLUG_MAX_LENGTH = 160;
const VISITED_MAX_ENTRIES = 500;
const NOTES_MAX_ENTRIES = 500;
const RECORD_KEY_MAX_LENGTH = 120;
const NOTE_VALUE_MAX_LENGTH = 20000;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export interface LearningExport {
  app: typeof LEARNING_EXPORT_APP;
  version: typeof LEARNING_EXPORT_VERSION;
  exportedAt: string;
  bookmarks: string[];
  completed: string[];
  visited: Record<string, number>;
  notes: Record<string, string>;
}

export interface ImportedLearning extends LearningState {
  notes: Record<string, string>;
}

export interface ImportSuccess {
  ok: true;
  data: ImportedLearning;
  exportedAt?: string;
}

export interface ImportFailure {
  ok: false;
  error: string;
}

export type ImportResult = ImportSuccess | ImportFailure;

export function buildExport(
  learning: LearningState,
  notes: Record<string, string>,
  now: Date = new Date()
): LearningExport {
  return {
    app: LEARNING_EXPORT_APP,
    version: LEARNING_EXPORT_VERSION,
    exportedAt: now.toISOString(),
    bookmarks: [...learning.bookmarks],
    completed: [...learning.completed],
    visited: { ...learning.visited },
    notes: { ...notes },
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isSafeRecordKey(key: string): boolean {
  return (
    key.length > 0 &&
    key.length <= RECORD_KEY_MAX_LENGTH &&
    !FORBIDDEN_KEYS.has(key)
  );
}

function parseSlugArray(
  value: unknown,
  label: string
): { ok: true; value: string[] } | ImportFailure {
  if (!Array.isArray(value)) {
    return { ok: false, error: `${label} must be an array of strings.` };
  }
  if (value.length > SLUG_ARRAY_MAX) {
    return { ok: false, error: `${label} exceeds the maximum of ${SLUG_ARRAY_MAX} entries.` };
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.length === 0 || item.length > SLUG_MAX_LENGTH) {
      return { ok: false, error: `${label} contains an invalid entry.` };
    }
    if (!seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return { ok: true, value: result };
}

function parseVisited(
  value: unknown
): { ok: true; value: Record<string, number> } | ImportFailure {
  if (!isPlainRecord(value)) {
    return { ok: false, error: "visited must be an object of timestamps." };
  }
  const entries = Object.entries(value);
  if (entries.length > VISITED_MAX_ENTRIES) {
    return {
      ok: false,
      error: `visited exceeds the maximum of ${VISITED_MAX_ENTRIES} entries.`,
    };
  }

  const result: Record<string, number> = {};
  for (const [key, item] of entries) {
    if (
      !isSafeRecordKey(key) ||
      typeof item !== "number" ||
      !Number.isFinite(item) ||
      item < 0
    ) {
      return { ok: false, error: "visited contains an invalid entry." };
    }
    result[key] = item;
  }
  return { ok: true, value: result };
}

function parseNotes(
  value: unknown
): { ok: true; value: Record<string, string> } | ImportFailure {
  if (!isPlainRecord(value)) {
    return { ok: false, error: "notes must be an object of strings." };
  }
  const entries = Object.entries(value);
  if (entries.length > NOTES_MAX_ENTRIES) {
    return { ok: false, error: `notes exceeds the maximum of ${NOTES_MAX_ENTRIES} entries.` };
  }

  const result: Record<string, string> = {};
  for (const [key, item] of entries) {
    if (!isSafeRecordKey(key) || typeof item !== "string" || item.length > NOTE_VALUE_MAX_LENGTH) {
      return { ok: false, error: "notes contains an invalid entry." };
    }
    result[key] = item;
  }
  return { ok: true, value: result };
}

/**
 * Parse and validate a CSCosmos learning export. Pure and browser-safe so it
 * can be unit tested without localStorage.
 */
export function parseImport(input: string): ImportResult {
  if (typeof input !== "string" || input.trim() === "") {
    return { ok: false, error: "Import file is empty." };
  }
  if (input.length > LEARNING_EXPORT_MAX_BYTES) {
    return { ok: false, error: "Import file is too large (maximum 2 MB)." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    return { ok: false, error: "Import file is not valid JSON." };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, error: "Import file must contain a JSON object." };
  }
  if (parsed.app !== LEARNING_EXPORT_APP) {
    return { ok: false, error: "This file is not a CSCosmos learning export." };
  }
  if (parsed.version !== LEARNING_EXPORT_VERSION) {
    return {
      ok: false,
      error: `Unsupported export version. Expected version ${LEARNING_EXPORT_VERSION}.`,
    };
  }
  if (parsed.exportedAt !== undefined && typeof parsed.exportedAt !== "string") {
    return { ok: false, error: "exportedAt must be an ISO timestamp string." };
  }

  const bookmarks = parseSlugArray(parsed.bookmarks, "bookmarks");
  if (!bookmarks.ok) return bookmarks;

  const completed = parseSlugArray(parsed.completed, "completed");
  if (!completed.ok) return completed;

  const visited = parseVisited(parsed.visited);
  if (!visited.ok) return visited;

  const notes = parseNotes(parsed.notes);
  if (!notes.ok) return notes;

  return {
    ok: true,
    data: {
      bookmarks: bookmarks.value,
      completed: completed.value,
      visited: visited.value,
      notes: notes.value,
    },
    ...(typeof parsed.exportedAt === "string" ? { exportedAt: parsed.exportedAt } : {}),
  };
}
