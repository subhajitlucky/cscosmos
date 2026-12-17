import { describe, expect, it } from "vitest";
import { buildSession } from "@/lib/interview-studio";
import { MAX_AI_FEEDBACK_LENGTH } from "@/lib/interview-voice";
import {
  DRAFT_VERSION,
  parseDraft,
  type StudioDraft,
} from "./studio-draft";

function makeBaseDraft(): Record<string, unknown> {
  const session = buildSession({
    trackId: "backend-engineer",
    round: "coding",
    count: 1,
    seed: 42,
  });
  const question = session.questions[0];
  return {
    version: DRAFT_VERSION,
    seed: session.seed,
    trackId: session.trackId,
    round: session.round,
    count: session.requestedCount,
    budgetMinutes: session.timeBudgetMinutes,
    phase: "active",
    questionIds: [question.id],
    answers: { [question.id]: "Existing notes" },
    scores: {},
    reflections: {},
    index: 0,
    scoringIndex: 0,
    startedAtMs: 1_700_000_000_000,
    deadlineMs: 1_700_000_600_000,
    elapsedSeconds: 42,
    finishReason: null,
    nickname: "Renée 🚀",
    updatedAtMs: 1_700_000_042_000,
  };
}

describe("studio draft voice/AI backward compatibility", () => {
  it("parses older drafts that lack voice and aiFeedback maps", () => {
    const raw = makeBaseDraft();
    const draft = parseDraft(JSON.stringify(raw));
    expect(draft).not.toBeNull();
    expect(draft?.answers[Object.keys(raw.answers as object)[0]]).toBe("Existing notes");
    expect(draft?.voice).toEqual({});
    expect(draft?.aiFeedback).toEqual({});
  });

  it("round-trips sanitized voice metrics and capped AI feedback per question", () => {
    const raw = makeBaseDraft();
    const questionId = (raw.questionIds as string[])[0];
    raw.voice = {
      [questionId]: {
        wordCount: 40,
        speakingSeconds: 20.5,
        wordsPerMinute: 117,
        fillerCounts: { um: 2, secret: 9 },
        fillerTotal: 2,
        longestSentenceWords: 12,
        pauseCount: 1,
        transcript: "should be dropped",
      },
      "unknown-question": { wordCount: 1 },
    };
    raw.aiFeedback = {
      [questionId]: "x".repeat(MAX_AI_FEEDBACK_LENGTH + 100),
      "unknown-question": "Should not survive",
    };
    const draft = parseDraft(JSON.stringify(raw));
    expect(draft).not.toBeNull();
    expect(draft?.voice[questionId]).toEqual({
      wordCount: 40,
      speakingSeconds: 20.5,
      wordsPerMinute: 117,
      fillerCounts: { um: 2 },
      fillerTotal: 2,
      longestSentenceWords: 12,
      pauseCount: 1,
    });
    expect(Array.from(draft?.aiFeedback[questionId] ?? "").length).toBe(MAX_AI_FEEDBACK_LENGTH);
    expect(draft?.voice["unknown-question"]).toBeUndefined();
    expect(draft?.aiFeedback["unknown-question"]).toBeUndefined();
  });

  it("ignores malformed optional maps and still parses the rest of the draft", () => {
    const raw = makeBaseDraft();
    const questionId = (raw.questionIds as string[])[0];
    raw.voice = "broken";
    raw.aiFeedback = [questionId, "wrong shape"];
    const draft = parseDraft(JSON.stringify(raw));
    expect(draft).not.toBeNull();
    expect(draft?.voice).toEqual({});
    expect(draft?.aiFeedback).toEqual({});
    const snapshot: StudioDraft = draft as StudioDraft;
    expect(snapshot.nickname).toBe("Renée 🚀");
  });
});
