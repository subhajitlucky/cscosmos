import { describe, expect, it } from "vitest";
import {
  ARENA_HISTORY_LIMIT,
  parseArenaHistory,
  readArenaHistory,
  writeArenaHistory,
  type ArenaHistoryEntry,
} from "./arena-storage";
import { computeWeakAreas } from "./weakness";
import type { LearningState } from "@/lib/local-learning";
import type { ReviewStore } from "@/lib/mastery";

const TOPICS = [
  {
    slug: "dbms",
    title: "DBMS Foundations",
    domain: "corecs" as const,
    domainName: "Core Computer Science",
    path: "/corecs/dbms",
    count: 100,
  },
  {
    slug: "webprotocols",
    title: "HTTP & Web Protocols",
    domain: "fullstack" as const,
    domainName: "Full Stack Development",
    path: "/fullstack/webprotocols",
    count: 50,
  },
  {
    slug: "authviz",
    title: "Authentication & Authorization",
    domain: "security" as const,
    domainName: "Cybersecurity & Ethical Hacking",
    path: "/security/authviz",
    count: 60,
  },
];

const DOMAINS = [
  { key: "corecs" as const, name: "Core Computer Science", count: 100 },
  { key: "fullstack" as const, name: "Full Stack Development", count: 50 },
  { key: "security" as const, name: "Cybersecurity & Ethical Hacking", count: 60 },
];

function makeEntry(overrides: Partial<ArenaHistoryEntry> = {}): ArenaHistoryEntry {
  return {
    id: "entry-1",
    completedAt: 1_700_000_000_000,
    mode: "adaptive",
    count: 5,
    correct: 3,
    percent: 60,
    startDifficulty: "medium",
    finalDifficulty: "medium",
    highestDifficulty: "hard",
    domains: [
      { domain: "corecs", domainName: "Core Computer Science", correct: 1, total: 2 },
      { domain: "fullstack", domainName: "Full Stack Development", correct: 2, total: 3 },
    ],
    missed: [
      {
        questionId: "dbms:q1",
        prompt: "Which normal form removes transitive dependencies?",
        topicSlug: "dbms",
        topicTitle: "DBMS Foundations",
        topicPath: "/corecs/dbms",
        domain: "corecs",
        domainName: "Core Computer Science",
        correctIndex: 2,
        correctAnswer: "Third normal form",
        selectedIndex: 0,
        selectedAnswer: "First normal form",
        explanation: "3NF removes transitive dependencies.",
      },
    ],
    ...overrides,
  };
}

describe("arena local history storage", () => {
  it("parses malformed history safely and caps valid entries at 10", () => {
    expect(parseArenaHistory(null)).toEqual([]);
    expect(parseArenaHistory("")).toEqual([]);
    expect(parseArenaHistory("{not json")).toEqual([]);
    expect(parseArenaHistory(JSON.stringify({ nope: true }))).toEqual([]);

    const entries = Array.from({ length: ARENA_HISTORY_LIMIT + 4 }, (_, index) =>
      makeEntry({ id: `entry-${index}`, completedAt: 1_700_000_000_000 + index })
    );
    const parsed = parseArenaHistory(JSON.stringify(entries));
    expect(parsed).toHaveLength(ARENA_HISTORY_LIMIT);
    expect(parsed[0].id).toBe("entry-0");

    const mixed = parseArenaHistory(
      JSON.stringify([
        makeEntry({ id: "valid" }),
        { ...makeEntry({ id: "bad-mode" }), mode: "nonsense" },
        { ...makeEntry({ id: "bad-difficulty" }), startDifficulty: "impossible" },
        makeEntry({ id: "valid" }),
        "not-an-object",
      ])
    );
    expect(mixed.map((entry) => entry.id)).toEqual(["valid"]);
    expect(mixed[0].missed[0]).toMatchObject({
      topicSlug: "dbms",
      topicPath: "/corecs/dbms",
      correctIndex: 2,
    });
  });

  it("is safe to call when localStorage is unavailable", () => {
    expect(readArenaHistory()).toEqual([]);
    expect(() => writeArenaHistory([makeEntry()])).not.toThrow();
  });
});

describe("arena weak-area derivation", () => {
  it("prioritizes recent misses and low-mastery topics/domains locally", () => {
    const now = new Date(2026, 11, 17, 12, 0, 0).getTime();
    const learning: LearningState = {
      bookmarks: [],
      completed: ["webprotocols"],
      visited: {
        webprotocols: now - 2 * 24 * 60 * 60 * 1000,
        dbms: now - 5 * 24 * 60 * 60 * 1000,
      },
    };
    const reviews: ReviewStore = {
      reviews: {
        dbms: {
          reps: 1,
          intervalDays: 1,
          dueAt: now - 1000,
          lastReviewedAt: now - 2 * 24 * 60 * 60 * 1000,
          ease: 1.9,
          lapses: 2,
        },
      },
      daily: {},
    };
    const history: ArenaHistoryEntry[] = [
      makeEntry({
        id: "recent",
        missed: [
          makeEntry().missed[0],
          {
            ...makeEntry().missed[0],
            questionId: "authviz:q1",
            topicSlug: "authviz",
            topicTitle: "Authentication & Authorization",
            topicPath: "/security/authviz",
            domain: "security",
            domainName: "Cybersecurity & Ethical Hacking",
          },
        ],
      }),
    ];

    const result = computeWeakAreas({
      topics: TOPICS,
      domains: DOMAINS,
      learning,
      reviews,
      notes: { dbms: "Review 3NF and BCNF" },
      history,
      now,
    });

    expect(result.hasSignals).toBe(true);
    expect(result.signals.recentMistakes).toBe(2);
    expect(result.signals.notes).toBe(1);
    expect(result.signals.reviews).toBe(1);
    expect(result.hints.weakTopics).toContain("dbms");
    expect(result.hints.weakTopics).toContain("authviz");
    expect(result.hints.weakTopics[0]).toBe("dbms");
    expect(result.hints.weakDomains).toContain("corecs");
    expect(result.hints.weakDomains).toContain("security");
    expect(result.topicInsights[0].missedCount).toBe(1);
    expect(result.topicInsights[0].reason).toContain("Missed");
    expect(result.topicInsights[0].path).toBe("/corecs/dbms");
  });

  it("returns empty hints gracefully when there are no local signals", () => {
    const result = computeWeakAreas({
      topics: TOPICS,
      domains: DOMAINS,
      learning: { bookmarks: [], completed: [], visited: {} },
      reviews: { reviews: {}, daily: {} },
      notes: {},
      history: [],
      now: Date.now(),
    });
    expect(result.hasSignals).toBe(false);
    expect(result.hints).toEqual({ weakTopics: [], weakDomains: [] });
    expect(result.topicInsights).toEqual([]);
    expect(result.domainInsights).toEqual([]);
  });
});
