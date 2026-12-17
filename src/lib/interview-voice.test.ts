import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_VOICE_AI_SETTINGS,
  DEFAULT_VOICE_LANGUAGE,
  FILLER_IDS,
  MAX_AI_FEEDBACK_LENGTH,
  MAX_VOICE_FILLER_COUNT,
  VOICE_AI_SETTINGS_EVENT,
  VOICE_AI_SETTINGS_KEY,
  VOICE_LANGUAGES,
  aggregateVoiceMetrics,
  appendTranscript,
  appendTranscriptDetailed,
  applyTranscriptEvent,
  buildVoiceFeedbackPrompt,
  clearVoiceAiSettings,
  computeVoiceMetrics,
  createSpeechRecognition,
  createTranscriptState,
  describeVoiceAiError,
  describeVoiceAiHttpError,
  extractVoiceFeedback,
  fetchVoiceFeedback,
  formatVoiceDuration,
  formatVoiceMetricsSummary,
  getFinalTranscript,
  getInterimTranscript,
  getPacingFeedback,
  getPreviewTranscript,
  getSpeechRecognitionConstructor,
  getTopFillers,
  isSpeechRecognitionSupported,
  loadVoiceAiSettings,
  mapSpeechError,
  normalizeVoiceAiBaseUrl,
  normalizeVoiceAiSettings,
  normalizeVoiceLanguage,
  parseVoiceAiSettings,
  recomputeVoiceMetrics,
  reduceVoiceState,
  resolveVoiceAiEndpoint,
  sanitizeAiFeedbackText,
  sanitizeVoiceMetrics,
  saveVoiceAiSettings,
  subscribeVoiceAiSettings,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
  type SpeechRecognitionResultLike,
} from "./interview-voice";

/* -------------------------------------------------------------------------- */
/*  Test helpers                                                              */
/* -------------------------------------------------------------------------- */

function speechResult(
  transcript: string,
  isFinal: boolean,
): SpeechRecognitionResultLike {
  const result = [{ transcript, confidence: 0.9 }] as unknown as SpeechRecognitionResultLike & {
    isFinal: boolean;
  };
  result.isFinal = isFinal;
  return result;
}

function event(
  results: SpeechRecognitionResultLike[],
  resultIndex = 0,
): SpeechRecognitionEventLike {
  return { resultIndex, results };
}

function makeFakeRecognitionClass() {
  const instances: FakeRecognition[] = [];
  class FakeRecognition implements SpeechRecognitionLike {
    continuous = false;
    interimResults = false;
    lang = "";
    maxAlternatives = 0;
    started = false;
    stopped = false;
    aborted = false;
    onresult: SpeechRecognitionLike["onresult"] = null;
    onerror: SpeechRecognitionLike["onerror"] = null;
    onend: SpeechRecognitionLike["onend"] = null;
    onstart: SpeechRecognitionLike["onstart"] = null;
    constructor() {
      instances.push(this);
    }
    start() {
      this.started = true;
    }
    stop() {
      this.stopped = true;
    }
    abort() {
      this.aborted = true;
    }
  }
  return { FakeRecognition, instances };
}

function makeMemoryStorage() {
  const store = new Map<string, string>();
  return {
    store,
    getItem: vi.fn((key: string) => (store.has(key) ? (store.get(key) as string) : null)),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, String(value));
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

function stubBrowserWindow() {
  const sessionStorage = makeMemoryStorage();
  const localStorage = makeMemoryStorage();
  const target = new EventTarget();
  const fakeWindow = Object.assign(target, { sessionStorage, localStorage });
  vi.stubGlobal("window", fakeWindow);
  return { fakeWindow, sessionStorage, localStorage };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*  Speech recognition helpers                                                */
/* -------------------------------------------------------------------------- */

describe("speech recognition helpers", () => {
  it("detects standard, webkit-prefixed and unsupported scopes", () => {
    const { FakeRecognition } = makeFakeRecognitionClass();
    expect(getSpeechRecognitionConstructor({ SpeechRecognition: FakeRecognition })).toBe(
      FakeRecognition,
    );
    expect(getSpeechRecognitionConstructor({ webkitSpeechRecognition: FakeRecognition })).toBe(
      FakeRecognition,
    );
    expect(getSpeechRecognitionConstructor({})).toBeNull();
    expect(getSpeechRecognitionConstructor(null)).toBeNull();
    expect(isSpeechRecognitionSupported({ SpeechRecognition: FakeRecognition })).toBe(true);
    expect(isSpeechRecognitionSupported({})).toBe(false);
  });

  it("creates a continuous interim-recognition instance with a normalized language", () => {
    const { FakeRecognition, instances } = makeFakeRecognitionClass();
    const scope = { webkitSpeechRecognition: FakeRecognition };
    const recognition = createSpeechRecognition("en-IN", scope);
    expect(recognition).not.toBeNull();
    expect(instances).toHaveLength(1);
    expect(instances[0].continuous).toBe(true);
    expect(instances[0].interimResults).toBe(true);
    expect(instances[0].lang).toBe("en-IN");
    expect(instances[0].maxAlternatives).toBe(1);

    const fallback = createSpeechRecognition("xx-YY", scope);
    expect(fallback).not.toBeNull();
    expect(instances[1].lang).toBe(DEFAULT_VOICE_LANGUAGE);
    expect(createSpeechRecognition("en-US", {})).toBeNull();
  });

  it("exposes en-US and en-IN language options and normalizes unknown values", () => {
    const ids = VOICE_LANGUAGES.map((option) => option.id);
    expect(ids).toContain("en-US");
    expect(ids).toContain("en-IN");
    expect(VOICE_LANGUAGES.every((option) => option.label.length > 0)).toBe(true);
    expect(normalizeVoiceLanguage("en-IN")).toBe("en-IN");
    expect(normalizeVoiceLanguage("fr-FR")).toBe("en-US");
    expect(normalizeVoiceLanguage(undefined)).toBe("en-US");
  });

  it("returns null when the recognition constructor throws", () => {
    class Broken {
      constructor() {
        throw new Error("not supported");
      }
    }
    expect(createSpeechRecognition("en-US", { SpeechRecognition: Broken as never })).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*  Transcript accumulation                                                   */
/* -------------------------------------------------------------------------- */

describe("transcript accumulation", () => {
  it("merges final and interim results across multiple result indices", () => {
    let state = createTranscriptState();
    state = applyTranscriptEvent(
      state,
      event([speechResult("Hello", true), speechResult("wor", false)]),
    );
    expect(getFinalTranscript(state)).toBe("Hello");
    expect(getInterimTranscript(state)).toBe("wor");
    expect(getPreviewTranscript(state)).toBe("Hello wor");

    // Interim at index 1 updates in place without duplicating.
    state = applyTranscriptEvent(
      state,
      event([speechResult("Hello", true), speechResult("world", false)]),
    );
    expect(getFinalTranscript(state)).toBe("Hello");
    expect(getInterimTranscript(state)).toBe("world");
    expect(getPreviewTranscript(state)).toBe("Hello world");
  });

  it("replaces interim with final at the same index and does not duplicate final text", () => {
    let state = createTranscriptState();
    state = applyTranscriptEvent(state, event([speechResult("one two", false)]));
    state = applyTranscriptEvent(state, event([speechResult("one two", true)]));
    state = applyTranscriptEvent(
      state,
      event([speechResult("one two", true), speechResult("three", true)]),
    );
    // Re-delivering the same results is idempotent.
    const previous = state;
    state = applyTranscriptEvent(
      state,
      event([speechResult("one two", true), speechResult("three", true)]),
    );
    expect(state).toBe(previous);
    expect(getFinalTranscript(state)).toBe("one two three");
    expect(getInterimTranscript(state)).toBe("");
  });

  it("handles partial result lists that start at a non-zero resultIndex", () => {
    let state = createTranscriptState();
    state = applyTranscriptEvent(
      state,
      event([speechResult("first", true), speechResult("second", true)]),
    );
    // Some implementations deliver only the changed result at resultIndex.
    state = applyTranscriptEvent(state, event([speechResult("third", false)], 2));
    expect(getFinalTranscript(state)).toBe("first second");
    expect(getInterimTranscript(state)).toBe("third");
    state = applyTranscriptEvent(state, event([speechResult("third", true)], 2));
    expect(getFinalTranscript(state)).toBe("first second third");
    expect(getInterimTranscript(state)).toBe("");
  });

  it("handles full result lists with a non-zero resultIndex without reordering", () => {
    let state = createTranscriptState();
    state = applyTranscriptEvent(
      state,
      event([speechResult("alpha", false), speechResult("beta", false)]),
    );
    state = applyTranscriptEvent(
      state,
      event([speechResult("alpha", true), speechResult("beta", false)], 1),
    );
    expect(getFinalTranscript(state)).toBe("alpha");
    expect(getInterimTranscript(state)).toBe("beta");
  });

  it("preserves unicode transcripts and collapses stray whitespace", () => {
    let state = createTranscriptState();
    state = applyTranscriptEvent(
      state,
      event([
        speechResult("  नमस्ते   दुनिया  ", true),
        speechResult("  café 🚀  ", false),
      ]),
    );
    expect(getFinalTranscript(state)).toBe("नमस्ते दुनिया");
    expect(getInterimTranscript(state)).toBe("café 🚀");
    expect(getPreviewTranscript(state)).toBe("नमस्ते दुनिया café 🚀");
  });

  it("ignores stale interim results after a segment is finalized", () => {
    let state = createTranscriptState();
    state = applyTranscriptEvent(state, event([speechResult("final words", true)]));
    state = applyTranscriptEvent(state, event([speechResult("late interim", false)]));
    expect(getFinalTranscript(state)).toBe("final words");
    expect(getInterimTranscript(state)).toBe("");
  });

  it("ignores null or empty events safely", () => {
    const state = createTranscriptState();
    expect(applyTranscriptEvent(state, null)).toBe(state);
    expect(applyTranscriptEvent(state, { results: [] })).toBe(state);
  });
});

/* -------------------------------------------------------------------------- */
/*  appendTranscript                                                         */
/* -------------------------------------------------------------------------- */

describe("appendTranscript", () => {
  it("adds a space after plain text, a paragraph break after sentences, and respects whitespace", () => {
    expect(appendTranscript("", "  hello world  ")).toBe("hello world");
    expect(appendTranscript("My plan", "First I check inputs")).toBe(
      "My plan First I check inputs",
    );
    expect(appendTranscript("My plan.", "First I check inputs")).toBe(
      "My plan.\n\nFirst I check inputs",
    );
    expect(appendTranscript("Steps:", "First I check inputs")).toBe(
      "Steps: First I check inputs",
    );
    expect(appendTranscript("Notes\n", "First I check inputs")).toBe(
      "Notes\nFirst I check inputs",
    );
    expect(appendTranscript("Notes ", "First I check inputs")).toBe(
      "Notes First I check inputs",
    );
  });

  it("never clobbers existing notes and is a no-op for empty voice text", () => {
    const existing = "Existing manual notes — café 🚀";
    expect(appendTranscript(existing, "   ")).toBe(existing);
    expect(appendTranscript(existing, "and spoken words")).toBe(
      `${existing} and spoken words`,
    );
    expect(appendTranscript(existing, "and spoken words").startsWith(existing)).toBe(true);
  });

  it("reports insertion details for callers that need cursor positions", () => {
    const result = appendTranscriptDetailed("Line one.", "Line two");
    expect(result.text).toBe("Line one.\n\nLine two");
    expect(result.insertedText).toBe("Line two");
    expect(result.insertedAt).toBe("Line one.\n\n".length);
    expect(result.text.slice(result.insertedAt)).toBe("Line two");

    const empty = appendTranscriptDetailed("Keep me", "  ");
    expect(empty).toEqual({ text: "Keep me", insertedAt: 7, insertedText: "" });
  });

  it("normalizes CRLF in dictated text while preserving newlines", () => {
    expect(appendTranscript("", "Line one\r\nLine two")).toBe("Line one\nLine two");
  });
});

/* -------------------------------------------------------------------------- */
/*  Voice state reducer & errors                                              */
/* -------------------------------------------------------------------------- */

describe("voice state reducer and errors", () => {
  it("transitions idle → listening → stopping → idle and dismisses errors", () => {
    let state = reduceVoiceState({ status: "idle" }, { type: "start" });
    expect(state.status).toBe("listening");
    state = reduceVoiceState(state, { type: "stop" });
    expect(state.status).toBe("stopping");
    state = reduceVoiceState(state, { type: "stopped" });
    expect(state.status).toBe("idle");

    const errored = reduceVoiceState(state, { type: "error", code: "no-speech" });
    expect(errored.status).toBe("error");
    expect(errored.errorCode).toBe("no-speech");
    expect(errored.message).toMatch(/No speech/i);
    expect(reduceVoiceState(errored, { type: "dismiss" }).status).toBe("idle");
  });

  it("tracks unsupported browsers and refuses to start", () => {
    let state = reduceVoiceState({ status: "idle" }, { type: "sync-support", supported: false });
    expect(state.status).toBe("unsupported");
    expect(reduceVoiceState(state, { type: "start" }).status).toBe("unsupported");
    state = reduceVoiceState(state, { type: "sync-support", supported: true });
    expect(state.status).toBe("idle");
    expect(reduceVoiceState(state, { type: "stop" }).status).toBe("idle");
  });

  it("maps every speech-recognition error code to a friendly actionable message", () => {
    for (const code of [
      "not-allowed",
      "service-not-allowed",
      "no-speech",
      "audio-capture",
      "network",
      "aborted",
    ] as const) {
      const info = mapSpeechError(code);
      expect(info.code).toBe(code);
      expect(info.message.length).toBeGreaterThan(12);
      expect(info.recoverable).toBe(true);
    }
    expect(mapSpeechError("not-allowed").message).toMatch(/permission/i);
    expect(mapSpeechError("not-allowed").message).toMatch(/keep typing/i);
    expect(mapSpeechError("service-not-allowed").message).toMatch(/speech recognition service/i);
    expect(mapSpeechError("audio-capture").message).toMatch(/microphone/i);
    expect(mapSpeechError("network").message).toMatch(/network/i);
    expect(mapSpeechError("something-weird").code).toBe("unknown");
    expect(mapSpeechError(undefined).code).toBe("unknown");
    expect(mapSpeechError("NOT-ALLOWED").code).toBe("not-allowed");
  });
});

/* -------------------------------------------------------------------------- */
/*  Voice metrics                                                             */
/* -------------------------------------------------------------------------- */

describe("computeVoiceMetrics", () => {
  it("computes words, speaking time, WPM, fillers and longest sentence", () => {
    const metrics = computeVoiceMetrics({
      transcript: "Hello team today we build a queue. It is fast!",
      recordingSeconds: 6,
    });
    expect(metrics.wordCount).toBe(10);
    expect(metrics.speakingSeconds).toBe(6);
    expect(metrics.wordsPerMinute).toBe(100);
    expect(metrics.fillerCounts).toEqual({});
    expect(metrics.fillerTotal).toBe(0);
    expect(metrics.longestSentenceWords).toBe(7);
    expect("pauseCount" in metrics).toBe(false);
  });

  it("guards WPM for empty and very short recordings", () => {
    expect(computeVoiceMetrics({ transcript: "", recordingSeconds: 12 }).wordsPerMinute).toBe(0);
    expect(
      computeVoiceMetrics({ transcript: "two words", recordingSeconds: 2 }).wordsPerMinute,
    ).toBe(0);
    expect(
      computeVoiceMetrics({ transcript: "three words", recordingSeconds: 0 }).speakingSeconds,
    ).toBe(0);
    expect(
      computeVoiceMetrics({ transcript: "bad", recordingSeconds: Number.NaN }).speakingSeconds,
    ).toBe(0);
  });

  it("counts common filler phrases case-insensitively with word boundaries", () => {
    const metrics = computeVoiceMetrics({
      transcript:
        "Um, I actually like it, you know. Basically we sort of kind of erm, uh — likely an umbrella. Actually!",
      recordingSeconds: 20,
    });
    expect(metrics.fillerCounts).toEqual({
      um: 1,
      uh: 1,
      erm: 1,
      like: 1,
      "you know": 1,
      basically: 1,
      actually: 2,
      "sort of": 1,
      "kind of": 1,
    });
    expect(metrics.fillerTotal).toBe(10);
  });

  it("computes longest sentence across punctuation and unicode", () => {
    const metrics = computeVoiceMetrics({
      transcript: "One two three. Four five six seven! Eight? नमस्ते दुनिया।",
      recordingSeconds: 12,
    });
    expect(metrics.longestSentenceWords).toBe(4);
    const hindi = computeVoiceMetrics({
      transcript: "एक दो तीन। चार पाँच।",
      recordingSeconds: 6,
    });
    expect(hindi.longestSentenceWords).toBe(3);
  });

  it("counts pauses only when segment timings are provided", () => {
    const base = computeVoiceMetrics({
      transcript: "First segment then second segment.",
      recordingSeconds: 12,
    });
    expect(base.pauseCount).toBeUndefined();

    const withPauses = computeVoiceMetrics({
      transcript: "First segment then second segment.",
      recordingSeconds: 12,
      segments: [
        { startSeconds: 0, endSeconds: 5 },
        { startSeconds: 6.5, endSeconds: 10 },
        { startSeconds: 10.5, endSeconds: 12 },
      ],
    });
    expect(withPauses.pauseCount).toBe(1);
    expect(withPauses.speakingSeconds).toBe(12);
  });

  it("sorts segments defensively and ignores invalid segments", () => {
    const metrics = computeVoiceMetrics({
      transcript: "words here",
      recordingSeconds: 10,
      segments: [
        { startSeconds: 6, endSeconds: 9 },
        { startSeconds: 0, endSeconds: 2 },
        { startSeconds: Number.NaN, endSeconds: 3 },
      ],
    });
    expect(metrics.pauseCount).toBe(1);
  });

  it("recomputes text-derived metrics while preserving speaking time and pauses", () => {
    const original = computeVoiceMetrics({
      transcript: "um one two",
      recordingSeconds: 12,
      segments: [
        { startSeconds: 0, endSeconds: 4 },
        { startSeconds: 6, endSeconds: 12 },
      ],
    });
    const updated = recomputeVoiceMetrics(
      original,
      "one two three four five six seven",
    );
    expect(updated.speakingSeconds).toBe(12);
    expect(updated.pauseCount).toBe(1);
    expect(updated.wordCount).toBe(7);
    expect(updated.fillerTotal).toBe(0);
    expect(updated.wordsPerMinute).toBe(35);
  });
});

describe("voice metrics helpers and sanitization", () => {
  it("returns gentle pacing feedback for slow, steady, brisk and unknown paces", () => {
    expect(getPacingFeedback(90).tone).toBe("slow");
    expect(getPacingFeedback(110).tone).toBe("steady");
    expect(getPacingFeedback(170).tone).toBe("steady");
    expect(getPacingFeedback(171).tone).toBe("brisk");
    expect(getPacingFeedback(0).tone).toBe("unknown");
    expect(getPacingFeedback(Number.NaN).tone).toBe("unknown");
    expect(getPacingFeedback(90).message).toMatch(/90 wpm/);
    expect(getPacingFeedback(140).message).toMatch(/conversational/i);
    expect(getPacingFeedback(200).message).toMatch(/200 wpm/);
  });

  it("formats durations, summaries and top filler lists", () => {
    expect(formatVoiceDuration(0)).toBe("00:00");
    expect(formatVoiceDuration(65.9)).toBe("01:05");
    expect(formatVoiceDuration(Number.NaN)).toBe("00:00");
    const metrics = computeVoiceMetrics({
      transcript: "um hello hello world",
      recordingSeconds: 12,
    });
    expect(formatVoiceMetricsSummary(metrics)).toContain("4 words");
    expect(formatVoiceMetricsSummary(metrics)).toContain("20 wpm");
    expect(formatVoiceMetricsSummary(metrics)).toContain("1 filler");
    expect(
      getTopFillers({ um: 1, like: 3, actually: 2, "you know": 2 }, 2).map((f) => f.id),
    ).toEqual(["like", "you know"]);
    expect(getTopFillers({}, 3)).toEqual([]);
  });

  it("aggregates session metrics including recalculated overall WPM", () => {
    const first = computeVoiceMetrics({
      transcript: "um one two three four five six",
      recordingSeconds: 10,
    });
    const second = computeVoiceMetrics({
      transcript: "like seven eight nine ten eleven twelve thirteen fourteen",
      recordingSeconds: 20,
    });
    const total = aggregateVoiceMetrics([first, second]);
    expect(total).not.toBeNull();
    expect(total?.wordCount).toBe(16);
    expect(total?.speakingSeconds).toBe(30);
    expect(total?.wordsPerMinute).toBe(32);
    expect(total?.fillerTotal).toBe(2);
    expect(total?.fillerCounts).toEqual({ um: 1, like: 1 });
    expect(aggregateVoiceMetrics([])).toBeNull();
  });

  it("sanitizes untrusted metrics, stripping unknown/PII keys and clamping counts", () => {
    const sanitized = sanitizeVoiceMetrics({
      wordCount: 120,
      speakingSeconds: 55.44,
      wordsPerMinute: 131,
      fillerCounts: { um: 2, like: 3, unknown: 99, actually: -1 },
      fillerTotal: 5,
      longestSentenceWords: 18,
      pauseCount: 2,
      transcript: "Private transcript should never be stored",
      email: "person@example.com",
    });
    expect(sanitized).toEqual({
      wordCount: 120,
      speakingSeconds: 55.4,
      wordsPerMinute: 131,
      fillerCounts: { um: 2, like: 3 },
      fillerTotal: 5,
      longestSentenceWords: 18,
      pauseCount: 2,
    });
    expect(JSON.stringify(sanitized)).not.toContain("Private transcript");
    expect(JSON.stringify(sanitized)).not.toContain("person@example.com");

    const clamped = sanitizeVoiceMetrics({
      wordCount: 999_999_999,
      speakingSeconds: 999_999_999,
      wordsPerMinute: 999_999_999,
      fillerCounts: { um: 999_999_999 },
      fillerTotal: 999_999_999,
    });
    expect(clamped?.fillerCounts.um).toBe(MAX_VOICE_FILLER_COUNT);
    expect(clamped?.wordCount).toBeLessThan(999_999_999);

    expect(sanitizeVoiceMetrics(null)).toBeNull();
    expect(sanitizeVoiceMetrics({ wordCount: -1 })).toBeNull();
    expect(
      sanitizeVoiceMetrics({
        wordCount: 1,
        speakingSeconds: 2,
        wordsPerMinute: 3,
        fillerTotal: 0,
        fillerCounts: "nope",
      }),
    ).toBeNull();
    expect(FILLER_IDS).toContain("you know");
  });
});

/* -------------------------------------------------------------------------- */
/*  AI settings & storage                                                     */
/* -------------------------------------------------------------------------- */

describe("AI feedback settings validation", () => {
  it("normalizes https base URLs, strips trailing slashes and allows local http only", () => {
    expect(normalizeVoiceAiBaseUrl("https://api.openai.com/v1/")).toEqual({
      ok: true,
      baseUrl: "https://api.openai.com/v1",
    });
    expect(normalizeVoiceAiBaseUrl("http://localhost:11434/v1/")).toEqual({
      ok: true,
      baseUrl: "http://localhost:11434/v1",
    });
    expect(normalizeVoiceAiBaseUrl("http://127.0.0.1:8080/v1")).toEqual({
      ok: true,
      baseUrl: "http://127.0.0.1:8080/v1",
    });
    expect(normalizeVoiceAiBaseUrl("http://example.com/v1").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("http://localhost.evil.test/v1").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("ftp://example.com/v1").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("javascript:alert(1)").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("https://user:pass@example.com/v1").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("https://example.com/v1?key=abc").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("").ok).toBe(false);
    expect(normalizeVoiceAiBaseUrl("not a url").ok).toBe(false);
  });

  it("validates and normalizes settings objects", () => {
    const result = normalizeVoiceAiSettings({
      baseUrl: "https://api.openai.com/v1/",
      model: "  gpt-4o-mini ",
      apiKey: "  sk-test-key  ",
    });
    expect(result).toEqual({
      ok: true,
      settings: {
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
        apiKey: "sk-test-key",
      },
    });
    expect(normalizeVoiceAiSettings({ ...DEFAULT_VOICE_AI_SETTINGS, apiKey: "" }).ok).toBe(false);
    expect(
      normalizeVoiceAiSettings({ ...DEFAULT_VOICE_AI_SETTINGS, apiKey: "sk-x", model: "" }).ok,
    ).toBe(false);
    expect(
      normalizeVoiceAiSettings({ ...DEFAULT_VOICE_AI_SETTINGS, apiKey: "sk-x y" }).ok,
    ).toBe(false);
    expect(
      normalizeVoiceAiSettings({ ...DEFAULT_VOICE_AI_SETTINGS, apiKey: "sk-x\nleak" }).ok,
    ).toBe(false);
    expect(
      normalizeVoiceAiSettings({ ...DEFAULT_VOICE_AI_SETTINGS, apiKey: "sk-x", model: "a b" }).ok,
    ).toBe(false);
    expect(parseVoiceAiSettings("not json")).toBeNull();
    expect(parseVoiceAiSettings(JSON.stringify({ baseUrl: "http://evil.test" }))).toBeNull();
    expect(
      parseVoiceAiSettings(
        JSON.stringify({
          baseUrl: "https://api.openai.com/v1/",
          model: "gpt-4o-mini",
          apiKey: "sk-secret",
        }),
      ),
    ).toEqual({
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiKey: "sk-secret",
    });
  });

  it("resolves /chat/completions exactly once", () => {
    expect(resolveVoiceAiEndpoint("https://api.openai.com/v1/")).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    expect(resolveVoiceAiEndpoint("https://example.test/v1/chat/completions/")).toBe(
      "https://example.test/v1/chat/completions",
    );
    expect(() => resolveVoiceAiEndpoint("http://remote.test/v1")).toThrow(/https/i);
  });

  it("stores settings in sessionStorage only and emits events", () => {
    const { fakeWindow, sessionStorage, localStorage } = stubBrowserWindow();
    expect(loadVoiceAiSettings()).toBeNull();

    const saved = saveVoiceAiSettings({
      baseUrl: "https://api.openai.com/v1/",
      model: "gpt-4o-mini",
      apiKey: "sk-session-secret",
    });
    expect(saved).toBe(true);
    expect(sessionStorage.setItem).toHaveBeenCalledTimes(1);
    expect(sessionStorage.store.get(VOICE_AI_SETTINGS_KEY)).toContain("sk-session-secret");
    expect(localStorage.setItem).not.toHaveBeenCalled();
    expect(localStorage.store.size).toBe(0);
    expect(loadVoiceAiSettings()).toEqual({
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiKey: "sk-session-secret",
    });

    const listener = vi.fn();
    const unsubscribe = subscribeVoiceAiSettings(listener);
    clearVoiceAiSettings();
    expect(sessionStorage.removeItem).toHaveBeenCalledWith(VOICE_AI_SETTINGS_KEY);
    expect(loadVoiceAiSettings()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);

    // Storage events for unrelated keys are ignored; our key triggers sync.
    const unrelated = new Event("storage");
    Object.defineProperty(unrelated, "key", { value: "other" });
    fakeWindow.dispatchEvent(unrelated);
    expect(listener).toHaveBeenCalledTimes(1);
    const matching = new Event("storage");
    Object.defineProperty(matching, "key", { value: VOICE_AI_SETTINGS_KEY });
    fakeWindow.dispatchEvent(matching);
    expect(listener).toHaveBeenCalledTimes(2);
    fakeWindow.dispatchEvent(new Event(VOICE_AI_SETTINGS_EVENT));
    expect(listener).toHaveBeenCalledTimes(3);
    unsubscribe();
    clearVoiceAiSettings();
    expect(listener).toHaveBeenCalledTimes(3);

    // Malformed stored payloads are ignored safely.
    sessionStorage.store.set(VOICE_AI_SETTINGS_KEY, "{bad json");
    expect(loadVoiceAiSettings()).toBeNull();
    // Invalid settings are not saved.
    expect(
      saveVoiceAiSettings({ baseUrl: "http://remote.test/v1", model: "m", apiKey: "k" }),
    ).toBe(false);
  });
});

/* -------------------------------------------------------------------------- */
/*  AI prompt, parsing & request wrapper                                      */
/* -------------------------------------------------------------------------- */

describe("AI feedback prompt and response helpers", () => {
  const promptInput = {
    trackName: "Backend Engineer",
    roundLabel: "System Design",
    questionTitle: "Design a rate limiter",
    questionPrompt: "Design a distributed rate limiter for an API gateway.",
    rubric: {
      label: "System design rubric",
      criteria: [
        {
          label: "Requirements",
          description: "Clarifies scale and constraints",
          weight: 0.3,
          anchors: {
            1: "Misses requirements",
            2: "Partial",
            3: "Solid",
            4: "Strong",
            5: "Exceptional",
          },
        },
      ],
    },
    answer: "I would start with token buckets and Redis.",
  };

  it("builds a system + user prompt with question, rubric anchors, transcript and metrics", () => {
    const metrics = computeVoiceMetrics({
      transcript: "um I would start with token buckets and Redis",
      recordingSeconds: 10,
    });
    const prompt = buildVoiceFeedbackPrompt({ ...promptInput, metrics });
    expect(prompt.messages).toHaveLength(2);
    expect(prompt.messages[0].role).toBe("system");
    expect(prompt.system).toMatch(/Strength, Growth area, Next step/);
    expect(prompt.system).toMatch(/Do not invent rubric violations/i);
    expect(prompt.system).toMatch(/plain text/i);
    expect(prompt.user).toContain("Track: Backend Engineer");
    expect(prompt.user).toContain("Round: System Design");
    expect(prompt.user).toContain("Design a rate limiter");
    expect(prompt.user).toContain("Design a distributed rate limiter");
    expect(prompt.user).toContain("Requirements (30% weight)");
    expect(prompt.user).toContain("1 = Misses requirements");
    expect(prompt.user).toContain("5 = Exceptional");
    expect(prompt.user).toContain("token buckets and Redis");
    expect(prompt.user).toContain("- Words: 9");
    expect(prompt.user).toContain("- Filler words: 1 total");
    expect(prompt.user).toContain("Filler breakdown: um x1");
  });

  it("handles typed answers without voice metrics", () => {
    const prompt = buildVoiceFeedbackPrompt({ ...promptInput, answer: "  ", metrics: null });
    expect(prompt.user).toContain("(No answer was recorded.)");
    expect(prompt.user).toContain("Not recorded (typed answer only)");
    expect(prompt.user).toMatch(/Voice delivery metrics/);
  });

  it("extracts plain text from string, array and legacy payloads", () => {
    expect(
      extractVoiceFeedback({ choices: [{ message: { content: "  Strength: clear.  " } }] }),
    ).toBe("Strength: clear.");
    expect(
      extractVoiceFeedback({
        choices: [
          {
            message: {
              content: [
                { type: "text", text: "Part one " },
                { type: "text", text: "part two" },
              ],
            },
          },
        ],
      }),
    ).toBe("Part one part two");
    expect(extractVoiceFeedback({ choices: [{ text: "legacy" }] })).toBe("legacy");
    expect(extractVoiceFeedback(null)).toBeNull();
    expect(extractVoiceFeedback({})).toBeNull();
    expect(extractVoiceFeedback({ choices: [] })).toBeNull();
    expect(extractVoiceFeedback({ choices: [{ message: { content: "   " } }] })).toBeNull();
  });

  it("sanitizes and truncates AI feedback to the configured cap without splitting emoji", () => {
    const long = `${"a".repeat(MAX_AI_FEEDBACK_LENGTH - 2)}🧪🧪🧪`;
    const result = sanitizeAiFeedbackText(long);
    expect(result.truncated).toBe(true);
    expect(Array.from(result.text).length).toBeLessThanOrEqual(MAX_AI_FEEDBACK_LENGTH);
    expect(Array.from(result.text).every((char) => char !== "\uFFFD")).toBe(true);
    const cleaned = sanitizeAiFeedbackText("  hello\u0000 world\r\nnext  ");
    expect(cleaned).toEqual({ text: "hello world\nnext", truncated: false });
  });

  it("maps HTTP and network errors to friendly messages without leaking details", () => {
    for (const status of [401, 403, 404, 429, 500, 503]) {
      const message = describeVoiceAiHttpError(status);
      expect(message.length).toBeGreaterThan(12);
      expect(message).toContain(String(status));
    }
    expect(describeVoiceAiHttpError(401)).toMatch(/Authentication failed/i);
    expect(describeVoiceAiHttpError(404)).toMatch(/Endpoint or model not found/i);
    expect(describeVoiceAiHttpError(429)).toMatch(/Rate limit/i);
    expect(describeVoiceAiHttpError(500)).toMatch(/having trouble/i);
    expect(describeVoiceAiHttpError(400)).toMatch(/rejected the request/i);

    const aborted = new Error("aborted");
    aborted.name = "AbortError";
    expect(describeVoiceAiError(aborted)).toMatch(/cancelled/i);
    expect(describeVoiceAiError(aborted, { timedOut: true })).toMatch(/took too long/i);
    const network = new TypeError("Failed to fetch https://example.test sk-secret-key");
    expect(describeVoiceAiError(network)).toMatch(/Could not reach the provider/i);
    expect(describeVoiceAiError(network)).not.toContain("sk-secret-key");
    expect(describeVoiceAiError(new Error(describeVoiceAiHttpError(429)))).toBe(
      describeVoiceAiHttpError(429),
    );
  });
});

describe("fetchVoiceFeedback", () => {
  const settings = {
    baseUrl: "https://provider.test/v1/",
    model: "gpt-4o-mini",
    apiKey: "sk-super-secret",
  };
  const promptInput = {
    trackName: "Frontend Engineer",
    roundLabel: "Behavioral",
    questionTitle: "Tell me about a conflict",
    questionPrompt: "Describe a time you disagreed with a teammate.",
    rubric: {
      label: "Behavioral rubric",
      criteria: [{ label: "Ownership", description: "Shows ownership", weight: 1 }],
    },
    answer: "I listened first and we agreed on a plan.",
  };

  it("posts to /chat/completions with key only in the Authorization header", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: "  Strength: calm collaboration.  " } }],
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const feedback = await fetchVoiceFeedback(settings, promptInput);
    expect(feedback).toBe("Strength: calm collaboration.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://provider.test/v1/chat/completions");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk-super-secret");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(url).not.toContain("sk-super-secret");
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body.model).toBe("gpt-4o-mini");
    expect(body.messages).toHaveLength(2);
    expect(typeof body.temperature).toBe("number");
    expect(typeof body.max_tokens).toBe("number");
    expect(JSON.stringify(body)).not.toContain("sk-super-secret");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects invalid settings before calling fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      fetchVoiceFeedback({ ...settings, baseUrl: "http://remote.test/v1" }, promptInput),
    ).rejects.toThrow(/https/i);
    await expect(
      fetchVoiceFeedback({ ...settings, apiKey: "" }, promptInput),
    ).rejects.toThrow(/API key/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps HTTP failures without exposing the key or raw response body", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 429,
      json: async () => ({ error: "raw provider body sk-super-secret" }),
      text: async () => "raw provider body sk-super-secret",
    }));
    vi.stubGlobal("fetch", fetchMock);
    let message = "";
    try {
      await fetchVoiceFeedback(settings, promptInput);
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).toMatch(/Rate limit/i);
    expect(message).not.toContain("sk-super-secret");
    expect(message).not.toContain("raw provider body");
  });

  it("times out with a friendly message using AbortController", async () => {
    const fetchMock = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => {
            const abortError = new Error("Aborted");
            abortError.name = "AbortError";
            reject(abortError);
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      fetchVoiceFeedback(settings, promptInput, { timeoutMs: 15 }),
    ).rejects.toThrow(/took too long/i);
  });

  it("maps network failures and invalid payloads to friendly errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch https://provider.test sk-super-secret");
      }),
    );
    await expect(fetchVoiceFeedback(settings, promptInput)).rejects.toThrow(
      /Could not reach the provider/i,
    );
    try {
      await fetchVoiceFeedback(settings, promptInput);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      expect(message).not.toContain("sk-super-secret");
    }

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token < in HTML sk-super-secret");
        },
      })),
    );
    await expect(fetchVoiceFeedback(settings, promptInput)).rejects.toThrow(
      /unexpected response/i,
    );

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: "  " } }] }),
      })),
    );
    await expect(fetchVoiceFeedback(settings, promptInput)).rejects.toThrow(/empty response/i);
  });

  it("supports an external abort signal and custom fetch implementation", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.fn();
    await expect(
      fetchVoiceFeedback(settings, promptInput, {
        fetchImpl: fetchMock as unknown as typeof fetch,
        signal: controller.signal,
      }),
    ).rejects.toThrow(/cancelled/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
