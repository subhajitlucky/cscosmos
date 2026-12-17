import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  isDatabaseConfigured: vi.fn<() => boolean>(),
  getPool: vi.fn(),
  getSessionUser: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  isDatabaseConfigured: mocks.isDatabaseConfigured,
  getPool: mocks.getPool,
}));

vi.mock("@/lib/auth-server", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/lib/rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/rate-limit")>();
  return {
    ...actual,
    checkRateLimit: mocks.checkRateLimit,
  };
});

import { POST } from "./route";
import { buildAssessmentSession } from "@/lib/assessments";

const SLUG = "core-cs-foundations";
const VALID_SEED = "0123456789abcdef";

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost/api/assessments/${SLUG}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function callPost(request: NextRequest, slug = SLUG) {
  return POST(request, { params: Promise.resolve({ slug }) });
}

function answersFor(seed: string, mode: "all-correct" | "all-wrong" = "all-correct") {
  const instance = buildAssessmentSession(SLUG, seed);
  if (!instance) throw new Error("Could not build assessment instance");
  return {
    instance,
    answers: instance.questions.map((question) => ({
      questionId: question.id,
      selectedIndex:
        mode === "all-correct"
          ? question.correctIndex
          : (question.correctIndex + 1) % question.options.length,
    })),
  };
}

describe("POST /api/assessments/[slug]/submit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDatabaseConfigured.mockReturnValue(false);
    mocks.getSessionUser.mockResolvedValue(null);
    mocks.checkRateLimit.mockResolvedValue({
      allowed: true,
      limit: 20,
      remaining: 19,
      resetAt: new Date(Date.now() + 300_000),
      retryAfterSeconds: 300,
    });
    mocks.getPool.mockReturnValue({ query: vi.fn().mockResolvedValue({ rows: [] }) });
  });

  it("scores a passing submission without a database and prompts sign-in", async () => {
    const { answers } = answersFor(VALID_SEED);
    const response = await callPost(makeRequest({ seed: VALID_SEED, answers }));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = await response.json();

    expect(payload).toMatchObject({
      ok: true,
      score: 10,
      total: 10,
      percent: 100,
      passed: true,
      passPercent: 70,
      certificateIssued: false,
      certificateId: null,
      needsSignIn: true,
    });
    expect(payload.review).toHaveLength(10);
    for (const item of payload.review) {
      expect(item).toMatchObject({ correct: true });
      expect(typeof item.correctIndex).toBe("number");
      expect(typeof item.explanation).toBe("string");
      expect(item.explanation.length).toBeGreaterThan(0);
    }
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.getSessionUser).not.toHaveBeenCalled();
    expect(mocks.getPool).not.toHaveBeenCalled();
  });

  it("scores a failing submission and reports missing answers as incorrect", async () => {
    const { instance } = answersFor(VALID_SEED);
    const answers = instance.questions.map((question, index) =>
      index === 0
        ? { questionId: question.id, selectedIndex: null }
        : {
            questionId: question.id,
            selectedIndex: (question.correctIndex + 1) % question.options.length,
          }
    );
    const response = await callPost(makeRequest({ seed: VALID_SEED, answers }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload).toMatchObject({
      ok: true,
      score: 0,
      total: 10,
      percent: 0,
      passed: false,
      certificateIssued: false,
      certificateId: null,
      needsSignIn: true,
    });
    expect(payload.review[0].selectedIndex).toBeNull();
    expect(payload.review[0].correct).toBe(false);
  });

  it("rejects cross-origin submissions", async () => {
    const { answers } = answersFor(VALID_SEED);
    const request = makeRequest(
      { seed: VALID_SEED, answers },
      { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" }
    );
    const response = await callPost(request);
    expect(response.status).toBe(403);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Cross-origin requests are not allowed.",
    });
  });

  it("rejects invalid JSON and malformed answer payloads", async () => {
    const malformedJson = new NextRequest(`http://localhost/api/assessments/${SLUG}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    const jsonResponse = await callPost(malformedJson);
    expect(jsonResponse.status).toBe(400);
    expect((await jsonResponse.json()).ok).toBe(false);

    const badSeed = await callPost(makeRequest({ seed: "bad seed", answers: [] }));
    expect(badSeed.status).toBe(400);

    const badAnswers = await callPost(makeRequest({ seed: VALID_SEED, answers: "nope" }));
    expect(badAnswers.status).toBe(400);

    const badIndex = await callPost(
      makeRequest({
        seed: VALID_SEED,
        answers: [{ questionId: "x:1", selectedIndex: 1.5 }],
      })
    );
    expect(badIndex.status).toBe(400);

    const duplicate = await callPost(
      makeRequest({
        seed: VALID_SEED,
        answers: [
          { questionId: "x:1", selectedIndex: 0 },
          { questionId: "x:1", selectedIndex: 1 },
        ],
      })
    );
    expect(duplicate.status).toBe(400);
  });

  it("rejects unknown slugs, too many answers, and unknown question ids", async () => {
    const missing = await callPost(
      makeRequest({ seed: VALID_SEED, answers: [] }),
      "missing-track"
    );
    expect(missing.status).toBe(404);

    const tooMany = await callPost(
      makeRequest({
        seed: VALID_SEED,
        answers: Array.from({ length: 11 }, (_, index) => ({
          questionId: `x:${index}`,
          selectedIndex: 0,
        })),
      })
    );
    expect(tooMany.status).toBe(400);

    const unknownQuestion = await callPost(
      makeRequest({
        seed: VALID_SEED,
        answers: [{ questionId: "x:not-a-real-question", selectedIndex: 0 }],
      })
    );
    expect(unknownQuestion.status).toBe(400);
    expect((await unknownQuestion.json()).error).toMatch(/unknown question/i);
  });

  it("applies rate limiting when the database is configured and returns 429", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.checkRateLimit.mockResolvedValue({
      allowed: false,
      limit: 20,
      remaining: 0,
      resetAt: new Date(Date.now() + 42_000),
      retryAfterSeconds: 42,
    });

    const { answers } = answersFor(VALID_SEED);
    const response = await callPost(
      makeRequest({ seed: VALID_SEED, answers }, { "x-real-ip": "203.0.113.5" })
    );
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
    expect(mocks.checkRateLimit).toHaveBeenCalledWith(
      `assessments:submit:${SLUG}:203.0.113.5`,
      20,
      300
    );
    expect(mocks.getSessionUser).not.toHaveBeenCalled();
  });

  it("continues scoring gracefully when the rate limiter throws", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.checkRateLimit.mockRejectedValue(new Error("db offline"));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { answers } = answersFor(VALID_SEED);
      const response = await callPost(makeRequest({ seed: VALID_SEED, answers }));
      expect(response.status).toBe(200);
      const payload = await response.json();
      expect(payload).toMatchObject({ ok: true, score: 10, passed: true, needsSignIn: true });
      expect(consoleSpy).toHaveBeenCalled();
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it("issues a certificate for a signed-in passing learner", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.getSessionUser.mockResolvedValue({ id: "42", email: "learner@example.com" });
    const query = vi.fn().mockResolvedValue({ rows: [] });
    mocks.getPool.mockReturnValue({ query });

    const { answers } = answersFor(VALID_SEED);
    const response = await callPost(makeRequest({ seed: VALID_SEED, answers }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload).toMatchObject({
      ok: true,
      score: 10,
      total: 10,
      percent: 100,
      passed: true,
      certificateIssued: true,
      needsSignIn: false,
    });
    expect(payload.certificateId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(JSON.stringify(payload)).not.toContain("learner@example.com");
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain("INSERT INTO cscosmos_certificates");
    expect(sql).toContain("certificate_type");
    expect(values[0]).toBe(payload.certificateId);
    expect(values[1]).toBe("42");
    expect(values[2]).toBe("Core CS Foundations — Assessment");
    expect(values[3]).toBe(10);
    expect(values[4]).toBe(10);
    expect(values[5]).toBe(SLUG);
  });

  it("does not issue a certificate for a signed-in failing learner", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.getSessionUser.mockResolvedValue({ id: "42", email: "learner@example.com" });
    const query = vi.fn().mockResolvedValue({ rows: [] });
    mocks.getPool.mockReturnValue({ query });

    const { answers } = answersFor(VALID_SEED, "all-wrong");
    const response = await callPost(makeRequest({ seed: VALID_SEED, answers }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload).toMatchObject({
      ok: true,
      score: 0,
      passed: false,
      certificateIssued: false,
      certificateId: null,
      needsSignIn: false,
    });
    expect(query).not.toHaveBeenCalled();
  });

  it("still returns the score if certificate insertion fails", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.getSessionUser.mockResolvedValue({ id: "42", email: "learner@example.com" });
    const query = vi.fn().mockRejectedValue(new Error("column missing"));
    mocks.getPool.mockReturnValue({ query });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { answers } = answersFor(VALID_SEED);
      const response = await callPost(makeRequest({ seed: VALID_SEED, answers }));
      expect(response.status).toBe(200);
      const payload = await response.json();
      expect(payload).toMatchObject({
        ok: true,
        score: 10,
        passed: true,
        certificateIssued: false,
        certificateId: null,
        needsSignIn: false,
      });
      expect(consoleSpy).toHaveBeenCalled();
    } finally {
      consoleSpy.mockRestore();
    }
  });
});
