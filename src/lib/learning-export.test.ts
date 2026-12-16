import { describe, expect, it } from "vitest";
import {
  LEARNING_EXPORT_APP,
  LEARNING_EXPORT_VERSION,
  LEARNING_EXPORT_MAX_BYTES,
  buildExport,
  parseImport,
} from "./learning-export";

const baseLearning = {
  bookmarks: ["reactcosmos", "jsviz"],
  completed: ["reactcosmos"],
  visited: { reactcosmos: 1700000000000 },
};

const baseNotes = { reactcosmos: "Remember useEffect cleanup." };

describe("learning export", () => {
  it("builds a versioned export with copied state and timestamp", () => {
    const now = new Date("2026-12-16T12:00:00.000Z");
    const exported = buildExport(baseLearning, baseNotes, now);

    expect(exported).toEqual({
      app: LEARNING_EXPORT_APP,
      version: LEARNING_EXPORT_VERSION,
      exportedAt: "2026-12-16T12:00:00.000Z",
      bookmarks: ["reactcosmos", "jsviz"],
      completed: ["reactcosmos"],
      visited: { reactcosmos: 1700000000000 },
      notes: { reactcosmos: "Remember useEffect cleanup." },
    });

    exported.bookmarks.push("mutated");
    exported.visited.jsviz = 1;
    exported.notes.reactcosmos = "changed";
    expect(baseLearning.bookmarks).toEqual(["reactcosmos", "jsviz"]);
    expect(baseLearning.visited).toEqual({ reactcosmos: 1700000000000 });
    expect(baseNotes.reactcosmos).toBe("Remember useEffect cleanup.");
  });

  it("round-trips a valid export and dedupes slug arrays", () => {
    const exported = buildExport(baseLearning, baseNotes, new Date("2026-12-16T12:00:00.000Z"));
    const result = parseImport(JSON.stringify(exported));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toEqual({
      bookmarks: ["reactcosmos", "jsviz"],
      completed: ["reactcosmos"],
      visited: { reactcosmos: 1700000000000 },
      notes: { reactcosmos: "Remember useEffect cleanup." },
    });
    expect(result.exportedAt).toBe("2026-12-16T12:00:00.000Z");

    const deduped = parseImport(
      JSON.stringify({
        ...exported,
        bookmarks: ["jsviz", "jsviz", "reactcosmos"],
        completed: ["reactcosmos", "reactcosmos"],
      })
    );
    expect(deduped.ok).toBe(true);
    if (deduped.ok) {
      expect(deduped.data.bookmarks).toEqual(["jsviz", "reactcosmos"]);
      expect(deduped.data.completed).toEqual(["reactcosmos"]);
    }
  });

  it("rejects empty, oversized, malformed, and non-export JSON", () => {
    expect(parseImport("")).toMatchObject({ ok: false });
    expect(parseImport("   ")).toMatchObject({ ok: false });
    expect(parseImport("{not json")).toMatchObject({ ok: false });
    expect(parseImport("[]")).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ app: "other", version: 1 }))).toMatchObject({ ok: false });
    expect(
      parseImport(
        JSON.stringify({
          app: LEARNING_EXPORT_APP,
          version: 99,
          bookmarks: [],
          completed: [],
          visited: {},
          notes: {},
        })
      )
    ).toMatchObject({ ok: false });
    expect(
      parseImport(
        " ".repeat(LEARNING_EXPORT_MAX_BYTES + 1)
      )
    ).toMatchObject({ ok: false });
  });

  it("validates learning field shapes and bounds", () => {
    const valid = buildExport(baseLearning, baseNotes);

    expect(parseImport(JSON.stringify({ ...valid, bookmarks: "nope" }))).toMatchObject({
      ok: false,
    });
    expect(parseImport(JSON.stringify({ ...valid, bookmarks: [""] }))).toMatchObject({
      ok: false,
    });
    expect(
      parseImport(JSON.stringify({ ...valid, bookmarks: ["a".repeat(161)] }))
    ).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ ...valid, completed: [42] }))).toMatchObject({
      ok: false,
    });
    expect(parseImport(JSON.stringify({ ...valid, visited: [] }))).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ ...valid, visited: { reactcosmos: -1 } }))
    ).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ ...valid, visited: { reactcosmos: "never" } }))
    ).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ ...valid, notes: null }))).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ ...valid, notes: { reactcosmos: 123 } }))
    ).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ ...valid, notes: { ["a".repeat(121)]: "text" } }))
    ).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ ...valid, notes: { reactcosmos: "a".repeat(20001) } }))
    ).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ ...valid, exportedAt: 123 }))
    ).toMatchObject({ ok: false });

    const tooManyNotes: Record<string, string> = {};
    for (let i = 0; i < 501; i += 1) tooManyNotes[`key-${i}`] = "value";
    expect(parseImport(JSON.stringify({ ...valid, notes: tooManyNotes }))).toMatchObject({
      ok: false,
    });

    const tooManySlugs = Array.from({ length: 501 }, (_, i) => `slug-${i}`);
    expect(parseImport(JSON.stringify({ ...valid, completed: tooManySlugs }))).toMatchObject({
      ok: false,
    });
  });

  it("rejects prototype-polluting record keys without polluting Object.prototype", () => {
    const valid = buildExport(baseLearning, baseNotes);
    const payload = `{"app":"cscosmos","version":1,"exportedAt":"2026-12-16T00:00:00.000Z","bookmarks":[],"completed":[],"visited":{},"notes":{"__proto__":"polluted","constructor":"bad"}}`;
    expect(parseImport(payload)).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ ...valid, notes: { prototype: "bad" } }))).toMatchObject({
      ok: false,
    });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
