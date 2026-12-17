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
import { pickQuestion, type ArenaSettings } from "@/lib/arena";
import { getArenaCatalog } from "../_catalog";

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/arena/start", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/arena/start", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDatabaseConfigured.mockReturnValue(false);
    mocks.checkRateLimit.mockResolvedValue({
      allowed: true,
      limit: 30,
      remaining: 29,
      resetAt: new Date(Date.now() + 300_000),
      retryAfterSeconds: 300,
    });
  });

  it("creates a deterministic first question without leaking answers or explanations", async () => {
    const settings = {
      mode: "adaptive",
      domains: [],
      topics: [],
      count: 5,
      startDifficulty: "medium",
    };
    const response = await POST(makeRequest({ settings, weakTopics: ["dbms"], weakDomains: [] }));

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = (await response.json()) as {
      ok: boolean;
      session: {
        seed: string;
        count: number;
        settings: ArenaSettings;
        hints: { weakTopics: string[]; weakDomains: string[] };
        question: Record<string, unknown> & { id: string; options: string[] };
        step: number;
        total: number;
      };
    };

    expect(payload.ok).toBe(true);
    expect(payload.session.seed).toMatch(/^[0-9a-f]{32}$/);
    expect(payload.session.count).toBe(5);
    expect(payload.session.total).toBe(5);
    expect(payload.session.step).toBe(0);
    expect(payload.session.settings).toEqual(settings);
    expect(payload.session.hints).toEqual({ weakTopics: ["dbms"], weakDomains: [] });
    expect(payload.session.question).toMatchObject({
      topicSlug: "dbms",
      topicPath: "/corecs/dbms",
      domain: "corecs",
      topicTitle: expect.any(String),
      difficulty: "medium",
    });

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("correctIndex");
    expect(serialized).not.toContain("explanation");
    expect(serialized).not.toContain('"answer"');
    expect(Object.keys(payload.session.question)).not.toContain("correctIndex");
    expect(Object.keys(payload.session.question)).not.toContain("explanation");

    const reconstructed = pickQuestion(
      getArenaCatalog(),
      payload.session.seed,
      0,
      settings,
      [],
      "medium",
      payload.session.hints
    );
    expect(reconstructed?.id).toBe(payload.session.question.id);

    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("applies domain/topic filters and session size", async () => {
    const response = await POST(
      makeRequest({
        settings: {
          mode: "mixed",
          domains: ["security"],
          topics: ["authviz"],
          count: 3,
          startDifficulty: "hard",
        },
      })
    );
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.ok).toBe(true);
    expect(payload.session.count).toBe(3);
    expect(payload.session.question.domain).toBe("security");
    expect(payload.session.question.topicSlug).toBe("authviz");
  });

  it("rejects invalid settings, invalid JSON, and cross-origin requests with no-store errors", async () => {
    for (const settings of [
      { mode: "endless", count: 5 },
      { mode: "adaptive", count: 7 },
      { mode: "adaptive", count: 5, startDifficulty: "beginner" },
      { mode: "adaptive", count: 5, domains: "corecs" },
    ]) {
      const response = await POST(makeRequest({ settings }));
      expect(response.status).toBe(400);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      const payload = await response.json();
      expect(payload.ok).toBe(false);
    }

    const invalidJson = await POST(makeRequest("{not json"));
    expect(invalidJson.status).toBe(400);
    expect(invalidJson.headers.get("Cache-Control")).toBe("no-store");

    const crossOrigin = await POST(
      makeRequest(
        { settings: { mode: "adaptive", count: 5 } },
        { Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" }
      )
    );
    expect(crossOrigin.status).toBe(403);
    expect(crossOrigin.headers.get("Cache-Control")).toBe("no-store");
  });

  it("uses best-effort database rate limiting and retries gracefully when the limiter fails", async () => {
    mocks.isDatabaseConfigured.mockReturnValue(true);
    mocks.checkRateLimit.mockResolvedValueOnce({
      allowed: false,
      limit: 30,
      remaining: 0,
      resetAt: new Date(Date.now() + 60_000),
      retryAfterSeconds: 60,
    });
    const limited = await POST(makeRequest({ settings: { mode: "adaptive", count: 5 } }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("60");
    expect(limited.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.checkRateLimit).toHaveBeenCalledTimes(1);
    expect(mocks.checkRateLimit.mock.calls[0]?.[1]).toBe(30);

    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.checkRateLimit.mockRejectedValueOnce(new Error("database down"));
    const fallback = await POST(makeRequest({ settings: { mode: "adaptive", count: 5 } }));
    expect(fallback.status).toBe(200);
    consoleError.mockRestore();
  });
});
