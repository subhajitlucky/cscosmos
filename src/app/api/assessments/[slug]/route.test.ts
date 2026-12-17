import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { buildAssessmentSession } from "@/lib/assessments";

const SLUG = "core-cs-foundations";

describe("GET /api/assessments/[slug]", () => {
  it("returns randomized public questions without answers or explanations", async () => {
    const response = await GET(new NextRequest(`http://localhost/api/assessments/${SLUG}`), {
      params: Promise.resolve({ slug: SLUG }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const payload = (await response.json()) as {
      ok: boolean;
      assessment: {
        slug: string;
        seed: string;
        track: { slug: string; passPercent: number };
        questions: Array<{ id: string; prompt: string; options: string[] }>;
      };
    };

    expect(payload.ok).toBe(true);
    expect(payload.assessment.slug).toBe(SLUG);
    expect(payload.assessment.seed).toMatch(/^[0-9a-f]{16}$/);
    expect(payload.assessment.questions).toHaveLength(10);

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("correctIndex");
    expect(serialized).not.toContain("explanation");
    for (const question of payload.assessment.questions) {
      expect(Object.keys(question)).not.toContain("correctIndex");
      expect(Object.keys(question)).not.toContain("explanation");
      expect(Object.keys(question)).not.toContain("source");
      expect(question.options.length).toBeGreaterThanOrEqual(2);
    }

    // The response must match a server-side reconstruction from the returned seed.
    const reconstructed = buildAssessmentSession(SLUG, payload.assessment.seed);
    expect(reconstructed?.questions.map((question) => question.id)).toEqual(
      payload.assessment.questions.map((question) => question.id)
    );
  });

  it("returns a no-store 404 for an unknown slug", async () => {
    const response = await GET(new NextRequest("http://localhost/api/assessments/nope"), {
      params: Promise.resolve({ slug: "nope" }),
    });
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Assessment not found",
    });
  });
});
