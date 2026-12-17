/**
 * Mock Interview Studio — Voice Mock Interviewer helpers.
 *
 * Pure, SSR-safe utilities for browser speech recognition, transcript
 * accumulation, voice delivery metrics, optional BYO-key AI feedback settings
 * and an OpenAI-compatible chat completions request wrapper. No browser
 * globals are read at module scope and no audio is ever recorded or uploaded
 * by CSCosmos.
 */

/* -------------------------------------------------------------------------- */
/*  Speech recognition types & helpers                                        */
/* -------------------------------------------------------------------------- */

export interface SpeechRecognitionAlternativeLike {
  readonly transcript?: string;
  readonly confidence?: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal?: boolean;
  readonly length?: number;
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
  item?: (index: number) => SpeechRecognitionAlternativeLike | undefined;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  readonly [index: number]: SpeechRecognitionResultLike | undefined;
  item?: (index: number) => SpeechRecognitionResultLike | undefined;
}

export interface SpeechRecognitionEventLike {
  readonly resultIndex?: number;
  readonly results:
    | SpeechRecognitionResultListLike
    | readonly SpeechRecognitionResultLike[];
}

export interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
  readonly message?: string;
}

export interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives?: number;
  start(): void;
  stop(): void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart?: (() => void) | null;
}

export interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionLike;
}

export interface SpeechRecognitionScopeLike {
  SpeechRecognition?: SpeechRecognitionConstructorLike;
  webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
}

export interface VoiceLanguageOption {
  id: string;
  label: string;
}

export const VOICE_LANGUAGES: readonly VoiceLanguageOption[] = [
  { id: "en-US", label: "English (US)" },
  { id: "en-IN", label: "English (India)" },
  { id: "en-GB", label: "English (UK)" },
];

export const DEFAULT_VOICE_LANGUAGE = "en-US";

/** Only accept a language from our supported list; otherwise fall back to en-US. */
export function normalizeVoiceLanguage(language: unknown): string {
  if (typeof language === "string") {
    const match = VOICE_LANGUAGES.find((option) => option.id === language);
    if (match) return match.id;
  }
  return DEFAULT_VOICE_LANGUAGE;
}

function getScope(scope?: unknown): SpeechRecognitionScopeLike | null {
  const candidate =
    scope !== undefined
      ? scope
      : typeof window !== "undefined"
        ? (window as unknown)
        : null;
  if (!candidate || typeof candidate !== "object") return null;
  return candidate as SpeechRecognitionScopeLike;
}

/** Return the browser's SpeechRecognition constructor (standard or webkit-prefixed). */
export function getSpeechRecognitionConstructor(
  scope?: unknown,
): SpeechRecognitionConstructorLike | null {
  const candidate = getScope(scope);
  if (!candidate) return null;
  if (typeof candidate.SpeechRecognition === "function") {
    return candidate.SpeechRecognition;
  }
  if (typeof candidate.webkitSpeechRecognition === "function") {
    return candidate.webkitSpeechRecognition;
  }
  return null;
}

export function isSpeechRecognitionSupported(scope?: unknown): boolean {
  return getSpeechRecognitionConstructor(scope) !== null;
}

/**
 * Create a configured SpeechRecognition instance for continuous, interim
 * dictation. Returns null when the browser does not support it.
 */
export function createSpeechRecognition(
  language: string = DEFAULT_VOICE_LANGUAGE,
  scope?: unknown,
): SpeechRecognitionLike | null {
  const Ctor = getSpeechRecognitionConstructor(scope);
  if (!Ctor) return null;
  try {
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = normalizeVoiceLanguage(language);
    recognition.maxAlternatives = 1;
    return recognition;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*  Transcript accumulation                                                   */
/* -------------------------------------------------------------------------- */

export interface TranscriptState {
  /** Finalized result segments keyed by absolute result index. */
  finals: Record<number, string>;
  /** Interim (not yet final) segments keyed by absolute result index. */
  interims: Record<number, string>;
}

export function createTranscriptState(): TranscriptState {
  return { finals: {}, interims: {} };
}

function readAlternativeTranscript(
  result: SpeechRecognitionResultLike | undefined,
): string {
  if (!result) return "";
  let alternative: SpeechRecognitionAlternativeLike | undefined;
  if (typeof result[0] === "object" && result[0] !== null) {
    alternative = result[0];
  } else if (typeof result.item === "function") {
    alternative = result.item(0);
  }
  const transcript = alternative?.transcript;
  return typeof transcript === "string" ? transcript.replace(/\s+/g, " ").trim() : "";
}

function joinTranscriptParts(parts: readonly string[]): string {
  const cleaned = parts.map((part) => part.trim()).filter(Boolean);
  return cleaned.join(" ");
}

function sortedNumericKeys(record: Record<number, string>): number[] {
  return Object.keys(record)
    .map((key) => Number(key))
    .filter((key) => Number.isInteger(key) && key >= 0)
    .sort((a, b) => a - b);
}

/**
 * Merge a SpeechRecognition `onresult` event into accumulated transcript state.
 * Handles multiple result indices, repeated/interim updates (no duplication),
 * out-of-order segments and unicode text. Pure: returns a new state object.
 */
export function applyTranscriptEvent(
  state: TranscriptState,
  event: SpeechRecognitionEventLike | null | undefined,
): TranscriptState {
  if (!event || !event.results) return state;
  const results = event.results;
  const length = typeof results.length === "number" ? results.length : 0;
  if (length <= 0) return state;

  const rawIndex = event.resultIndex;
  const resultIndex =
    typeof rawIndex === "number" && Number.isFinite(rawIndex)
      ? Math.max(0, Math.floor(rawIndex))
      : 0;
  // Standard events carry the full result list and `resultIndex` points at the
  // first changed result. Some implementations/mocks carry only the changed
  // results; detect that shape when the list is shorter than the index.
  const partial = resultIndex > 0 && length <= resultIndex;

  const finals: Record<number, string> = { ...state.finals };
  const interims: Record<number, string> = { ...state.interims };
  let changed = false;

  for (let offset = 0; offset < length; offset += 1) {
    const absoluteIndex = partial ? resultIndex + offset : offset;
    if (absoluteIndex < 0) continue;
    const result = results[offset] as SpeechRecognitionResultLike | undefined;
    const transcript = readAlternativeTranscript(result);
    const isFinal = result?.isFinal === true;
    if (isFinal) {
      if (transcript) {
        if (finals[absoluteIndex] !== transcript) {
          finals[absoluteIndex] = transcript;
          changed = true;
        }
      } else if (finals[absoluteIndex] !== undefined) {
        delete finals[absoluteIndex];
        changed = true;
      }
      if (interims[absoluteIndex] !== undefined) {
        delete interims[absoluteIndex];
        changed = true;
      }
    } else {
      // Never let a stale interim overwrite a finalized segment.
      if (finals[absoluteIndex] !== undefined) {
        if (interims[absoluteIndex] !== undefined) {
          delete interims[absoluteIndex];
          changed = true;
        }
        continue;
      }
      if (transcript) {
        if (interims[absoluteIndex] !== transcript) {
          interims[absoluteIndex] = transcript;
          changed = true;
        }
      } else if (interims[absoluteIndex] !== undefined) {
        delete interims[absoluteIndex];
        changed = true;
      }
    }
  }

  if (!changed) return state;
  return { finals, interims };
}

export function getFinalTranscript(state: TranscriptState): string {
  return joinTranscriptParts(sortedNumericKeys(state.finals).map((key) => state.finals[key]));
}

export function getInterimTranscript(state: TranscriptState): string {
  return joinTranscriptParts(
    sortedNumericKeys(state.interims).map((key) => state.interims[key]),
  );
}

/** Final text followed by any in-progress interim text, spaced sensibly. */
export function getPreviewTranscript(state: TranscriptState): string {
  return joinTranscriptParts([getFinalTranscript(state), getInterimTranscript(state)]);
}

export interface AppendTranscriptResult {
  /** The combined text; the original `existing` string is never modified. */
  text: string;
  /** Index in `text` where the dictated text starts. */
  insertedAt: number;
  /** Normalized dictated text that was inserted (empty when nothing to insert). */
  insertedText: string;
}

function normalizeVoiceText(voiceText: unknown): string {
  if (typeof voiceText !== "string") return "";
  return voiceText.replace(/\r\n?/g, "\n").trim();
}

/**
 * Append dictated text to existing notes without clobbering a single character
 * of the user's manual notes. Adds a paragraph break after sentence-ending
 * punctuation, a single space after other text, and nothing after existing
 * whitespace/newlines.
 */
export function appendTranscriptDetailed(
  existing: string,
  voiceText: string,
): AppendTranscriptResult {
  const base = typeof existing === "string" ? existing : "";
  const inserted = normalizeVoiceText(voiceText);
  if (!inserted) {
    return { text: base, insertedAt: base.length, insertedText: "" };
  }
  if (base.length === 0) {
    return { text: inserted, insertedAt: 0, insertedText: inserted };
  }
  if (/\s$/.test(base)) {
    return { text: `${base}${inserted}`, insertedAt: base.length, insertedText: inserted };
  }
  const separator = /[.!?…。！？]$/.test(base) ? "\n\n" : " ";
  const insertion = `${separator}${inserted}`;
  return {
    text: `${base}${insertion}`,
    insertedAt: base.length + separator.length,
    insertedText: inserted,
  };
}

export function appendTranscript(existing: string, voiceText: string): string {
  return appendTranscriptDetailed(existing, voiceText).text;
}

/* -------------------------------------------------------------------------- */
/*  Voice UI state reducer & error mapping                                    */
/* -------------------------------------------------------------------------- */

export type VoiceStatus = "idle" | "listening" | "stopping" | "error" | "unsupported";

export type VoiceErrorCode =
  | "not-allowed"
  | "service-not-allowed"
  | "no-speech"
  | "audio-capture"
  | "network"
  | "aborted"
  | "unknown";

export interface VoiceErrorInfo {
  code: VoiceErrorCode;
  message: string;
  recoverable: boolean;
}

export interface VoiceState {
  status: VoiceStatus;
  errorCode?: VoiceErrorCode;
  message?: string;
}

export interface VoiceAction {
  type:
    | "sync-support"
    | "start"
    | "stop"
    | "stopped"
    | "error"
    | "dismiss";
  supported?: boolean;
  code?: string;
}

export const INITIAL_VOICE_STATE: VoiceState = { status: "idle" };

const VOICE_ERROR_MESSAGES: Record<VoiceErrorCode, string> = {
  "not-allowed":
    "Microphone permission was denied. Allow microphone access in your browser settings or keep typing your answer.",
  "service-not-allowed":
    "Your browser blocked its speech recognition service. Check browser settings or keep typing your answer.",
  "no-speech":
    "No speech was detected. Try recording again a little closer to the microphone, or keep typing.",
  "audio-capture":
    "No microphone was found or it could not be started. Check your microphone and keep typing if needed.",
  network:
    "Speech recognition needs a network connection and could not reach the browser's speech service. Check your connection or keep typing.",
  aborted: "Voice recording was stopped.",
  unknown: "Voice input stopped unexpectedly. You can try again or keep typing.",
};

const VOICE_ERROR_CODES: readonly VoiceErrorCode[] = [
  "not-allowed",
  "service-not-allowed",
  "no-speech",
  "audio-capture",
  "network",
  "aborted",
  "unknown",
];

/** Map a raw SpeechRecognition error code to a friendly, actionable message. */
export function mapSpeechError(code: string | null | undefined): VoiceErrorInfo {
  const normalized =
    typeof code === "string" ? code.trim().toLowerCase() : "";
  const known = (VOICE_ERROR_CODES as readonly string[]).includes(normalized)
    ? (normalized as VoiceErrorCode)
    : "unknown";
  return {
    code: known,
    message: VOICE_ERROR_MESSAGES[known],
    recoverable: true,
  };
}

/** Pure state reducer for the dictation control lifecycle. */
export function reduceVoiceState(state: VoiceState, action: VoiceAction): VoiceState {
  switch (action.type) {
    case "sync-support": {
      if (action.supported === false) return { status: "unsupported" };
      return state.status === "unsupported" ? INITIAL_VOICE_STATE : state;
    }
    case "start": {
      if (state.status === "unsupported") return state;
      return { status: "listening" };
    }
    case "stop": {
      return state.status === "listening" ? { status: "stopping" } : state;
    }
    case "stopped": {
      return state.status === "listening" || state.status === "stopping"
        ? INITIAL_VOICE_STATE
        : state;
    }
    case "error": {
      const info = mapSpeechError(action.code);
      return { status: "error", errorCode: info.code, message: info.message };
    }
    case "dismiss": {
      return state.status === "error" ? INITIAL_VOICE_STATE : state;
    }
    default:
      return state;
  }
}

/* -------------------------------------------------------------------------- */
/*  Voice delivery metrics                                                    */
/* -------------------------------------------------------------------------- */

export const FILLER_PHRASES = [
  { id: "um", label: "um" },
  { id: "uh", label: "uh" },
  { id: "erm", label: "erm" },
  { id: "like", label: "like" },
  { id: "you know", label: "you know" },
  { id: "basically", label: "basically" },
  { id: "actually", label: "actually" },
  { id: "sort of", label: "sort of" },
  { id: "kind of", label: "kind of" },
] as const;

export type FillerId = (typeof FILLER_PHRASES)[number]["id"];

export const FILLER_IDS: readonly FillerId[] = FILLER_PHRASES.map(
  (phrase) => phrase.id,
) as readonly FillerId[];

export type FillerCounts = Partial<Record<FillerId, number>>;

export const MAX_VOICE_WORD_COUNT = 1_000_000;
export const MAX_VOICE_SPEAKING_SECONDS = 7 * 24 * 60 * 60;
export const MAX_VOICE_WPM = 10_000;
export const MAX_VOICE_FILLER_COUNT = 100_000;
export const MAX_VOICE_SENTENCE_WORDS = 100_000;
export const MAX_VOICE_PAUSE_COUNT = 100_000;

/** Minimum speaking time before WPM is considered meaningful. */
export const MIN_WPM_SPEAKING_SECONDS = 3;
/** Gaps between recorded segments at or above this length count as a pause. */
export const PAUSE_GAP_SECONDS = 1;

export interface VoiceSegment {
  startSeconds: number;
  endSeconds: number;
}

export interface VoiceMetrics {
  wordCount: number;
  speakingSeconds: number;
  wordsPerMinute: number;
  fillerCounts: FillerCounts;
  fillerTotal: number;
  longestSentenceWords?: number;
  pauseCount?: number;
}

export interface ComputeVoiceMetricsInput {
  transcript: string;
  recordingSeconds: number;
  segments?: readonly VoiceSegment[];
}

export type PacingTone = "slow" | "steady" | "brisk" | "unknown";

export interface PacingFeedback {
  tone: PacingTone;
  label: string;
  message: string;
}

export interface FillerEntry {
  id: FillerId;
  label: string;
  count: number;
}

export function countTranscriptWords(transcript: string): number {
  if (typeof transcript !== "string") return 0;
  const matches = transcript.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

function countFillerPhrases(transcript: string): FillerCounts {
  const counts: FillerCounts = {};
  if (typeof transcript !== "string" || !transcript) return counts;
  const normalized = transcript.toLowerCase().replace(/[’‘]/g, "'");
  for (const phrase of FILLER_PHRASES) {
    const pattern = phrase.id
      .split(/\s+/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("\\s+");
    const regex = new RegExp(`\\b${pattern}\\b`, "g");
    const found = normalized.match(regex);
    if (found && found.length > 0) {
      counts[phrase.id] = found.length;
    }
  }
  return counts;
}

function computeLongestSentenceWords(transcript: string): number {
  if (typeof transcript !== "string" || !transcript.trim()) return 0;
  const sentences = transcript
    .split(/[.!?…\n।]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  let longest = 0;
  for (const sentence of sentences) {
    const words = countTranscriptWords(sentence);
    if (words > longest) longest = words;
  }
  return longest;
}

function sanitizeSegments(segments: readonly VoiceSegment[] | undefined): VoiceSegment[] | null {
  if (!segments) return null;
  const cleaned: VoiceSegment[] = [];
  for (const segment of segments) {
    if (!segment || typeof segment !== "object") continue;
    const start = segment.startSeconds;
    const end = segment.endSeconds;
    if (
      typeof start !== "number" ||
      typeof end !== "number" ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end < 0
    ) {
      continue;
    }
    const safeStart = Math.min(start, end);
    const safeEnd = Math.max(start, end);
    cleaned.push({ startSeconds: safeStart, endSeconds: safeEnd });
  }
  cleaned.sort((a, b) => a.startSeconds - b.startSeconds || a.endSeconds - b.endSeconds);
  return cleaned;
}

function computeWordsPerMinute(wordCount: number, speakingSeconds: number): number {
  if (wordCount <= 0) return 0;
  if (!Number.isFinite(speakingSeconds) || speakingSeconds < MIN_WPM_SPEAKING_SECONDS) {
    return 0;
  }
  return Math.max(0, Math.round(wordCount / (speakingSeconds / 60)));
}

/**
 * Compute local voice delivery metrics from a transcript and recording time.
 * WPM is guarded for empty or very short recordings (returns 0), and pauses
 * are only counted when segment timings are provided.
 */
export function computeVoiceMetrics(input: ComputeVoiceMetricsInput): VoiceMetrics {
  const transcript = typeof input.transcript === "string" ? input.transcript : "";
  const rawSeconds =
    typeof input.recordingSeconds === "number" && Number.isFinite(input.recordingSeconds)
      ? Math.max(0, input.recordingSeconds)
      : 0;
  const clampedSeconds = Math.min(rawSeconds, MAX_VOICE_SPEAKING_SECONDS);
  const speakingSeconds = Math.round(clampedSeconds * 10) / 10;
  const wordCount = Math.min(countTranscriptWords(transcript), MAX_VOICE_WORD_COUNT);
  const fillerCounts = countFillerPhrases(transcript);
  let fillerTotal = 0;
  for (const phrase of FILLER_PHRASES) {
    fillerTotal += fillerCounts[phrase.id] ?? 0;
  }
  fillerTotal = Math.min(fillerTotal, MAX_VOICE_FILLER_COUNT);
  const longestSentenceWords = Math.min(
    computeLongestSentenceWords(transcript),
    MAX_VOICE_SENTENCE_WORDS,
  );

  const metrics: VoiceMetrics = {
    wordCount,
    speakingSeconds,
    wordsPerMinute: computeWordsPerMinute(wordCount, speakingSeconds),
    fillerCounts,
    fillerTotal,
    longestSentenceWords,
  };

  const segments = sanitizeSegments(input.segments);
  if (segments) {
    let pauseCount = 0;
    for (let index = 1; index < segments.length; index += 1) {
      const previous = segments[index - 1];
      const next = segments[index];
      if (next.startSeconds - previous.endSeconds >= PAUSE_GAP_SECONDS) {
        pauseCount += 1;
      }
    }
    metrics.pauseCount = Math.min(pauseCount, MAX_VOICE_PAUSE_COUNT);
  }

  return metrics;
}

/**
 * Recompute transcript-derived metrics after manual edits while preserving the
 * recorded speaking time (and any previously measured pauses).
 */
export function recomputeVoiceMetrics(
  metrics: VoiceMetrics,
  transcript: string,
): VoiceMetrics {
  const seconds =
    typeof metrics.speakingSeconds === "number" && Number.isFinite(metrics.speakingSeconds)
      ? metrics.speakingSeconds
      : 0;
  const next = computeVoiceMetrics({ transcript, recordingSeconds: seconds });
  if (metrics.pauseCount !== undefined) next.pauseCount = metrics.pauseCount;
  return next;
}

/** Combine per-answer voice metrics into a session-level summary. */
export function aggregateVoiceMetrics(
  metricsList: readonly VoiceMetrics[],
): VoiceMetrics | null {
  const valid = metricsList.filter(
    (item): item is VoiceMetrics =>
      Boolean(item) && typeof item === "object" && Number.isFinite(item.speakingSeconds),
  );
  if (valid.length === 0) return null;
  let wordCount = 0;
  let speakingSeconds = 0;
  let fillerTotal = 0;
  let longestSentenceWords = 0;
  let pauses: number | undefined;
  const fillerCounts: FillerCounts = {};
  for (const item of valid) {
    wordCount += Math.max(0, item.wordCount);
    speakingSeconds += Math.max(0, item.speakingSeconds);
    fillerTotal += Math.max(0, item.fillerTotal);
    if (typeof item.longestSentenceWords === "number") {
      longestSentenceWords = Math.max(longestSentenceWords, item.longestSentenceWords);
    }
    if (typeof item.pauseCount === "number") {
      pauses = (pauses ?? 0) + item.pauseCount;
    }
    for (const phrase of FILLER_PHRASES) {
      const count = item.fillerCounts?.[phrase.id];
      if (typeof count === "number" && count > 0) {
        fillerCounts[phrase.id] = (fillerCounts[phrase.id] ?? 0) + count;
      }
    }
  }
  const seconds = Math.round(speakingSeconds * 10) / 10;
  const metrics: VoiceMetrics = {
    wordCount: Math.min(wordCount, MAX_VOICE_WORD_COUNT),
    speakingSeconds: seconds,
    wordsPerMinute: computeWordsPerMinute(wordCount, seconds),
    fillerCounts,
    fillerTotal: Math.min(fillerTotal, MAX_VOICE_FILLER_COUNT),
    longestSentenceWords: Math.min(longestSentenceWords, MAX_VOICE_SENTENCE_WORDS),
  };
  if (pauses !== undefined) metrics.pauseCount = Math.min(pauses, MAX_VOICE_PAUSE_COUNT);
  return metrics;
}

export function getTopFillers(
  fillerCounts: FillerCounts | null | undefined,
  limit: number = 3,
): FillerEntry[] {
  const entries: FillerEntry[] = [];
  for (const phrase of FILLER_PHRASES) {
    const count = fillerCounts?.[phrase.id];
    if (typeof count === "number" && count > 0) {
      entries.push({ id: phrase.id, label: phrase.label, count });
    }
  }
  entries.sort((a, b) => b.count - a.count);
  return entries.slice(0, Math.max(0, Math.floor(limit)));
}

/** Gentle, informational pacing feedback based on words per minute. */
export function getPacingFeedback(wordsPerMinute: number): PacingFeedback {
  if (typeof wordsPerMinute !== "number" || !Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    return {
      tone: "unknown",
      label: "Not enough speech",
      message: "Record a longer spoken answer to estimate your pace.",
    };
  }
  const wpm = Math.round(wordsPerMinute);
  if (wpm < 110) {
    return {
      tone: "slow",
      label: "Measured pace",
      message: `About ${wpm} wpm — a slower, deliberate pace. Shorter sentences can help momentum; clarity matters most.`,
    };
  }
  if (wpm <= 170) {
    return {
      tone: "steady",
      label: "Steady pace",
      message: `About ${wpm} wpm — a conversational pace that is usually easy to follow.`,
    };
  }
  return {
    tone: "brisk",
    label: "Brisk pace",
    message: `About ${wpm} wpm — a brisk pace. Brief pauses after key points can help listeners keep up.`,
  };
}

export function formatVoiceDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function formatVoiceMetricsSummary(metrics: VoiceMetrics): string {
  const parts: string[] = [];
  parts.push(`${metrics.wordCount} ${metrics.wordCount === 1 ? "word" : "words"}`);
  if (metrics.speakingSeconds > 0) {
    parts.push(`${formatVoiceDuration(metrics.speakingSeconds).replace(/^0+(?=\d)/, "")} speaking`);
  }
  parts.push(metrics.wordsPerMinute > 0 ? `${metrics.wordsPerMinute} wpm` : "pace n/a");
  parts.push(
    `${metrics.fillerTotal} ${metrics.fillerTotal === 1 ? "filler" : "fillers"}`,
  );
  return parts.join(" · ");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampCount(value: unknown, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.min(max, Math.floor(value));
}

function clampSeconds(value: unknown, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.min(max, Math.round(value * 10) / 10);
}

/**
 * Sanitize an untrusted voice metrics object: keep only known fields, strip
 * unknown properties (e.g. accidental transcript/PII), clamp out-of-range
 * values and drop invalid filler keys. Returns null when required fields are
 * missing or invalid.
 */
export function sanitizeVoiceMetrics(value: unknown): VoiceMetrics | null {
  if (!isRecord(value)) return null;
  const wordCount = clampCount(value.wordCount, MAX_VOICE_WORD_COUNT);
  const speakingSeconds = clampSeconds(value.speakingSeconds, MAX_VOICE_SPEAKING_SECONDS);
  const wordsPerMinute = clampCount(value.wordsPerMinute, MAX_VOICE_WPM);
  const fillerTotal = clampCount(value.fillerTotal, MAX_VOICE_FILLER_COUNT);
  if (
    wordCount === null ||
    speakingSeconds === null ||
    wordsPerMinute === null ||
    fillerTotal === null
  ) {
    return null;
  }
  if (!isRecord(value.fillerCounts)) return null;
  const knownIds = new Set<string>(FILLER_IDS);
  const fillerCounts: FillerCounts = {};
  for (const [key, rawCount] of Object.entries(value.fillerCounts)) {
    if (!knownIds.has(key)) continue;
    const count = clampCount(rawCount, MAX_VOICE_FILLER_COUNT);
    if (count === null || count === 0) continue;
    fillerCounts[key as FillerId] = count;
  }
  const metrics: VoiceMetrics = {
    wordCount,
    speakingSeconds,
    wordsPerMinute,
    fillerCounts,
    fillerTotal,
  };
  if (value.longestSentenceWords !== undefined && value.longestSentenceWords !== null) {
    const longest = clampCount(value.longestSentenceWords, MAX_VOICE_SENTENCE_WORDS);
    if (longest !== null) metrics.longestSentenceWords = longest;
  }
  if (value.pauseCount !== undefined && value.pauseCount !== null) {
    const pauses = clampCount(value.pauseCount, MAX_VOICE_PAUSE_COUNT);
    if (pauses !== null) metrics.pauseCount = pauses;
  }
  return metrics;
}

/* -------------------------------------------------------------------------- */
/*  Optional BYO-key AI feedback settings                                     */
/* -------------------------------------------------------------------------- */

export const VOICE_AI_SETTINGS_KEY = "cscosmos:interview-voice:ai:v1";
export const VOICE_AI_SETTINGS_EVENT = "cscosmos:interview-voice-ai-updated";
export const VOICE_AI_TIMEOUT_MS = 45_000;
export const MAX_AI_FEEDBACK_LENGTH = 2_000;
export const MAX_VOICE_FEEDBACK_ANSWER_CHARS = 8_000;

export interface VoiceAiSettings {
  baseUrl: string;
  model: string;
  apiKey: string;
}

export const DEFAULT_VOICE_AI_SETTINGS: VoiceAiSettings = {
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  apiKey: "",
};

export type VoiceAiSettingsResult =
  | { ok: true; settings: VoiceAiSettings }
  | { ok: false; error: string };

export type VoiceAiBaseUrlResult =
  | { ok: true; baseUrl: string }
  | { ok: false; error: string };

const LOCAL_HTTP_HOSTS = new Set(["localhost", "127.0.0.1"]);

/**
 * Validate and normalize a provider base URL. HTTPS is required except for
 * local-friendly http://localhost and http://127.0.0.1 endpoints. Embedded
 * credentials are rejected and trailing slashes are removed.
 */
export function normalizeVoiceAiBaseUrl(raw: unknown): VoiceAiBaseUrlResult {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text) {
    return { ok: false, error: "Enter your provider's base URL." };
  }
  let parsed: URL;
  try {
    parsed = new URL(text);
  } catch {
    return {
      ok: false,
      error: "Enter a valid base URL (for example https://api.openai.com/v1).",
    };
  }
  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "Remove credentials from the base URL; enter your API key separately.",
    };
  }
  if (parsed.protocol === "http:") {
    if (!LOCAL_HTTP_HOSTS.has(parsed.hostname.toLowerCase())) {
      return {
        ok: false,
        error:
          "Base URL must use https:// (http:// is only allowed for localhost or 127.0.0.1).",
      };
    }
  } else if (parsed.protocol !== "https:") {
    return {
      ok: false,
      error:
        "Base URL must use https:// (http:// is only allowed for localhost or 127.0.0.1).",
    };
  }
  if (parsed.search || parsed.hash) {
    return {
      ok: false,
      error: "Remove query strings and fragments from the base URL.",
    };
  }
  if (!parsed.hostname) {
    return {
      ok: false,
      error: "Enter a valid base URL (for example https://api.openai.com/v1).",
    };
  }
  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  return {
    ok: true,
    baseUrl: `${parsed.protocol}//${parsed.host}${cleanPath}`,
  };
}

/** Resolve the chat completions endpoint, appending `/chat/completions` once. */
export function resolveVoiceAiEndpoint(baseUrl: string): string {
  const normalized = normalizeVoiceAiBaseUrl(baseUrl);
  if (!normalized.ok) throw new Error(normalized.error);
  const base = normalized.baseUrl;
  if (base.endsWith("/chat/completions")) return base;
  return `${base}/chat/completions`;
}

export function normalizeVoiceAiSettings(input: unknown): VoiceAiSettingsResult {
  if (!isRecord(input)) {
    return { ok: false, error: "Enter your provider settings." };
  }
  const base = normalizeVoiceAiBaseUrl(input.baseUrl);
  if (!base.ok) return base;

  const model = typeof input.model === "string" ? input.model.trim() : "";
  if (!model) {
    return { ok: false, error: "Enter a model name." };
  }
  if (model.length > 160 || /[\r\n\t]/.test(model) || /\s/.test(model)) {
    return {
      ok: false,
      error: "Enter a valid model name (single line, no spaces, under 160 characters).",
    };
  }

  const apiKey = typeof input.apiKey === "string" ? input.apiKey.trim() : "";
  if (!apiKey) {
    return { ok: false, error: "Add your API key." };
  }
  if (apiKey.length > 512 || /[\r\n\t]/.test(apiKey) || /\s/.test(apiKey)) {
    return { ok: false, error: "API key should be a single line without spaces." };
  }

  return { ok: true, settings: { baseUrl: base.baseUrl, model, apiKey } };
}

export function parseVoiceAiSettings(raw: string | null | undefined): VoiceAiSettings | null {
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const normalized = normalizeVoiceAiSettings(parsed);
  return normalized.ok ? normalized.settings : null;
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function dispatchWindowEvent(name: string): void {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
  try {
    const event = typeof Event === "function" ? new Event(name) : ({ type: name } as Event);
    window.dispatchEvent(event);
  } catch {
    // Event dispatch is best-effort (some embedded environments block it).
  }
}

/** Load validated AI settings from this tab's sessionStorage only. */
export function loadVoiceAiSettings(): VoiceAiSettings | null {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    return parseVoiceAiSettings(storage.getItem(VOICE_AI_SETTINGS_KEY));
  } catch {
    return null;
  }
}

/**
 * Persist validated AI settings in sessionStorage (never localStorage) and
 * notify listeners. Returns false when validation fails or storage is blocked.
 */
export function saveVoiceAiSettings(input: VoiceAiSettings): boolean {
  const normalized = normalizeVoiceAiSettings(input);
  if (!normalized.ok) return false;
  const storage = getSessionStorage();
  if (!storage) return false;
  try {
    storage.setItem(VOICE_AI_SETTINGS_KEY, JSON.stringify(normalized.settings));
    dispatchWindowEvent(VOICE_AI_SETTINGS_EVENT);
    return true;
  } catch {
    return false;
  }
}

export function clearVoiceAiSettings(): void {
  const storage = getSessionStorage();
  if (storage) {
    try {
      storage.removeItem(VOICE_AI_SETTINGS_KEY);
    } catch {
      // Storage may be unavailable; event listeners still get notified.
    }
  }
  dispatchWindowEvent(VOICE_AI_SETTINGS_EVENT);
}

export function subscribeVoiceAiSettings(callback: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.addEventListener !== "function" ||
    typeof window.removeEventListener !== "function"
  ) {
    return () => {};
  }
  const onStorage = (event: Event) => {
    const key = (event as StorageEvent).key;
    if (key === null || key === undefined || key === VOICE_AI_SETTINGS_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(VOICE_AI_SETTINGS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(VOICE_AI_SETTINGS_EVENT, callback);
  };
}

/* -------------------------------------------------------------------------- */
/*  AI feedback prompt, response parsing & request wrapper                    */
/* -------------------------------------------------------------------------- */

export interface VoiceFeedbackRubricCriterion {
  label: string;
  description?: string;
  weight?: number;
  anchors?: Partial<Record<1 | 2 | 3 | 4 | 5, string>>;
}

export interface VoiceFeedbackRubric {
  label?: string;
  criteria: readonly VoiceFeedbackRubricCriterion[];
}

export interface VoiceFeedbackPromptInput {
  trackName: string;
  roundLabel: string;
  questionTitle: string;
  questionPrompt: string;
  rubric: VoiceFeedbackRubric;
  answer: string;
  metrics?: VoiceMetrics | null;
}

export interface VoiceFeedbackApiMessage {
  role: "system" | "user";
  content: string;
}

export interface VoiceFeedbackPrompt {
  system: string;
  user: string;
  messages: VoiceFeedbackApiMessage[];
}

const VOICE_FEEDBACK_SYSTEM_PROMPT = [
  "You are a supportive mock-interview coach for computer science students.",
  "Give concise, concrete, plain-text feedback on one interview answer.",
  "Use three short labeled sections: Strength, Growth area, Next step.",
  "Base your feedback only on the question, rubric, answer transcript, and voice delivery metrics provided.",
  "Do not invent rubric violations or claim the candidate omitted something that is present; if evidence is thin, say what is missing instead of guessing.",
  "Mention delivery only when voice metrics are provided, and never treat a metric as a pass/fail verdict.",
  "Keep the whole response under 180 words.",
  "Use plain text only: no HTML, no markdown tables or code fences, and no headings with # characters.",
].join(" ");

function clipCodePoints(text: string, max: number): string {
  if (text.length <= max) return text;
  let count = 0;
  let index = 0;
  for (const char of text) {
    if (count >= max) break;
    count += 1;
    index += char.length;
  }
  return text.slice(0, index);
}

function cleanPlainText(text: unknown): string {
  if (typeof text !== "string") return "";
  const normalized = text.replace(/\r\n?/g, "\n");
  let result = "";
  for (const char of normalized) {
    const code = char.codePointAt(0) ?? 0;
    if (code === 0x09 || code === 0x0a || (code >= 0x20 && code !== 0x7f)) {
      result += char;
    }
  }
  return result;
}

function formatPromptMetrics(metrics: VoiceMetrics | null | undefined): string[] {
  if (!metrics) return [];
  const lines: string[] = [];
  lines.push(`- Words: ${metrics.wordCount}`);
  lines.push(`- Speaking time: ${metrics.speakingSeconds} seconds`);
  lines.push(
    metrics.wordsPerMinute > 0
      ? `- Pace: ${metrics.wordsPerMinute} words per minute (${getPacingFeedback(metrics.wordsPerMinute).label})`
      : "- Pace: not enough speech to estimate words per minute",
  );
  lines.push(`- Filler words: ${metrics.fillerTotal} total`);
  const topFillers = getTopFillers(metrics.fillerCounts, 5);
  if (topFillers.length > 0) {
    lines.push(
      `- Filler breakdown: ${topFillers.map((filler) => `${filler.label} x${filler.count}`).join(", ")}`,
    );
  }
  if (metrics.longestSentenceWords !== undefined) {
    lines.push(`- Longest sentence: ${metrics.longestSentenceWords} words`);
  }
  if (metrics.pauseCount !== undefined) {
    lines.push(`- Pauses between recorded segments: ${metrics.pauseCount}`);
  }
  return lines;
}

/**
 * Build the system + user messages for BYO-key AI feedback. Includes the
 * question, track/round, rubric criteria with anchors, candidate transcript
 * and voice metrics when available.
 */
export function buildVoiceFeedbackPrompt(input: VoiceFeedbackPromptInput): VoiceFeedbackPrompt {
  const trackName = String(input.trackName ?? "").trim() || "Mock interview";
  const roundLabel = String(input.roundLabel ?? "").trim() || "Interview";
  const questionTitle = String(input.questionTitle ?? "").trim() || "Untitled question";
  const questionPrompt = String(input.questionPrompt ?? "").trim() || "(No prompt provided.)";
  const rubricLabel = input.rubric?.label?.trim() || "Interview rubric";
  const criteria = Array.isArray(input.rubric?.criteria) ? input.rubric.criteria : [];

  const rubricLines: string[] = [];
  if (criteria.length === 0) {
    rubricLines.push("- No explicit rubric criteria were provided.");
  } else {
    for (const criterion of criteria) {
      const weight =
        typeof criterion.weight === "number" && Number.isFinite(criterion.weight)
          ? ` (${Math.round(criterion.weight * 100)}% weight)`
          : "";
      const description = criterion.description?.trim()
        ? ` — ${criterion.description.trim()}`
        : "";
      rubricLines.push(`- ${criterion.label?.trim() || "Criterion"}${weight}${description}`);
      const anchors = criterion.anchors;
      if (anchors) {
        const anchorParts: string[] = [];
        for (const score of [1, 2, 3, 4, 5] as const) {
          const anchor = anchors[score];
          if (typeof anchor === "string" && anchor.trim()) {
            anchorParts.push(`${score} = ${anchor.trim()}`);
          }
        }
        if (anchorParts.length > 0) {
          rubricLines.push(`  Anchors: ${anchorParts.join(" | ")}`);
        }
      }
    }
  }

  const rawAnswer = cleanPlainText(input.answer).trim();
  const answer =
    rawAnswer.length > 0
      ? clipCodePoints(rawAnswer, MAX_VOICE_FEEDBACK_ANSWER_CHARS)
      : "(No answer was recorded.)";
  const metricLines = formatPromptMetrics(input.metrics);
  const metricsBlock =
    metricLines.length > 0
      ? metricLines.join("\n")
      : "- Not recorded (typed answer only).";

  const user = [
    `Track: ${trackName}`,
    `Round: ${roundLabel}`,
    `Question: ${questionTitle}`,
    `Prompt: ${questionPrompt}`,
    "",
    `Rubric: ${rubricLabel}`,
    ...rubricLines,
    "",
    "Candidate answer transcript:",
    '"""',
    answer,
    '"""',
    "",
    "Voice delivery metrics:",
    metricsBlock,
    "",
    "Write plain-text feedback with exactly these three sections: Strength, Growth area, Next step. Keep it concise and do not invent rubric violations.",
  ].join("\n");

  return {
    system: VOICE_FEEDBACK_SYSTEM_PROMPT,
    user,
    messages: [
      { role: "system", content: VOICE_FEEDBACK_SYSTEM_PROMPT },
      { role: "user", content: user },
    ],
  };
}

/** Extract plain assistant text from an OpenAI-compatible chat completions payload. */
export function extractVoiceFeedback(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  const choices = payload.choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first = choices[0] as
    | { message?: { content?: unknown }; text?: unknown }
    | undefined;
  const content = first?.message?.content ?? first?.text;
  let text = "";
  if (typeof content === "string") {
    text = content;
  } else if (Array.isArray(content)) {
    text = content
      .map((part) => {
        if (typeof part === "string") return part;
        if (isRecord(part) && typeof part.text === "string") return part.text;
        return "";
      })
      .join("");
  }
  const sanitized = sanitizeAiFeedbackText(text);
  return sanitized.text.length > 0 ? sanitized.text : null;
}

export function sanitizeAiFeedbackText(raw: unknown): { text: string; truncated: boolean } {
  const cleaned = cleanPlainText(raw).trim();
  if (!cleaned) return { text: "", truncated: false };
  if (cleaned.length <= MAX_AI_FEEDBACK_LENGTH) return { text: cleaned, truncated: false };
  const clipped = clipCodePoints(cleaned, MAX_AI_FEEDBACK_LENGTH).trimEnd();
  return { text: clipped, truncated: true };
}

export function describeVoiceAiHttpError(status: number): string {
  if (status === 401 || status === 403) {
    return `Authentication failed (${status}). Check your API key and provider settings.`;
  }
  if (status === 404) {
    return "Endpoint or model not found (404). Check the base URL and model name.";
  }
  if (status === 429) {
    return "Rate limit or quota exceeded (429). Wait a moment or check your provider plan and billing.";
  }
  if (status === 400 || status === 422) {
    return `The provider rejected the request (${status}). Check the model name and answer length.`;
  }
  if (status >= 500) {
    return `The provider is having trouble (${status}). Try again in a moment.`;
  }
  return `The provider returned an error (${status}). Check your provider settings and try again.`;
}

const FRIENDLY_VOICE_AI_ERROR =
  /^(Authentication failed|Endpoint or model not found|Rate limit or quota exceeded|The provider |The request was cancelled|Could not reach|You appear to be offline|Enter |Base URL|Remove |Add |Model |API key)/;

export function describeVoiceAiError(
  error: unknown,
  options?: { timedOut?: boolean },
): string {
  const timedOut = options?.timedOut === true;
  if (error instanceof Error) {
    if (timedOut || error.name === "TimeoutError") {
      return "The provider took too long to respond. Try again.";
    }
    if (error.name === "AbortError") {
      return "The request was cancelled.";
    }
    if (FRIENDLY_VOICE_AI_ERROR.test(error.message)) {
      return error.message;
    }
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "You appear to be offline. Check your connection and try again.";
  }
  return "Could not reach the provider. Check the base URL, network connection, and CORS settings.";
}

export const MAX_VOICE_AI_TOKENS = 500;
export const VOICE_AI_TEMPERATURE = 0.3;

export interface FetchVoiceFeedbackOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/**
 * Request optional AI feedback from the candidate's own OpenAI-compatible
 * provider. The API key is sent only in the Authorization header to the
 * validated base URL; errors never include the key or raw response bodies.
 */
export async function fetchVoiceFeedback(
  settingsInput: VoiceAiSettings,
  promptInput: VoiceFeedbackPromptInput,
  options: FetchVoiceFeedbackOptions = {},
): Promise<string> {
  const normalized = normalizeVoiceAiSettings(settingsInput);
  if (!normalized.ok) throw new Error(normalized.error);
  const settings = normalized.settings;
  const endpoint = resolveVoiceAiEndpoint(settings.baseUrl);
  const prompt = buildVoiceFeedbackPrompt(promptInput);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new Error("Could not reach the provider. Check your base URL and network connection.");
  }

  const timeoutMs =
    typeof options.timeoutMs === "number" && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : VOICE_AI_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const onExternalAbort = () => {
    try {
      controller.abort();
    } catch {
      // Ignore abort failures.
    }
  };

  if (options.signal) {
    if (options.signal.aborted) {
      throw new Error("The request was cancelled.");
    }
    options.signal.addEventListener("abort", onExternalAbort, { once: true });
  }

  timer = setTimeout(() => {
    timedOut = true;
    try {
      controller.abort();
    } catch {
      // Ignore abort failures.
    }
  }, timeoutMs);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${settings.apiKey}`,
  };
  const body = {
    model: settings.model,
    messages: prompt.messages,
    temperature: VOICE_AI_TEMPERATURE,
    max_tokens: MAX_VOICE_AI_TOKENS,
  };

  try {
    let response: Response;
    try {
      response = (await fetchImpl(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      })) as Response;
    } catch (error) {
      throw new Error(describeVoiceAiError(error, { timedOut }));
    }

    if (!response.ok) {
      throw new Error(describeVoiceAiHttpError(response.status));
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (timedOut || (error instanceof Error && error.name === "AbortError")) {
        throw new Error(describeVoiceAiError(error, { timedOut }));
      }
      throw new Error(
        "The provider returned an unexpected response. Check the base URL and model name.",
      );
    }

    const feedback = extractVoiceFeedback(payload);
    if (!feedback) {
      throw new Error("The provider returned an empty response. Try again or try another model.");
    }
    return feedback;
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener("abort", onExternalAbort);
    }
  }
}
