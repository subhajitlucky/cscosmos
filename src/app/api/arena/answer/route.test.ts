import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  isDatabaseConfigured: vi.fn<() => boolean>(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  isDatabaseConfigured: mocks.isDatabaseConfigured,
}));

vi.mock("@/lib/rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rate-limit")>();
  return {
    ...actual,
    checkRateLimit: mocks.checkRateLimit,
  };
});

import { POST } from "./route";
import { POST as START } from "../start/route";
import { pickQuestion, type ArenaSettings } from "@/lib/arena";
import { getArenaCatalog } from "../_catalog";

const SETTINGS: ArenaSettings = {
  mode: "adaptive",
  domains: [],
  topics: [],
  count: 5,
  startDifficulty: "medium",
};
const SEED = "0123456789abcdef";

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/arena/answer", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function expectedFor(step: number, askedIds: string[], difficulty: ArenaSettings["startDifficulty"] = "medium") {
  const question = pickQuestion(getArenaCatalog(), SEED, step, SETTINGS, askedIds, difficulty, null);
  if (!question) throw new Error("Expected a deterministic question");
  return question;
}

describe("POST /api/arena/answer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDatabaseConfigured.mockReturnValue(false);
    mocks.checkRateLimit.mockResolvedValue({
      allowed: true,
      limit: 180,
      remaining: 179,
      resetAt: new Date(Date.now() + 300_000),
      retryAfterSeconds: 300,
    });
  });

  it("scores against a server-derived question and never leaks the next question's answer", async () => {
    const question = expectedFor(0, []);
    const correctIndex = question.correctIndex;
    const response = await POST(
      makeRequest({
        seed: SEED,
        settings: SETTINGS,
        step: 0,
        questionId: question.id,
        selectedIndex: correctIndex,
        askedIds: [],
        currentDifficulty: "medium",
        streak: 0,
      })
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = await response.json();
    expect(payload.ok).toBe(true);
    expect(payload.result).toMatchObject({
      questionId: question.id,
      correct: true,
      correctIndex,
      explanation: question.explanation,
      topicPath: question.topicPath,
      topicSlug: question.topicSlug,
      topicTitle: question.topicTitle,
      domain: question.domain,
      nextDifficulty: "medium",
      streak: 1,
      done: false,
    });
    expect(payload.result.nextQuestion).toBeDefined();
    const nextKeys = Object.keys(payload.result.nextQuestion);
    expect(nextKeys).not.toContain("correctIndex");
    expect(nextKeys).not.toContain("explanation");
    expect(nextKeys).not.toContain("answer");

    // Follow-up answer with the echoed streak advances difficulty at streak 2.
    const next = expectedFor(1, [question.id], "medium");
    expect(payload.result.nextQuestion.id).toBe(next.id);
    const second = await POST(
      makeRequest({
        seed: SEED,
        settings: SETTINGS,
        step: 1,
        questionId: next.id,
        selectedIndex: next.correctIndex,
        askedIds: [question.id],
        currentDifficulty: "medium",
        streak: payload.result.streak,
      })
    );
    expect(second.status).toBe(200);
    const secondPayload = await second.json();
    expect(secondPayload.result.streak).toBe(2);
    expect(secondPayload.result.nextDifficulty).toBe("hard");
  });

  it("scores wrong answers and completes a 3-question session with done=true", async () => {
    const settings: ArenaSettings = { ...SETTINGS, count: 3, mode: "mixed", startDifficulty: "easy" };
    const askedIds: string[] = [];
    let difficulty: "easy" | "medium" | "hard" = "easy";
    let streak = 0;
    let last: { status: number; payload: Record<string, unknown> } | null = null;

    for (let step = 0; step < 3; step += 1) {
      const question = pickQuestion(getArenaCatalog(), SEED, step, settings, askedIds, difficulty, null);
      if (!question) throw new Error("missing question");
      const selectedIndex =
        step === 0 ? (question.correctIndex + 1) % question.options.length : question.correctIndex;
      const response = await POST(
        makeRequest({
          seed: SEED,
          settings,
          step,
          questionId: question.id,
          selectedIndex,
          askedIds: [...askedIds],
          currentDifficulty: difficulty,
          streak,
        })
      );
      expect(response.status).toBe(200);
      const payload = await response.json();
      expect(payload.ok).toBe(true);
      if (step === 0) {
        expect(payload.result.correct).toBe(false);
        expect(payload.result.correctIndex).toBe(question.correctIndex);
        expect(payload.result.nextDifficulty).toBe("easy");
        expect(payload.result.streak).toBe(0);
      }
      askedIds.push(question.id);
      difficulty = payload.result.nextDifficulty;
      streak = payload.result.streak;
      last = { status: response.status, payload };
    }

    const finalResult = (last?.payload as { ok: boolean; result: Record<string, unknown> }).result;
    expect(finalResult.done).toBe(true);
    expect(finalResult).not.toHaveProperty("nextQuestion");
  });

  it("rejects mismatched question ids and invalid payloads", async () => {
    const question = expectedFor(0, []);
    const other = getArenaCatalog().find((item) => item.id !== question.id);
    expect(other).toBeDefined();

    const mismatch = await POST(
      makeRequest({
        seed: SEED,
        settings: SETTINGS,
        step: 0,
        questionId: other?.id,
        selectedIndex: 0,
        askedIds: [],
        currentDifficulty: "medium",
      })
    );
    expect(mismatch.status).toBe(409);
    expect(mismatch.headers.get("Cache-Control")).toBe("no-store");
    const mismatchPayload = await mismatch.json();
    expect(mismatchPayload).toMatchObject({ ok: false, code: "question-mismatch" });

    const invalidBodies: unknown[] = [
      { seed: "not-hex", settings: SETTINGS, step: 0, questionId: question.id, selectedIndex: 0 },
      { seed: SEED, settings: { count: 7 }, step: 0, questionId: question.id, selectedIndex: 0 },
      { seed: SEED, settings: SETTINGS, step: 5, questionId: question.id, selectedIndex: 0 },
      { seed: SEED, settings: SETTINGS, step: 0, questionId: question.id, selectedIndex: "0" },
      { seed: SEED, settings: SETTINGS, step: 0, questionId: question.id, selectedIndex: 0, askedIds: "nope" },
      {
        seed: SEED,
        settings: SETTINGS,
        step: 0,
        questionId: question.id,
        selectedIndex: 0,
        askedIds: ["a", "b"],
      },
    ];
    for (const body of invalidBodies) {
      const response = await POST(makeRequest(body));
      expect(response.status).toBe(400);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    }

    const invalidJson = await POST(makeRequest("{"));
    expect(invalidJson.status).toBe(400);
  });

  it("rejects cross-origin requests and honors best-effort rate limiting", async () => {
    const question = expectedFor(0, []);
    const baseBody = {
      seed: SEED,
      settings: SETTINGS,
      step: 0,
      questionId: question.id,
      selectedIndex: question.correctIndex,
      askedIds: [],
      currentDifficulty: "medium",
    };

    const crossOrigin = await POST(
      makeRequest(baseBody, { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" })
    );
    expect(crossOrigin.status).toBe(403);

    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.checkRateLimit.mockResolvedValueOnce({
      allowed: false,
      limit: 180,
      remaining: 0,
      resetAt: new Date(Date.now() + 45_000),
      retryAfterSeconds: 45,
    });
    const limited = await POST(makeRequest(baseBody));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("45");

    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.checkRateLimit.mockRejectedValueOnce(new Error("db unavailable"));
    const fallback = await POST(makeRequest(baseBody));
    expect(fallback.status).toBe(200);
    consoleError.mockRestore();
  });

  it("works end-to-end with the start route", async () => {
    const startResponse = await START(
      new NextRequest("http://localhost/api/arena/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: SETTINGS }),
      })
    );
    expect(startResponse.status).toBe(200);
    const startPayload = await startResponse.json();
    const session = startPayload.session;
    const full = getArenaCatalog().find((item) => item.id === session.question.id);
    expect(full).toBeDefined();
    if (!full) return;

    const response = await POST(
      makeRequest({
        seed: session.seed,
        settings: session.settings,
        step: 0,
        questionId: session.question.id,
        selectedIndex: full.correctIndex,
        askedIds: [],
        currentDifficulty: session.settings.startDifficulty,
        streak: 0,
        weakTopics: session.hints.weakTopics,
        weakDomains: session.hints.weakDomains,
      })
    );
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.ok).toBe(true);
    expect(payload.result.correct).toBe(true);
  });
});
