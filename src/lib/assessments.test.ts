import { describe, expect, it } from "vitest";
import {
  ASSESSMENT_TRACKS,
  buildAssessmentSession,
  createSeededRng,
  getAssessmentTrack,
  getPublicAssessmentTracks,
  getSourceQuestions,
  isPassing,
  isValidSeed,
  parseSubmissionBody,
  percentScore,
  scoreAssessment,
  shuffleOptions,
  shuffleWithRng,
  toPublicSession,
  type AssessmentInstance,
} from "./assessments";

const SEED_A = "seed-alpha-0001";
const SEED_B = "seed-bravo-0002";

function correctAnswers(instance: AssessmentInstance) {
  return instance.questions.map((question) => ({
    questionId: question.id,
    selectedIndex: question.correctIndex,
  }));
}

describe("assessment tracks", () => {
  it("exposes public metadata for four distinct tracks", () => {
    const tracks = getPublicAssessmentTracks();
    expect(tracks).toHaveLength(4);
    expect(new Set(tracks.map((track) => track.slug)).size).toBe(tracks.length);

    for (const track of tracks) {
      expect(track.title.length).toBeGreaterThan(0);
      expect(track.description.length).toBeGreaterThan(0);
      expect(track.questionCount).toBeGreaterThanOrEqual(5);
      expect(track.timeLimitSeconds).toBeGreaterThan(0);
      expect(track.passPercent).toBeGreaterThanOrEqual(50);
      expect(track.passPercent).toBeLessThanOrEqual(100);
      expect(track.topics.length).toBeGreaterThan(0);
      expect(Object.keys(track)).not.toContain("sources");
    }
  });

  it("includes the expected four track slugs and pass thresholds", () => {
    expect(ASSESSMENT_TRACKS.map((track) => track.slug)).toEqual([
      "core-cs-foundations",
      "operating-systems-networks",
      "programming-databases",
      "web-security-protocols",
    ]);
    expect(getAssessmentTrack("core-cs-foundations")?.passPercent).toBe(70);
    expect(getAssessmentTrack("web-security-protocols")?.passPercent).toBe(80);
    expect(getAssessmentTrack("does-not-exist")).toBeUndefined();
  });

  it("normalizes every source bank into valid, unique questions with explanations", () => {
    for (const track of ASSESSMENT_TRACKS) {
      let total = 0;
      for (const source of track.sources) {
        const pool = getSourceQuestions(source);
        expect(pool.length).toBeGreaterThan(0);
        total += pool.length;
        const ids = new Set<string>();
        for (const question of pool) {
          expect(ids.has(question.id)).toBe(false);
          ids.add(question.id);
          expect(question.id.startsWith(`${source}:`)).toBe(true);
          expect(question.prompt.length).toBeGreaterThan(0);
          expect(question.options.length).toBeGreaterThanOrEqual(2);
          expect(question.options.every((option) => option.length > 0)).toBe(true);
          expect(Number.isInteger(question.correctIndex)).toBe(true);
          expect(question.correctIndex).toBeGreaterThanOrEqual(0);
          expect(question.correctIndex).toBeLessThan(question.options.length);
          expect(question.explanation.length).toBeGreaterThan(0);
        }
      }
      expect(total).toBeGreaterThanOrEqual(track.questionCount);
    }
  });
});

describe("seeded selection and shuffle", () => {
  it("is deterministic for the same slug and seed", () => {
    const first = buildAssessmentSession("core-cs-foundations", SEED_A);
    const second = buildAssessmentSession("core-cs-foundations", SEED_A);
    expect(first).not.toBeNull();
    expect(first).toEqual(second);
  });

  it("changes question order/content across seeds", () => {
    const first = buildAssessmentSession("core-cs-foundations", SEED_A);
    const second = buildAssessmentSession("core-cs-foundations", SEED_B);
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    const firstIds = first!.questions.map((question) => question.id).join("|");
    const secondIds = second!.questions.map((question) => question.id).join("|");
    expect(firstIds).not.toBe(secondIds);
  });

  it("selects the configured question count without duplicates and balances sources", () => {
    for (const track of ASSESSMENT_TRACKS) {
      const instance = buildAssessmentSession(track.slug, SEED_A);
      expect(instance).not.toBeNull();
      expect(instance!.questions).toHaveLength(track.questionCount);
      expect(new Set(instance!.questions.map((question) => question.id)).size).toBe(
        track.questionCount
      );

      const counts = new Map<string, number>();
      for (const question of instance!.questions) {
        counts.set(question.source, (counts.get(question.source) ?? 0) + 1);
      }
      for (const source of track.sources) {
        expect(counts.get(source) ?? 0).toBeGreaterThanOrEqual(1);
      }
      const spread = Math.max(...counts.values()) - Math.min(...counts.values());
      expect(spread).toBeLessThanOrEqual(1);
    }
  });

  it("shuffles options server-side and remaps the correct answer index", () => {
    for (const track of ASSESSMENT_TRACKS) {
      const instance = buildAssessmentSession(track.slug, SEED_A);
      expect(instance).not.toBeNull();
      let sawReordered = false;

      for (const question of instance!.questions) {
        const original = getSourceQuestions(question.source).find(
          (sourceQuestion) => sourceQuestion.id === question.id
        );
        expect(original).toBeDefined();
        expect([...question.options].sort()).toEqual([...original!.options].sort());
        expect(question.options[question.correctIndex]).toBe(
          original!.options[original!.correctIndex]
        );
        if (question.options.join("|") !== original!.options.join("|")) {
          sawReordered = true;
        }
      }

      expect(sawReordered).toBe(true);
    }
  });

  it("shuffle helpers preserve items and remain deterministic", () => {
    const rng = createSeededRng("shuffle-test");
    const items = [1, 2, 3, 4, 5, 6];
    const shuffled = shuffleWithRng(items, rng);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6]);

    const first = shuffleWithRng(["a", "b", "c", "d"], createSeededRng("same"));
    const second = shuffleWithRng(["a", "b", "c", "d"], createSeededRng("same"));
    expect(first).toEqual(second);

    const ordered = shuffleOptions(["zero", "one", "two", "three"], 2, createSeededRng("opts"));
    expect([...ordered.options].sort()).toEqual(["one", "three", "two", "zero"]);
    expect(ordered.options[ordered.correctIndex]).toBe("two");
  });

  it("returns null for unknown slugs or invalid seeds", () => {
    expect(buildAssessmentSession("missing-track", SEED_A)).toBeNull();
    expect(buildAssessmentSession("core-cs-foundations", "x")).toBeNull();
    expect(buildAssessmentSession("core-cs-foundations", "has spaces")).toBeNull();
  });

  it("strips answers, explanations, and source metadata from public sessions", () => {
    const instance = buildAssessmentSession("programming-databases", SEED_A)!;
    const publicSession = toPublicSession(instance);
    const serialized = JSON.stringify(publicSession);

    expect(publicSession.seed).toBe(SEED_A);
    expect(publicSession.questions).toHaveLength(instance.questions.length);
    expect(serialized).not.toContain("correctIndex");
    expect(serialized).not.toContain("explanation");
    expect(serialized).not.toContain('"source":');
    for (const question of publicSession.questions) {
      expect(Object.keys(question)).not.toContain("correctIndex");
      expect(Object.keys(question)).not.toContain("explanation");
      expect(Object.keys(question)).not.toContain("source");
    }
  });
});

describe("scoring and thresholds", () => {
  it("scores all-correct and all-wrong submissions", () => {
    const track = getAssessmentTrack("core-cs-foundations")!;
    const instance = buildAssessmentSession(track.slug, SEED_A)!;

    const perfect = scoreAssessment(track.slug, SEED_A, correctAnswers(instance))!;
    expect(perfect.score).toBe(track.questionCount);
    expect(perfect.total).toBe(track.questionCount);
    expect(perfect.percent).toBe(100);
    expect(perfect.passed).toBe(true);
    expect(perfect.review.every((item) => item.correct)).toBe(true);
    expect(perfect.review.every((item) => item.explanation.length > 0)).toBe(true);
    expect(perfect.review.map((item) => item.correctIndex)).toEqual(
      instance.questions.map((question) => question.correctIndex)
    );

    const allWrong = scoreAssessment(
      track.slug,
      SEED_A,
      instance.questions.map((question) => ({
        questionId: question.id,
        selectedIndex: (question.correctIndex + 1) % question.options.length,
      }))
    )!;
    expect(allWrong.score).toBe(0);
    expect(allWrong.percent).toBe(0);
    expect(allWrong.passed).toBe(false);
    expect(allWrong.review.every((item) => !item.correct)).toBe(true);
  });

  it("treats missing, null, and out-of-range answers as incorrect", () => {
    const track = getAssessmentTrack("programming-databases")!;
    const instance = buildAssessmentSession(track.slug, SEED_A)!;
    const answers = correctAnswers(instance).map((answer, index) => {
      if (index === 0) return { questionId: answer.questionId, selectedIndex: null };
      if (index === 1) return { questionId: answer.questionId, selectedIndex: 99 };
      if (index === 2) return null;
      return answer;
    }).filter((answer): answer is { questionId: string; selectedIndex: number | null } => answer !== null);

    const result = scoreAssessment(track.slug, SEED_A, answers)!;
    expect(result.score).toBe(track.questionCount - 3);
    expect(result.review[0].selectedIndex).toBeNull();
    expect(result.review[1].selectedIndex).toBeNull();
    expect(result.review[2].selectedIndex).toBeNull();
    expect(result.review.slice(0, 3).every((item) => !item.correct)).toBe(true);
    expect(result.review.slice(3).every((item) => item.correct)).toBe(true);
  });

  it("applies the pass threshold exactly at the boundary", () => {
    expect(isPassing(7, 10, 70)).toBe(true);
    expect(isPassing(6, 10, 70)).toBe(false);
    expect(isPassing(8, 10, 80)).toBe(true);
    expect(isPassing(7, 10, 80)).toBe(false);
    expect(isPassing(0, 0, 70)).toBe(false);
    expect(percentScore(7, 10)).toBe(70);
    expect(percentScore(2, 3)).toBe(67);
    expect(percentScore(1, 0)).toBe(0);
  });

  it("passes or fails sessions according to each track pass mark", () => {
    const web = getAssessmentTrack("web-security-protocols")!;
    const instance = buildAssessmentSession(web.slug, SEED_B)!;
    const sevenCorrect = correctAnswers(instance).map((answer, index) =>
      index < 7
        ? answer
        : {
            questionId: answer.questionId,
            selectedIndex: (instance.questions[index].correctIndex + 1) % instance.questions[index].options.length,
          }
    );
    const result = scoreAssessment(web.slug, SEED_B, sevenCorrect)!;
    expect(result.score).toBe(7);
    expect(result.percent).toBe(70);
    expect(result.passPercent).toBe(80);
    expect(result.passed).toBe(false);

    const eightCorrect = sevenCorrect.map((answer, index) =>
      index === 7
        ? { questionId: answer.questionId, selectedIndex: instance.questions[index].correctIndex }
        : answer
    );
    const passed = scoreAssessment(web.slug, SEED_B, eightCorrect)!;
    expect(passed.score).toBe(8);
    expect(passed.passed).toBe(true);
  });

  it("returns null when scoring an unknown track or invalid seed", () => {
    expect(scoreAssessment("nope", SEED_A, [])).toBeNull();
    expect(scoreAssessment("core-cs-foundations", "bad seed", [])).toBeNull();
  });
});

describe("submission validation", () => {
  it("validates seeds", () => {
    expect(isValidSeed(SEED_A)).toBe(true);
    expect(isValidSeed("abcd")).toBe(true);
    expect(isValidSeed("abc")).toBe(false);
    expect(isValidSeed("bad seed")).toBe(false);
    expect(isValidSeed("x".repeat(65))).toBe(false);
    expect(isValidSeed(1234)).toBe(false);
    expect(isValidSeed(null)).toBe(false);
  });

  it("parses valid submission payloads", () => {
    const parsed = parseSubmissionBody({
      seed: SEED_A,
      answers: [
        { questionId: "core:q1", selectedIndex: 2 },
        { questionId: "core:q2", selectedIndex: null },
      ],
    });
    expect(parsed).toEqual({
      ok: true,
      seed: SEED_A,
      answers: [
        { questionId: "core:q1", selectedIndex: 2 },
        { questionId: "core:q2", selectedIndex: null },
      ],
    });
  });

  it("rejects malformed bodies, answers, and duplicate question ids", () => {
    expect(parseSubmissionBody(null).ok).toBe(false);
    expect(parseSubmissionBody([]).ok).toBe(false);
    expect(parseSubmissionBody({ seed: "bad seed", answers: [] }).ok).toBe(false);
    expect(parseSubmissionBody({ seed: SEED_A, answers: "nope" }).ok).toBe(false);
    expect(parseSubmissionBody({ seed: SEED_A, answers: [null] }).ok).toBe(false);
    expect(
      parseSubmissionBody({ seed: SEED_A, answers: [{ questionId: "", selectedIndex: 0 }] }).ok
    ).toBe(false);
    expect(
      parseSubmissionBody({ seed: SEED_A, answers: [{ questionId: "q1", selectedIndex: 1.5 }] }).ok
    ).toBe(false);
    expect(
      parseSubmissionBody({ seed: SEED_A, answers: [{ questionId: "q1", selectedIndex: -1 }] }).ok
    ).toBe(false);
    expect(
      parseSubmissionBody({ seed: SEED_A, answers: [{ questionId: "q1", selectedIndex: 21 }] }).ok
    ).toBe(false);
    expect(
      parseSubmissionBody({ seed: SEED_A, answers: [{ questionId: "q1" }] }).ok
    ).toBe(false);
    expect(
      parseSubmissionBody({
        seed: SEED_A,
        answers: [
          { questionId: "q1", selectedIndex: 0 },
          { questionId: "q1", selectedIndex: 1 },
        ],
      }).ok
    ).toBe(false);
    expect(
      parseSubmissionBody({
        seed: SEED_A,
        answers: Array.from({ length: 51 }, (_, index) => ({
          questionId: `q${index}`,
          selectedIndex: 0,
        })),
      }).ok
    ).toBe(false);
  });
});
