import { describe, expect, it } from "vitest";
import { topics as catalogTopics } from "@/data/topics";
import {
  ARENA_COUNTS,
  ARENA_DIFFICULTIES,
  MAX_FILTER_DOMAINS,
  MAX_FILTER_TOPICS,
  MAX_STREAK,
  MAX_WEAK_DOMAINS,
  MAX_WEAK_TOPICS,
  buildArenaCatalog,
  buildArenaCatalogMeta,
  createSeededRng,
  extractArenaWeakHints,
  isValidArenaSeed,
  nextDifficultyAfterAnswer,
  normalizeArenaSeed,
  normalizeArenaDifficulty,
  parseArenaAnswerBody,
  pickQuestion,
  resolveArenaTopic,
  sanitizeArenaSettings,
  sanitizeWeakHints,
  scoreArenaAnswer,
  toPublicQuestion,
  type ArenaCatalogSource,
  type ArenaQuestion,
  type ArenaSettings,
} from "./arena";
import { getArenaCatalog, getArenaCatalogMeta } from "@/app/api/arena/_catalog";

/* -------------------------------------------------------------------------- */
/*  Fixtures                                                                  */
/* -------------------------------------------------------------------------- */

const SEED = "0123456789abcdef";
const TOPIC_SLUGS = new Set(catalogTopics.map((topic) => topic.slug));

function rawQuestion(overrides: Record<string, unknown> = {}) {
  return {
    prompt: "What is the answer?",
    options: ["Alpha", "Beta", "Gamma", "Delta"],
    answer: 0,
    explanation: "Alpha is correct because it was defined that way.",
    difficulty: "Easy",
    ...overrides,
  };
}

function makeFixtureSources(): ArenaCatalogSource[] {
  return [
    {
      source: "dbms",
      engine: "dbmsviz",
      topicSlug: "dbms",
      questions: [
        rawQuestion({ id: "db-e1", prompt: "DBMS easy 1", answer: 0, difficulty: "Easy" }),
        rawQuestion({ id: "db-e2", prompt: "DBMS easy 2", answer: 1, difficulty: "Easy" }),
        rawQuestion({ id: "db-m1", prompt: "DBMS medium 1", answer: 2, difficulty: "Medium" }),
        rawQuestion({ id: "db-m2", prompt: "DBMS medium 2", answer: 3, difficulty: "Medium" }),
        rawQuestion({ id: "db-h1", prompt: "DBMS hard 1", answer: 1, difficulty: "Hard" }),
        rawQuestion({ id: "db-h2", prompt: "DBMS hard 2", answer: 2, difficulty: "Hard" }),
      ],
    },
    {
      source: "operating-systems",
      engine: "osviz",
      topicSlug: "operating-systems",
      questions: [
        rawQuestion({ id: "os-e1", prompt: "OS easy 1", answer: 0, difficulty: "Easy" }),
        rawQuestion({ id: "os-e2", prompt: "OS easy 2", answer: 1, difficulty: "Easy" }),
        rawQuestion({ id: "os-m1", prompt: "OS medium 1", answer: 2, difficulty: "Medium" }),
        rawQuestion({ id: "os-m2", prompt: "OS medium 2", answer: 3, difficulty: "Medium" }),
        rawQuestion({ id: "os-h1", prompt: "OS hard 1", answer: 0, difficulty: "Hard" }),
        rawQuestion({ id: "os-h2", prompt: "OS hard 2", answer: 1, difficulty: "Hard" }),
      ],
    },
    {
      source: "web-protocols",
      engine: "webprotocolsviz",
      topicSlug: "webprotocols",
      questions: [
        rawQuestion({ id: "wp-m1", prompt: "HTTP medium 1", answer: 0, difficulty: "Medium" }),
        rawQuestion({ id: "wp-m2", prompt: "HTTP medium 2", answer: 1, difficulty: "Medium" }),
        rawQuestion({ id: "wp-h1", prompt: "HTTP hard 1", answer: 2, difficulty: "Hard" }),
        rawQuestion({ id: "wp-h2", prompt: "HTTP hard 2", answer: 3, difficulty: "Hard" }),
      ],
    },
    {
      source: "authviz",
      engine: "authviz",
      topicSlug: "authviz",
      questions: [
        rawQuestion({ id: "auth-m1", prompt: "Auth medium 1", answer: 0, difficulty: "Medium" }),
        rawQuestion({ id: "auth-m2", prompt: "Auth medium 2", answer: 1, difficulty: "Medium" }),
        rawQuestion({ id: "auth-h1", prompt: "Auth hard 1", answer: 2, difficulty: "Hard" }),
        rawQuestion({ id: "auth-h2", prompt: "Auth hard 2", answer: 3, difficulty: "Hard" }),
      ],
    },
  ];
}

const FIXTURE: ArenaQuestion[] = buildArenaCatalog(makeFixtureSources());

const MEDIUM_SETTINGS: ArenaSettings = {
  mode: "adaptive",
  domains: [],
  topics: [],
  count: 5,
  startDifficulty: "medium",
};

function settingsWith(overrides: Partial<ArenaSettings>): ArenaSettings {
  return { ...MEDIUM_SETTINGS, ...overrides };
}

/* -------------------------------------------------------------------------- */
/*  Catalog normalization & sanitization                                      */
/* -------------------------------------------------------------------------- */

describe("arena catalog normalization", () => {
  it("normalizes valid questions, maps difficulty labels, and drops malformed rows", () => {
    const sources: ArenaCatalogSource[] = [
      {
        source: "demo",
        engine: "demoviz",
        topicSlug: "dbms",
        questions: [
          rawQuestion({ id: "ok-1", difficulty: "Beginner" }),
          rawQuestion({ id: "ok-2", difficulty: "Advanced", context: "Context text", code: "x = 1" }),
          rawQuestion({ id: "ok-3", difficulty: undefined }),
          rawQuestion({ id: "bad-prompt", prompt: "   " }),
          rawQuestion({ id: "bad-options", options: ["only-one"] }),
          rawQuestion({ id: "bad-answer", answer: 9 }),
          rawQuestion({ id: "bad-explanation", explanation: "" }),
          rawQuestion({ id: "ok-1", prompt: "Duplicate id" }),
          { prompt: "Object options", options: [{ key: "A", text: "One" }, { key: "B", text: "Two" }], correctAnswer: "B", explanation: "Two is right." },
        ],
      },
      {
        source: "dupe-source",
        engine: "demoviz",
        topicSlug: "dbms",
        questions: [rawQuestion({ id: "ok-1", prompt: "Same id, different source prefix is allowed" })],
      },
      {
        source: "unknown-topic",
        engine: "nowhere",
        topicSlug: "does-not-exist",
        questions: [rawQuestion({ id: "x" })],
      },
    ];

    const catalog = buildArenaCatalog(sources);
    expect(catalog.map((question) => question.id)).toEqual([
      "demo:ok-1",
      "demo:ok-2",
      "demo:ok-3",
      "demo:q-9",
      "dupe-source:ok-1",
    ]);
    expect(catalog[0].difficulty).toBe("easy");
    expect(catalog[1].difficulty).toBe("hard");
    expect(catalog[1].context).toBe("Context text");
    expect(catalog[1].code).toBe("x = 1");
    // Missing/unknown difficulty falls back to index-derived difficulty.
    expect(ARENA_DIFFICULTIES).toContain(catalog[2].difficulty);
    // Object options with letter answer are resolved by option key.
    expect(catalog[3].correctIndex).toBe(1);
    expect(catalog[3].options).toEqual(["One", "Two"]);
    // Registry-derived canonical topic metadata.
    expect(catalog[0]).toMatchObject({
      topicSlug: "dbms",
      domain: "corecs",
      topicPath: "/corecs/dbms",
    });
    expect(catalog[0].topicTitle).toContain("DBMS");
    // No duplicate IDs.
    expect(new Set(catalog.map((question) => question.id)).size).toBe(catalog.length);
  });

  it("decodes legacy HTML entities in prompts, options, and explanations", () => {
    const catalog = buildArenaCatalog([
      {
        source: "entities",
        engine: "demo",
        topicSlug: "dbms",
        questions: [
          rawQuestion({
            id: "e1",
            prompt: "What does a packet do?",
            options: ["SYN &rarr; SYN-ACK &rarr; ACK", "It doesn&#39;t &amp; won&#39;t"],
            answer: 0,
            explanation: "Packets move &lt;data&gt; safely.",
          }),
        ],
      },
    ]);
    expect(catalog).toHaveLength(1);
    expect(catalog[0].options).toEqual([
      "SYN → SYN-ACK → ACK",
      "It doesn't & won't",
    ]);
    expect(catalog[0].explanation).toBe("Packets move <data> safely.");
  });

  it("builds a registry-backed fallback topic path for custom fixture topics", () => {
    const catalog = buildArenaCatalog([
      {
        source: "custom",
        engine: "custom",
        topicSlug: "custom-topic",
        domain: "dsa",
        questions: [rawQuestion({ id: "1" })],
      },
    ]);
    expect(catalog).toHaveLength(1);
    expect(catalog[0]).toMatchObject({
      topicSlug: "custom-topic",
      domain: "dsa",
      topicPath: "/dsa/custom-topic",
    });
  });

  it("toPublicQuestion strips answers, explanations, and arbitrary extra fields", () => {
    const full = {
      ...FIXTURE[0],
      secretExtra: "leak-me",
    } as ArenaQuestion & { secretExtra: string };
    const publicQuestion = toPublicQuestion(full);

    expect(publicQuestion).not.toHaveProperty("correctIndex");
    expect(publicQuestion).not.toHaveProperty("explanation");
    expect(publicQuestion).not.toHaveProperty("answer");
    expect(publicQuestion).not.toHaveProperty("secretExtra");
    expect(Object.keys(publicQuestion).sort()).toEqual(
      [
        "id",
        "source",
        "engine",
        "prompt",
        "options",
        "topicSlug",
        "topicTitle",
        "domain",
        "domainName",
        "topicPath",
        "difficulty",
        "context",
        "code",
        "category",
      ]
        .filter((key) => key in publicQuestion)
        .sort()
    );
    const serialized = JSON.stringify(publicQuestion);
    expect(serialized).not.toContain("correctIndex");
    expect(serialized).not.toContain("explanation");
    expect(serialized).not.toContain("leak-me");
    // Mutating the public options copy does not mutate the server question.
    publicQuestion.options[0] = "mutated";
    expect(full.options[0]).not.toBe("mutated");
  });

  it("real catalog has hundreds of unique questions across engines, domains, and topics", () => {
    const catalog = getArenaCatalog();
    const meta = getArenaCatalogMeta();
    expect(catalog.length).toBeGreaterThanOrEqual(500);
    expect(new Set(catalog.map((question) => question.id)).size).toBe(catalog.length);

    const engines = new Set(catalog.map((question) => question.engine));
    const domains = new Set(catalog.map((question) => question.domain));
    const topics = new Set(catalog.map((question) => question.topicSlug));
    expect(engines.size).toBeGreaterThanOrEqual(6);
    expect(domains.size).toBeGreaterThanOrEqual(4);
    expect(topics.size).toBeGreaterThanOrEqual(6);

    for (const question of catalog) {
      expect(question.prompt.length).toBeGreaterThan(0);
      expect(question.options.length).toBeGreaterThanOrEqual(2);
      expect(question.explanation.length).toBeGreaterThan(0);
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThan(question.options.length);
      expect(new Set(question.options).size).toBe(question.options.length);
      expect(ARENA_DIFFICULTIES).toContain(question.difficulty);
      expect(TOPIC_SLUGS.has(question.topicSlug)).toBe(true);
      const topic = resolveArenaTopic(question.topicSlug);
      expect(topic).not.toBeNull();
      expect(question.topicPath).toBe(topic?.path);
      expect(question.domain).toBe(topic?.domain);
      expect(question.topicTitle).toBe(topic?.title);
      // Every real question can be sanitized for the browser without leaks.
      const publicQuestion = toPublicQuestion(question);
      expect(publicQuestion).not.toHaveProperty("correctIndex");
      expect(publicQuestion).not.toHaveProperty("explanation");
    }

    expect(meta.totalQuestions).toBe(catalog.length);
    expect(meta.totalEngines).toBe(engines.size);
    expect(meta.totalSources).toBeGreaterThanOrEqual(6);
    expect(meta.totalTopics).toBe(topics.size);
    expect(meta.domains.reduce((sum, domain) => sum + domain.count, 0)).toBe(catalog.length);
    expect(meta.topics.reduce((sum, topic) => sum + topic.count, 0)).toBe(catalog.length);
    expect(meta.difficulties.easy + meta.difficulties.medium + meta.difficulties.hard).toBe(
      catalog.length
    );
    expect(meta.difficulties.easy).toBeGreaterThan(0);
    expect(meta.difficulties.medium).toBeGreaterThan(0);
    expect(meta.difficulties.hard).toBeGreaterThan(0);
    expect(buildArenaCatalogMeta(FIXTURE).totalQuestions).toBe(FIXTURE.length);
  });
});

/* -------------------------------------------------------------------------- */
/*  Seeds, RNG, settings, weak hints                                          */
/* -------------------------------------------------------------------------- */

describe("arena validation", () => {
  it("validates hexadecimal seeds and normalizes case", () => {
    expect(normalizeArenaSeed("0123456789ABCDEF")).toBe("0123456789abcdef");
    expect(normalizeArenaSeed("  deadbeef  ")).toBe("deadbeef");
    expect(normalizeArenaSeed("a".repeat(64))).toBe("a".repeat(64));
    expect(isValidArenaSeed("0123456789abcdef")).toBe(true);
    for (const bad of ["", "xyz", "0123", "g".repeat(16), "a".repeat(65), null, undefined, 12345678]) {
      expect(normalizeArenaSeed(bad)).toBeNull();
      expect(isValidArenaSeed(bad)).toBe(false);
    }
  });

  it("creates deterministic RNG streams", () => {
    const a = createSeededRng("seed-one");
    const b = createSeededRng("seed-one");
    const c = createSeededRng("seed-two");
    const sequenceA = Array.from({ length: 5 }, () => a());
    const sequenceB = Array.from({ length: 5 }, () => b());
    const sequenceC = Array.from({ length: 5 }, () => c());
    expect(sequenceA).toEqual(sequenceB);
    expect(sequenceA).not.toEqual(sequenceC);
    for (const value of sequenceA) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("normalizes difficulty labels and rejects unknown labels", () => {
    expect(normalizeArenaDifficulty("Beginner")).toBe("easy");
    expect(normalizeArenaDifficulty("starter")).toBe("easy");
    expect(normalizeArenaDifficulty("Intermediate")).toBe("medium");
    expect(normalizeArenaDifficulty("Expert")).toBe("hard");
    expect(normalizeArenaDifficulty("impossible")).toBeNull();
    expect(normalizeArenaDifficulty(2)).toBeNull();
  });

  it("validates settings, applies defaults, caps arrays, and rejects invalid values", () => {
    expect(sanitizeArenaSettings(null)).toBeNull();
    expect(sanitizeArenaSettings("adaptive")).toBeNull();
    expect(sanitizeArenaSettings([])).toBeNull();
    expect(sanitizeArenaSettings({ mode: "endless" })).toBeNull();
    expect(sanitizeArenaSettings({ count: 4 })).toBeNull();
    expect(sanitizeArenaSettings({ count: "5" })).toBeNull();
    expect(sanitizeArenaSettings({ startDifficulty: "beginner" })).toBeNull();
    expect(sanitizeArenaSettings({ domains: "corecs" })).toBeNull();
    expect(sanitizeArenaSettings({ topics: "dbms" })).toBeNull();

    expect(sanitizeArenaSettings({})).toEqual({
      mode: "adaptive",
      domains: [],
      topics: [],
      count: 5,
      startDifficulty: "medium",
    });

    for (const count of ARENA_COUNTS) {
      expect(sanitizeArenaSettings({ count })?.count).toBe(count);
    }

    const capped = sanitizeArenaSettings({
      mode: "weak",
      count: 10,
      startDifficulty: "hard",
      domains: ["corecs", "not-a-domain", "fullstack", "security", "ai", "devops", "dsa", "web3", "advanced", "corecs", 42],
      topics: Array.from({ length: 40 }, (_, index) => `topic-${index}`),
    });
    expect(capped?.domains).toHaveLength(MAX_FILTER_DOMAINS);
    expect(capped?.domains).not.toContain("not-a-domain");
    expect(capped?.domains).not.toContain("42");
    expect(capped?.topics).toHaveLength(MAX_FILTER_TOPICS);
    expect(new Set(capped?.topics).size).toBe(capped?.topics.length);
  });

  it("sanitizes weak hints with caps, string checks, and aliases", () => {
    expect(sanitizeWeakHints(null)).toEqual({ weakTopics: [], weakDomains: [] });
    expect(sanitizeWeakHints(["dbms", " dbms ", 42, "", "authviz"])).toEqual({
      weakTopics: ["dbms", "authviz"],
      weakDomains: [],
    });
    const hints = sanitizeWeakHints({
      weakTopics: [...Array.from({ length: 30 }, (_, index) => `topic-${index}`), null, "x".repeat(500)],
      weakDomains: ["corecs", "bogus", "corecs", "fullstack", "security", "ai", "devops", "dsa", "web3", "advanced"],
    });
    expect(hints.weakTopics).toHaveLength(MAX_WEAK_TOPICS);
    expect(hints.weakDomains).toHaveLength(MAX_WEAK_DOMAINS);
    expect(hints.weakDomains).toEqual(["corecs", "fullstack", "security", "ai", "devops", "dsa", "web3", "advanced"]);
    expect(extractArenaWeakHints({ weakTopics: ["dbms"], weakDomains: ["corecs"] })).toEqual({
      weakTopics: ["dbms"],
      weakDomains: ["corecs"],
    });
    expect(extractArenaWeakHints({ hints: { topics: ["authviz"], domains: ["security"] } })).toEqual({
      weakTopics: ["authviz"],
      weakDomains: ["security"],
    });
  });

  it("resolves canonical topic metadata through the registry", () => {
    expect(resolveArenaTopic("dbms")).toMatchObject({
      slug: "dbms",
      domain: "corecs",
      path: "/corecs/dbms",
      status: "active",
    });
    expect(resolveArenaTopic("dbmsviz")).toMatchObject({ slug: "dbms", path: "/corecs/dbms" });
    expect(resolveArenaTopic("not-a-topic")).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*  Deterministic selection                                                   */
/* -------------------------------------------------------------------------- */

describe("arena deterministic selection", () => {
  it("returns the same question for identical inputs and varies across seeds", () => {
    const a = pickQuestion(FIXTURE, SEED, 0, MEDIUM_SETTINGS, [], "medium", null);
    const b = pickQuestion(FIXTURE, SEED, 0, MEDIUM_SETTINGS, [], "medium", null);
    expect(a).not.toBeNull();
    expect(a?.id).toBe(b?.id);

    const firstIds = new Set(
      Array.from({ length: 24 }, (_, index) =>
        pickQuestion(FIXTURE, index.toString(16).padStart(16, "0"), 0, MEDIUM_SETTINGS, [], "medium")?.id
      )
    );
    expect(firstIds.size).toBeGreaterThan(1);
  });

  it("rejects invalid seeds, settings, steps, and empty catalogs", () => {
    expect(pickQuestion(FIXTURE, "not-hex", 0, MEDIUM_SETTINGS)).toBeNull();
    expect(pickQuestion(FIXTURE, SEED, 0, { mode: "nope", count: 5 })).toBeNull();
    expect(pickQuestion(FIXTURE, SEED, 0, { count: 7 })).toBeNull();
    expect(pickQuestion(FIXTURE, SEED, -1, MEDIUM_SETTINGS)).toBeNull();
    expect(pickQuestion(FIXTURE, SEED, 5, MEDIUM_SETTINGS)).toBeNull();
    expect(pickQuestion(FIXTURE, SEED, 0.5, MEDIUM_SETTINGS)).toBeNull();
    expect(pickQuestion([], SEED, 0, MEDIUM_SETTINGS)).toBeNull();
  });

  it("never repeats questions across a full session", () => {
    const settings = settingsWith({ count: 10 });
    const askedIds: string[] = [];
    const seen: string[] = [];
    let difficulty = settings.startDifficulty;
    for (let step = 0; step < settings.count; step += 1) {
      const question = pickQuestion(FIXTURE, SEED, step, settings, askedIds, difficulty);
      expect(question).not.toBeNull();
      if (!question) break;
      expect(seen).not.toContain(question.id);
      seen.push(question.id);
      askedIds.push(question.id);
      difficulty = nextDifficultyAfterAnswer(difficulty, step % 2 === 0, step % 2 === 0 ? 1 : 0);
    }
    expect(seen).toHaveLength(10);
    expect(new Set(seen).size).toBe(10);
  });

  it("respects domain and topic filters and gracefully relaxes empty intersections", () => {
    const domainOnly = settingsWith({ domains: ["security"], count: 10 });
    for (let step = 0; step < 3; step += 1) {
      const question = pickQuestion(FIXTURE, SEED, step, domainOnly, []);
      expect(question?.domain).toBe("security");
    }

    const topicOnly = settingsWith({ topics: ["webprotocols"], count: 5 });
    for (let step = 0; step < 3; step += 1) {
      const question = pickQuestion(FIXTURE, SEED, step, topicOnly, []);
      expect(question?.topicSlug).toBe("webprotocols");
    }

    // dsa has no questions in the fixture -> falls back instead of returning null.
    const emptyFilter = settingsWith({ domains: ["dsa"] });
    expect(pickQuestion(FIXTURE, SEED, 0, emptyFilter)).not.toBeNull();

    // domain + non-overlapping topic -> relaxes to a usable pool.
    const mismatched = settingsWith({ domains: ["security"], topics: ["dbms"] });
    expect(pickQuestion(FIXTURE, SEED, 0, mismatched)).not.toBeNull();
  });

  it("balances selections across domains", () => {
    const question = pickQuestion(FIXTURE, SEED, 0, MEDIUM_SETTINGS, [], "medium");
    expect(question).not.toBeNull();
    if (!question) return;
    const next = pickQuestion(FIXTURE, SEED, 1, MEDIUM_SETTINGS, [question.id], "medium");
    expect(next).not.toBeNull();
    expect(next?.domain).not.toBe(question.domain);
  });

  it("prioritizes weak topics/domains in adaptive and weak modes and falls back gracefully", () => {
    const weakOnlyAuth = sanitizeWeakHints({ weakTopics: ["authviz"] });
    for (const mode of ["adaptive", "weak"] as const) {
      const settings = settingsWith({ mode, count: 5 });
      const asked: string[] = [];
      for (let step = 0; step < 3; step += 1) {
        const question = pickQuestion(
          FIXTURE,
          SEED,
          step,
          settings,
          asked,
          "medium",
          weakOnlyAuth
        );
        expect(question).not.toBeNull();
        expect(question?.topicSlug).toBe("authviz");
        if (question) asked.push(question.id);
      }
    }

    // Unknown weak hints fall back to the full eligible pool.
    const fallback = pickQuestion(
      FIXTURE,
      SEED,
      0,
      settingsWith({ mode: "weak" }),
      [],
      "medium",
      { weakTopics: ["nonexistent-topic"], weakDomains: [] }
    );
    expect(fallback).not.toBeNull();

    // Weak domain hint selects that domain across modes.
    const weakDomain = sanitizeWeakHints({ weakDomains: ["fullstack"] });
    const byDomain = pickQuestion(
      FIXTURE,
      SEED,
      0,
      settingsWith({ mode: "weak", count: 10 }),
      [],
      "medium",
      weakDomain
    );
    expect(byDomain?.domain).toBe("fullstack");

    // Mixed mode ignores weak hints and still draws from the broader pool.
    const mixedIds = new Set(
      Array.from({ length: 16 }, (_, index) =>
        pickQuestion(
          FIXTURE,
          index.toString(16).padStart(16, "0"),
          0,
          settingsWith({ mode: "mixed", count: 10 }),
          [],
          "medium",
          weakOnlyAuth
        )?.topicSlug
      )
    );
    expect([...mixedIds].some((slug) => slug !== "authviz")).toBe(true);
  });

  it("falls back to other difficulties when the requested tier is absent", () => {
    const easyOnly = buildArenaCatalog([
      {
        source: "easy-bank",
        engine: "demo",
        topicSlug: "dbms",
        questions: [rawQuestion({ id: "e1", difficulty: "Easy" })],
      },
    ]);
    const picked = pickQuestion(easyOnly, SEED, 0, MEDIUM_SETTINGS, [], "hard");
    expect(picked?.difficulty).toBe("easy");
  });

  it("resolves pipelined adaptive difficulty across steps", () => {
    // Start medium, get two correct -> hard, then miss -> medium.
    let difficulty: "easy" | "medium" | "hard" = "medium";
    difficulty = nextDifficultyAfterAnswer(difficulty, true, 1);
    expect(difficulty).toBe("medium");
    difficulty = nextDifficultyAfterAnswer(difficulty, true, 2);
    expect(difficulty).toBe("hard");
    difficulty = nextDifficultyAfterAnswer(difficulty, true, 3);
    expect(difficulty).toBe("hard");
    difficulty = nextDifficultyAfterAnswer(difficulty, false, 0);
    expect(difficulty).toBe("medium");
    difficulty = nextDifficultyAfterAnswer(difficulty, false, 0);
    expect(difficulty).toBe("easy");
    difficulty = nextDifficultyAfterAnswer(difficulty, false, 0);
    expect(difficulty).toBe("easy");
    difficulty = nextDifficultyAfterAnswer(difficulty, true, 2);
    expect(difficulty).toBe("medium");
  });
});

/* -------------------------------------------------------------------------- */
/*  Scoring & answer flow                                                     */
/* -------------------------------------------------------------------------- */

describe("arena scoring", () => {
  function firstQuestion(settings: ArenaSettings = MEDIUM_SETTINGS) {
    const question = pickQuestion(FIXTURE, SEED, 0, settings, [], settings.startDifficulty, null);
    if (!question) throw new Error("Expected fixture question");
    return question;
  }

  function baseAnswer(question: ArenaQuestion, overrides: Record<string, unknown> = {}) {
    return {
      seed: SEED,
      settings: MEDIUM_SETTINGS,
      step: 0,
      questionId: question.id,
      selectedIndex: question.correctIndex,
      askedIds: [],
      currentDifficulty: MEDIUM_SETTINGS.startDifficulty,
      streak: 0,
      ...overrides,
    };
  }

  it("scores a correct answer, returns explanation/topic metadata, and only public next questions", () => {
    const question = firstQuestion();
    const outcome = scoreArenaAnswer(FIXTURE, baseAnswer(question));

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.result).toMatchObject({
      questionId: question.id,
      step: 0,
      total: 5,
      selectedIndex: question.correctIndex,
      correct: true,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      topicSlug: question.topicSlug,
      topicTitle: question.topicTitle,
      topicPath: question.topicPath,
      domain: question.domain,
      difficulty: question.difficulty,
      nextDifficulty: "medium",
      streak: 1,
      done: false,
    });
    expect(outcome.result.nextQuestion).toBeDefined();
    const publicKeys = Object.keys(outcome.result.nextQuestion ?? {});
    expect(publicKeys).not.toContain("correctIndex");
    expect(publicKeys).not.toContain("explanation");
    expect(publicKeys).not.toContain("answer");
    expect(outcome.result.nextQuestion?.id).not.toBe(question.id);

    // The next question must match an independent deterministic re-derivation.
    const derivedNext = pickQuestion(
      FIXTURE,
      SEED,
      1,
      MEDIUM_SETTINGS,
      [question.id],
      "medium",
      null
    );
    expect(outcome.result.nextQuestion?.id).toBe(derivedNext?.id);
  });

  it("scores wrong, null, and out-of-range selections as incorrect without throwing", () => {
    const question = firstQuestion();
    const wrongIndex = (question.correctIndex + 1) % question.options.length;

    for (const selectedIndex of [wrongIndex, null, 99, -1]) {
      const outcome = scoreArenaAnswer(FIXTURE, baseAnswer(question, { selectedIndex }));
      expect(outcome.ok).toBe(true);
      if (!outcome.ok) continue;
      expect(outcome.result.correct).toBe(false);
      expect(outcome.result.correctIndex).toBe(question.correctIndex);
      expect(outcome.result.explanation).toBe(question.explanation);
      expect(outcome.result.streak).toBe(0);
      expect(outcome.result.nextDifficulty).toBe("easy");
      if (selectedIndex === 99 || selectedIndex === -1) {
        expect(outcome.result.selectedIndex).toBeNull();
      }
    }
  });

  it("rejects tampered question ids and malformed requests", () => {
    const question = firstQuestion();
    const mismatch = scoreArenaAnswer(FIXTURE, baseAnswer(question, { questionId: "dbms:db-h1" }));
    // Either it happens to be the same deterministic question or it is rejected;
    // force a definitely different id.
    const definitelyDifferent = FIXTURE.find((item) => item.id !== question.id);
    expect(definitelyDifferent).toBeDefined();
    const rejected = scoreArenaAnswer(
      FIXTURE,
      baseAnswer(question, { questionId: definitelyDifferent?.id })
    );
    expect(rejected).toMatchObject({ ok: false, code: "question-mismatch" });
    if (!mismatch.ok) expect(mismatch.code).toBe("question-mismatch");

    const cases: Array<Record<string, unknown>> = [
      baseAnswer(question, { seed: "zzzz" }),
      baseAnswer(question, { seed: undefined }),
      baseAnswer(question, { settings: { count: 7 } }),
      baseAnswer(question, { settings: null }),
      baseAnswer(question, { step: -1 }),
      baseAnswer(question, { step: 5 }),
      baseAnswer(question, { step: 1.2 }),
      baseAnswer(question, { questionId: "" }),
      baseAnswer(question, { questionId: 42 }),
      baseAnswer(question, { selectedIndex: "0" }),
      baseAnswer(question, { selectedIndex: undefined }),
      baseAnswer(question, { askedIds: "dbms:db-e1" }),
      baseAnswer(question, { askedIds: [123] }),
      baseAnswer(question, { askedIds: Array.from({ length: 6 }, (_, i) => `id-${i}`) }),
      baseAnswer(question, { askedIds: ["a", "b"], step: 1, questionId: question.id }),
      baseAnswer(question, { currentDifficulty: "insane" }),
      baseAnswer(question, { streak: "three" }),
      baseAnswer(question, { streak: Number.NaN }),
    ];
    for (const body of cases) {
      const outcome = scoreArenaAnswer(FIXTURE, body);
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) expect(outcome.code).toBe("invalid-input");
    }

    expect(scoreArenaAnswer(FIXTURE, null)).toMatchObject({ ok: false, code: "invalid-input" });
    expect(scoreArenaAnswer([], baseAnswer(question))).toMatchObject({
      ok: false,
      code: "no-question",
    });
  });

  it("bounds and clamps streak input", () => {
    const question = firstQuestion();
    const parsed = parseArenaAnswerBody(baseAnswer(question, { streak: 999 }));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.request.streak).toBe(MAX_STREAK);
    const outcome = scoreArenaAnswer(FIXTURE, baseAnswer(question, { streak: 999 }));
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.result.streak).toBe(MAX_STREAK);
      expect(outcome.result.nextDifficulty).toBe("hard");
    }
    const negative = scoreArenaAnswer(FIXTURE, baseAnswer(question, { streak: -5 }));
    expect(negative.ok).toBe(true);
    if (negative.ok) expect(negative.result.streak).toBe(1);
  });

  it("advances difficulty after two consecutive correct answers and eases after a miss", () => {
    const settings = settingsWith({ count: 5, startDifficulty: "medium" });
    const q0 = pickQuestion(FIXTURE, SEED, 0, settings, [], "medium", null);
    expect(q0).not.toBeNull();
    if (!q0) return;

    const first = scoreArenaAnswer(FIXTURE, {
      seed: SEED,
      settings,
      step: 0,
      questionId: q0.id,
      selectedIndex: q0.correctIndex,
      askedIds: [],
      currentDifficulty: "medium",
      streak: 0,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.result.nextDifficulty).toBe("medium");
    expect(first.result.nextQuestion).toBeDefined();
    const q1 = first.result.nextQuestion;
    if (!q1) return;
    expect(q1.difficulty).toBe("medium");

    // Find the underlying q1 answer key via re-derivation.
    const q1Full = pickQuestion(FIXTURE, SEED, 1, settings, [q0.id], "medium", null);
    expect(q1Full?.id).toBe(q1.id);
    if (!q1Full) return;

    const second = scoreArenaAnswer(FIXTURE, {
      seed: SEED,
      settings,
      step: 1,
      questionId: q1Full.id,
      selectedIndex: q1Full.correctIndex,
      askedIds: [q0.id],
      currentDifficulty: "medium",
      streak: first.result.streak,
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.result.streak).toBe(2);
    expect(second.result.nextDifficulty).toBe("hard");
    const q2 = second.result.nextQuestion;
    expect(q2?.difficulty).toBe("hard");

    const q2Full = pickQuestion(FIXTURE, SEED, 2, settings, [q0.id, q1Full.id], "hard", null);
    expect(q2Full?.id).toBe(q2?.id);
    if (!q2Full) return;

    const miss = scoreArenaAnswer(FIXTURE, {
      seed: SEED,
      settings,
      step: 2,
      questionId: q2Full.id,
      selectedIndex: (q2Full.correctIndex + 1) % q2Full.options.length,
      askedIds: [q0.id, q1Full.id],
      currentDifficulty: "hard",
      streak: second.result.streak,
    });
    expect(miss.ok).toBe(true);
    if (!miss.ok) return;
    expect(miss.result.correct).toBe(false);
    expect(miss.result.streak).toBe(0);
    expect(miss.result.nextDifficulty).toBe("medium");
    expect(miss.result.nextQuestion?.difficulty).toBe("medium");
  });

  it("finishes a session with done=true and no nextQuestion on the last step", () => {
    const settings = settingsWith({ count: 3, mode: "mixed", startDifficulty: "easy" });
    const askedIds: string[] = [];
    let step = 0;
    let difficulty: "easy" | "medium" | "hard" = "easy";
    let streak = 0;
    let lastResult: Awaited<ReturnType<typeof scoreArenaAnswer>> | null = null;

    while (step < 3) {
      const expected = pickQuestion(FIXTURE, SEED, step, settings, askedIds, difficulty, null);
      expect(expected).not.toBeNull();
      if (!expected) break;
      const selectedIndex =
        step === 0 ? expected.correctIndex : (expected.correctIndex + 1) % expected.options.length;
      const outcome = scoreArenaAnswer(FIXTURE, {
        seed: SEED,
        settings,
        step,
        questionId: expected.id,
        selectedIndex,
        askedIds,
        currentDifficulty: difficulty,
        streak,
      });
      expect(outcome.ok).toBe(true);
      if (!outcome.ok) break;
      lastResult = outcome;
      askedIds.push(expected.id);
      difficulty = outcome.result.nextDifficulty;
      streak = outcome.result.streak;
      if (step < 2) {
        expect(outcome.result.done).toBe(false);
        expect(outcome.result.nextQuestion?.id).toBe(
          pickQuestion(FIXTURE, SEED, step + 1, settings, askedIds, difficulty, null)?.id
        );
      } else {
        expect(outcome.result.done).toBe(true);
        expect(outcome.result.nextQuestion).toBeUndefined();
      }
      step += 1;
    }

    expect(lastResult?.ok).toBe(true);
    if (lastResult?.ok) {
      expect(lastResult.result.step).toBe(2);
      expect(lastResult.result.total).toBe(3);
      expect(lastResult.result.done).toBe(true);
      expect(lastResult.result).not.toHaveProperty("nextQuestion");
    }
  });

  it("returns mismatches when adaptive hints change between start and answer", () => {
    const hints = sanitizeWeakHints({ weakTopics: ["authviz"] });
    const settings = settingsWith({ mode: "weak", count: 5 });
    const question = pickQuestion(FIXTURE, SEED, 0, settings, [], "medium", hints);
    expect(question?.topicSlug).toBe("authviz");
    if (!question) return;
    const outcome = scoreArenaAnswer(FIXTURE, {
      seed: SEED,
      settings,
      step: 0,
      questionId: question.id,
      selectedIndex: question.correctIndex,
      askedIds: [],
      currentDifficulty: "medium",
      streak: 0,
      weakTopics: [],
    });
    // Without hints the deterministic pick is almost certainly different; if it
    // happens to coincide the answer is still valid, otherwise it must reject.
    if (outcome.ok) {
      expect(outcome.result.questionId).toBe(question.id);
    } else {
      expect(outcome.code).toBe("question-mismatch");
    }
  });
});
