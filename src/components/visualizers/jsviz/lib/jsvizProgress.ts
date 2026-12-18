export const JSVIZ_PROGRESS_KEY = 'jsviz:concepts:v1';
export const JSVIZ_PROGRESS_EVENT = 'jsviz:concepts-updated';
export const JSVIZ_LEGACY_STORAGE_KEY = 'jsviz-storage';
export const JSVIZ_MIGRATION_KEY = 'jsviz:concepts:migrated:v1';

export type JsvizCompletion = Record<string, boolean>;

/**
 * Reads completed topic ids from the legacy zustand persist payload
 * (`jsviz-storage` → state.progress.completedTopics). Malformed data is ignored.
 */
export function parseLegacyCompletedTopics(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return [];
    const root = parsed as Record<string, unknown>;
    const state = (root.state && typeof root.state === 'object' ? root.state : root) as Record<string, unknown>;
    const progress = state.progress as Record<string, unknown> | undefined;
    const list = progress?.completedTopics;
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(list.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)));
  } catch {
    return [];
  }
}

export function parseCompletionRecord(raw: string | null): JsvizCompletion {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, boolean] => entry[1] === true,
      ),
    );
  } catch {
    return {};
  }
}

export function mergeCompletion(
  current: JsvizCompletion,
  legacyIds: string[],
): JsvizCompletion {
  const next: JsvizCompletion = { ...current };
  for (const id of legacyIds) {
    if (id) next[id] = true;
  }
  return next;
}
