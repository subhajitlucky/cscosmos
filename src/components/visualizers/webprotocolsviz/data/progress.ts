import { WEB_PROTOCOL_PROBLEMS, getDisplayedOptions } from './problems';

export const WEB_PROTOCOLS_SOLVED_STORAGE_KEY = 'webprotocols:solved:v2';
export const LEGACY_SOLVED_STORAGE_KEY = 'webprotocols_solved_problems';

export interface StoredProblemAnswer {
  selectedIndex: number;
  isCorrect: boolean;
}

const problemById = new Map(WEB_PROTOCOL_PROBLEMS.map((problem) => [problem.id, problem]));

/**
 * Validate persisted answers against the current shuffled option order.
 * Answers recorded before v2 used the old unshuffled option positions, so the
 * legacy key is deliberately ignored instead of silently misgraded.
 */
export function sanitizeSolvedAnswers(raw: unknown): Record<number, StoredProblemAnswer> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const sanitized: Record<number, StoredProblemAnswer> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(key);
    if (!Number.isInteger(id) || !problemById.has(id)) continue;
    if (!value || typeof value !== 'object') continue;
    const selectedIndex = (value as { selectedIndex?: unknown }).selectedIndex;
    if (typeof selectedIndex !== 'number' || !Number.isInteger(selectedIndex)) continue;
    const problem = problemById.get(id)!;
    if (selectedIndex < 0 || selectedIndex >= problem.options.length) continue;
    const displayed = getDisplayedOptions(problem);
    sanitized[id] = {
      selectedIndex,
      isCorrect: selectedIndex === displayed.correctIndex,
    };
  }
  return sanitized;
}

export function readSolvedAnswers(): Record<number, StoredProblemAnswer> {
  if (typeof window === 'undefined') return {};
  try {
    // Clear the legacy unshuffled key so old selections can never be misgraded.
    window.localStorage.removeItem(LEGACY_SOLVED_STORAGE_KEY);
    const raw = window.localStorage.getItem(WEB_PROTOCOLS_SOLVED_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeSolvedAnswers(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

export function writeSolvedAnswers(answers: Record<number, StoredProblemAnswer>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WEB_PROTOCOLS_SOLVED_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // Storage can be unavailable; practice still works for this session.
  }
}
