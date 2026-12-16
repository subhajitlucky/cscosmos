import { describe, expect, it } from "vitest";
import {
  LEARNING_EXPORT_APP,
  LEARNING_EXPORT_VERSION,
  LEARNING_EXPORT_MAX_BYTES,
  buildExport,
  formatRelativeTime,
  formatSyncDiffRow,
  formatSyncStatus,
  mergeImportedLearning,
  parseImport,
  summarizeImport,
  summarizeSyncDiff,
  type ImportedLearning,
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

  it("summarizes import counts and export timestamp", () => {
    const imported = parseImport(
      JSON.stringify(buildExport(baseLearning, baseNotes, new Date("2026-12-16T12:00:00.000Z")))
    );
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(summarizeImport(imported.data, imported.exportedAt)).toEqual({
      bookmarks: 2,
      completed: 1,
      visited: 1,
      notes: 1,
      exportedAt: "2026-12-16T12:00:00.000Z",
    });
    expect(summarizeImport(imported.data)).toEqual({
      bookmarks: 2,
      completed: 1,
      visited: 1,
      notes: 1,
    });
  });

  it("merges imports by unioning lists, keeping newer visits, and reporting note changes", () => {
    const local: ImportedLearning = {
      bookmarks: ["reactcosmos", "jsviz"],
      completed: ["reactcosmos"],
      visited: {
        reactcosmos: 200,
        jsviz: 500,
      },
      notes: {
        reactcosmos: "local note",
        jsviz: "local jsviz note",
      },
    };
    const imported: ImportedLearning = {
      bookmarks: ["jsviz", "tsviz"],
      completed: ["reactcosmos", "tsviz"],
      visited: {
        reactcosmos: 100,
        jsviz: 900,
        tsviz: 300,
      },
      notes: {
        reactcosmos: "imported note",
        tsviz: "imported tsviz note",
      },
    };

    const result = mergeImportedLearning(local, imported);

    expect(result.data).toEqual({
      bookmarks: ["reactcosmos", "jsviz", "tsviz"],
      completed: ["reactcosmos", "tsviz"],
      visited: {
        reactcosmos: 200,
        jsviz: 900,
        tsviz: 300,
      },
      notes: {
        reactcosmos: "imported note",
        jsviz: "local jsviz note",
        tsviz: "imported tsviz note",
      },
    });
    expect(result.summary).toEqual({
      bookmarksAdded: 1,
      completedAdded: 1,
      visitedAdded: 1,
      visitedUpdated: 1,
      notesAdded: 1,
      notesOverwritten: 1,
    });

    // Inputs are not mutated.
    expect(local.bookmarks).toEqual(["reactcosmos", "jsviz"]);
    expect(local.notes.reactcosmos).toBe("local note");
    expect(imported.visited.jsviz).toBe(900);
  });

  it("merges empty local state and dedupes local slug arrays", () => {
    const local: ImportedLearning = {
      bookmarks: ["jsviz", "jsviz"],
      completed: [],
      visited: {},
      notes: {},
    };
    const imported: ImportedLearning = {
      bookmarks: ["jsviz"],
      completed: ["jsviz"],
      visited: { jsviz: 123 },
      notes: { jsviz: "note" },
    };

    const result = mergeImportedLearning(local, imported);
    expect(result.data.bookmarks).toEqual(["jsviz"]);
    expect(result.data.completed).toEqual(["jsviz"]);
    expect(result.data.visited).toEqual({ jsviz: 123 });
    expect(result.data.notes).toEqual({ jsviz: "note" });
    expect(result.summary).toEqual({
      bookmarksAdded: 0,
      completedAdded: 1,
      visitedAdded: 1,
      visitedUpdated: 0,
      notesAdded: 1,
      notesOverwritten: 0,
    });
  });

  it("formats relative sync status strings", () => {
    const now = Date.parse("2026-12-16T12:00:00.000Z");
    expect(formatRelativeTime(null, now)).toBeNull();
    expect(formatRelativeTime("not a date", now)).toBeNull();
    expect(formatRelativeTime("2026-12-16T11:59:30.000Z", now)).toBe("just now");
    expect(formatRelativeTime("2026-12-16T11:55:00.000Z", now)).toBe("5m ago");
    expect(formatRelativeTime("2026-12-16T10:00:00.000Z", now)).toBe("2h ago");
    expect(formatRelativeTime("2026-12-13T12:00:00.000Z", now)).toBe("3d ago");

    expect(formatSyncStatus({ version: null, lastSyncedAt: null }, now)).toBe(
      "Not synced yet"
    );
    expect(
      formatSyncStatus(
        { version: 4, lastSyncedAt: "2026-12-16T11:55:00.000Z" },
        now
      )
    ).toBe("Synced 5m ago · version 4");
    expect(formatSyncStatus({ version: 2, lastSyncedAt: null }, now)).toBe(
      "Synced previously · version 2"
    );
    expect(
      formatSyncStatus({ version: 2, lastSyncedAt: "bad" }, now)
    ).toBe("Synced previously · version 2");
  });

  it("summarizes and formats conflict counts for local vs account", () => {
    const local = {
      bookmarks: ["reactcosmos", "jsviz"],
      completed: ["reactcosmos"],
      visited: { reactcosmos: 1 },
      notes: { reactcosmos: "note" },
    };
    const server = {
      bookmarks: ["reactcosmos"],
      completed: ["reactcosmos", "jsviz", "tsviz"],
      visited: { reactcosmos: 3, jsviz: 4 },
      notes: {},
    };

    const rows = summarizeSyncDiff(local, server);
    expect(rows).toEqual([
      { key: "completed", label: "Completed", local: 1, server: 3, changed: true },
      { key: "bookmarks", label: "Bookmarks", local: 2, server: 1, changed: true },
      { key: "visited", label: "Visited", local: 1, server: 2, changed: true },
      { key: "notes", label: "Notes", local: 1, server: 0, changed: true },
    ]);
    expect(rows.map(formatSyncDiffRow)).toEqual([
      "completed 1 → 3",
      "bookmarks 2 → 1",
      "visited 1 → 2",
      "notes 1 → 0",
    ]);

    const same = summarizeSyncDiff(local, local);
    expect(same.every((row) => !row.changed)).toBe(true);
  });
});
