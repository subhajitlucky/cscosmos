import { describe, expect, it } from "vitest";
import { domains, type DomainKey } from "@/data/domains";
import { topics as catalogTopics } from "@/data/topics";
import type { LearningState } from "./local-learning";
import {
  DAY_MS,
  MASTERY_LEVEL_LABELS,
  applyReview,
  createEmptyReviewStore,
  parseReviewStore,
  previewIntervalDays,
  scheduleReview,
  type ReviewStore,
  type TopicReviewState,
} from "./mastery";
import {
  DEFAULT_REVISION_LIMIT,
  MAX_REVISION_SHEETS,
  MAX_SELECTED_REVISION_SHEETS,
  REVISION_CATALOG,
  STARTER_TOPIC_SLUGS,
  buildSheetForTopic,
  createRevisionDocument,
  createRevisionFingerprint,
  escapeRevisionMarkdown,
  findCatalogEntry,
  getActiveRevisionTopicOptions,
  getRevisionDomainLabel,
  selectRevisionTopics,
  toRevisionMarkdown,
  type RevisionCatalogEntry,
  type RevisionTopicMeta,
  type TopicRevisionSheet,
} from "./revision";

const NOW = new Date(2026, 11, 17, 12, 0, 0).getTime();

function daysAgo(days: number): number {
  return NOW - days * DAY_MS;
}

function daysFromNow(days: number): number {
  return NOW + days * DAY_MS;
}

function emptyLearning(overrides: Partial<LearningState> = {}): LearningState {
  return { bookmarks: [], completed: [], visited: {}, ...overrides };
}

function makeTopic(
  slug: string,
  overrides: Partial<RevisionTopicMeta> = {}
): RevisionTopicMeta {
  return {
    slug,
    title: slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
    domain: "fullstack",
    canonicalPath: `/fullstack/${slug}`,
    ...overrides,
  };
}

const BASE_TOPICS: RevisionTopicMeta[] = [
  makeTopic("arrayviz", { title: "Array Visualizer", domain: "dsa", canonicalPath: "/dsa/arrayviz" }),
  makeTopic("operating-systems", {
    title: "Operating Systems",
    domain: "corecs",
    canonicalPath: "/corecs/operating-systems",
  }),
  makeTopic("dbms", { title: "DBMS Foundations", domain: "corecs", canonicalPath: "/corecs/dbms" }),
  makeTopic("webprotocols", {
    title: "HTTP & Web Protocols",
    domain: "fullstack",
    canonicalPath: "/fullstack/webprotocols",
  }),
  makeTopic("jsviz", { title: "JavaScript Visualizer", canonicalPath: "/fullstack/jsviz" }),
  makeTopic("tsviz", { title: "TypeScript Visualizer", canonicalPath: "/fullstack/tsviz" }),
  makeTopic("sqlcosmos", { title: "SQL Visualizer", canonicalPath: "/fullstack/sqlcosmos" }),
  makeTopic("websecurity", {
    title: "Web Security",
    domain: "security",
    canonicalPath: "/security/websecurity",
  }),
];

function makeReviewState(overrides: Partial<TopicReviewState> = {}): TopicReviewState {
  return {
    reps: 0,
    intervalDays: 0,
    dueAt: NOW,
    lastReviewedAt: null,
    ease: 2.5,
    lapses: 0,
    ...overrides,
  };
}

function makeStore(reviews: Record<string, TopicReviewState>): ReviewStore {
  return { reviews, daily: {} };
}

function masteredReview(overrides: Partial<TopicReviewState> = {}): TopicReviewState {
  return makeReviewState({
    reps: 5,
    intervalDays: 14,
    dueAt: daysFromNow(10),
    lastReviewedAt: daysAgo(1),
    ease: 2.5,
    lapses: 0,
    ...overrides,
  });
}

/** Review state that makes a completed+mastered topic due right now. */
function dueReview(dueAt: number, overrides: Partial<TopicReviewState> = {}): TopicReviewState {
  return masteredReview({ dueAt, ...overrides });
}

function sheetFromCatalog(entry: RevisionCatalogEntry, overrides: Partial<TopicRevisionSheet> = {}): TopicRevisionSheet {
  return {
    topicSlug: entry.slugs[0],
    title: entry.title,
    domain: entry.domain,
    domainName: getRevisionDomainLabel(entry.domain),
    canonicalPath: `/${entry.domain}/${entry.slugs[0]}`,
    reason: "Needs practice",
    masteryScore: 42,
    masteryLevel: "learning",
    masteryLevelLabel: "Learning",
    concepts: [...entry.concepts],
    formulas: entry.formulas.map((formula) => ({ ...formula })),
    pitfalls: [...entry.pitfalls],
    questions: entry.questions.map((question) => ({ ...question })),
    links: [{ label: "Open full lesson", href: `/${entry.domain}/${entry.slugs[0]}` }],
    ...overrides,
  };
}

/* -------------------------------------------------------------------------- */
/*  Catalog integrity & matching                                              */
/* -------------------------------------------------------------------------- */

describe("REVISION_CATALOG integrity", () => {
  it("contains 12–20 curated entries with unique ids and slugs", () => {
    expect(REVISION_CATALOG.length).toBeGreaterThanOrEqual(12);
    expect(REVISION_CATALOG.length).toBeLessThanOrEqual(20);

    const ids = new Set(REVISION_CATALOG.map((entry) => entry.id));
    expect(ids.size).toBe(REVISION_CATALOG.length);

    const seenSlugs = new Set<string>();
    for (const entry of REVISION_CATALOG) {
      for (const slug of entry.slugs) {
        expect(seenSlugs.has(slug), `duplicate catalog slug ${slug}`).toBe(false);
        seenSlugs.add(slug);
      }
    }
  });

  it("gives every curated entry substantive, non-empty sections and 2+ complete Q&A", () => {
    for (const entry of REVISION_CATALOG) {
      expect(entry.id.length).toBeGreaterThan(0);
      expect(entry.title.length).toBeGreaterThan(3);
      expect(entry.slugs.length).toBeGreaterThan(0);
      expect(entry.keywords.length).toBeGreaterThan(0);
      expect(entry.concepts.length).toBeGreaterThanOrEqual(3);
      expect(entry.formulas.length).toBeGreaterThanOrEqual(2);
      expect(entry.pitfalls.length).toBeGreaterThanOrEqual(3);
      expect(entry.questions.length).toBeGreaterThanOrEqual(2);

      for (const concept of entry.concepts) expect(concept.trim().length).toBeGreaterThan(10);
      for (const formula of entry.formulas) {
        expect(formula.label.trim().length).toBeGreaterThan(0);
        expect(formula.detail.trim().length).toBeGreaterThan(5);
      }
      for (const pitfall of entry.pitfalls) expect(pitfall.trim().length).toBeGreaterThan(10);

      const prompts = new Set<string>();
      for (const question of entry.questions) {
        expect(question.prompt.trim().length).toBeGreaterThan(10);
        expect(question.answer.trim().length).toBeGreaterThan(10);
        expect(question.explanation.trim().length).toBeGreaterThan(10);
        expect(prompts.has(question.prompt)).toBe(false);
        prompts.add(question.prompt);
      }
    }
  });

  it("covers the requested core CS areas with accurate key facts", () => {
    const corpus = JSON.stringify(REVISION_CATALOG).toLowerCase();
    const requiredPhrases = [
      "o(n log n)",
      "load factor",
      "dijkstra",
      "deadlock",
      "virtual memory",
      "acid",
      "normalization",
      "bcnf",
      "cache-control",
      "http/3",
      "endianness",
      "amat",
      "malloc",
      "undefined behavior",
      "event loop",
      "structural",
      "xss",
      "csrf",
      "oauth",
      "jwt",
      "consistent hashing",
      "quorum",
      "boolean algebra",
      "tcp",
      "udp",
    ];
    for (const phrase of requiredPhrases) {
      expect(corpus, `catalog should mention ${phrase}`).toContain(phrase);
    }

    const coveredDomains = new Set(REVISION_CATALOG.map((entry) => entry.domain));
    for (const key of ["dsa", "corecs", "fullstack", "security", "advanced"] as DomainKey[]) {
      expect(coveredDomains.has(key)).toBe(true);
    }
  });

  it("has active catalog topics for every starter slug with curated content", () => {
    const active = getActiveRevisionTopicOptions();
    const activeSlugs = new Set(active.map((topic) => topic.slug));
    expect(active.length).toBeGreaterThan(20);
    for (const option of active) {
      expect(option).toEqual({
        slug: expect.any(String),
        title: expect.any(String),
        domain: expect.any(String),
        canonicalPath: `/${option.domain}/${option.slug}`,
      });
    }
    for (const slug of STARTER_TOPIC_SLUGS) {
      expect(activeSlugs.has(slug)).toBe(true);
      const topic = active.find((item) => item.slug === slug)!;
      expect(findCatalogEntry(topic)).not.toBeNull();
    }
  });

  it("maps domain keys to readable labels including unknown fallbacks", () => {
    for (const domain of domains) {
      expect(getRevisionDomainLabel(domain.domainKey)).toBe(domain.name);
    }
    expect(getRevisionDomainLabel("dsa")).toBe("Data Structures & Algorithms");
    expect(getRevisionDomainLabel("quantum basket weaving")).toBe("Quantum Basket Weaving");
  });
});

describe("findCatalogEntry", () => {
  it("matches exact slugs and slugified topic titles", () => {
    expect(findCatalogEntry({ slug: "operating-systems", title: "Anything" })?.id).toBe(
      "operating-systems"
    );
    expect(
      findCatalogEntry({
        slug: "custom-slug",
        title: "Hash Table (Hashing, Collisions)",
      })?.id
    ).toBe("hash-tables");
    expect(
      findCatalogEntry({
        slug: "where-does-this-come-from",
        title: "Sorting Algorithms (Stability, Complexity)",
      })?.id
    ).toBe("sorting");
  });

  it("matches arbitrary topics by keyword phrases", () => {
    expect(findCatalogEntry({ slug: "x", title: "TCP & UDP Networking" })?.id).toBe("networking");
    expect(findCatalogEntry({ slug: "x", title: "ACID, Normalization and BCNF" })?.id).toBe("dbms");
    expect(findCatalogEntry({ slug: "x", title: "HTTP caching with ETag" })?.id).toBe(
      "web-protocols"
    );
    expect(findCatalogEntry({ slug: "x", title: "Endianness and CPU pipeline" })?.id).toBe(
      "computer-architecture"
    );
    expect(findCatalogEntry({ slug: "x", title: "OAuth2 and JWT sessions" })?.id).toBe("auth");
  });

  it("does not force unrelated topics into a curated sheet", () => {
    expect(findCatalogEntry({ slug: "basket-weaving", title: "Basket Weaving" })).toBeNull();
    expect(
      findCatalogEntry({
        slug: "cryptography-fundamentals",
        title: "Cryptography Fundamentals (Hashing, Signatures)",
      })
    ).toBeNull();
  });

  it("handles empty catalogs and malformed metadata safely", () => {
    expect(findCatalogEntry({ slug: "operating-systems", title: "OS" }, [])).toBeNull();
    expect(
      findCatalogEntry({ slug: "", title: "" } as Pick<RevisionTopicMeta, "slug" | "title">)
    ).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*  buildSheetForTopic                                                        */
/* -------------------------------------------------------------------------- */

describe("buildSheetForTopic", () => {
  it("builds a curated sheet with mastery, links, and canonical path", () => {
    const topic = makeTopic("operating-systems", {
      title: "Operating Systems (Processes, Memory, Files)",
      domain: "corecs",
      canonicalPath: "/corecs/operating-systems",
    });
    const learning = emptyLearning({
      visited: { "operating-systems": daysAgo(2) },
      completed: ["operating-systems"],
    });
    const store = makeStore({ "operating-systems": masteredReview({ reps: 2, lapses: 1 }) });

    const sheet = buildSheetForTopic(topic, REVISION_CATALOG, {}, store, {
      learning,
      now: NOW,
    });

    expect(sheet.topicSlug).toBe("operating-systems");
    expect(sheet.title).toContain("Operating Systems");
    expect(sheet.domain).toBe("corecs");
    expect(sheet.domainName).toBe("Core Computer Science");
    expect(sheet.canonicalPath).toBe("/corecs/operating-systems");
    expect(sheet.concepts.length).toBeGreaterThanOrEqual(3);
    expect(sheet.formulas.length).toBeGreaterThanOrEqual(2);
    expect(sheet.pitfalls.length).toBeGreaterThanOrEqual(3);
    expect(sheet.questions.length).toBeGreaterThanOrEqual(2);
    expect(sheet.masteryScore).toBeGreaterThan(0);
    expect(sheet.masteryScore).toBeLessThanOrEqual(100);
    expect(sheet.masteryLevelLabel).toBe(MASTERY_LEVEL_LABELS[sheet.masteryLevel]);
    expect(sheet.links.some((link) => link.href === "/corecs/operating-systems")).toBe(true);
    expect(sheet.links.some((link) => link.href === "/mastery")).toBe(true);
    expect(new Set(sheet.links.map((link) => link.href)).size).toBe(sheet.links.length);
    expect(sheet.notesExcerpt).toBeUndefined();
  });

  it("falls back to a non-empty domain template for arbitrary topics", () => {
    const topic = makeTopic("basket-weaving", {
      title: "Basket Weaving Fundamentals",
      domain: "devops",
      domainName: "DevOps / Cloud / Engineering",
      canonicalPath: "/devops/basket-weaving",
    });
    const sheet = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      {},
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(sheet.title).toBe("Basket Weaving Fundamentals");
    expect(sheet.concepts.length).toBeGreaterThanOrEqual(3);
    expect(sheet.formulas.length).toBeGreaterThanOrEqual(2);
    expect(sheet.pitfalls.length).toBeGreaterThanOrEqual(3);
    expect(sheet.questions.length).toBeGreaterThanOrEqual(2);
    expect(sheet.links.length).toBeGreaterThanOrEqual(2);
    for (const question of sheet.questions) {
      expect(question.answer.trim().length).toBeGreaterThan(10);
      expect(question.explanation.trim().length).toBeGreaterThan(10);
    }
    expect(JSON.stringify(sheet)).toContain("Basket Weaving Fundamentals");
    expect(sheet.reason).toBe("Starter");
    expect(sheet.masteryLevel).toBe("not-started");
    expect(sheet.masteryScore).toBe(0);
  });

  it("produces non-empty fallbacks for all eight domains", () => {
    for (const domain of domains) {
      const sheet = buildSheetForTopic(
        makeTopic(`arbitrary-${domain.domainKey}`, {
          title: `Arbitrary ${domain.name} Topic`,
          domain: domain.domainKey,
          canonicalPath: `/${domain.domainKey}/arbitrary`,
        }),
        REVISION_CATALOG,
        {},
        createEmptyReviewStore(),
        { now: NOW }
      );
      expect(sheet.concepts.length).toBeGreaterThan(0);
      expect(sheet.formulas.length).toBeGreaterThan(0);
      expect(sheet.pitfalls.length).toBeGreaterThan(0);
      expect(sheet.questions.length).toBeGreaterThanOrEqual(2);
      expect(sheet.questions.every((q) => q.answer && q.explanation && q.prompt)).toBe(true);
    }
  });

  it("handles arbitrary custom catalogs with empty sections by using the fallback", () => {
    const brokenCatalog: RevisionCatalogEntry[] = [
      {
        id: "broken",
        slugs: ["broken-topic"],
        keywords: [],
        title: "Broken",
        domain: "corecs",
        concepts: [],
        formulas: [],
        pitfalls: [],
        questions: [{ prompt: "only one", answer: "bad", explanation: "" }],
      },
    ];
    const sheet = buildSheetForTopic(
      makeTopic("broken-topic", { domain: "corecs", canonicalPath: "/corecs/broken-topic" }),
      brokenCatalog,
      {},
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(sheet.concepts.length).toBeGreaterThan(0);
    expect(sheet.formulas.length).toBeGreaterThan(0);
    expect(sheet.pitfalls.length).toBeGreaterThan(0);
    expect(sheet.questions.length).toBeGreaterThanOrEqual(2);
  });

  it("merges a note excerpt via the notes helpers and truncates long notes", () => {
    const topic = makeTopic("jsviz", { title: "JavaScript Visualizer", canonicalPath: "/fullstack/jsviz" });
    const short = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      { jsviz: "  Event loop: microtasks drain before macrotasks.\nRemember closures!  " },
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(short.notesExcerpt).toBe(
      "Event loop: microtasks drain before macrotasks. Remember closures!"
    );
    expect(short.reason).toBe("From your notes");

    const longNote = `UNIQUE_START ${"word ".repeat(80)} UNIQUE_END`;
    const long = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      { jsviz: longNote },
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(long.notesExcerpt?.startsWith("UNIQUE_START")).toBe(true);
    expect(long.notesExcerpt?.endsWith("…")).toBe(true);
    expect(long.notesExcerpt?.length).toBeLessThanOrEqual(260);

    const blank = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      { jsviz: "   \n\t " },
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(blank.notesExcerpt).toBeUndefined();
  });

  it("ignores unsafe or non-string note values", () => {
    const topic = makeTopic("jsviz", { title: "JavaScript Visualizer", canonicalPath: "/fullstack/jsviz" });
    const malformedNotes = JSON.parse(
      '{"jsviz":"hello","other":123,"__proto__":"polluted","constructor":"bad"}'
    ) as Record<string, string>;
    const sheet = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      malformedNotes,
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(sheet.notesExcerpt).toBe("hello");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("derives reasons from due, weak, bookmark, and note signals and honors overrides", () => {
    const topic = makeTopic("jsviz", { title: "JavaScript Visualizer", canonicalPath: "/fullstack/jsviz" });

    const due = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      {},
      makeStore({ jsviz: dueReview(daysAgo(2)) }),
      { now: NOW }
    );
    expect(due.reason).toBe("Due for review");

    const weak = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      {},
      createEmptyReviewStore(),
      { learning: emptyLearning({ visited: { jsviz: daysAgo(1) } }), now: NOW }
    );
    expect(weak.reason).toBe("Needs practice");

    const bookmarked = buildSheetForTopic(
      topic,
      REVISION_CATALOG,
      {},
      createEmptyReviewStore(),
      { learning: emptyLearning({ bookmarks: ["jsviz"] }), now: NOW }
    );
    expect(bookmarked.reason).toBe("Bookmarked");

    const added = buildSheetForTopic(topic, REVISION_CATALOG, {}, createEmptyReviewStore(), {
      now: NOW,
      reason: "Added by you",
    });
    expect(added.reason).toBe("Added by you");
  });

  it("normalizes incomplete topic metadata instead of producing empty fields", () => {
    const sheet = buildSheetForTopic(
      {
        slug: "mystery-topic",
        title: "   ",
        domain: "corecs",
        canonicalPath: "",
      } as RevisionTopicMeta,
      REVISION_CATALOG,
      {},
      createEmptyReviewStore(),
      { now: NOW }
    );
    expect(sheet.title).toBe("Mystery Topic");
    expect(sheet.canonicalPath).toBe("/corecs/mystery-topic");
    expect(sheet.concepts.length).toBeGreaterThan(0);
    expect(sheet.domainName).toBe("Core Computer Science");
  });
});

/* -------------------------------------------------------------------------- */
/*  Selection & ranking                                                       */
/* -------------------------------------------------------------------------- */

describe("selectRevisionTopics", () => {
  it("returns the curated starter set with reason Starter when there is no activity", () => {
    const sheets = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning(),
      notes: {},
      now: NOW,
    });
    expect(sheets).toHaveLength(DEFAULT_REVISION_LIMIT);
    expect(sheets.map((sheet) => sheet.topicSlug)).toEqual([...STARTER_TOPIC_SLUGS]);
    expect(sheets.every((sheet) => sheet.reason === "Starter")).toBe(true);
    expect(sheets.every((sheet) => sheet.concepts.length > 0 && sheet.questions.length >= 2)).toBe(
      true
    );
  });

  it("respects limit for starter sheets, including limit 0 and over-limit caps", () => {
    const two = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning(),
      notes: {},
      limit: 2,
      now: NOW,
    });
    expect(two.map((sheet) => sheet.topicSlug)).toEqual([...STARTER_TOPIC_SLUGS].slice(0, 2));

    expect(
      selectRevisionTopics({
        masteryStore: createEmptyReviewStore(),
        learning: emptyLearning(),
        notes: {},
        limit: 0,
        now: NOW,
      })
    ).toEqual([]);

    const capped = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning(),
      notes: {},
      limit: 99,
      now: NOW,
    });
    expect(capped).toHaveLength(MAX_SELECTED_REVISION_SHEETS);
    expect(MAX_REVISION_SHEETS).toBeGreaterThanOrEqual(MAX_SELECTED_REVISION_SHEETS);
  });

  it("ranks due > needs practice > bookmarked > notes and labels each reason", () => {
    const topics = BASE_TOPICS;
    const learning = emptyLearning({
      bookmarks: ["tsviz", "jsviz"],
      visited: { sqlcosmos: daysAgo(2), websecurity: daysAgo(1) },
    });
    const store = makeStore({
      "operating-systems": dueReview(daysAgo(3)),
      websecurity: dueReview(daysFromNow(5), { reps: 2 }),
    });
    // websecurity is visited + bookmarked? no: visited and due in future -> weak.
    // dbms has a note only; jsviz is bookmarked only; sqlcosmos is visited only.
    const notes = { dbms: "Remember ACID and isolation levels." };

    const sheets = selectRevisionTopics({
      masteryStore: store,
      learning,
      notes,
      topics,
      now: NOW,
    });

    expect(sheets.map((sheet) => sheet.topicSlug)).toEqual([
      "operating-systems",
      "sqlcosmos",
      "websecurity",
      "jsviz",
    ]);
    expect(sheets.map((sheet) => sheet.reason)).toEqual([
      "Due for review",
      "Needs practice",
      "Needs practice",
      "Bookmarked",
    ]);
    // dbms (notes) is lower priority than the four selected topics.
    expect(sheets.find((sheet) => sheet.topicSlug === "dbms")).toBeUndefined();
  });

  it("ranks overdue due reviews ahead of recently due reviews", () => {
    const topics = [
      ...BASE_TOPICS,
      makeTopic("security-notes", { title: "Security Notes", domain: "security" }),
    ];
    const store = makeStore({
      "operating-systems": dueReview(daysAgo(8)),
      websecurity: dueReview(daysAgo(1)),
      dbms: dueReview(daysFromNow(-1) + 1),
      jsviz: dueReview(NOW),
    });
    const sheets = selectRevisionTopics({
      masteryStore: store,
      learning: emptyLearning({ completed: ["operating-systems", "websecurity", "dbms", "jsviz"] }),
      notes: {},
      topics,
      limit: 4,
      now: NOW,
    });
    expect(sheets.map((sheet) => sheet.topicSlug)).toEqual([
      "operating-systems",
      "dbms",
      "websecurity",
      "jsviz",
    ]);
    expect(sheets.every((sheet) => sheet.reason === "Due for review")).toBe(true);
  });

  it("treats a lapsed mastered topic or low ease as needing practice", () => {
    const lapsedStore = makeStore({
      jsviz: masteredReview({ lapses: 2, dueAt: daysFromNow(10) }),
    });
    const lapsed = selectRevisionTopics({
      masteryStore: lapsedStore,
      learning: emptyLearning({
        visited: { jsviz: daysAgo(1) },
        completed: ["jsviz"],
      }),
      notes: {},
      topics: BASE_TOPICS,
      limit: 1,
      now: NOW,
    });
    expect(lapsed[0].topicSlug).toBe("jsviz");
    expect(lapsed[0].reason).toBe("Needs practice");
    expect(lapsed[0].masteryScore).toBeGreaterThanOrEqual(80);

    const lowEaseStore = makeStore({
      tsviz: masteredReview({ ease: 1.7, dueAt: daysFromNow(10) }),
    });
    const lowEase = selectRevisionTopics({
      masteryStore: lowEaseStore,
      learning: emptyLearning({ visited: { tsviz: daysAgo(1) }, completed: ["tsviz"] }),
      notes: {},
      topics: BASE_TOPICS,
      limit: 1,
      now: NOW,
    });
    expect(lowEase[0].topicSlug).toBe("tsviz");
    expect(lowEase[0].reason).toBe("Needs practice");
  });

  it("bookmarks unfinished topics with reason Bookmarked, but skips finished mastered bookmarks", () => {
    const learning = emptyLearning({
      bookmarks: ["jsviz", "tsviz"],
      visited: { tsviz: daysAgo(1) },
      completed: ["tsviz"],
    });
    const store = makeStore({
      tsviz: masteredReview({ reps: 5 }),
    });
    const sheets = selectRevisionTopics({
      masteryStore: store,
      learning,
      notes: {},
      topics: BASE_TOPICS,
      limit: 4,
      now: NOW,
    });
    expect(sheets.map((sheet) => sheet.topicSlug)).toEqual(["jsviz"]);
    expect(sheets[0].reason).toBe("Bookmarked");
  });

  it("includes noted topics with reason From your notes, including mastered ones", () => {
    const learning = emptyLearning({
      visited: { tsviz: daysAgo(1) },
      completed: ["tsviz"],
    });
    const store = makeStore({ tsviz: masteredReview({ reps: 5 }) });
    const sheets = selectRevisionTopics({
      masteryStore: store,
      learning,
      notes: { tsviz: "Conditional types infer from union distribution.", jsviz: "   " },
      topics: BASE_TOPICS,
      limit: 4,
      now: NOW,
    });
    expect(sheets).toHaveLength(1);
    expect(sheets[0].topicSlug).toBe("tsviz");
    expect(sheets[0].reason).toBe("From your notes");
    expect(sheets[0].notesExcerpt).toContain("Conditional types");
  });

  it("honors includeBookmarked=false and still keeps weak or noted bookmarked topics", () => {
    const learning = emptyLearning({ bookmarks: ["jsviz", "tsviz"] });
    const withoutBookmarks = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning,
      notes: {},
      topics: BASE_TOPICS,
      includeBookmarked: false,
      now: NOW,
    });
    expect(withoutBookmarks.map((sheet) => sheet.topicSlug)).toEqual([...STARTER_TOPIC_SLUGS]);
    expect(withoutBookmarks.every((sheet) => sheet.reason === "Starter")).toBe(true);

    const withNote = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning,
      notes: { jsviz: "Closures capture bindings." },
      topics: BASE_TOPICS,
      includeBookmarked: false,
      now: NOW,
    });
    expect(withNote.map((sheet) => sheet.topicSlug)).toEqual(["jsviz"]);
    expect(withNote[0].reason).toBe("From your notes");

    const withVisit = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning({
        bookmarks: ["tsviz", "jsviz"],
        visited: { tsviz: daysAgo(1) },
      }),
      notes: {},
      topics: BASE_TOPICS,
      includeBookmarked: false,
      now: NOW,
    });
    expect(withVisit.map((sheet) => sheet.topicSlug)).toEqual(["tsviz"]);
    expect(withVisit[0].reason).toBe("Needs practice");
  });

  it("dedupes duplicate topics, bookmarks, completions, and repeated notes keys", () => {
    const topics = [
      ...BASE_TOPICS,
      makeTopic("jsviz", { title: "JS Duplicate", canonicalPath: "/fullstack/jsviz" }),
      makeTopic("jsviz", { title: "JS Duplicate 3", canonicalPath: "/fullstack/jsviz" }),
    ];
    const learning = emptyLearning({
      bookmarks: ["jsviz", "jsviz", "jsviz"],
      completed: ["jsviz", "jsviz"],
    });
    const sheets = selectRevisionTopics({
      masteryStore: makeStore({ jsviz: dueReview(daysAgo(1)) }),
      learning,
      notes: { jsviz: "one", jsviz2: "not a topic" },
      topics,
      limit: 4,
      now: NOW,
    });
    const slugs = sheets.map((sheet) => sheet.topicSlug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((slug) => slug === "jsviz")).toHaveLength(1);
    expect(sheets[0].title).toBe("JavaScript Visualizer");
  });

  it("caps ranked results at 4 and honors smaller limits", () => {
    const learning = emptyLearning({
      bookmarks: ["jsviz"],
      visited: {
        arrayviz: daysAgo(1),
        "operating-systems": daysAgo(2),
        dbms: daysAgo(3),
        webprotocols: daysAgo(4),
        sqlcosmos: daysAgo(5),
      },
    });
    const store = makeStore({
      tsviz: dueReview(daysAgo(1)),
      websecurity: dueReview(daysAgo(2)),
    });
    const top4 = selectRevisionTopics({
      masteryStore: store,
      learning,
      notes: {},
      topics: BASE_TOPICS,
      now: NOW,
    });
    expect(top4).toHaveLength(4);
    expect(top4.map((sheet) => sheet.topicSlug).slice(0, 2)).toEqual([
      "websecurity",
      "tsviz",
    ]);

    const two = selectRevisionTopics({
      masteryStore: store,
      learning,
      notes: {},
      topics: BASE_TOPICS,
      limit: 2,
      now: NOW,
    });
    expect(two).toHaveLength(2);
    expect(two.map((sheet) => sheet.topicSlug)).toEqual(["websecurity", "tsviz"]);

    const capped = selectRevisionTopics({
      masteryStore: store,
      learning,
      notes: {},
      topics: BASE_TOPICS,
      limit: 50,
      now: NOW,
    });
    expect(capped).toHaveLength(4);
  });

  it("breaks ties deterministically by mastery score then slug regardless of input order", () => {
    const topicsA = [
      ...BASE_TOPICS,
      makeTopic("zebra-topic", { title: "Zebra Topic" }),
      makeTopic("alpha-topic", { title: "Alpha Topic" }),
      makeTopic("middle-topic", { title: "Middle Topic" }),
    ];
    const topicsB = [...topicsA].reverse();
    const learning = emptyLearning({
      bookmarks: ["zebra-topic", "alpha-topic", "middle-topic"],
    });
    const first = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning,
      notes: {},
      topics: topicsA,
      now: NOW,
    });
    const second = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning,
      notes: {},
      topics: topicsB,
      now: NOW,
    });
    expect(first.map((sheet) => sheet.topicSlug)).toEqual([
      "alpha-topic",
      "middle-topic",
      "zebra-topic",
    ]);
    expect(second.map((sheet) => sheet.topicSlug)).toEqual(
      first.map((sheet) => sheet.topicSlug)
    );
  });

  it("breaks same-category priority ties toward lower mastery scores", () => {
    const learning = emptyLearning({
      bookmarks: ["arrayviz", "jsviz"],
      visited: { jsviz: daysAgo(1) },
    });
    // jsviz is weak (lower mastery) and bookmarked; arrayviz is only bookmarked.
    const notes = {};
    const sheets = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning,
      notes,
      topics: BASE_TOPICS,
      now: NOW,
    });
    expect(sheets.map((sheet) => sheet.topicSlug)).toEqual(["jsviz", "arrayviz"]);
    expect(sheets[0].reason).toBe("Needs practice");
    expect(sheets[1].reason).toBe("Bookmarked");
  });

  it("builds fallback sheets for custom topics with no curated entry", () => {
    const topics = [
      makeTopic("basket-weaving", {
        title: "Basket Weaving Studio",
        domain: "devops",
        canonicalPath: "/devops/basket-weaving",
      }),
    ];
    const sheets = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning({ visited: { "basket-weaving": daysAgo(1) } }),
      notes: {},
      topics,
      now: NOW,
    });
    expect(sheets).toHaveLength(1);
    expect(sheets[0].topicSlug).toBe("basket-weaving");
    expect(sheets[0].reason).toBe("Needs practice");
    expect(sheets[0].concepts.length).toBeGreaterThan(0);
    expect(sheets[0].questions.length).toBeGreaterThanOrEqual(2);
    expect(sheets[0].notesExcerpt).toBeUndefined();
  });

  it("works with the real active topic catalog defaults", () => {
    const sheets = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning({
        visited: { jsviz: daysAgo(1) },
        bookmarks: ["reactcosmos"],
      }),
      notes: { websecurity: "CSP nonces > unsafe-inline." },
      now: NOW,
    });
    expect(sheets.length).toBeGreaterThanOrEqual(2);
    expect(sheets[0].topicSlug).toBe("jsviz");
    expect(sheets[0].reason).toBe("Needs practice");
    const slugs = sheets.map((sheet) => sheet.topicSlug);
    expect(slugs).toContain("reactcosmos");
    expect(slugs).toContain("websecurity");
    const reactSheet = sheets.find((sheet) => sheet.topicSlug === "reactcosmos")!;
    expect(reactSheet.reason).toBe("Bookmarked");
    expect(reactSheet.concepts.length).toBeGreaterThan(0);
    expect(reactSheet.questions.length).toBeGreaterThanOrEqual(2);
    expect(reactSheet.canonicalPath).toBe(catalogTopics.find((t) => t.slug === "reactcosmos")!.canonicalPath);
  });
});

/* -------------------------------------------------------------------------- */
/*  Review scheduling integration                                             */
/* -------------------------------------------------------------------------- */

describe("review scheduling helpers with revision", () => {
  it("schedules reviews through applyReview and surfaces due topics first", () => {
    const past = daysAgo(6);
    let store = createEmptyReviewStore();
    const first = applyReview(store, "jsviz", "good", past);
    expect(first.state.intervalDays).toBe(1);
    expect(first.state.dueAt).toBe(past + DAY_MS);
    store = first.store;

    // Due 5 days ago → selection ranks it as due.
    const dueSheets = selectRevisionTopics({
      masteryStore: store,
      learning: emptyLearning(),
      notes: {},
      topics: BASE_TOPICS,
      now: NOW,
    });
    expect(dueSheets[0].topicSlug).toBe("jsviz");
    expect(dueSheets[0].reason).toBe("Due for review");

    // Rate Good today: advances to the 3-day rung, no longer due.
    const second = applyReview(store, "jsviz", "good", NOW);
    expect(second.state.intervalDays).toBe(3);
    expect(second.state.dueAt).toBe(NOW + 3 * DAY_MS);
    store = second.store;

    const afterSheets = selectRevisionTopics({
      masteryStore: store,
      learning: emptyLearning(),
      notes: {},
      topics: BASE_TOPICS,
      now: NOW,
    });
    expect(afterSheets[0].topicSlug).toBe("jsviz");
    expect(afterSheets[0].reason).toBe("Needs practice");
    expect(afterSheets[0].masteryScore).toBeGreaterThan(0);
  });

  it("Again resets to 1 day with a lapse and Easy advances two rungs", () => {
    const current = makeReviewState({
      reps: 2,
      intervalDays: 7,
      dueAt: daysAgo(1),
      lastReviewedAt: daysAgo(8),
      ease: 2.5,
      lapses: 0,
    });
    const again = scheduleReview(current, "again", NOW);
    expect(again.intervalDays).toBe(1);
    expect(again.lapses).toBe(1);
    expect(again.ease).toBeLessThan(2.5);
    expect(again.dueAt).toBe(NOW + DAY_MS);

    const easy = scheduleReview(current, "easy", NOW);
    expect(easy.intervalDays).toBe(30);
    expect(easy.ease).toBeGreaterThan(2.5);
    expect(previewIntervalDays(current, "hard")).toBe(7);
    expect(previewIntervalDays(undefined, "good")).toBe(1);
    expect(previewIntervalDays(undefined, "easy")).toBe(3);
  });

  it("a lapsed review still due is ranked due, and a rescheduled future review drops out of due", () => {
    const lapsed = makeReviewState({
      reps: 3,
      intervalDays: 1,
      dueAt: daysAgo(2),
      lastReviewedAt: daysAgo(3),
      ease: 1.9,
      lapses: 1,
    });
    const store = makeStore({ tsviz: lapsed });
    const dueSheets = selectRevisionTopics({
      masteryStore: store,
      learning: emptyLearning(),
      notes: {},
      topics: BASE_TOPICS,
      limit: 1,
      now: NOW,
    });
    expect(dueSheets[0].topicSlug).toBe("tsviz");
    expect(dueSheets[0].reason).toBe("Due for review");

    const rescheduled = applyReview(store, "tsviz", "easy", NOW);
    const futureSheets = selectRevisionTopics({
      masteryStore: rescheduled.store,
      learning: emptyLearning(),
      notes: {},
      topics: BASE_TOPICS,
      limit: 1,
      now: NOW,
    });
    expect(futureSheets[0].topicSlug).toBe("tsviz");
    expect(futureSheets[0].reason).toBe("Needs practice");
  });
});

/* -------------------------------------------------------------------------- */
/*  Malformed input resilience                                                */
/* -------------------------------------------------------------------------- */

describe("malformed local data resilience", () => {
  it("survives malformed learning, notes, and mastery store objects", () => {
    const malformedLearning = {
      bookmarks: ["jsviz", 42, null, "jsviz", ""],
      completed: null,
      visited: { jsviz: Number.NaN, tsviz: "yesterday", dbms: -5, sqlcosmos: daysAgo(1) },
    } as unknown as LearningState;
    const malformedNotes = JSON.parse('{"jsviz":"ok","bad":null,"__proto__":"x"}') as Record<
      string,
      string
    >;
    const malformedStore = {
      reviews: { jsviz: { dueAt: "soon", reps: "many" }, tsviz: null },
      daily: "not-an-object",
    } as unknown as ReviewStore;

    expect(() =>
      selectRevisionTopics({
        masteryStore: malformedStore,
        learning: malformedLearning,
        notes: malformedNotes,
        topics: BASE_TOPICS,
        now: NOW,
      })
    ).not.toThrow();

    const sheets = selectRevisionTopics({
      masteryStore: malformedStore,
      learning: malformedLearning,
      notes: malformedNotes,
      topics: BASE_TOPICS,
      now: NOW,
    });
    const slugs = sheets.map((sheet) => sheet.topicSlug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain("sqlcosmos");
    const jsSheet = sheets.find((sheet) => sheet.topicSlug === "jsviz")!;
    expect(jsSheet.reason).toBe("Bookmarked");
    expect(jsSheet.notesExcerpt).toBe("ok");
  });

  it("treats parseReviewStore output from corrupt storage as an empty store", () => {
    expect(parseReviewStore("{not json")).toEqual(createEmptyReviewStore());
    expect(parseReviewStore(null)).toEqual(createEmptyReviewStore());
    expect(parseReviewStore(JSON.stringify({ reviews: { jsviz: { dueAt: -1 } } }))).toEqual({
      reviews: {},
      daily: {},
    });
    const sheets = selectRevisionTopics({
      masteryStore: parseReviewStore("garbage"),
      learning: emptyLearning(),
      notes: {},
      now: NOW,
    });
    expect(sheets.every((sheet) => sheet.reason === "Starter")).toBe(true);
  });

  it("handles missing or malformed selection inputs without throwing", () => {
    expect(
      selectRevisionTopics(undefined as unknown as Parameters<typeof selectRevisionTopics>[0])
    ).toEqual([]);
    const sheets = selectRevisionTopics({
      masteryStore: undefined as unknown as ReviewStore,
      learning: undefined as unknown as LearningState,
      notes: undefined as unknown as Record<string, string>,
      now: Number.NaN,
    });
    expect(sheets.length).toBeGreaterThan(0);
    expect(sheets.every((sheet) => sheet.reason === "Starter")).toBe(true);
  });

  it("sanitizes notes and builds safely with malformed runtime objects", () => {
    const sheet = buildSheetForTopic(
      makeTopic("jsviz", { title: "JavaScript", canonicalPath: "/fullstack/jsviz" }),
      REVISION_CATALOG,
      null as unknown as Record<string, string>,
      undefined as unknown as ReviewStore,
      { learning: { bookmarks: "nope" } as unknown as LearningState, now: NOW }
    );
    expect(sheet.notesExcerpt).toBeUndefined();
    expect(sheet.concepts.length).toBeGreaterThan(0);
    expect(sheet.masteryLevel).toBe("not-started");
  });
});

/* -------------------------------------------------------------------------- */
/*  Fingerprint, document, and Markdown export                                */
/* -------------------------------------------------------------------------- */

describe("createRevisionFingerprint", () => {
  it("is deterministic and order-insensitive for sets and keys", () => {
    const a = createRevisionFingerprint({
      masteryStore: makeStore({ jsviz: dueReview(daysAgo(1)), tsviz: masteredReview() }),
      learning: emptyLearning({
        bookmarks: ["jsviz", "tsviz"],
        completed: ["dbms", "arrayviz"],
        visited: { jsviz: daysAgo(1), tsviz: daysAgo(2) },
      }),
      notes: { jsviz: "a", dbms: "b" },
    });
    const b = createRevisionFingerprint({
      masteryStore: {
        reviews: { tsviz: masteredReview(), jsviz: dueReview(daysAgo(1)) },
        daily: {},
      },
      learning: emptyLearning({
        bookmarks: ["tsviz", "jsviz"],
        completed: ["arrayviz", "dbms"],
        visited: { tsviz: daysAgo(2), jsviz: daysAgo(1) },
      }),
      notes: { dbms: "b", jsviz: "a" },
    });
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(createRevisionFingerprint({
      masteryStore: makeStore({ jsviz: dueReview(daysAgo(1)), tsviz: masteredReview() }),
      learning: emptyLearning({
        bookmarks: ["jsviz", "tsviz"],
        completed: ["dbms", "arrayviz"],
        visited: { jsviz: daysAgo(1), tsviz: daysAgo(2) },
      }),
      notes: { jsviz: "a", dbms: "b" },
    })).toBe(a);
  });

  it("changes whenever reviews, learning, or notes change", () => {
    const base = {
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning({ bookmarks: ["jsviz"] }),
      notes: { jsviz: "note" },
    };
    const baseHash = createRevisionFingerprint(base);

    expect(
      createRevisionFingerprint({
        ...base,
        learning: emptyLearning({ bookmarks: ["jsviz", "tsviz"] }),
      })
    ).not.toBe(baseHash);

    expect(
      createRevisionFingerprint({
        ...base,
        masteryStore: makeStore({ jsviz: dueReview(daysAgo(1)) }),
      })
    ).not.toBe(baseHash);

    expect(
      createRevisionFingerprint({ ...base, notes: { jsviz: "updated note" } })
    ).not.toBe(baseHash);

    expect(
      createRevisionFingerprint({
        ...base,
        notes: { jsviz: "note", tsviz: "extra" },
      })
    ).not.toBe(baseHash);
  });

  it("is stable for empty/malformed inputs and never throws", () => {
    const empty = createEmptyReviewStore();
    const h1 = createRevisionFingerprint({
      masteryStore: empty,
      learning: emptyLearning(),
      notes: {},
    });
    const h2 = createRevisionFingerprint({
      masteryStore: undefined as unknown as ReviewStore,
      learning: null as unknown as LearningState,
      notes: "bad" as unknown as Record<string, string>,
    });
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{16}$/);
    expect(
      createRevisionFingerprint(undefined as unknown as Parameters<typeof createRevisionFingerprint>[0])
    ).toBe(h1);
  });
});

describe("createRevisionDocument & toRevisionMarkdown", () => {
  const arraysEntry = REVISION_CATALOG.find((entry) => entry.id === "arrays")!;
  const webEntry = REVISION_CATALOG.find((entry) => entry.id === "web-security")!;

  it("creates a deterministic document with cloned sheets and excluding generatedAt from fingerprint", () => {
    const sheet = sheetFromCatalog(arraysEntry);
    const doc1 = createRevisionDocument([sheet], {
      generatedAt: "2026-12-17T10:00:00.000Z",
    });
    const doc2 = createRevisionDocument(
      [sheetFromCatalog(arraysEntry)],
      { generatedAt: "2026-12-18T10:00:00.000Z" }
    );
    expect(doc1.title).toBe("CSCosmos Revision Sheets");
    expect(doc1.sheets).not.toBe(doc2.sheets);
    expect(doc1.fingerprint).toBe(doc2.fingerprint);
    expect(doc1.fingerprint).toMatch(/^[0-9a-f]{16}$/);

    doc1.sheets[0].concepts.push("mutated");
    expect(sheet.concepts).not.toContain("mutated");

    const changed = createRevisionDocument([sheetFromCatalog(arraysEntry, { title: "Changed" })]);
    expect(changed.fingerprint).not.toBe(doc1.fingerprint);
    expect(changed.generatedAt).toBe("");
  });

  it("filters malformed sheet entries defensively", () => {
    const valid = sheetFromCatalog(arraysEntry);
    const doc = createRevisionDocument(
      [null, { topicSlug: "" }, valid] as unknown as TopicRevisionSheet[],
      { title: "  Custom Title  " }
    );
    expect(doc.title).toBe("Custom Title");
    expect(doc.sheets).toHaveLength(1);
    expect(doc.sheets[0].topicSlug).toBe(valid.topicSlug);
  });

  it("escapes Markdown special characters, line-start markers, and horizontal rules", () => {
    expect(escapeRevisionMarkdown("*bold* _italic_ `code` [link](x) <tag> # head | pipe \\ slash")).toBe(
      "\\*bold\\* \\_italic\\_ \\`code\\` \\[link\\](x) \\<tag\\> \\# head \\| pipe \\\\ slash"
    );
    expect(escapeRevisionMarkdown("- item")).toBe("\\- item");
    expect(escapeRevisionMarkdown("+ item")).toBe("\\+ item");
    expect(escapeRevisionMarkdown("1. item")).toBe("1\\. item");
    expect(escapeRevisionMarkdown("> quote")).toBe("\\> quote");
    expect(escapeRevisionMarkdown("---")).toBe("\\---");
    expect(escapeRevisionMarkdown("line1\r\nline2")).toBe("line1\nline2");
  });

  it("renders all sections with proper Markdown formatting and escaped notes", () => {
    const sheet = sheetFromCatalog(arraysEntry, {
      title: "Arrays *Deep Dive*",
      notesExcerpt: "Line one\n# not a heading\n- not a bullet",
      links: [
        { label: "Lesson [main]", href: "/dsa/arrayviz" },
        { label: "Bad link", href: "javascript:alert(1)" },
        { label: "Path with space", href: "/topics?q=a b(c)" },
      ],
    });
    const doc = createRevisionDocument([sheet], {
      title: "Revision *Draft*",
      generatedAt: "2026-12-17T10:00:00.000Z",
    });
    const markdown = toRevisionMarkdown(doc);

    expect(markdown).toContain("# Revision \\*Draft\\*");
    expect(markdown).toContain("1 sheet · Generated 2026-12-17T10:00:00.000Z");
    expect(markdown).toContain(`Snapshot ${doc.fingerprint}`);
    expect(markdown).toContain("## 1. Arrays \\*Deep Dive\\*");
    expect(markdown).toContain("**Domain:** Data Structures & Algorithms");
    expect(markdown).toContain("**Reason:** Needs practice");
    expect(markdown).toContain("**Mastery:** 42/100 (Learning)");
    expect(markdown).toContain("**Lesson:** [Arrays \\*Deep Dive\\*](/dsa/arrayviz)");
    expect(markdown).toContain("### Key Concepts");
    expect(markdown).toContain("### Formulas & Rules");
    expect(markdown).toContain("### Common Pitfalls");
    expect(markdown).toContain("### Notes");
    expect(markdown).toContain("> Line one");
    expect(markdown).toContain("> \\# not a heading");
    expect(markdown).toContain("> \\- not a bullet");
    expect(markdown).toContain("### Self-Check Questions");
    expect(markdown).toContain("**Q1. Why is appending to a dynamic array O(1) amortized rather than O(1) worst-case?**");
    expect(markdown).toContain("**Answer:**");
    expect(markdown).toContain("**Why it works:**");
    expect(markdown).toContain("### Links");
    expect(markdown).toContain("- [Lesson \\[main\\]](/dsa/arrayviz)");
    expect(markdown).toContain("- [Bad link](#)");
    expect(markdown).toContain("- [Path with space](/topics?q=a%20b%28c%29)");
    expect(markdown).toContain(
      `- **${escapeRevisionMarkdown(arraysEntry.formulas[0].label)}:** ${escapeRevisionMarkdown(arraysEntry.formulas[0].detail)}`
    );
    expect(markdown.startsWith("# Revision \\*Draft\\*\n")).toBe(true);
    expect(markdown.endsWith("\n")).toBe(true);
  });

  it("renders multiple sheets with numbering, custom titles, and empty-safe fields", () => {
    const doc = createRevisionDocument(
      [sheetFromCatalog(arraysEntry), sheetFromCatalog(webEntry, { notesExcerpt: undefined })],
      { title: "Two Sheets", generatedAt: "" }
    );
    const markdown = toRevisionMarkdown(doc);
    expect(markdown).toContain("2 sheets");
    expect(markdown).not.toContain("Generated");
    expect(markdown).toContain("## 1. Arrays, Memory Layout & Big-O");
    expect(markdown).toContain("## 2. Web Security: XSS, CSRF, CSP & CORS");
    expect(markdown).not.toContain("### Notes");
    expect((markdown.match(/^---$/gm) ?? []).length).toBe(2);
    expect(markdown).toContain("**Q2.");
  });

  it("handles empty documents and missing fields gracefully", () => {
    const empty = createRevisionDocument([]);
    const markdown = toRevisionMarkdown(empty);
    expect(markdown).toContain("# CSCosmos Revision Sheets");
    expect(markdown).toContain("0 sheets");
    expect(markdown).not.toContain("## 1.");

    const malformed = toRevisionMarkdown(
      undefined as unknown as Parameters<typeof toRevisionMarkdown>[0]
    );
    expect(malformed).toContain("# CSCosmos Revision Sheets");
  });

  it("keeps Markdown export free of raw HTML-ish injection from note text", () => {
    const sheet = sheetFromCatalog(arraysEntry, {
      notesExcerpt: "<script>alert('x')</script> **not bold**",
    });
    const markdown = toRevisionMarkdown(createRevisionDocument([sheet]));
    expect(markdown).not.toContain("<script>");
    expect(markdown).toContain("\\<script\\>");
    expect(markdown).toContain("\\*\\*not bold\\*\\*");
  });
});

/* -------------------------------------------------------------------------- */
/*  SSR safety                                                                */
/* -------------------------------------------------------------------------- */

describe("SSR safety", () => {
  it("runs in a Node environment without window/document and exposes pure data", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");

    const options = getActiveRevisionTopicOptions();
    expect(options.length).toBeGreaterThan(0);
    expect(Object.keys(options[0]).sort()).toEqual(
      ["canonicalPath", "domain", "slug", "title"].sort()
    );

    const sheets = selectRevisionTopics({
      masteryStore: createEmptyReviewStore(),
      learning: emptyLearning({ visited: { arrayviz: daysAgo(1) } }),
      notes: { arrayviz: "Contiguous memory." },
      now: NOW,
    });
    expect(sheets[0].notesExcerpt).toBe("Contiguous memory.");
    expect(toRevisionMarkdown(createRevisionDocument(sheets))).toContain("### Key Concepts");
  });
});
