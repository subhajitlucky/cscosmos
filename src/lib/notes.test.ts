import { describe, expect, it } from "vitest";
import {
  buildNotesExport,
  collectTags,
  deriveNoteEntries,
  extractTags,
  filterNoteEntries,
  findRelatedEntries,
  formatNoteSnippet,
  getNotesStats,
  humanizeSlug,
  mentionsEntry,
  parseNotes,
  parseNotesRecord,
  searchNoteEntries,
  type TopicNoteEntry,
} from "./notes";

function makeEntry(overrides: Partial<TopicNoteEntry> & Pick<TopicNoteEntry, "slug" | "title">): TopicNoteEntry {
  const text = overrides.text ?? "";
  return {
    text,
    domain: "fullstack",
    domainName: "Full Stack Development",
    canonicalPath: `/fullstack/${overrides.slug}`,
    tags: overrides.tags ?? extractTags(text),
    knownTopic: true,
    wordCount: overrides.wordCount ?? (text.trim() ? text.trim().split(/\s+/).length : 0),
    ...overrides,
  };
}

describe("parseNotes", () => {
  it("returns an empty record for missing, invalid, or non-object payloads", () => {
    expect(parseNotes(null)).toEqual({});
    expect(parseNotes("")).toEqual({});
    expect(parseNotes("not json")).toEqual({});
    expect(parseNotes("[]")).toEqual({});
    expect(parseNotes('"hello"')).toEqual({});
    expect(parseNotesRecord(null)).toEqual({});
    expect(parseNotesRecord(["a"])).toEqual({});
  });

  it("keeps only safe string entries", () => {
    const raw = JSON.stringify({
      jsviz: "event loop notes",
      empty: "",
      nested: { bad: true },
      count: 4,
      __proto__: "polluted",
    });
    expect(parseNotes(raw)).toEqual({ jsviz: "event loop notes", empty: "" });
    const withProtoOwn = JSON.parse('{"__proto__":"x","constructor":"y","ok":"yes"}') as unknown;
    expect(parseNotesRecord(withProtoOwn)).toEqual({ ok: "yes" });
  });
});

describe("deriveNoteEntries", () => {
  it("maps known slugs to registry title, domain, and canonicalPath", () => {
    const entries = deriveNoteEntries({ jsviz: "Closures and the event loop" });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      slug: "jsviz",
      title: "JavaScript Visualizer (Execution, Async, Memory)",
      domain: "fullstack",
      domainName: "Full Stack Development",
      canonicalPath: "/fullstack/jsviz",
      knownTopic: true,
      wordCount: 5,
    });
  });

  it("humanizes unknown slugs, skips blank notes, and sorts by title", () => {
    const entries = deriveNoteEntries({
      "legacy-topic": "Old note",
      jsviz: "JS note",
      cssviz: "   \n\t ",
      arrayviz: "Arrays note",
    });
    expect(entries.map((entry) => entry.slug)).toEqual(["arrayviz", "jsviz", "legacy-topic"]);
    const unknown = entries.find((entry) => entry.slug === "legacy-topic");
    expect(unknown).toMatchObject({
      title: "Legacy Topic",
      canonicalPath: "/topics",
      knownTopic: false,
      domain: "other",
      domainName: "General",
    });
  });
});

describe("extractTags", () => {
  it("extracts unique lowercase tags and ignores headings and mid-word hashes", () => {
    expect(
      extractTags("# React Notes\n\n#React #Hooks and #hooks plus #Perf-Tuning, C# and #perf-tuning."),
    ).toEqual(["react", "hooks", "perf-tuning"]);
  });

  it("does not treat a markdown heading or a bare hash as a tag", () => {
    expect(extractTags("# Heading\n## Subheading\n#\nvalue #")).toEqual([]);
    expect(extractTags("")).toEqual([]);
  });

  it("handles tags at the start of text and after newlines", () => {
    expect(extractTags("#first\nsecond #second\n#third")).toEqual(["first", "second", "third"]);
  });
});

describe("search and filter", () => {
  const entries = [
    makeEntry({
      slug: "jsviz",
      title: "JavaScript Visualizer (Execution, Async, Memory)",
      text: "The event loop schedules microtasks. #async #event-loop",
    }),
    makeEntry({
      slug: "reactcosmos",
      title: "React Visualizer (Hooks, Reconciliation)",
      text: "Hooks run in order; reconciliation diffs the tree. #hooks",
    }),
    makeEntry({
      slug: "sqlcosmos",
      title: "SQL Visualizer (Queries, Indexes)",
      text: "Indexes speed up lookups, but writes are slower. #sql #indexes",
    }),
  ];

  it("matches case-insensitively across title, note body, and tags", () => {
    expect(searchNoteEntries(entries, "REACT").map((entry) => entry.slug)).toEqual(["reactcosmos"]);
    expect(searchNoteEntries(entries, "microtasks").map((entry) => entry.slug)).toEqual(["jsviz"]);
    expect(searchNoteEntries(entries, "#SQL").map((entry) => entry.slug)).toEqual(["sqlcosmos"]);
  });

  it("requires every token to match and ranks title matches above body-only matches", () => {
    expect(searchNoteEntries(entries, "hooks tree").map((entry) => entry.slug)).toEqual(["reactcosmos"]);
    expect(searchNoteEntries(entries, "react hooks").map((entry) => entry.slug)).toEqual(["reactcosmos"]);
    expect(searchNoteEntries(entries, "no-such-token")).toEqual([]);

    const ranked = searchNoteEntries(
      [
        makeEntry({ slug: "body", title: "Unrelated", text: "mentions sql here" }),
        makeEntry({ slug: "title", title: "SQL Basics", text: "nothing relevant" }),
      ],
      "sql",
    );
    expect(ranked.map((entry) => entry.slug)).toEqual(["title", "body"]);
  });

  it("returns all entries for empty queries", () => {
    expect(searchNoteEntries(entries, "   ")).toHaveLength(3);
  });

  it("filters by tag (with or without #) and combines tag + query", () => {
    expect(filterNoteEntries(entries, { tag: "async" }).map((entry) => entry.slug)).toEqual(["jsviz"]);
    expect(filterNoteEntries(entries, { tag: "#HOOKS" }).map((entry) => entry.slug)).toEqual(["reactcosmos"]);
    expect(
      filterNoteEntries(entries, { query: "diffs", tag: "hooks" }).map((entry) => entry.slug),
    ).toEqual(["reactcosmos"]);
    expect(filterNoteEntries(entries, { query: "microtasks", tag: "hooks" })).toEqual([]);
  });
});

describe("tags and stats", () => {
  it("aggregates tags by count then alphabetically", () => {
    const entries = [
      makeEntry({ slug: "a", title: "A", text: "#shared #beta" }),
      makeEntry({ slug: "b", title: "B", text: "#shared #alpha" }),
    ];
    expect(collectTags(entries)).toEqual([
      { tag: "shared", count: 2 },
      { tag: "alpha", count: 1 },
      { tag: "beta", count: 1 },
    ]);
  });

  it("summarizes notes, topics, tags, and words", () => {
    const entries = deriveNoteEntries({
      jsviz: "two words #async #js",
      sqlcosmos: "one #sql",
    });
    expect(getNotesStats(entries)).toEqual({
      noteCount: 2,
      topicCount: 2,
      tagCount: 3,
      wordCount: 6,
    });
    expect(getNotesStats([])).toEqual({ noteCount: 0, topicCount: 0, tagCount: 0, wordCount: 0 });
  });
});

describe("formatNoteSnippet and humanizeSlug", () => {
  it("collapses whitespace and truncates with an ellipsis", () => {
    expect(formatNoteSnippet("  hello\n\n  world  ")).toBe("hello world");
    expect(formatNoteSnippet("abcdefghij", 5)).toBe("abcd…");
    expect(formatNoteSnippet("short", 20)).toBe("short");
    expect(formatNoteSnippet("anything", 0)).toBe("");
  });

  it("humanizes slugs", () => {
    expect(humanizeSlug("memory-allocators")).toBe("Memory Allocators");
    expect(humanizeSlug("web_protocols")).toBe("Web Protocols");
  });
});

describe("related notes and backlinks", () => {
  const js = makeEntry({
    slug: "jsviz",
    title: "JavaScript Visualizer (Execution, Async, Memory)",
    text: "See jsviz notes on closures. Compare with SQL Visualizer.",
  });
  const sql = makeEntry({
    slug: "sqlcosmos",
    title: "SQL Visualizer (Queries, Indexes)",
    text: "Indexes are B-trees. #sql",
  });
  const react = makeEntry({
    slug: "reactcosmos",
    title: "React Visualizer (Hooks, Reconciliation)",
    text: "Hooks rely on the JavaScript event loop.",
  });
  const short = makeEntry({ slug: "c", title: "C", text: "C pointers" });

  it("detects mentions by slug, full title, and short title without substring false positives", () => {
    expect(mentionsEntry("I read sqlcosmos yesterday", sql)).toBe(true);
    expect(mentionsEntry("Compare with SQL Visualizer please", sql)).toBe(true);
    expect(mentionsEntry("uses sqlcosmosx not the slug", sql)).toBe(false);
    expect(mentionsEntry("nothing here", sql)).toBe(false);
    // Aliases shorter than 3 characters are ignored to avoid matching noise.
    expect(mentionsEntry("C pointers", short)).toBe(false);
    expect(mentionsEntry("across", short)).toBe(false);
  });

  it("returns related notes bidirectionally, excludes self, and caps the list", () => {
    const entries = [js, sql, react, short];
    // js mentions sql by short title; react mentions "JavaScript" (not a jsviz alias), so only sql relates directly.
    expect(findRelatedEntries(js, entries).map((entry) => entry.slug)).toEqual(["sqlcosmos"]);
    // Backlink: sql is mentioned by js, so js shows up on sql.
    expect(findRelatedEntries(sql, entries).map((entry) => entry.slug)).toEqual(["jsviz"]);
    expect(findRelatedEntries(js, entries, 0)).toEqual([]);
  });

  it("caps related entries to the requested limit", () => {
    const hub = makeEntry({
      slug: "hub",
      title: "Hub",
      text: "See jsviz, sqlcosmos, reactcosmos and more.",
    });
    const entries = [hub, js, sql, react, short];
    expect(findRelatedEntries(hub, entries, 2).map((entry) => entry.slug)).toEqual([
      "jsviz",
      "sqlcosmos",
    ]);
  });
});

describe("buildNotesExport", () => {
  it("wraps notes with metadata and strips unsafe values", () => {
    const now = new Date("2026-01-02T03:04:05.000Z");
    const exported = buildNotesExport({ jsviz: "note", bad: 42 as unknown as string }, now);
    expect(exported).toEqual({
      app: "cscosmos",
      version: 1,
      exportedAt: "2026-01-02T03:04:05.000Z",
      notes: { jsviz: "note" },
    });
  });
});
