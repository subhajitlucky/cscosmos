// Local-first storage for Adaptive Problem Arena session history.
// Safe to import from client components: no question banks, no answer keys.

import type { ArenaDifficulty, ArenaMode } from "@/lib/arena";

export const ARENA_HISTORY_STORAGE_KEY = "cscosmos:arena:history:v1";
export const ARENA_HISTORY_EVENT = "cscosmos:arena:history-updated";
export const ARENA_HISTORY_LIMIT = 10;

export interface ArenaMissedConcept {
  questionId: string;
  prompt: string;
  topicSlug: string;
  topicTitle: string;
  topicPath: string;
  domain: string;
  domainName: string;
  correctIndex: number;
  correctAnswer: string;
  selectedIndex: number | null;
  selectedAnswer: string | null;
  explanation: string;
}

export interface ArenaDomainBreakdown {
  domain: string;
  domainName: string;
  correct: number;
  total: number;
}

export interface ArenaHistoryEntry {
  id: string;
  completedAt: number;
  mode: ArenaMode;
  count: number;
  correct: number;
  percent: number;
  startDifficulty: ArenaDifficulty;
  finalDifficulty: ArenaDifficulty;
  highestDifficulty: ArenaDifficulty;
  domains: ArenaDomainBreakdown[];
  missed: ArenaMissedConcept[];
}

const MODES = new Set<ArenaMode>(["adaptive", "mixed", "weak"]);
const DIFFICULTIES = new Set<ArenaDifficulty>(["easy", "medium", "hard"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeText(value: unknown, maxLength: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function safeInt(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function parseDifficulty(value: unknown): ArenaDifficulty | null {
  return typeof value === "string" && DIFFICULTIES.has(value as ArenaDifficulty)
    ? (value as ArenaDifficulty)
    : null;
}

function parseMode(value: unknown): ArenaMode | null {
  return typeof value === "string" && MODES.has(value as ArenaMode) ? (value as ArenaMode) : null;
}

function parseDomainBreakdown(value: unknown): ArenaDomainBreakdown | null {
  if (!isRecord(value)) return null;
  const domain = safeText(value.domain, 40);
  if (!domain) return null;
  const total = safeInt(value.total, 0, 50);
  const correct = safeInt(value.correct, 0, Math.max(total, 0));
  return {
    domain,
    domainName: safeText(value.domainName, 120, domain),
    correct,
    total,
  };
}

function parseMissedConcept(value: unknown): ArenaMissedConcept | null {
  if (!isRecord(value)) return null;
  const questionId = safeText(value.questionId, 200);
  const topicSlug = safeText(value.topicSlug, 120);
  const topicTitle = safeText(value.topicTitle, 200);
  const topicPath = safeText(value.topicPath, 300);
  if (!questionId || !topicSlug || !topicTitle || !topicPath) return null;
  const correctIndex = safeInt(value.correctIndex, 0, 20);
  const rawSelected = value.selectedIndex;
  const selectedIndex =
    typeof rawSelected === "number" && Number.isInteger(rawSelected) && rawSelected >= 0 && rawSelected <= 20
      ? rawSelected
      : null;
  return {
    questionId,
    prompt: safeText(value.prompt, 2000),
    topicSlug,
    topicTitle,
    topicPath,
    domain: safeText(value.domain, 40, "corecs"),
    domainName: safeText(value.domainName, 120, "Core Computer Science"),
    correctIndex,
    correctAnswer: safeText(value.correctAnswer, 1000),
    selectedIndex,
    selectedAnswer:
      typeof value.selectedAnswer === "string" ? safeText(value.selectedAnswer, 1000) : null,
    explanation: safeText(value.explanation, 4000),
  };
}

function parseHistoryEntry(value: unknown): ArenaHistoryEntry | null {
  if (!isRecord(value)) return null;
  const id = safeText(value.id, 160);
  const completedAt =
    typeof value.completedAt === "number" && Number.isFinite(value.completedAt) && value.completedAt > 0
      ? value.completedAt
      : null;
  const mode = parseMode(value.mode);
  const startDifficulty = parseDifficulty(value.startDifficulty);
  const finalDifficulty = parseDifficulty(value.finalDifficulty);
  const highestDifficulty = parseDifficulty(value.highestDifficulty);
  if (!id || completedAt === null || !mode || !startDifficulty || !finalDifficulty || !highestDifficulty) {
    return null;
  }

  const count = safeInt(value.count, 1, 10, 0);
  if (count <= 0) return null;
  const correct = safeInt(value.correct, 0, count);
  const percent =
    typeof value.percent === "number" && Number.isFinite(value.percent)
      ? safeInt(value.percent, 0, 100)
      : Math.round((correct / count) * 100);

  const domains = Array.isArray(value.domains)
    ? value.domains
        .map(parseDomainBreakdown)
        .filter((item): item is ArenaDomainBreakdown => item !== null)
        .slice(0, 12)
    : [];
  const missed = Array.isArray(value.missed)
    ? value.missed
        .map(parseMissedConcept)
        .filter((item): item is ArenaMissedConcept => item !== null)
        .slice(0, 20)
    : [];

  return {
    id,
    completedAt,
    mode,
    count,
    correct,
    percent,
    startDifficulty,
    finalDifficulty,
    highestDifficulty,
    domains,
    missed,
  };
}

/** Parses persisted history defensively, dropping malformed entries and capping at 10. */
export function parseArenaHistory(raw: string | null | undefined): ArenaHistoryEntry[] {
  if (typeof raw !== "string" || raw.trim() === "") return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed.entries)
      ? parsed.entries
      : [];
  const entries: ArenaHistoryEntry[] = [];
  const seenIds = new Set<string>();
  for (const item of list) {
    const entry = parseHistoryEntry(item);
    if (!entry || seenIds.has(entry.id)) continue;
    seenIds.add(entry.id);
    entries.push(entry);
    if (entries.length >= ARENA_HISTORY_LIMIT) break;
  }
  return entries;
}

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function dispatchHistoryEvent(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(ARENA_HISTORY_EVENT));
  } catch {
    // Ignore environments where events cannot be dispatched.
  }
}

export function readArenaHistory(): ArenaHistoryEntry[] {
  if (!canUseStorage()) return [];
  try {
    return parseArenaHistory(window.localStorage.getItem(ARENA_HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeArenaHistory(entries: ArenaHistoryEntry[]): void {
  if (!canUseStorage()) return;
  const safeEntries = parseArenaHistory(JSON.stringify(entries));
  try {
    window.localStorage.setItem(ARENA_HISTORY_STORAGE_KEY, JSON.stringify(safeEntries));
  } catch {
    return;
  }
  dispatchHistoryEvent();
}

export function appendArenaHistory(entry: ArenaHistoryEntry): ArenaHistoryEntry[] {
  const parsedEntry = parseHistoryEntry(entry);
  if (!parsedEntry) return readArenaHistory();
  const existing = readArenaHistory().filter((item) => item.id !== parsedEntry.id);
  const next = [parsedEntry, ...existing].slice(0, ARENA_HISTORY_LIMIT);
  writeArenaHistory(next);
  return next;
}

export function clearArenaHistory(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(ARENA_HISTORY_STORAGE_KEY);
  } catch {
    return;
  }
  dispatchHistoryEvent();
}
