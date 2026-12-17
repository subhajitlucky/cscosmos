import {
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  STUDIO_ROUND_CHOICES,
  TRACK_IDS,
  buildSession,
  getRubric,
  isValidStudioScore,
  truncateUnicode,
  type StudioRoundChoice,
  type StudioScore,
  type StudioSession,
  type TrackId,
} from "@/lib/interview-studio";
import {
  MAX_AI_FEEDBACK_LENGTH,
  sanitizeVoiceMetrics,
  type VoiceMetrics,
} from "@/lib/interview-voice";

export const DRAFT_STORAGE_KEY = "cscosmos:interview-studio:draft:v1";
export const DRAFT_VERSION = 1 as const;
export const MAX_DRAFT_NOTE_LENGTH = 20_000;
export const MAX_DRAFT_REFLECTION_LENGTH = 2_000;
const MAX_DRAFT_AGE_SECONDS = 7 * 24 * 60 * 60;

export type DraftPhase = "active" | "scoring";
export type FinishReason = "expired" | "manual";
export type DraftStatus = "idle" | "saving" | "saved" | "error";

export interface StudioDraft {
  version: typeof DRAFT_VERSION;
  seed: number;
  trackId: TrackId;
  round: StudioRoundChoice;
  count: number;
  budgetMinutes: number | null;
  phase: DraftPhase;
  questionIds: string[];
  answers: Record<string, string>;
  scores: Record<string, Partial<Record<string, StudioScore>>>;
  reflections: Record<string, string>;
  /** Optional per-question voice delivery metrics (additive; old drafts lack it). */
  voice: Record<string, VoiceMetrics>;
  /** Optional per-question AI feedback text (additive; old drafts lack it). */
  aiFeedback: Record<string, string>;
  index: number;
  scoringIndex: number;
  startedAtMs: number;
  deadlineMs: number;
  elapsedSeconds: number;
  finishReason: FinishReason | null;
  nickname: string;
  updatedAtMs: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isChoice(value: unknown): value is StudioRoundChoice {
  return (
    typeof value === "string" && (STUDIO_ROUND_CHOICES as readonly string[]).includes(value)
  );
}

function isTrack(value: unknown): value is TrackId {
  return typeof value === "string" && (TRACK_IDS as readonly string[]).includes(value);
}

function readInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

/** Rebuild the deterministic session referenced by a draft (null if invalid or catalog changed). */
export function buildDraftSession(
  draft: Pick<StudioDraft, "seed" | "trackId" | "round" | "count" | "budgetMinutes" | "questionIds">,
): StudioSession | null {
  try {
    const session = buildSession({
      trackId: draft.trackId,
      round: draft.round,
      count: draft.count,
      seed: draft.seed,
      ...(draft.budgetMinutes !== null ? { budgetMinutes: draft.budgetMinutes } : {}),
    });
    if (session.questions.length !== draft.questionIds.length) return null;
    for (let index = 0; index < session.questions.length; index += 1) {
      if (session.questions[index].id !== draft.questionIds[index]) return null;
    }
    return session;
  } catch {
    return null;
  }
}

/** Validate an untrusted localStorage draft string. Returns null when malformed or stale. */
export function parseDraft(raw: string | null | undefined): StudioDraft | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(value) || value.version !== DRAFT_VERSION) return null;
  if (!isTrack(value.trackId) || !isChoice(value.round)) return null;
  if (
    typeof value.count !== "number" ||
    !Number.isInteger(value.count) ||
    value.count < MIN_QUESTIONS ||
    value.count > MAX_QUESTIONS
  ) {
    return null;
  }
  const count = value.count;
  if (typeof value.seed !== "number" || !Number.isFinite(value.seed)) return null;

  let budgetMinutes: number | null = null;
  if (value.budgetMinutes !== null && value.budgetMinutes !== undefined) {
    if (
      typeof value.budgetMinutes !== "number" ||
      !Number.isFinite(value.budgetMinutes) ||
      value.budgetMinutes <= 0
    ) {
      return null;
    }
    budgetMinutes = value.budgetMinutes;
  }

  let session: StudioSession;
  try {
    session = buildSession({
      trackId: value.trackId,
      round: value.round,
      count,
      seed: value.seed,
      ...(budgetMinutes !== null ? { budgetMinutes } : {}),
    });
  } catch {
    return null;
  }

  if (!Array.isArray(value.questionIds) || value.questionIds.length !== session.questions.length) {
    return null;
  }
  const questionIds: string[] = [];
  for (let index = 0; index < session.questions.length; index += 1) {
    const id = value.questionIds[index];
    if (typeof id !== "string" || id !== session.questions[index].id) return null;
    questionIds.push(id);
  }

  const phase = value.phase;
  if (phase !== "active" && phase !== "scoring") return null;

  const answers: Record<string, string> = {};
  const reflections: Record<string, string> = {};
  const rawVoiceMap = isRecord(value.voice) ? value.voice : null;
  const rawAiFeedbackMap = isRecord(value.aiFeedback) ? value.aiFeedback : null;
  const voice: Record<string, VoiceMetrics> = {};
  const aiFeedback: Record<string, string> = {};
  for (const questionId of questionIds) {
    const rawAnswer =
      isRecord(value.answers) && typeof value.answers[questionId] === "string"
        ? (value.answers[questionId] as string)
        : "";
    answers[questionId] = rawAnswer.slice(0, MAX_DRAFT_NOTE_LENGTH);
    const rawReflection =
      isRecord(value.reflections) && typeof value.reflections[questionId] === "string"
        ? (value.reflections[questionId] as string)
        : "";
    reflections[questionId] = rawReflection.slice(0, MAX_DRAFT_REFLECTION_LENGTH);
    const rawVoice = rawVoiceMap ? rawVoiceMap[questionId] : undefined;
    if (rawVoice !== undefined) {
      const sanitizedVoice = sanitizeVoiceMetrics(rawVoice);
      if (sanitizedVoice) voice[questionId] = sanitizedVoice;
    }
    const rawFeedback = rawAiFeedbackMap ? rawAiFeedbackMap[questionId] : undefined;
    if (typeof rawFeedback === "string" && rawFeedback.trim().length > 0) {
      aiFeedback[questionId] = truncateUnicode(
        rawFeedback.trim(),
        MAX_AI_FEEDBACK_LENGTH,
      ).text;
    }
  }

  const rawScores = isRecord(value.scores) ? value.scores : null;
  const scores: Record<string, Partial<Record<string, StudioScore>>> = {};
  for (const question of session.questions) {
    const clean: Partial<Record<string, StudioScore>> = {};
    const candidate = rawScores ? rawScores[question.id] : undefined;
    if (isRecord(candidate)) {
      for (const criterion of getRubric(question.round).criteria) {
        const score = candidate[criterion.id];
        if (isValidStudioScore(score)) clean[criterion.id] = score;
      }
    }
    scores[question.id] = clean;
  }

  const index = readInt(value.index, 0, questionIds.length - 1);
  const scoringIndex = readInt(value.scoringIndex, 0, questionIds.length - 1);
  if (index === null || scoringIndex === null) return null;

  if (
    typeof value.startedAtMs !== "number" ||
    !Number.isFinite(value.startedAtMs) ||
    value.startedAtMs <= 0
  ) {
    return null;
  }
  if (
    typeof value.deadlineMs !== "number" ||
    !Number.isFinite(value.deadlineMs) ||
    value.deadlineMs <= 0
  ) {
    return null;
  }
  const elapsedSeconds = readInt(value.elapsedSeconds, 0, MAX_DRAFT_AGE_SECONDS);
  if (elapsedSeconds === null) return null;

  let finishReason: FinishReason | null;
  if (value.finishReason === null) finishReason = null;
  else if (value.finishReason === "expired" || value.finishReason === "manual") {
    finishReason = value.finishReason;
  } else return null;

  if (phase === "scoring" && finishReason === null) return null;
  if (phase === "active" && finishReason !== null) return null;

  const nickname =
    typeof value.nickname === "string"
      ? truncateUnicode(value.nickname.trim(), 24).text
      : "";
  const updatedAtMs =
    typeof value.updatedAtMs === "number" && Number.isFinite(value.updatedAtMs)
      ? value.updatedAtMs
      : 0;

  return {
    version: DRAFT_VERSION,
    seed: session.seed,
    trackId: session.trackId,
    round: session.round,
    count,
    budgetMinutes: session.timeBudgetMinutes,
    phase,
    questionIds,
    answers,
    scores,
    reflections,
    voice,
    aiFeedback,
    index,
    scoringIndex,
    startedAtMs: value.startedAtMs,
    deadlineMs: value.deadlineMs,
    elapsedSeconds,
    finishReason,
    nickname,
    updatedAtMs,
  };
}

/** Read an in-progress draft. SSR-safe and tolerant of storage errors. */
export function readDraft(): StudioDraft | null {
  if (typeof window === "undefined") return null;
  try {
    return parseDraft(window.localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeDraft(draft: StudioDraft): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Storage may be unavailable (private mode, quota); nothing else to do.
  }
}
