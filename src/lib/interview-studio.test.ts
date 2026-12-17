import { describe, expect, it, vi } from "vitest";
import { interviewQuestions } from "@/data/interview";
import {
  HISTORY_STORAGE_KEY,
  MAX_DURATION_SECONDS,
  MAX_HISTORY_REPORTS,
  MAX_NICKNAME_LENGTH,
  MAX_QUESTIONS,
  MAX_REPORT_AI_FEEDBACK_LENGTH,
  MAX_REPORT_NOTES_LENGTH,
  MAX_REPORT_REFLECTION_LENGTH,
  MAX_SHARED_REPORT_LENGTH,
  MIN_QUESTIONS,
  REPORT_ROUTE_PATH,
  REPORT_VERSION,
  SCORE_ANCHOR_LABELS,
  STUDIO_PROMPTS,
  STUDIO_PROMPT_BY_ID,
  STUDIO_ROUNDS,
  STUDIO_ROUND_CHOICES,
  STUDIO_ROUND_LABELS,
  STUDIO_RUBRICS,
  STUDIO_SCORES,
  STUDIO_TRACKS,
  TRACK_IDS,
  TRACK_STYLE_DISCLAIMER,
  addHistoryReport,
  buildReportHash,
  buildReportPath,
  buildReportShareUrl,
  buildSession,
  clampQuestionCount,
  computeOverallScore,
  computeRoundScore,
  computeWeightedScore,
  createReport,
  createReportId,
  createSeededRng,
  createSessionId,
  decodeReport,
  encodeReport,
  estimateSessionMinutes,
  extractReportToken,
  extractReportTokenFromHash,
  extractReportTokenFromSearch,
  findTrack,
  formatDuration,
  getElapsedSeconds,
  getPromptBankReference,
  getPromptsForTrackRound,
  getQuestionBudgetSeconds,
  getRemainingSeconds,
  getRoundBudgetSeconds,
  getRubric,
  getTrack,
  isAnswerScoreComplete,
  isDeadlineExpired,
  isStudioRoundChoice,
  isTrackId,
  isValidShareToken,
  isValidStudioScore,
  loadHistory,
  normalizeCriterionScores,
  normalizeSeed,
  parseHistory,
  parseReportPayload,
  parseSharedReport,
  removeHistoryReport,
  reportToMarkdown,
  sanitizeNickname,
  saveHistory,
  scoreAnswer,
  scoreToPercent,
  serializeHistory,
  summarizeReport,
  truncateUnicode,
  type ReportAnswerInput,
  type StudioPrompt,
  type StudioReport,
  type StudioRound,
  type StudioRoundChoice,
  type TrackId,
} from "./interview-studio";
import { computeVoiceMetrics, type VoiceMetrics } from "./interview-voice";

/* -------------------------------------------------------------------------- */
/*  Test helpers                                                              */
/* -------------------------------------------------------------------------- */

function uniformScores(round: StudioRound, value: number): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const criterion of getRubric(round).criteria) scores[criterion.id] = value;
  return scores;
}

function scoredRow(round: StudioRound, values: number[]): Record<string, number> {
  const scores: Record<string, number> = {};
  const criteria = getRubric(round).criteria;
  criteria.forEach((criterion, index) => {
    scores[criterion.id] = values[index] ?? 3;
  });
  return scores;
}

interface TestReportOptions {
  id?: string;
  seed?: number;
  trackId?: TrackId;
  round?: StudioRoundChoice;
  count?: number;
  createdAt?: string;
  nickname?: string;
  durationSeconds?: number;
  notes?: (prompt: StudioPrompt, index: number) => string | undefined;
  reflection?: (prompt: StudioPrompt, index: number) => string | undefined;
  voice?: (prompt: StudioPrompt, index: number) => VoiceMetrics | undefined;
  aiFeedback?: (prompt: StudioPrompt, index: number) => string | undefined;
  scores?: (prompt: StudioPrompt, index: number) => Record<string, number>;
}

function makeTestReport(options: TestReportOptions = {}): StudioReport {
  const seed = options.seed ?? 42;
  const trackId = options.trackId ?? "frontend-engineer";
  const round = options.round ?? "coding";
  const count = options.count ?? 1;
  const createdAt = options.createdAt ?? "2026-12-16T10:00:00.000Z";
  const session = buildSession({ trackId, round, count, seed });
  const answers: ReportAnswerInput[] = session.questions.map((prompt, index) => ({
    questionId: prompt.id,
    notes: options.notes ? options.notes(prompt, index) : `Notes for ${prompt.id}`,
    reflection: options.reflection ? options.reflection(prompt, index) : undefined,
    voice: options.voice ? options.voice(prompt, index) : undefined,
    aiFeedback: options.aiFeedback ? options.aiFeedback(prompt, index) : undefined,
    scores: options.scores ? options.scores(prompt, index) : uniformScores(prompt.round, 4),
  }));
  return createReport({
    id: options.id ?? createReportId(seed, Date.parse(createdAt), trackId),
    createdAt,
    trackId,
    round,
    nickname: options.nickname,
    questions: session.questions,
    answers,
    durationSeconds: options.durationSeconds ?? 600,
  });
}

function toRawPayload(report: StudioReport): Record<string, unknown> {
  return JSON.parse(JSON.stringify(report)) as Record<string, unknown>;
}

function encodeRawPayload(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function writeStorage(initial: Record<string, string> = {}, failWrites = false) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? (store.get(key) as string) : null;
    },
    setItem(key: string, value: string) {
      if (failWrites) throw new Error("QuotaExceededError");
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Catalog integrity                                                         */
/* -------------------------------------------------------------------------- */

describe("track and prompt catalog", () => {
  it("defines the five role tracks with unique ids and generic style labels", () => {
    expect(STUDIO_TRACKS).toHaveLength(5);
    expect(TRACK_IDS).toEqual([
      "frontend-engineer",
      "backend-engineer",
      "systems-infra-engineer",
      "fullstack-engineer",
      "new-grad-generalist",
    ]);
    expect(new Set(STUDIO_TRACKS.map((track) => track.id)).size).toBe(STUDIO_TRACKS.length);
    for (const track of STUDIO_TRACKS) {
      expect(isTrackId(track.id)).toBe(true);
      expect(getTrack(track.id)).toBe(track);
      expect(findTrack(track.id)).toBe(track);
      expect(track.name.length).toBeGreaterThan(3);
      expect(track.style.length).toBeGreaterThan(2);
      expect(track.tagline.length).toBeGreaterThan(10);
      expect(track.description.length).toBeGreaterThan(20);
      expect(track.focus.length).toBeGreaterThanOrEqual(3);
      expect(track.rounds.coding.length).toBeGreaterThanOrEqual(4);
      expect(track.rounds.coding.length).toBeLessThanOrEqual(8);
      expect(track.rounds["system-design"].length).toBeGreaterThanOrEqual(4);
      expect(track.rounds["system-design"].length).toBeLessThanOrEqual(8);
      expect(track.rounds.behavioral.length).toBeGreaterThanOrEqual(4);
      expect(track.rounds.behavioral.length).toBeLessThanOrEqual(8);
    }
    expect(findTrack("unknown-track")).toBeUndefined();
    expect(isTrackId("unknown-track")).toBe(false);
    expect(isTrackId(42)).toBe(false);
    expect(TRACK_STYLE_DISCLAIMER.toLowerCase()).toContain("not official");
  });

  it("gives every track at least MAX_QUESTIONS prompts per round, with valid prompt ids and rounds", () => {
    for (const track of STUDIO_TRACKS) {
      for (const round of STUDIO_ROUNDS) {
        const ids = track.rounds[round];
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBeGreaterThanOrEqual(MAX_QUESTIONS);
        const prompts = getPromptsForTrackRound(track.id, round);
        expect(prompts).toHaveLength(ids.length);
        for (const prompt of prompts) {
          expect(prompt.id).toBeTruthy();
          expect(prompt.round).toBe(round);
        }
      }
      const mixed = getPromptsForTrackRound(track.id, "mixed");
      expect(mixed.length).toBeGreaterThanOrEqual(MAX_QUESTIONS);
      expect(new Set(mixed.map((prompt) => prompt.id)).size).toBe(mixed.length);
      expect(new Set(mixed.map((prompt) => prompt.round))).toEqual(new Set(STUDIO_ROUNDS));
    }
  });

  it("keeps the prompt catalog well-formed, unique, and fully referenced by tracks", () => {
    const ids = STUDIO_PROMPTS.map((prompt) => prompt.id);
    expect(ids.length).toBeGreaterThanOrEqual(50);
    expect(new Set(ids).size).toBe(STUDIO_PROMPTS.length);
    expect(STUDIO_PROMPT_BY_ID.size).toBe(STUDIO_PROMPTS.length);

    const bankSlugs = new Set(interviewQuestions.map((question) => question.slug));
    let sourcedCount = 0;
    for (const prompt of STUDIO_PROMPTS) {
      expect(STUDIO_PROMPT_BY_ID.get(prompt.id)).toBe(prompt);
      expect(prompt.title.trim().length).toBeGreaterThan(5);
      expect(prompt.title.length).toBeLessThanOrEqual(160);
      expect(prompt.prompt.trim().length).toBeGreaterThan(30);
      expect(prompt.prompt.length).toBeLessThanOrEqual(600);
      expect(prompt.focusAreas.length).toBeGreaterThanOrEqual(2);
      expect(prompt.focusAreas.every((area) => area.trim().length > 1)).toBe(true);
      expect(prompt.hints.length).toBeGreaterThanOrEqual(2);
      expect(prompt.hints.every((hint) => hint.trim().length > 10)).toBe(true);
      expect(STUDIO_ROUNDS).toContain(prompt.round);
      expect(["beginner", "intermediate", "advanced"]).toContain(prompt.difficulty);
      expect(Number.isInteger(prompt.timeMinutes)).toBe(true);
      expect(prompt.timeMinutes).toBeGreaterThanOrEqual(5);
      expect(prompt.timeMinutes).toBeLessThanOrEqual(45);
      if (prompt.sourceSlug) {
        sourcedCount += 1;
        expect(bankSlugs.has(prompt.sourceSlug)).toBe(true);
        const reference = getPromptBankReference(prompt);
        expect(reference?.href).toMatch(/^\/interview\/[a-z-]+\/[a-z0-9-]+$/);
      } else {
        expect(getPromptBankReference(prompt)).toBeNull();
      }
    }
    expect(sourcedCount).toBeGreaterThanOrEqual(8);

    const referenced = new Set<string>();
    for (const track of STUDIO_TRACKS) {
      for (const round of STUDIO_ROUNDS) {
        for (const id of track.rounds[round]) referenced.add(id);
      }
    }
    expect(referenced.size).toBe(STUDIO_PROMPTS.length);
  });

  it("validates round choices and rejects unknown lookups", () => {
    for (const round of STUDIO_ROUND_CHOICES) {
      expect(isStudioRoundChoice(round)).toBe(true);
      expect(STUDIO_ROUND_LABELS[round]).toBeTruthy();
    }
    expect(isStudioRoundChoice("phone-screen")).toBe(false);
    expect(isStudioRoundChoice(null)).toBe(false);
    expect(() => getTrack("nope" as TrackId)).toThrow(RangeError);
    expect(() => getPromptsForTrackRound("frontend-engineer", "nope" as StudioRoundChoice)).toThrow(
      RangeError,
    );
    expect(() => getPromptsForTrackRound("nope" as TrackId, "coding")).toThrow(RangeError);
    expect(getPromptsForTrackRound("frontend-engineer", "coding")).not.toBe(
      getPromptsForTrackRound("frontend-engineer", "coding"),
    );
  });

  it("estimates session time from the cheapest and most expensive prompts in the pool", () => {
    const pool = getPromptsForTrackRound("frontend-engineer", "coding");
    const times = pool.map((prompt) => prompt.timeMinutes).sort((a, b) => a - b);
    expect(estimateSessionMinutes("frontend-engineer", "coding", 3)).toEqual({
      min: times[0] + times[1] + times[2],
      max: times[times.length - 1] + times[times.length - 2] + times[times.length - 3],
    });
    expect(clampQuestionCount(0)).toBe(MIN_QUESTIONS);
    expect(clampQuestionCount(99)).toBe(MAX_QUESTIONS);
    expect(clampQuestionCount(2.6)).toBe(3);
    expect(clampQuestionCount(Number.NaN)).toBe(MIN_QUESTIONS);
    expect(estimateSessionMinutes("frontend-engineer", "behavioral", 1).min).toBeLessThanOrEqual(
      estimateSessionMinutes("frontend-engineer", "behavioral", 1).max,
    );
  });
});

/* -------------------------------------------------------------------------- */
/*  Rubrics and scoring                                                       */
/* -------------------------------------------------------------------------- */

describe("rubric scorecards", () => {
  it("defines round-specific criteria with weights summing to 1 and anchored 1–5 labels", () => {
    const expectedIds: Record<StudioRound, string[]> = {
      coding: ["problem-solving", "correctness", "complexity", "testing-communication"],
      "system-design": [
        "requirements",
        "architecture",
        "tradeoffs",
        "scalability-reliability",
        "communication",
      ],
      behavioral: ["situation", "ownership", "impact", "reflection", "clarity"],
    };
    for (const round of STUDIO_ROUNDS) {
      const rubric = getRubric(round);
      expect(rubric.round).toBe(round);
      expect(rubric.criteria.map((criterion) => criterion.id)).toEqual(expectedIds[round]);
      expect(rubric.criteria.length).toBeGreaterThanOrEqual(4);
      expect(rubric.criteria.length).toBeLessThanOrEqual(5);
      const totalWeight = rubric.criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
      expect(totalWeight).toBeCloseTo(1, 10);
      for (const criterion of rubric.criteria) {
        expect(criterion.weight).toBeGreaterThan(0);
        expect(criterion.label.length).toBeGreaterThan(2);
        expect(criterion.description.length).toBeGreaterThan(20);
        const anchors = STUDIO_SCORES.map((score) => criterion.anchors[score]);
        expect(anchors.every((anchor) => typeof anchor === "string" && anchor.length > 15)).toBe(
          true,
        );
        expect(new Set(anchors).size).toBe(5);
      }
    }
    expect(Object.keys(SCORE_ANCHOR_LABELS).map(Number)).toEqual([1, 2, 3, 4, 5]);
    expect(STUDIO_SCORES).toEqual([1, 2, 3, 4, 5]);
    expect(() => getRubric("concept" as StudioRound)).toThrow(RangeError);
    expect(STUDIO_RUBRICS.coding.criteria[0].weight).toBe(0.25);
  });

  it("maps scores to percentages and validates score completeness", () => {
    expect(scoreToPercent(1)).toBe(0);
    expect(scoreToPercent(2)).toBe(25);
    expect(scoreToPercent(3)).toBe(50);
    expect(scoreToPercent(4)).toBe(75);
    expect(scoreToPercent(5)).toBe(100);
    expect(scoreToPercent(3.5)).toBe(63);
    expect(scoreToPercent(0)).toBe(0);
    expect(scoreToPercent(9)).toBe(100);
    expect(scoreToPercent(Number.NaN)).toBe(0);

    expect(isValidStudioScore(1)).toBe(true);
    expect(isValidStudioScore(5)).toBe(true);
    expect(isValidStudioScore(0)).toBe(false);
    expect(isValidStudioScore(6)).toBe(false);
    expect(isValidStudioScore(2.5)).toBe(false);
    expect(isValidStudioScore("4")).toBe(false);

    const complete = uniformScores("coding", 3);
    expect(isAnswerScoreComplete("coding", complete)).toBe(true);
    expect(isAnswerScoreComplete("behavioral", complete)).toBe(false);
    expect(isAnswerScoreComplete("coding", { ...complete, correctness: 6 })).toBe(false);
    const { correctness: _omitted, ...missing } = complete;
    expect(isAnswerScoreComplete("coding", missing)).toBe(false);
    expect(isAnswerScoreComplete("coding", null)).toBe(false);
    expect(isAnswerScoreComplete("coding", [] as unknown as Record<string, number>)).toBe(false);

    const normalized = normalizeCriterionScores("coding", { ...complete, extra: 1 });
    expect(Object.keys(normalized).sort()).toEqual(Object.keys(complete).sort());
  });

  it("computes weighted 0–100 answer scores and respects criterion weights", () => {
    for (const round of STUDIO_ROUNDS) {
      expect(computeWeightedScore(round, uniformScores(round, 5))).toBe(100);
      expect(computeWeightedScore(round, uniformScores(round, 4))).toBe(75);
      expect(computeWeightedScore(round, uniformScores(round, 3))).toBe(50);
      expect(computeWeightedScore(round, uniformScores(round, 2))).toBe(25);
      expect(computeWeightedScore(round, uniformScores(round, 1))).toBe(0);
    }
    // Coding weights: 0.25, 0.30, 0.20, 0.25 → only problem-solving at 5 gives 25.
    expect(computeWeightedScore("coding", scoredRow("coding", [5, 1, 1, 1]))).toBe(25);
    // 0.5*0.25 + 1*0.30 + 0.75*0.20 + 0.25*0.25 = 0.6375 → 64
    expect(computeWeightedScore("coding", scoredRow("coding", [3, 5, 4, 2]))).toBe(64);

    expect(() => computeWeightedScore("coding", { ...uniformScores("coding", 4), correctness: 0 })).toThrow(
      RangeError,
    );
    expect(() =>
      computeWeightedScore("coding", { ...uniformScores("coding", 4), correctness: 2.5 }),
    ).toThrow(RangeError);
    const { correctness: _removed, ...partial } = uniformScores("coding", 4);
    expect(() => computeWeightedScore("coding", partial)).toThrow(RangeError);
    expect(() => computeWeightedScore("coding", null)).toThrow(RangeError);
  });

  it("returns per-criterion breakdown rows with anchored descriptions", () => {
    const scores = scoredRow("coding", [5, 4, 3, 2]);
    const result = scoreAnswer("coding", scores);
    expect(result.round).toBe("coding");
    expect(result.score).toBe(computeWeightedScore("coding", scores));
    expect(result.criteria).toHaveLength(4);
    for (const row of result.criteria) {
      const criterion = getRubric("coding").criteria.find((item) => item.id === row.criterionId);
      expect(criterion).toBeDefined();
      expect(row.label).toBe(criterion?.label);
      expect(row.score).toBe(scores[row.criterionId]);
      expect(row.percent).toBe(scoreToPercent(row.score));
      expect(row.anchorLabel).toBe(SCORE_ANCHOR_LABELS[row.score as 1 | 2 | 3 | 4 | 5]);
      expect(row.anchorDescription).toBe(criterion?.anchors[row.score as 1 | 2 | 3 | 4 | 5]);
      expect(row.weight).toBeCloseTo(criterion?.weight ?? 0, 10);
    }
  });

  it("aggregates per-round and overall scores with bounds and empty handling", () => {
    expect(computeRoundScore([100, 50])).toBe(75);
    expect(computeOverallScore([100, 0, 50, 25])).toBe(44);
    expect(computeRoundScore([])).toBe(0);
    expect(computeOverallScore([])).toBe(0);
    expect(computeOverallScore([150, -20])).toBe(50);
    expect(computeRoundScore([Number.NaN, 80])).toBe(80);
    expect(computeRoundScore([100, 50])).toBe(computeOverallScore([100, 50]));
  });
});

/* -------------------------------------------------------------------------- */
/*  Seeded selection and timers                                               */
/* -------------------------------------------------------------------------- */

describe("seeded RNG and session builder", () => {
  it("produces deterministic floats for the same seed and different streams for different seeds", () => {
    const a = createSeededRng(12345);
    const b = createSeededRng(12345);
    const c = createSeededRng(54321);
    const sequenceA = Array.from({ length: 8 }, () => a());
    const sequenceB = Array.from({ length: 8 }, () => b());
    const sequenceC = Array.from({ length: 8 }, () => c());
    expect(sequenceA).toEqual(sequenceB);
    expect(sequenceA).not.toEqual(sequenceC);
    for (const value of sequenceA) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(normalizeSeed(-1)).toBe(normalizeSeed(-1));
    expect(normalizeSeed(Number.NaN)).toBe(0);
    expect(normalizeSeed(12.9)).toBe(12);
  });

  it("builds deterministic sessions for the same seed and different ones for other seeds", () => {
    const input = {
      trackId: "backend-engineer" as TrackId,
      round: "system-design" as StudioRoundChoice,
      count: 4,
      seed: 777,
    };
    const first = buildSession(input);
    const second = buildSession(input);
    expect(first).toEqual(second);
    expect(first.id).toBe(createSessionId(777, "backend-engineer", "system-design", 4));
    expect(first.questions).toHaveLength(4);
    expect(new Set(first.questions.map((prompt) => prompt.id)).size).toBe(4);
    expect(first.totalMinutes).toBe(
      first.questions.reduce((sum, prompt) => sum + prompt.timeMinutes, 0),
    );
    expect(first.timeBudgetMinutes).toBeNull();
    expect(first.requestedCount).toBe(4);

    const sequences = new Set<string>();
    for (let seed = 1; seed <= 12; seed += 1) {
      sequences.add(
        buildSession({ ...input, seed })
          .questions.map((prompt) => prompt.id)
          .join(","),
      );
    }
    expect(sequences.size).toBeGreaterThan(1);
    expect(createSessionId(1, "backend-engineer", "system-design", 4)).not.toBe(
      createSessionId(2, "backend-engineer", "system-design", 4),
    );
  });

  it("supports every track, round choice and count 1–5", () => {
    for (const track of STUDIO_TRACKS) {
      for (const round of STUDIO_ROUND_CHOICES) {
        for (let count = MIN_QUESTIONS; count <= MAX_QUESTIONS; count += 1) {
          const session = buildSession({ trackId: track.id, round, count, seed: 99 + count });
          expect(session.questions).toHaveLength(count);
          expect(new Set(session.questions.map((prompt) => prompt.id)).size).toBe(count);
          const poolIds = new Set(
            getPromptsForTrackRound(track.id, round).map((prompt) => prompt.id),
          );
          for (const prompt of session.questions) {
            expect(poolIds.has(prompt.id)).toBe(true);
            if (round !== "mixed") expect(prompt.round).toBe(round);
          }
          if (round === "mixed" && count === 5) {
            expect(new Set(session.questions.map((prompt) => prompt.round)).size).toBe(3);
          }
        }
      }
    }
  });

  it("rejects invalid session inputs", () => {
    const base = {
      trackId: "frontend-engineer" as TrackId,
      round: "coding" as StudioRoundChoice,
      count: 3,
      seed: 5,
    };
    expect(() => buildSession({ ...base, count: 0 })).toThrow(RangeError);
    expect(() => buildSession({ ...base, count: 6 })).toThrow(RangeError);
    expect(() => buildSession({ ...base, count: 2.5 })).toThrow(RangeError);
    expect(() => buildSession({ ...base, count: Number.NaN })).toThrow(RangeError);
    expect(() => buildSession({ ...base, trackId: "unknown" as TrackId })).toThrow(RangeError);
    expect(() => buildSession({ ...base, round: "concept" as StudioRoundChoice })).toThrow(
      RangeError,
    );
    expect(() => buildSession({ ...base, budgetMinutes: 0 })).toThrow(RangeError);
    expect(() => buildSession({ ...base, budgetMinutes: -10 })).toThrow(RangeError);
    expect(() => buildSession({ ...base, budgetMinutes: Number.NaN })).toThrow(RangeError);
    expect(() => buildSession(null as unknown as Parameters<typeof buildSession>[0])).toThrow(
      RangeError,
    );
  });

  it("respects a total time budget by selecting fewer prompts when needed", () => {
    const pool = getPromptsForTrackRound("frontend-engineer", "coding");
    const shortest = Math.min(...pool.map((prompt) => prompt.timeMinutes));
    const fiveShortest = pool
      .map((prompt) => prompt.timeMinutes)
      .sort((a, b) => a - b)
      .slice(0, 5)
      .reduce((sum, value) => sum + value, 0);
    const budget = fiveShortest - 1;

    for (let seed = 1; seed <= 8; seed += 1) {
      const session = buildSession({
        trackId: "frontend-engineer",
        round: "coding",
        count: 5,
        seed,
        budgetMinutes: budget,
      });
      expect(session.questions.length).toBeGreaterThanOrEqual(1);
      expect(session.questions.length).toBeLessThan(5);
      expect(session.totalMinutes).toBeLessThanOrEqual(budget);
      expect(session.totalMinutes).toBe(
        session.questions.reduce((sum, prompt) => sum + prompt.timeMinutes, 0),
      );
      expect(session.timeBudgetMinutes).toBe(budget);
      expect(session.id).toBe(
        createSessionId(seed, "frontend-engineer", "coding", 5, budget),
      );
    }

    const generous = buildSession({
      trackId: "frontend-engineer",
      round: "coding",
      count: 5,
      seed: 3,
      budgetMinutes: 10_000,
    });
    expect(generous.questions).toHaveLength(5);

    const tight = buildSession({
      trackId: "frontend-engineer",
      round: "coding",
      count: 5,
      seed: 3,
      budgetMinutes: shortest,
    });
    expect(tight.questions).toHaveLength(1);
    expect(tight.questions[0].timeMinutes).toBe(shortest);

    expect(() =>
      buildSession({
        trackId: "frontend-engineer",
        round: "behavioral",
        count: 1,
        seed: 1,
        budgetMinutes: 1,
      }),
    ).toThrow(RangeError);
  });

  it("formats durations and computes per-question, per-round and expiry timings", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(59)).toBe("00:59");
    expect(formatDuration(60)).toBe("01:00");
    expect(formatDuration(3599)).toBe("59:59");
    expect(formatDuration(3600)).toBe("60:00");
    expect(formatDuration(3661.9)).toBe("61:01");
    expect(formatDuration(-50)).toBe("00:00");
    expect(formatDuration(Number.NaN)).toBe("00:00");
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("00:00");

    const prompt = STUDIO_PROMPTS[0];
    expect(getQuestionBudgetSeconds(prompt)).toBe(prompt.timeMinutes * 60);
    expect(getQuestionBudgetSeconds({ timeMinutes: 0 })).toBe(0);
    expect(getQuestionBudgetSeconds({ timeMinutes: Number.NaN })).toBe(0);

    const session = buildSession({
      trackId: "frontend-engineer",
      round: "mixed",
      count: 3,
      seed: 11,
    });
    expect(getRoundBudgetSeconds(session.questions)).toBe(session.totalMinutes * 60);

    expect(getElapsedSeconds(1_000, 4_900)).toBe(3);
    expect(getElapsedSeconds(5_000, 1_000)).toBe(0);
    expect(getElapsedSeconds(Number.NaN, 1_000)).toBe(0);

    expect(getRemainingSeconds(10_000, 10_000)).toBe(0);
    expect(getRemainingSeconds(10_000, 9_999)).toBe(1);
    expect(getRemainingSeconds(10_000, 8_500)).toBe(2);
    expect(getRemainingSeconds(5_000, 10_000)).toBe(0);
    expect(getRemainingSeconds(Number.NaN, 10_000)).toBe(0);

    expect(isDeadlineExpired(10_000, 10_000)).toBe(true);
    expect(isDeadlineExpired(10_000, 10_001)).toBe(true);
    expect(isDeadlineExpired(10_000, 9_999)).toBe(false);
    expect(isDeadlineExpired(Number.NaN, 10_000)).toBe(true);
  });
});

/* -------------------------------------------------------------------------- */
/*  Report creation, summary & markdown                                       */
/* -------------------------------------------------------------------------- */

describe("report creation and summaries", () => {
  it("builds a canonical report with computed total time and weighted overall", () => {
    const createdAt = "2026-12-16T10:00:00.000Z";
    const session = buildSession({
      trackId: "fullstack-engineer",
      round: "coding",
      count: 2,
      seed: 21,
    });
    const report = createReport({
      id: createReportId(21, Date.parse(createdAt), "fullstack-engineer"),
      createdAt,
      trackId: "fullstack-engineer",
      round: "coding",
      nickname: "  Sam  ",
      questions: session.questions,
      answers: session.questions.map((prompt, index) => ({
        questionId: prompt.id,
        notes: `Answer ${index}`,
        reflection: "  I would test edge cases earlier.  ",
        scores: uniformScores(prompt.round, index === 0 ? 5 : 3),
      })),
      durationSeconds: 421.6,
    });

    expect(report.version).toBe(REPORT_VERSION);
    expect(report.id).toBe(createReportId(21, Date.parse(createdAt), "fullstack-engineer"));
    expect(report.nickname).toBe("Sam");
    expect(report.questions).toHaveLength(2);
    expect(report.totalMinutes).toBe(
      session.questions.reduce((sum, prompt) => sum + prompt.timeMinutes, 0),
    );
    expect(report.durationSeconds).toBe(422);
    expect(report.answers[0].reflection).toBe("I would test edge cases earlier.");
    expect(report.answers[0].notesTruncated).toBeUndefined();
    expect(report.overall).toBe(computeOverallScore([100, 50]));
    expect(report.overall).toBe(75);
    expect(parseReportPayload(report)).toEqual(report);
    expect(createReportId(21, Date.parse(createdAt), "fullstack-engineer")).toMatch(
      /^[A-Za-z0-9_-]{1,64}$/,
    );
    expect(createReportId(22, Date.parse(createdAt), "fullstack-engineer")).not.toBe(report.id);
  });

  it("truncates overlong notes, reflections and nicknames with flags and preserves unicode", () => {
    const longNotes = "a".repeat(MAX_REPORT_NOTES_LENGTH + 25);
    const longReflection = "r".repeat(MAX_REPORT_REFLECTION_LENGTH + 40);
    const report = makeTestReport({
      notes: () => longNotes,
      reflection: () => `  ${longReflection}  `,
      nickname: `  ${"N".repeat(MAX_NICKNAME_LENGTH + 8)}  `,
    });
    expect(report.nickname).toHaveLength(MAX_NICKNAME_LENGTH);
    expect(report.answers[0].notes).toHaveLength(MAX_REPORT_NOTES_LENGTH);
    expect(report.answers[0].notesTruncated).toBe(true);
    expect(report.answers[0].reflection).toHaveLength(MAX_REPORT_REFLECTION_LENGTH);
    expect(report.answers[0].reflectionTruncated).toBe(true);

    const emojiNotes = "🚀".repeat(MAX_REPORT_NOTES_LENGTH + 10);
    const emojiReport = makeTestReport({ notes: () => emojiNotes });
    expect(emojiReport.answers[0].notes).toBe("🚀".repeat(MAX_REPORT_NOTES_LENGTH));
    expect(emojiReport.answers[0].notesTruncated).toBe(true);
    expect(emojiReport.answers[0].notes.length).toBe(MAX_REPORT_NOTES_LENGTH * 2);
    expect(parseReportPayload(emojiReport)).toEqual(emojiReport);

    expect(sanitizeNickname("   ")).toBeUndefined();
    expect(sanitizeNickname(undefined)).toBeUndefined();
    expect(sanitizeNickname("Renée 🚀")).toBe("Renée 🚀");
    expect(() => sanitizeNickname(12)).toThrow();
    expect(truncateUnicode("a🚀b", 2)).toEqual({ text: "a🚀", truncated: true });
    expect(truncateUnicode("short", 10)).toEqual({ text: "short", truncated: false });
    expect(truncateUnicode("abc", 0)).toEqual({ text: "", truncated: true });
  });

  it("validates report inputs strictly", () => {
    const session = buildSession({
      trackId: "frontend-engineer",
      round: "coding",
      count: 2,
      seed: 5,
    });
    const base = {
      id: "report-valid-1",
      createdAt: "2026-12-16T10:00:00.000Z",
      trackId: "frontend-engineer" as TrackId,
      round: "coding" as StudioRoundChoice,
      questions: session.questions,
      answers: session.questions.map((prompt) => ({
        questionId: prompt.id,
        notes: "notes",
        scores: uniformScores(prompt.round, 4),
      })),
      durationSeconds: 100,
    };
    expect(createReport(base).overall).toBe(75);

    expect(() => createReport({ ...base, id: "bad id!" })).toThrow();
    expect(() => createReport({ ...base, id: "" })).toThrow();
    expect(() => createReport({ ...base, createdAt: "yesterday" })).toThrow();
    expect(() => createReport({ ...base, createdAt: "2026-12-16T10:00:00+02:00" })).toThrow();
    expect(() => createReport({ ...base, trackId: "nope" as TrackId })).toThrow(RangeError);
    expect(() => createReport({ ...base, round: "nope" as StudioRoundChoice })).toThrow(RangeError);
    expect(() => createReport({ ...base, durationSeconds: -1 })).toThrow(RangeError);
    expect(() => createReport({ ...base, durationSeconds: Number.NaN })).toThrow(RangeError);
    expect(() => createReport({ ...base, durationSeconds: MAX_DURATION_SECONDS + 1 })).toThrow(
      RangeError,
    );
    expect(() =>
      createReport({ ...base, round: "behavioral", questions: session.questions }),
    ).toThrow(RangeError);
    expect(() => createReport({ ...base, questions: [], answers: [] })).toThrow(RangeError);
    expect(() =>
      createReport({
        ...base,
        questions: [...session.questions, ...session.questions],
        answers: [...base.answers, ...base.answers],
      }),
    ).toThrow();
    expect(() => createReport({ ...base, answers: [base.answers[0]] })).toThrow(RangeError);
    expect(() =>
      createReport({
        ...base,
        answers: [
          base.answers[0],
          { ...base.answers[1], questionId: "unknown-question", scores: uniformScores("coding", 4) },
        ],
      }),
    ).toThrow();
    expect(() =>
      createReport({
        ...base,
        answers: [
          { ...base.answers[0], scores: { ...uniformScores("coding", 4), correctness: 9 } },
          base.answers[1],
        ],
      }),
    ).toThrow(RangeError);
    const incomplete = uniformScores("coding", 4);
    delete incomplete.correctness;
    expect(() =>
      createReport({
        ...base,
        answers: [{ ...base.answers[0], scores: incomplete }, base.answers[1]],
      }),
    ).toThrow(RangeError);
    expect(() =>
      createReport({
        ...base,
        answers: [
          { ...base.answers[0], scores: { ...uniformScores("coding", 4), extra: 3 } },
          base.answers[1],
        ],
      }),
    ).toThrow(RangeError);
    expect(() =>
      createReport({ ...base, answers: [{ ...base.answers[0], notes: 5 as unknown as string }, base.answers[1]] }),
    ).toThrow();
  });

  it("summarizes mixed reports with round scores, criteria breakdown, strengths and growth areas", () => {
    const report = makeTestReport({
      trackId: "fullstack-engineer",
      round: "mixed",
      count: 5,
      seed: 17,
      scores: (prompt, index) => {
        if (prompt.round === "coding") {
          return scoredRow("coding", index === 0 ? [5, 4, 2, 3] : [4, 4, 3, 3]);
        }
        if (prompt.round === "system-design") {
          return scoredRow("system-design", [3, 4, 2, 4, 3]);
        }
        return uniformScores("behavioral", 5);
      },
    });
    const summary = summarizeReport(report);
    expect(summary.overall).toBe(report.overall);
    expect(summary.questions).toHaveLength(5);
    expect(summary.questions.every((item) => item.score >= 0 && item.score <= 100)).toBe(true);
    expect(summary.rounds.map((round) => round.round)).toEqual(
      STUDIO_ROUNDS.filter((round) => report.questions.some((question) => question.round === round)),
    );
    const roundCount = summary.rounds.reduce((sum, round) => sum + round.count, 0);
    expect(roundCount).toBe(5);
    expect(summary.criteria.length).toBeGreaterThanOrEqual(8);
    expect(summary.strengths).toHaveLength(2);
    expect(summary.growthAreas).toHaveLength(2);
    expect(summary.strengths[0].averageScore).toBeGreaterThanOrEqual(
      summary.strengths[1].averageScore,
    );
    expect(summary.growthAreas[0].averageScore).toBeLessThanOrEqual(
      summary.growthAreas[1].averageScore,
    );
    const strengthKeys = new Set(summary.strengths.map((item) => `${item.round}:${item.criterionId}`));
    for (const growth of summary.growthAreas) {
      expect(strengthKeys.has(`${growth.round}:${growth.criterionId}`)).toBe(false);
    }
    expect(JSON.stringify(summarizeReport(JSON.parse(JSON.stringify(report)) as StudioReport))).toBe(
      JSON.stringify(summary),
    );
  });

  it("keeps strengths and growth areas disjoint when every criterion ties", () => {
    const report = makeTestReport({
      trackId: "frontend-engineer",
      round: "coding",
      count: 1,
      seed: 2,
      scores: () => uniformScores("coding", 4),
    });
    const summary = summarizeReport(report);
    expect(summary.overall).toBe(75);
    expect(summary.strengths.map((item) => item.criterionId)).toEqual([
      "problem-solving",
      "correctness",
    ]);
    expect(summary.growthAreas.map((item) => item.criterionId)).toEqual([
      "complexity",
      "testing-communication",
    ]);
    const overlap = summary.growthAreas.filter((growth) =>
      summary.strengths.some(
        (strength) =>
          strength.round === growth.round && strength.criterionId === growth.criterionId,
      ),
    );
    expect(overlap).toEqual([]);
  });

  it("extracts exact strengths and growth areas from known criterion scores", () => {
    const report = makeTestReport({
      trackId: "frontend-engineer",
      round: "coding",
      count: 1,
      seed: 1,
      scores: () => scoredRow("coding", [5, 4, 2, 3]),
    });
    const summary = summarizeReport(report);
    expect(report.overall).toBe(65);
    expect(summary.overall).toBe(65);
    expect(summary.rounds).toEqual([
      { round: "coding", label: "Coding", score: 65, count: 1 },
    ]);
    expect(summary.strengths.map((item) => item.criterionId)).toEqual([
      "problem-solving",
      "correctness",
    ]);
    expect(summary.strengths.map((item) => item.averageScore)).toEqual([5, 4]);
    expect(summary.growthAreas.map((item) => item.criterionId)).toEqual([
      "complexity",
      "testing-communication",
    ]);
    expect(summary.growthAreas.map((item) => item.averageScore)).toEqual([2, 3]);
    expect(summary.criteria.map((item) => item.percent)).toEqual([100, 75, 25, 50]);
  });

  it("renders a downloadable markdown report", () => {
    const report = makeTestReport({
      trackId: "frontend-engineer",
      round: "coding",
      count: 1,
      seed: 1,
      nickname: "Renée 🚀",
      notes: () => "# Notes\n\nUse a hash map | check edges.",
      reflection: () => "Talk about complexity sooner.",
      scores: () => scoredRow("coding", [5, 4, 2, 3]),
    });
    const markdown = reportToMarkdown(report);
    expect(markdown).toContain("# Mock Interview Report — Frontend Engineer");
    expect(markdown).toContain("**Prepared for:** Renée 🚀");
    expect(markdown).toContain("**Overall self-assessed score:** 65/100");
    expect(markdown).toContain("## Round scores");
    expect(markdown).toContain("## Criterion breakdown");
    expect(markdown).toContain("## Strengths");
    expect(markdown).toContain("## Growth areas");
    expect(markdown).toContain("Talk about complexity sooner.");
    expect(markdown).toContain("Use a hash map | check edges.");
    expect(markdown).toContain("not a hiring prediction");
    expect(markdown).toContain("| Criterion | Weight | Score | Anchor |");
    expect(markdown.endsWith("\n")).toBe(true);
  });
});

/* -------------------------------------------------------------------------- */
/*  Share encoding & URL helpers                                              */
/* -------------------------------------------------------------------------- */

describe("shareable report encoding", () => {
  it("round-trips a report with unicode notes, reflections and nickname through base64url", () => {
    const report = makeTestReport({
      trackId: "systems-infra-engineer",
      round: "mixed",
      count: 4,
      seed: 31,
      nickname: "Renée 🚀",
      notes: (_prompt, index) =>
        `Plan ${index} — café ☕\n\n- estimate QPS\n- partition "logs" & retries\n- emoji: 🧪🔁`,
      reflection: () => "Remember to mention backpressure and observability.",
      scores: (prompt) => uniformScores(prompt.round, 4),
      durationSeconds: 1234,
    });
    const token = encodeReport(report);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token).not.toContain("=");
    expect(token.length).toBeLessThanOrEqual(MAX_SHARED_REPORT_LENGTH);
    expect(encodeReport(report)).toBe(token);
    const decoded = decodeReport(token);
    expect(decoded).toEqual(report);
    expect(decodeReport(token)).toEqual(decoded);
    expect(isValidShareToken(token)).toBe(true);
  });

  it("truncates notes and reflections to fit MAX_SHARED_REPORT_LENGTH without mutating the input", () => {
    const hugeNotes = "🧪".repeat(MAX_REPORT_NOTES_LENGTH);
    const hugeReflection = "🧭".repeat(MAX_REPORT_REFLECTION_LENGTH);
    const report = makeTestReport({
      trackId: "fullstack-engineer",
      round: "coding",
      count: 5,
      seed: 8,
      notes: () => hugeNotes,
      reflection: () => hugeReflection,
    });
    const snapshot = JSON.stringify(report);
    const token = encodeReport(report);
    expect(token.length).toBeLessThanOrEqual(MAX_SHARED_REPORT_LENGTH);
    expect(JSON.stringify(report)).toBe(snapshot);
    const decoded = decodeReport(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.answers).toHaveLength(5);
    expect(decoded?.overall).toBe(report.overall);
    expect(decoded?.nickname).toBe(report.nickname);
    const trimmed = decoded?.answers.some(
      (answer, index) =>
        answer.notes !== report.answers[index].notes ||
        answer.notesTruncated === true ||
        answer.reflection !== report.answers[index].reflection,
    );
    expect(trimmed).toBe(true);
    for (const answer of decoded?.answers ?? []) {
      const codePoints = Array.from(answer.notes).length;
      expect(codePoints).toBeLessThanOrEqual(MAX_REPORT_NOTES_LENGTH);
      expect(answer.notes).toBe("🧪".repeat(codePoints));
    }
  });

  it("drops unknown properties (never carrying PII) and rejects unsupported payloads on encode", () => {
    const report = makeTestReport({ seed: 3, count: 1 });
    const withPii = {
      ...report,
      email: "person@example.com",
      answers: report.answers.map((answer) => ({
        ...answer,
        email: "person@example.com",
        candidateName: "Private Person",
      })),
    } as unknown as StudioReport;
    const token = encodeReport(withPii);
    const decoded = decodeReport(token);
    expect(decoded).toEqual(report);
    const rawJson = Buffer.from(token, "base64url").toString("utf8");
    expect(rawJson).not.toContain("person@example.com");
    expect(rawJson).not.toContain("email");
    expect(rawJson).not.toContain("Private Person");
    expect(Object.keys(decoded ?? {}).sort()).toEqual(
      [
        "answers",
        "createdAt",
        "durationSeconds",
        "id",
        "overall",
        "questions",
        "round",
        "totalMinutes",
        "trackId",
        "version",
      ].sort(),
    );

    expect(() => encodeReport({ ...report, version: 2 } as unknown as StudioReport)).toThrow(
      RangeError,
    );
    expect(() =>
      encodeReport({
        ...report,
        answers: [
          {
            ...report.answers[0],
            scores: { ...report.answers[0].scores, correctness: 6 },
          },
        ],
      } as unknown as StudioReport),
    ).toThrow();
    expect(() =>
      encodeReport({ ...report, trackId: "unknown" as TrackId } as unknown as StudioReport),
    ).toThrow(RangeError);
  });

  it("decodes strictly and rejects malformed, oversized, unsupported or tampered payloads", () => {
    const report = makeTestReport({ trackId: "backend-engineer", round: "coding", count: 1, seed: 9 });
    const valid = toRawPayload(report);
    expect(decodeReport(encodeRawPayload(report))).toEqual(report);

    expect(decodeReport(null)).toBeNull();
    expect(decodeReport(undefined)).toBeNull();
    expect(decodeReport("")).toBeNull();
    expect(decodeReport("not valid!")).toBeNull();
    expect(decodeReport("A")).toBeNull();
    expect(decodeReport(`${encodeReport(report)}=`)).toBeNull();
    expect(decodeReport("a".repeat(MAX_SHARED_REPORT_LENGTH + 1))).toBeNull();
    expect(decodeReport(Buffer.from("not json").toString("base64url"))).toBeNull();
    expect(decodeReport(Buffer.from("[]").toString("base64url"))).toBeNull();
    expect(decodeReport(Buffer.from("{}").toString("base64url"))).toBeNull();
    expect(decodeReport(Buffer.from([0xff, 0xfe, 0xfd]).toString("base64url"))).toBeNull();
    // Non-canonical base64url (extra trailing bits) should be rejected.
    expect(decodeReport(`${encodeRawPayload(report)}A`)).toBeNull();

    const reject = (mutate: (payload: Record<string, unknown>) => void, token?: string) => {
      const copy = toRawPayload(report);
      mutate(copy);
      expect(decodeReport(token ?? encodeRawPayload(copy))).toBeNull();
    };

    reject((payload) => {
      payload.version = 2;
    });
    reject((payload) => {
      payload.trackId = "space-force";
    });
    reject((payload) => {
      payload.round = "phone-screen";
    });
    reject((payload) => {
      payload.id = "bad id!";
    });
    reject((payload) => {
      payload.createdAt = "2026-12-16";
    });
    reject((payload) => {
      payload.nickname = " leading";
    });
    reject((payload) => {
      payload.nickname = "N".repeat(MAX_NICKNAME_LENGTH + 1);
    });
    reject((payload) => {
      payload.email = "person@example.com";
    });
    reject((payload) => {
      payload.overall = (payload.overall as number) + 1;
    });
    reject((payload) => {
      payload.totalMinutes = (payload.totalMinutes as number) + 5;
    });
    reject((payload) => {
      payload.durationSeconds = -1;
    });
    reject((payload) => {
      payload.durationSeconds = MAX_DURATION_SECONDS + 1;
    });
    reject((payload) => {
      payload.questions = [];
      payload.answers = [];
    });
    reject((payload) => {
      const questions = payload.questions as Array<Record<string, unknown>>;
      questions[0].timeMinutes = 0;
    });
    reject((payload) => {
      const questions = payload.questions as Array<Record<string, unknown>>;
      questions[0].round = "behavioral";
    });
    reject((payload) => {
      (payload.answers as Array<Record<string, unknown>>).pop();
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      answers[0].questionId = "someone-elses-question";
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      answers[0].notes = "🧪".repeat(MAX_REPORT_NOTES_LENGTH + 1);
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      answers[0].notesTruncated = "yes";
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      answers[0].reflectionTruncated = true;
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      const scores = answers[0].scores as Record<string, unknown>;
      scores.correctness = 6;
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      const scores = answers[0].scores as Record<string, unknown>;
      delete scores.correctness;
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      const scores = answers[0].scores as Record<string, unknown>;
      scores.unknown = 3;
    });
    reject((payload) => {
      const answers = payload.answers as Array<Record<string, unknown>>;
      (answers[0] as Record<string, unknown>).email = "person@example.com";
    });

    const tampered = encodeReport(report);
    expect(decodeReport(`${tampered.slice(0, -2)}xx`)).not.toEqual(report);
  });

  it("builds and parses share URLs/hashes safely without browser globals", () => {
    const report = makeTestReport({ seed: 12, count: 1 });
    const token = encodeReport(report);
    const hash = buildReportHash(token);
    expect(hash).toBe(`#r=${token}`);
    expect(buildReportPath(token)).toBe(`${REPORT_ROUTE_PATH}#r=${token}`);
    expect(buildReportPath(token).startsWith("/mock-interview/studio/report#r=")).toBe(true);
    expect(buildReportShareUrl("https://cscosmos.example/", token)).toBe(
      `https://cscosmos.example${REPORT_ROUTE_PATH}#r=${token}`,
    );
    expect(buildReportShareUrl("https://cscosmos.example///", token)).toBe(
      `https://cscosmos.example${REPORT_ROUTE_PATH}#r=${token}`,
    );
    expect(buildReportShareUrl("", token)).toBe(`${REPORT_ROUTE_PATH}#r=${token}`);
    expect(() => buildReportHash("bad token!")).toThrow(RangeError);
    expect(() => buildReportPath("")).toThrow(RangeError);
    expect(() => buildReportShareUrl("https://x.test", "a".repeat(MAX_SHARED_REPORT_LENGTH + 1))).toThrow(
      RangeError,
    );

    expect(extractReportTokenFromHash(hash)).toBe(token);
    expect(extractReportTokenFromHash(`r=${token}`)).toBe(token);
    expect(extractReportTokenFromHash("")).toBeNull();
    expect(extractReportTokenFromHash(null)).toBeNull();
    expect(extractReportTokenFromHash("#other=1")).toBeNull();
    expect(extractReportTokenFromHash("#r=bad token")).toBeNull();
    expect(extractReportTokenFromHash(`#r=${"a".repeat(MAX_SHARED_REPORT_LENGTH + 1)}`)).toBeNull();

    expect(extractReportTokenFromSearch(`?r=${token}&utm=studio`)).toBe(token);
    expect(extractReportTokenFromSearch(`r=${token}`)).toBe(token);
    expect(extractReportTokenFromSearch("")).toBeNull();
    expect(extractReportTokenFromSearch("?r=bad%20token")).toBeNull();
    expect(extractReportTokenFromSearch(null)).toBeNull();

    expect(extractReportToken(hash, "?r=other")).toBe(token);
    expect(extractReportToken("", `?r=${token}`)).toBe(token);
    expect(extractReportToken("", "")).toBeNull();
    expect(parseSharedReport(hash)).toEqual(report);
    expect(parseSharedReport("", `?r=${token}`)).toEqual(report);
    expect(parseSharedReport("#r=abc")).toBeNull();
    expect(parseSharedReport("", "")).toBeNull();
    expect(parseSharedReport(null, null)).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*  Voice metrics & optional AI feedback in reports                           */
/* -------------------------------------------------------------------------- */

describe("voice delivery metrics and AI feedback in reports", () => {
  const sampleVoice: VoiceMetrics = {
    wordCount: 86,
    speakingSeconds: 42.5,
    wordsPerMinute: 121,
    fillerCounts: { um: 2, like: 1, "you know": 1 },
    fillerTotal: 4,
    longestSentenceWords: 19,
    pauseCount: 2,
  };
  const sampleFeedback =
    "Strength: clear structure.\nGrowth area: quantify impact.\nNext step: add one metric per story.";

  it("round-trips optional voice metrics and AI feedback per answer", () => {
    const report = makeTestReport({
      trackId: "backend-engineer",
      round: "mixed",
      count: 2,
      seed: 77,
      voice: (_prompt, index) => (index === 0 ? sampleVoice : undefined),
      aiFeedback: () => sampleFeedback,
    });
    expect(report.answers[0].voice).toEqual(sampleVoice);
    expect("voice" in report.answers[1]).toBe(false);
    expect(report.answers[0].aiFeedback).toBe(sampleFeedback);
    expect(report.answers[1].aiFeedback).toBe(sampleFeedback);

    const token = encodeReport(report);
    expect(token.length).toBeLessThanOrEqual(MAX_SHARED_REPORT_LENGTH);
    const decoded = decodeReport(token);
    expect(decoded).toEqual(report);
    expect(decoded?.answers[0].voice).toEqual(sampleVoice);
    expect(decoded?.answers[0].aiFeedback).toBe(sampleFeedback);

    const markdown = reportToMarkdown(report);
    expect(markdown).toContain("**Voice delivery**");
    expect(markdown).toContain("121 wpm");
    expect(markdown).toContain("um ×2");
    expect(markdown).toContain("**AI feedback (BYO key)**");
    expect(markdown).toContain("Strength: clear structure.");
  });

  it("keeps older report links without voice or AI fields unchanged", () => {
    const legacyReport = makeTestReport({ seed: 13, count: 1 });
    const legacyRaw = toRawPayload(legacyReport);
    expect(legacyRaw.voice).toBeUndefined();
    const legacyToken = encodeRawPayload(legacyRaw);
    const decoded = decodeReport(legacyToken);
    expect(decoded).toEqual(legacyReport);
    expect(decoded?.answers[0]).not.toHaveProperty("voice");
    expect(decoded?.answers[0]).not.toHaveProperty("aiFeedback");
    expect(decoded?.answers[0]).not.toHaveProperty("aiFeedbackTruncated");

    const reEncoded = encodeReport(decoded as StudioReport);
    const rawJson = Buffer.from(reEncoded, "base64url").toString("utf8");
    expect(rawJson).not.toContain("voice");
    expect(rawJson).not.toContain("aiFeedback");
    expect(decodeReport(reEncoded)).toEqual(legacyReport);
  });

  it("truncates overlong AI feedback and sanitizes voice metrics without carrying PII", () => {
    const hugeFeedback = `🧭${"x".repeat(MAX_REPORT_AI_FEEDBACK_LENGTH + 50)}`;
    const report = makeTestReport({
      seed: 21,
      count: 1,
      aiFeedback: () => hugeFeedback,
      voice: () => sampleVoice,
    });
    expect(Array.from(report.answers[0].aiFeedback ?? "").length).toBe(
      MAX_REPORT_AI_FEEDBACK_LENGTH,
    );
    expect(report.answers[0].aiFeedbackTruncated).toBe(true);

    const tampered = {
      ...report,
      answers: report.answers.map((answer) => ({
        ...answer,
        voice: {
          ...sampleVoice,
          transcript: "Private transcript words",
          email: "person@example.com",
          fillerCounts: { um: 2, secret: 99 },
        },
      })),
    } as unknown as StudioReport;
    const token = encodeReport(tampered);
    const decoded = decodeReport(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.answers[0].voice).toEqual({
      ...sampleVoice,
      fillerCounts: { um: 2 },
    });
    const rawJson = Buffer.from(token, "base64url").toString("utf8");
    expect(rawJson).not.toContain("Private transcript words");
    expect(rawJson).not.toContain("person@example.com");
    expect(rawJson).not.toContain("secret");
  });

  it("keeps the shared link cap with voice, AI feedback, notes and reflections all populated", () => {
    const hugeNotes = "🧪".repeat(MAX_REPORT_NOTES_LENGTH);
    const hugeReflection = "🧭".repeat(MAX_REPORT_REFLECTION_LENGTH);
    const feedback = "feedback ".repeat(300).slice(0, MAX_REPORT_AI_FEEDBACK_LENGTH);
    const report = makeTestReport({
      trackId: "fullstack-engineer",
      round: "mixed",
      count: 5,
      seed: 9,
      notes: () => hugeNotes,
      reflection: () => hugeReflection,
      aiFeedback: () => feedback,
      voice: () => sampleVoice,
    });
    const snapshot = JSON.stringify(report);
    const token = encodeReport(report);
    expect(token.length).toBeLessThanOrEqual(MAX_SHARED_REPORT_LENGTH);
    expect(JSON.stringify(report)).toBe(snapshot);
    const decoded = decodeReport(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.answers).toHaveLength(5);
    expect(decoded?.overall).toBe(report.overall);
    expect(decoded?.answers[0].voice).toEqual(sampleVoice);
    const trimmed = decoded?.answers.some(
      (answer) =>
        answer.aiFeedbackTruncated === true ||
        answer.notesTruncated === true ||
        answer.reflectionTruncated === true ||
        answer.aiFeedback !== report.answers[0].aiFeedback,
    );
    expect(trimmed).toBe(true);
    for (const answer of decoded?.answers ?? []) {
      expect(Array.from(answer.aiFeedback ?? "").length).toBeLessThanOrEqual(
        MAX_REPORT_AI_FEEDBACK_LENGTH,
      );
      expect(Array.from(answer.notes).length).toBeLessThanOrEqual(MAX_REPORT_NOTES_LENGTH);
    }
  });

  it("strictly rejects malformed voice or AI feedback fields in shared payloads", () => {
    const report = makeTestReport({
      seed: 30,
      count: 1,
      voice: () => sampleVoice,
      aiFeedback: () => sampleFeedback,
    });
    const reject = (mutate: (answer: Record<string, unknown>) => void) => {
      const copy = toRawPayload(report);
      const answer = (copy.answers as Array<Record<string, unknown>>)[0];
      mutate(answer);
      expect(decodeReport(encodeRawPayload(copy))).toBeNull();
    };

    reject((answer) => {
      const voice = answer.voice as Record<string, unknown>;
      voice.unknown = 1;
    });
    reject((answer) => {
      const voice = answer.voice as Record<string, unknown>;
      (voice.fillerCounts as Record<string, unknown>).secret = 1;
    });
    reject((answer) => {
      const voice = answer.voice as Record<string, unknown>;
      voice.wordCount = -1;
    });
    reject((answer) => {
      const voice = answer.voice as Record<string, unknown>;
      voice.wordsPerMinute = 999_999_999;
    });
    reject((answer) => {
      const voice = answer.voice as Record<string, unknown>;
      voice.speakingSeconds = "42";
    });
    reject((answer) => {
      answer.voice = "not metrics";
    });
    reject((answer) => {
      answer.aiFeedback = "x".repeat(MAX_REPORT_AI_FEEDBACK_LENGTH + 1);
    });
    reject((answer) => {
      answer.aiFeedback = 42;
    });
    reject((answer) => {
      delete answer.aiFeedback;
      answer.aiFeedbackTruncated = true;
    });
    reject((answer) => {
      answer.aiFeedbackTruncated = "yes";
    });
  });

  it("accepts computed metrics with optional fields and omits empty AI feedback", () => {
    const metrics = computeVoiceMetrics({
      transcript: "um I would use a queue to smooth bursts.",
      recordingSeconds: 15,
      segments: [
        { startSeconds: 0, endSeconds: 6 },
        { startSeconds: 8, endSeconds: 15 },
      ],
    });
    const report = makeTestReport({
      seed: 31,
      count: 1,
      voice: () => metrics,
      aiFeedback: () => "   ",
    });
    expect(report.answers[0].voice).toEqual(metrics);
    expect("aiFeedback" in report.answers[0]).toBe(false);
    expect(decodeReport(encodeReport(report))?.answers[0].voice).toEqual(metrics);
  });
});

/* -------------------------------------------------------------------------- */
/*  Local history storage                                                     */
/* -------------------------------------------------------------------------- */

describe("local history storage", () => {
  function makeHistoryReport(index: number, seed = 100 + index): StudioReport {
    const createdAt = new Date(Date.UTC(2026, 0, 1, 0, 0, 0) + index * 3_600_000).toISOString();
    return makeTestReport({
      id: `report-history-${index}`,
      seed,
      createdAt,
      count: 1,
      trackId: index % 2 === 0 ? "frontend-engineer" : "backend-engineer",
    });
  }

  it("exposes the versioned storage key", () => {
    expect(HISTORY_STORAGE_KEY).toBe("cscosmos:interview-studio:history:v1");
    expect(MAX_HISTORY_REPORTS).toBe(10);
  });

  it("parses malformed or unexpected history payloads safely", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory(undefined)).toEqual([]);
    expect(parseHistory("")).toEqual([]);
    expect(parseHistory("   ")).toEqual([]);
    expect(parseHistory("not json")).toEqual([]);
    expect(parseHistory("{}")).toEqual([]);
    expect(parseHistory("42")).toEqual([]);
    expect(parseHistory('"hello"')).toEqual([]);
    expect(parseHistory("[]")).toEqual([]);
    expect(parseHistory("[null, 1, \"x\", {}]")).toEqual([]);
  });

  it("round-trips serialized reports, drops invalid entries and sorts newest first", () => {
    const reports = [makeHistoryReport(1), makeHistoryReport(3), makeHistoryReport(2)];
    const serialized = serializeHistory(reports);
    const parsed = parseHistory(serialized);
    expect(parsed.map((report) => report.id)).toEqual([
      "report-history-3",
      "report-history-2",
      "report-history-1",
    ]);
    expect(parsed[0]).toEqual(reports[1]);

    const raw = JSON.stringify([
      reports[0],
      { ...reports[1], overall: 999 },
      reports[1],
      "garbage",
      { nope: true },
    ]);
    const mixed = parseHistory(raw);
    expect(mixed.map((report) => report.id)).toEqual(["report-history-3", "report-history-1"]);

    const dirty = [reports[0], { bad: true } as unknown as StudioReport, reports[2]];
    expect(parseHistory(serializeHistory(dirty)).map((report) => report.id)).toEqual([
      "report-history-2",
      "report-history-1",
    ]);
  });

  it("caps stored reports at 10, keeping the newest and preferring the latest duplicate", () => {
    const reports: StudioReport[] = [];
    for (let index = 0; index < 13; index += 1) reports.push(makeHistoryReport(index));
    const serialized = serializeHistory(reports);
    const parsed = parseHistory(serialized);
    expect(parsed).toHaveLength(MAX_HISTORY_REPORTS);
    expect(parsed[0].id).toBe("report-history-12");
    expect(parsed[9].id).toBe("report-history-3");
    expect(parsed.some((report) => report.id === "report-history-0")).toBe(false);

    const replaced = makeHistoryReport(5, 999);
    const serializedDup = serializeHistory([reports[5], ...reports]);
    const parsedDup = parseHistory(serializedDup);
    expect(parsedDup).toHaveLength(MAX_HISTORY_REPORTS);
    expect(replaced.id).toBe("report-history-5");
  });

  it("adds and removes reports immutably with dedupe, sorting and capping", () => {
    let final: StudioReport[] = [];
    for (let index = 0; index < 12; index += 1) {
      final = addHistoryReport(final, makeHistoryReport(index));
    }
    expect(final).toHaveLength(MAX_HISTORY_REPORTS);
    expect(final[0].id).toBe("report-history-11");
    expect(final.some((report) => report.id === "report-history-0")).toBe(false);

    const replacementCandidate = makeHistoryReport(11, 777);
    const replaced = addHistoryReport(final, replacementCandidate);
    expect(replaced).toHaveLength(MAX_HISTORY_REPORTS);
    const replacedMatches = replaced.filter((report) => report.id === "report-history-11");
    expect(replacedMatches).toHaveLength(1);
    expect(replacedMatches[0]).toEqual(replacementCandidate);

    const removed = removeHistoryReport(replaced, "report-history-11");
    expect(removed).toHaveLength(MAX_HISTORY_REPORTS - 1);
    expect(removed.some((report) => report.id === "report-history-11")).toBe(false);
    expect(replaced).toHaveLength(MAX_HISTORY_REPORTS);
    expect(() => addHistoryReport(final, { nope: true } as unknown as StudioReport)).toThrow();
  });

  it("keeps loadHistory/saveHistory SSR-safe and handles localStorage failures", () => {
    expect(loadHistory()).toEqual([]);
    expect(saveHistory([])).toBe(false);

    try {
      const storage = writeStorage();
      vi.stubGlobal("window", { localStorage: storage });
      const report = makeHistoryReport(2);
      expect(saveHistory([report])).toBe(true);
      expect(storage.getItem(HISTORY_STORAGE_KEY)).toBe(serializeHistory([report]));
      expect(loadHistory()).toEqual([report]);

      storage.setItem(HISTORY_STORAGE_KEY, "{broken json");
      expect(loadHistory()).toEqual([]);

      vi.stubGlobal("window", { localStorage: writeStorage({}, true) });
      expect(saveHistory([report])).toBe(false);
      expect(() => {
        vi.stubGlobal("window", {
          get localStorage() {
            throw new Error("SecurityError");
          },
        });
        expect(loadHistory()).toEqual([]);
        expect(saveHistory([report])).toBe(false);
      }).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
