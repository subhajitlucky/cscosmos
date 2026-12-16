import { describe, expect, it } from "vitest";
import { getModule } from "@/lib/module-registry";
import {
  canApplyBaseVersion,
  isValidSyncVersion,
  parseSyncBaseVersion,
  sanitizeLearningSlugs,
  validNotes,
  validStringArray,
  validVisited,
} from "./route";

describe("learning payload validation", () => {
  it("validates string arrays within length and item bounds", () => {
    expect(validStringArray(["reactcosmos", "jsviz"], 5)).toBe(true);
    expect(validStringArray([], 5)).toBe(true);
    expect(validStringArray(["a".repeat(161)], 5)).toBe(false);
    expect(validStringArray([""], 5)).toBe(false);
    expect(validStringArray([123], 5)).toBe(false);
    expect(validStringArray(["a", "b", "c"], 2)).toBe(false);
  });

  it("sanitizes slugs to unique known topic and module identifiers", () => {
    const network = getModule("computer-networks-internals-tcpip");
    const networkSubtopic = network?.subtopics[0]?.slug;
    expect(networkSubtopic).toBeTruthy();

    expect(
      sanitizeLearningSlugs([
        "reactcosmos",
        "reactcosmos",
        "unknown-topic-slug",
        networkSubtopic as string,
        "ai-engineering-foundations",
        "jsviz",
        networkSubtopic as string,
      ])
    ).toEqual(["reactcosmos", networkSubtopic, "ai-engineering-foundations", "jsviz"]);
  });

  it("drops all forged or empty identifiers and dedupes repeated known slugs", () => {
    const forged = Array.from({ length: 20 }, (_, index) => `forged-${index % 4}`);
    expect(sanitizeLearningSlugs(forged)).toEqual([]);
    expect(sanitizeLearningSlugs([])).toEqual([]);
    expect(sanitizeLearningSlugs(["jsviz", "jsviz", "jsviz"])).toEqual(["jsviz"]);
  });

  it("validates notes with key and value bounds", () => {
    expect(validNotes({ "reactcosmos": "useState notes" })).toBe(true);
    expect(validNotes({})).toBe(true);
    expect(validNotes(null)).toBe(false);
    expect(validNotes("string")).toBe(false);
    expect(validNotes({ ["a".repeat(121)]: "text" })).toBe(false);
    expect(validNotes({ "slug": "a".repeat(20001) })).toBe(false);

    const tooManyKeys: Record<string, string> = {};
    for (let i = 0; i < 501; i++) {
      tooManyKeys[`key-${i}`] = "val";
    }
    expect(validNotes(tooManyKeys, 500)).toBe(false);
  });

  it("validates visited timestamps with key and number bounds", () => {
    expect(validVisited({ "reactcosmos": Date.now() })).toBe(true);
    expect(validVisited({})).toBe(true);
    expect(validVisited(null)).toBe(false);
    expect(validVisited({ "reactcosmos": -1 })).toBe(false);
    expect(validVisited({ "reactcosmos": Infinity })).toBe(false);
    expect(validVisited({ "reactcosmos": "not-a-number" })).toBe(false);

    const tooManyKeys: Record<string, number> = {};
    for (let i = 0; i < 501; i++) {
      tooManyKeys[`key-${i}`] = 1000;
    }
    expect(validVisited(tooManyKeys, 500)).toBe(false);
  });

  it("validates optional sync versions as non-negative safe integers", () => {
    expect(isValidSyncVersion(0)).toBe(true);
    expect(isValidSyncVersion(7)).toBe(true);
    expect(isValidSyncVersion(-1)).toBe(false);
    expect(isValidSyncVersion(1.5)).toBe(false);
    expect(isValidSyncVersion(Number.NaN)).toBe(false);
    expect(isValidSyncVersion(Infinity)).toBe(false);
    expect(isValidSyncVersion("3")).toBe(false);
    expect(isValidSyncVersion(null)).toBe(false);
    expect(isValidSyncVersion(undefined)).toBe(false);
  });

  it("parses baseVersion/version aliases and rejects malformed values", () => {
    expect(parseSyncBaseVersion({})).toEqual({ ok: true, baseVersion: null });
    expect(parseSyncBaseVersion({ baseVersion: undefined, version: null })).toEqual({
      ok: true,
      baseVersion: null,
    });
    expect(parseSyncBaseVersion({ baseVersion: 0 })).toEqual({ ok: true, baseVersion: 0 });
    expect(parseSyncBaseVersion({ version: 4 })).toEqual({ ok: true, baseVersion: 4 });
    expect(parseSyncBaseVersion({ baseVersion: 5, version: 4 })).toEqual({
      ok: true,
      baseVersion: 5,
    });
    expect(parseSyncBaseVersion({ baseVersion: -1 })).toEqual({ ok: false });
    expect(parseSyncBaseVersion({ baseVersion: 2.5 })).toEqual({ ok: false });
    expect(parseSyncBaseVersion({ version: "2" })).toEqual({ ok: false });
    expect(parseSyncBaseVersion({ baseVersion: 1, version: -1 })).toEqual({ ok: false });
  });

  it("evaluates version conflicts against the current row version", () => {
    expect(canApplyBaseVersion(null, 0)).toBe(true);
    expect(canApplyBaseVersion(null, 9)).toBe(true);
    expect(canApplyBaseVersion(0, 0)).toBe(true);
    expect(canApplyBaseVersion(3, 3)).toBe(true);
    expect(canApplyBaseVersion(0, 1)).toBe(false);
    expect(canApplyBaseVersion(2, 3)).toBe(false);
    expect(canApplyBaseVersion(5, 0)).toBe(false);
  });
});
