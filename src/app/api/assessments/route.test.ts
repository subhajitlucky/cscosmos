import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/assessments", () => {
  it("lists public track metadata without answer-bearing internals", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      tracks: Array<Record<string, unknown>>;
    };
    expect(payload.ok).toBe(true);
    expect(payload.tracks).toHaveLength(4);
    for (const track of payload.tracks) {
      expect(typeof track.slug).toBe("string");
      expect(typeof track.title).toBe("string");
      expect(typeof track.description).toBe("string");
      expect(typeof track.timeLimitSeconds).toBe("number");
      expect(typeof track.passPercent).toBe("number");
      expect(typeof track.questionCount).toBe("number");
      expect(Array.isArray(track.topics)).toBe(true);
      expect(track).not.toHaveProperty("sources");
    }
  });
});
