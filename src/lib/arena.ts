// Pure engine for the Adaptive Problem Arena.
//
// This module contains no question-bank imports and no browser/DB access, so it
// is safe to unit test and to use from server routes. Full questions (with
// answer keys and explanations) always stay on the server; only
// `PublicArenaQuestion` payloads may cross to the browser before an answer is
// submitted.

import { domains as catalogDomains, type DomainKey } from "@/data/domains";
import { engineRoutes } from "@/data/engine-routes";
import { topics as catalogTopics } from "@/data/topics";

/* -------------------------------------------------------------------------- */
/*  Constants & types                                                         */
/* -------------------------------------------------------------------------- */

export const ARENA_MODES = ["adaptive", "mixed", "weak"] as const;
export type ArenaMode = (typeof ARENA_MODES)[number];

export const ARENA_COUNTS = [3, 5, 10] as const;
export type ArenaCount = (typeof ARENA_COUNTS)[number];

export const ARENA_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type ArenaDifficulty = (typeof ARENA_DIFFICULTIES)[number];

export const MAX_FILTER_DOMAINS = 8;
export const MAX_FILTER_TOPICS = 20;
export const MAX_WEAK_TOPICS = 12;
export const MAX_WEAK_DOMAINS = 8;
export const MAX_STREAK = 10;
export const MAX_OPTIONS = 8;
export const ARENA_SEED_PATTERN = /^[0-9a-f]{8,64}$/;

export interface ArenaSettings {
  mode: ArenaMode;
  domains: string[];
  topics: string[];
  count: ArenaCount;
  startDifficulty: ArenaDifficulty;
}

export interface ArenaWeakHints {
  weakTopics: string[];
  weakDomains: DomainKey[];
}

export interface ArenaTopicMeta {
  slug: string;
  title: string;
  domain: DomainKey;
  domainName: string;
  path: string;
  status: "active" | "coming-soon";
}

/** Full server-side question. Never send this directly to the browser. */
export interface ArenaQuestion {
  id: string;
  source: string;
  engine: string;
  prompt: string;
  context?: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicSlug: string;
  topicTitle: string;
  domain: DomainKey;
  domainName: string;
  topicPath: string;
  difficulty: ArenaDifficulty;
  category?: string;
}

/** Answer-free payload safe to send before the learner has answered. */
export interface PublicArenaQuestion {
  id: string;
  source: string;
  engine: string;
  prompt: string;
  context?: string;
  code?: string;
  options: string[];
  topicSlug: string;
  topicTitle: string;
  domain: DomainKey;
  domainName: string;
  topicPath: string;
  difficulty: ArenaDifficulty;
  category?: string;
}

export interface ArenaRawQuestion {
  id?: unknown;
  prompt?: unknown;
  question?: unknown;
  context?: unknown;
  code?: unknown;
  options?: unknown;
  answer?: unknown;
  correctIndex?: unknown;
  correctAnswer?: unknown;
  explanation?: unknown;
  difficulty?: unknown;
  category?: unknown;
}

export interface ArenaCatalogSource {
  source: string;
  engine: string;
  topicSlug: string;
  domain?: DomainKey;
  defaultDifficulty?: ArenaDifficulty;
  questions: readonly ArenaRawQuestion[];
}

export interface ArenaCatalogMetaDomain {
  key: DomainKey;
  name: string;
  count: number;
}

export interface ArenaCatalogMetaTopic {
  slug: string;
  title: string;
  domain: DomainKey;
  domainName: string;
  path: string;
  count: number;
}

export interface ArenaCatalogMeta {
  totalQuestions: number;
  totalSources: number;
  totalEngines: number;
  totalTopics: number;
  domains: ArenaCatalogMetaDomain[];
  topics: ArenaCatalogMetaTopic[];
  difficulties: Record<ArenaDifficulty, number>;
}

export interface ArenaAnswerRequest {
  seed: string;
  settings: ArenaSettings;
  step: number;
  questionId: string;
  selectedIndex: number | null;
  askedIds: string[];
  currentDifficulty: ArenaDifficulty;
  /** Consecutive correct answers *before* this question (0..10). */
  streak: number;
  hints: ArenaWeakHints;
}

export interface ArenaAnswerResult {
  questionId: string;
  step: number;
  total: number;
  selectedIndex: number | null;
  correct: boolean;
  correctIndex: number;
  explanation: string;
  topicPath: string;
  topicSlug: string;
  topicTitle: string;
  domain: DomainKey;
  domainName: string;
  /** Difficulty of the question that was just answered. */
  difficulty: ArenaDifficulty;
  nextDifficulty: ArenaDifficulty;
  /** Consecutive correct answers *after* this answer (0..10). */
  streak: number;
  done: boolean;
  nextQuestion?: PublicArenaQuestion;
}

export type ArenaScoreErrorCode =
  | "invalid-input"
  | "question-mismatch"
  | "no-question";

export type ArenaScoreOutcome =
  | { ok: true; result: ArenaAnswerResult }
  | { ok: false; error: string; code: ArenaScoreErrorCode };

export type ArenaAnswerParseResult =
  | { ok: true; request: ArenaAnswerRequest }
  | { ok: false; error: string };

export const DEFAULT_ARENA_SETTINGS: ArenaSettings = {
  mode: "adaptive",
  domains: [],
  topics: [],
  count: 5,
  startDifficulty: "medium",
};

/* -------------------------------------------------------------------------- */
/*  Primitive guards & helpers                                                */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const DOMAIN_KEYS = new Set<string>(catalogDomains.map((domain) => domain.domainKey));
const DOMAIN_NAMES = new Map<string, string>(
  catalogDomains.map((domain) => [domain.domainKey, domain.name])
);
const TOPIC_BY_SLUG = new Map(catalogTopics.map((topic) => [topic.slug, topic]));
const ENGINE_DIR_TO_TOPIC = new Map(
  engineRoutes.map((route) => [route.engineDir, route.topicSlug])
);

export function isDomainKey(value: unknown): value is DomainKey {
  return typeof value === "string" && DOMAIN_KEYS.has(value);
}

export function isArenaDifficulty(value: unknown): value is ArenaDifficulty {
  return (
    typeof value === "string" && (ARENA_DIFFICULTIES as readonly string[]).includes(value)
  );
}

export function isArenaMode(value: unknown): value is ArenaMode {
  return typeof value === "string" && (ARENA_MODES as readonly string[]).includes(value);
}

export function isArenaCount(value: unknown): value is ArenaCount {
  return typeof value === "number" && (ARENA_COUNTS as readonly number[]).includes(value);
}

/* -------------------------------------------------------------------------- */
/*  Seed, RNG                                                                 */
/* -------------------------------------------------------------------------- */

export function normalizeArenaSeed(seed: unknown): string | null {
  if (typeof seed !== "string") return null;
  const value = seed.trim().toLowerCase();
  return ARENA_SEED_PATTERN.test(value) ? value : null;
}

export function isValidArenaSeed(seed: unknown): seed is string {
  return normalizeArenaSeed(seed) !== null;
}

function hashSeedText(seedText: string): number {
  let hash = 1779033703 ^ seedText.length;
  for (let index = 0; index < seedText.length; index += 1) {
    hash = Math.imul(hash ^ seedText.charCodeAt(index), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic PRNG (mulberry32) seeded from an arbitrary string. */
export function createSeededRng(seedText: string): () => number {
  return mulberry32(hashSeedText(seedText));
}

/* -------------------------------------------------------------------------- */
/*  Settings & weak-hint validation                                           */
/* -------------------------------------------------------------------------- */

function sanitizeStringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > maxLength) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= maxItems) break;
  }
  return result;
}

/** Validates and normalizes untrusted settings. Returns null when invalid. */
export function sanitizeArenaSettings(input: unknown): ArenaSettings | null {
  if (!isRecord(input)) return null;

  let mode: ArenaMode;
  if (input.mode === undefined || input.mode === null) {
    mode = DEFAULT_ARENA_SETTINGS.mode;
  } else if (isArenaMode(input.mode)) {
    mode = input.mode;
  } else {
    return null;
  }

  let count: ArenaCount;
  if (input.count === undefined || input.count === null) {
    count = DEFAULT_ARENA_SETTINGS.count;
  } else if (isArenaCount(input.count)) {
    count = input.count;
  } else {
    return null;
  }

  let startDifficulty: ArenaDifficulty;
  if (input.startDifficulty === undefined || input.startDifficulty === null) {
    startDifficulty = DEFAULT_ARENA_SETTINGS.startDifficulty;
  } else if (isArenaDifficulty(input.startDifficulty)) {
    startDifficulty = input.startDifficulty;
  } else {
    return null;
  }

  let domains: string[] = [];
  if (input.domains !== undefined) {
    if (!Array.isArray(input.domains)) return null;
    const validDomains = input.domains.filter(isDomainKey);
    domains = sanitizeStringList(validDomains, MAX_FILTER_DOMAINS, 40);
  }

  let topics: string[] = [];
  if (input.topics !== undefined) {
    if (!Array.isArray(input.topics)) return null;
    topics = sanitizeStringList(input.topics, MAX_FILTER_TOPICS, 100);
  }

  return { mode, domains, topics, count, startDifficulty };
}

/** Alias kept for callers that prefer the `normalize*` naming convention. */
export const normalizeArenaSettings = sanitizeArenaSettings;

/**
 * Accepts weak topics/domains in several shapes (`{weakTopics, weakDomains}`,
 * `{topics, domains}`, or a bare array of topics) and returns a capped,
 * deduplicated, string-validated hint object.
 */
export function sanitizeWeakHints(input: unknown): ArenaWeakHints {
  if (Array.isArray(input)) {
    return {
      weakTopics: sanitizeStringList(input, MAX_WEAK_TOPICS, 120),
      weakDomains: [],
    };
  }
  if (!isRecord(input)) return { weakTopics: [], weakDomains: [] };

  const rawTopics =
    input.weakTopics !== undefined
      ? input.weakTopics
      : input.topics !== undefined
        ? input.topics
        : input.missedTopics;
  const rawDomains =
    input.weakDomains !== undefined
      ? input.weakDomains
      : input.domains !== undefined
        ? input.domains
        : input.missedDomains;

  const weakDomains = sanitizeStringList(
    Array.isArray(rawDomains) ? rawDomains.filter(isDomainKey) : rawDomains,
    MAX_WEAK_DOMAINS,
    40
  ) as DomainKey[];

  return {
    weakTopics: sanitizeStringList(rawTopics, MAX_WEAK_TOPICS, 120),
    weakDomains,
  };
}

export function extractArenaWeakHints(body: unknown): ArenaWeakHints {
  if (!isRecord(body)) return sanitizeWeakHints(null);
  const nested = isRecord(body.hints) ? body.hints : {};
  return sanitizeWeakHints({
    weakTopics:
      body.weakTopics !== undefined
        ? body.weakTopics
        : nested.weakTopics !== undefined
          ? nested.weakTopics
          : nested.topics,
    weakDomains:
      body.weakDomains !== undefined
        ? body.weakDomains
        : nested.weakDomains !== undefined
          ? nested.weakDomains
          : nested.domains,
  });
}

/* -------------------------------------------------------------------------- */
/*  Topic metadata resolution (registry-backed, canonical links)              */
/* -------------------------------------------------------------------------- */

function humanizeTopicSlug(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function resolveArenaTopic(topicSlug: string): ArenaTopicMeta | null {
  if (typeof topicSlug !== "string") return null;
  const key = topicSlug.trim();
  if (!key) return null;

  let topic = TOPIC_BY_SLUG.get(key);
  if (!topic) {
    const mappedSlug = ENGINE_DIR_TO_TOPIC.get(key);
    if (mappedSlug) topic = TOPIC_BY_SLUG.get(mappedSlug);
  }
  if (!topic) return null;

  return {
    slug: topic.slug,
    title: topic.name,
    domain: topic.domain,
    domainName: DOMAIN_NAMES.get(topic.domain) ?? topic.domain,
    path: topic.canonicalPath,
    status: topic.status,
  };
}

function buildTopicMeta(topicSlug: string, fallbackDomain?: DomainKey): ArenaTopicMeta | null {
  const resolved = resolveArenaTopic(topicSlug);
  if (resolved) return resolved;
  if (!fallbackDomain || !isDomainKey(fallbackDomain)) return null;
  const slug = topicSlug.trim();
  if (!slug) return null;
  return {
    slug,
    title: humanizeTopicSlug(slug),
    domain: fallbackDomain,
    domainName: DOMAIN_NAMES.get(fallbackDomain) ?? fallbackDomain,
    path: `/${fallbackDomain}/${slug}`,
    status: "active",
  };
}

/* -------------------------------------------------------------------------- */
/*  Catalog normalization & public sanitization                               */
/* -------------------------------------------------------------------------- */

export function normalizeArenaDifficulty(value: unknown): ArenaDifficulty | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (
    normalized === "easy" ||
    normalized === "beginner" ||
    normalized === "starter" ||
    normalized === "basic" ||
    normalized === "foundational"
  ) {
    return "easy";
  }
  if (normalized === "medium" || normalized === "intermediate" || normalized === "moderate") {
    return "medium";
  }
  if (
    normalized === "hard" ||
    normalized === "advanced" ||
    normalized === "expert" ||
    normalized === "difficult"
  ) {
    return "hard";
  }
  return null;
}

function deriveDifficulty(index: number, total: number): ArenaDifficulty {
  if (total <= 1) return "medium";
  const ratio = index / total;
  if (ratio < 1 / 3) return "easy";
  if (ratio < 2 / 3) return "medium";
  return "hard";
}

const HTML_ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rarr: "→",
  larr: "←",
  uarr: "↑",
  darr: "↓",
  harr: "↔",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  times: "×",
  divide: "÷",
  le: "≤",
  ge: "≥",
  ne: "≠",
  copy: "©",
  reg: "®",
  trade: "™",
};

/** Single-pass decode of common HTML entities found in legacy question banks. */
function decodeHtmlEntities(value: string): string {
  if (!value.includes("&")) return value;
  return value.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    const decoded = HTML_ENTITY_MAP[entity.toLowerCase()];
    return decoded ?? match;
  });
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  const trimmed = decodeHtmlEntities(value).trim();
  if (!trimmed) return "";
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function extractOption(option: unknown): { text: string; key?: string } | null {
  if (typeof option === "string") {
    const text = cleanText(option, 1000);
    return text ? { text } : null;
  }
  if (!isRecord(option)) return null;
  const text =
    cleanText(option.text, 1000) ||
    cleanText(option.label, 1000) ||
    cleanText(option.value, 1000);
  if (!text) return null;
  const key =
    typeof option.key === "string" && option.key.trim()
      ? option.key.trim().toUpperCase().slice(0, 2)
      : undefined;
  return key ? { text, key } : { text };
}

function resolveCorrectIndex(
  raw: ArenaRawQuestion,
  options: string[],
  optionKeys: Array<string | undefined>
): number | null {
  const candidate =
    raw.answer !== undefined
      ? raw.answer
      : raw.correctIndex !== undefined
        ? raw.correctIndex
        : raw.correctAnswer;

  if (typeof candidate === "number") {
    return Number.isInteger(candidate) && candidate >= 0 && candidate < options.length
      ? candidate
      : null;
  }
  if (typeof candidate === "string") {
    const value = candidate.trim();
    if (/^[A-Za-z]$/.test(value)) {
      const upper = value.toUpperCase();
      const keyIndex = optionKeys.findIndex((key) => key === upper);
      const index = keyIndex >= 0 ? keyIndex : upper.charCodeAt(0) - 65;
      return index >= 0 && index < options.length ? index : null;
    }
    if (/^\d+$/.test(value)) {
      const index = Number(value);
      return index >= 0 && index < options.length ? index : null;
    }
  }
  return null;
}

function normalizeRawQuestion(
  source: ArenaCatalogSource,
  raw: ArenaRawQuestion,
  index: number,
  total: number,
  seenIds: Set<string>
): ArenaQuestion | null {
  if (!isRecord(raw)) return null;

  const prompt = cleanText(raw.prompt, 4000) || cleanText(raw.question, 4000);
  if (!prompt) return null;

  if (!Array.isArray(raw.options)) return null;
  if (raw.options.length < 2 || raw.options.length > MAX_OPTIONS) return null;
  const extracted = raw.options.map(extractOption);
  if (extracted.some((option) => option === null)) return null;
  const options = extracted.map((option) => (option as { text: string }).text);
  const optionKeys = extracted.map((option) => (option as { key?: string }).key);
  if (options.length < 2) return null;
  if (new Set(options).size !== options.length) return null;

  const correctIndex = resolveCorrectIndex(raw, options, optionKeys);
  if (correctIndex === null) return null;

  const explanation = cleanText(raw.explanation, 4000);
  if (!explanation) return null;

  const topicMeta = buildTopicMeta(source.topicSlug, source.domain);
  if (!topicMeta) return null;

  const rawId =
    raw.id !== undefined && raw.id !== null
      ? String(raw.id).trim().replace(/\s+/g, "-").slice(0, 140)
      : "";
  const id = rawId ? `${source.source}:${rawId}` : `${source.source}:q-${index + 1}`;
  if (seenIds.has(id)) return null;

  const difficulty =
    normalizeArenaDifficulty(raw.difficulty) ??
    source.defaultDifficulty ??
    deriveDifficulty(index, total);

  const context = cleanText(raw.context, 3000);
  const code = typeof raw.code === "string" ? raw.code.trim().slice(0, 8000) : "";
  const category = cleanText(raw.category, 120);

  seenIds.add(id);

  return {
    id,
    source: source.source,
    engine: source.engine,
    prompt,
    ...(context ? { context } : {}),
    ...(code ? { code } : {}),
    options,
    correctIndex,
    explanation,
    topicSlug: topicMeta.slug,
    topicTitle: topicMeta.title,
    domain: topicMeta.domain,
    domainName: topicMeta.domainName,
    topicPath: topicMeta.path,
    difficulty,
    ...(category ? { category } : {}),
  };
}

/** Normalizes raw banks into a unique-ID catalog, dropping malformed rows. */
export function buildArenaCatalog(
  sources: readonly ArenaCatalogSource[]
): ArenaQuestion[] {
  const catalog: ArenaQuestion[] = [];
  const seenIds = new Set<string>();

  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    const sourceKey = cleanText(source.source, 80);
    if (!sourceKey || !Array.isArray(source.questions)) continue;
    const engine = cleanText(source.engine, 80) || sourceKey;
    const topicSlug = cleanText(source.topicSlug, 120);
    if (!topicSlug) continue;

    const normalizedSource: ArenaCatalogSource = {
      ...source,
      source: sourceKey,
      engine,
      topicSlug,
    };
    const total = source.questions.length;
    source.questions.forEach((raw, index) => {
      const question = normalizeRawQuestion(normalizedSource, raw, index, total, seenIds);
      if (question) catalog.push(question);
    });
  }

  return catalog;
}

/** Explicit whitelist copy: strips answer keys, explanations, and any extras. */
export function toPublicQuestion(question: ArenaQuestion): PublicArenaQuestion {
  const publicQuestion: PublicArenaQuestion = {
    id: question.id,
    source: question.source,
    engine: question.engine,
    prompt: question.prompt,
    options: [...question.options],
    topicSlug: question.topicSlug,
    topicTitle: question.topicTitle,
    domain: question.domain,
    domainName: question.domainName,
    topicPath: question.topicPath,
    difficulty: question.difficulty,
  };
  if (question.context) publicQuestion.context = question.context;
  if (question.code) publicQuestion.code = question.code;
  if (question.category) publicQuestion.category = question.category;
  return publicQuestion;
}

/** Compact catalog metadata for the arena setup page (no prompts/answers). */
export function buildArenaCatalogMeta(catalog: readonly ArenaQuestion[]): ArenaCatalogMeta {
  const domainCounts = new Map<string, number>();
  const topicCounts = new Map<string, { count: number; meta: ArenaTopicMeta }>();
  const sources = new Set<string>();
  const engines = new Set<string>();
  const difficulties: Record<ArenaDifficulty, number> = { easy: 0, medium: 0, hard: 0 };

  for (const question of catalog) {
    domainCounts.set(question.domain, (domainCounts.get(question.domain) ?? 0) + 1);
    const existingTopic = topicCounts.get(question.topicSlug);
    if (existingTopic) {
      existingTopic.count += 1;
    } else {
      topicCounts.set(question.topicSlug, {
        count: 1,
        meta: {
          slug: question.topicSlug,
          title: question.topicTitle,
          domain: question.domain,
          domainName: question.domainName,
          path: question.topicPath,
          status: "active",
        },
      });
    }
    sources.add(question.source);
    engines.add(question.engine);
    difficulties[question.difficulty] += 1;
  }

  const domains: ArenaCatalogMetaDomain[] = catalogDomains
    .filter((domain) => (domainCounts.get(domain.domainKey) ?? 0) > 0)
    .map((domain) => ({
      key: domain.domainKey,
      name: domain.name,
      count: domainCounts.get(domain.domainKey) ?? 0,
    }));

  const domainOrder = new Map(catalogDomains.map((domain, index) => [domain.domainKey, index]));
  const topics: ArenaCatalogMetaTopic[] = [...topicCounts.values()]
    .map(({ count, meta }) => ({
      slug: meta.slug,
      title: meta.title,
      domain: meta.domain,
      domainName: meta.domainName,
      path: meta.path,
      count,
    }))
    .sort(
      (a, b) =>
        (domainOrder.get(a.domain) ?? 999) - (domainOrder.get(b.domain) ?? 999) ||
        a.title.localeCompare(b.title)
    );

  return {
    totalQuestions: catalog.length,
    totalSources: sources.size,
    totalEngines: engines.size,
    totalTopics: topics.length,
    domains,
    topics,
    difficulties,
  };
}

/* -------------------------------------------------------------------------- */
/*  Adaptive selection                                                        */
/* -------------------------------------------------------------------------- */

const DIFFICULTY_INDEX: Record<ArenaDifficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
};

const DIFFICULTY_FALLBACK_ORDER: Record<ArenaDifficulty, ArenaDifficulty[]> = {
  easy: ["easy", "medium", "hard"],
  medium: ["medium", "easy", "hard"],
  hard: ["hard", "medium", "easy"],
};

/**
 * Tier transition rule:
 * - 2+ consecutive correct answers (streak after this answer) -> one tier harder
 * - any wrong answer -> one tier easier
 * - otherwise stay at the current tier
 * Always bounded to easy..hard.
 */
export function nextDifficultyAfterAnswer(
  current: ArenaDifficulty,
  correct: boolean,
  streakAfterAnswer: number = correct ? 1 : 0
): ArenaDifficulty {
  const currentIndex = DIFFICULTY_INDEX[current];
  if (!correct) return ARENA_DIFFICULTIES[Math.max(0, currentIndex - 1)];
  const safeStreak = Number.isFinite(streakAfterAnswer)
    ? Math.max(0, Math.floor(streakAfterAnswer))
    : 0;
  if (safeStreak >= 2) {
    return ARENA_DIFFICULTIES[Math.min(ARENA_DIFFICULTIES.length - 1, currentIndex + 1)];
  }
  return current;
}

function compareQuestionIds(a: ArenaQuestion, b: ArenaQuestion): number {
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

function pickBasePool(
  questions: ArenaQuestion[],
  settings: ArenaSettings
): ArenaQuestion[] {
  if (settings.domains.length === 0 && settings.topics.length === 0) return questions;

  const selectedDomains = new Set<string>(settings.domains);
  const selectedTopics = new Set<string>(settings.topics);

  const strict = questions.filter(
    (question) =>
      (selectedDomains.size === 0 || selectedDomains.has(question.domain)) &&
      (selectedTopics.size === 0 || selectedTopics.has(question.topicSlug))
  );
  if (strict.length > 0) return strict;

  // Graceful fallback for an empty filter intersection (e.g. domain + topic
  // that do not overlap in the catalog).
  if (selectedDomains.size > 0) {
    const byDomain = questions.filter((question) => selectedDomains.has(question.domain));
    if (byDomain.length > 0) return byDomain;
  }
  if (selectedTopics.size > 0) {
    const byTopic = questions.filter((question) => selectedTopics.has(question.topicSlug));
    if (byTopic.length > 0) return byTopic;
  }
  return questions;
}

function filterByDifficulty(
  questions: ArenaQuestion[],
  target: ArenaDifficulty
): ArenaQuestion[] {
  for (const difficulty of DIFFICULTY_FALLBACK_ORDER[target]) {
    const matches = questions.filter((question) => question.difficulty === difficulty);
    if (matches.length > 0) return matches;
  }
  return questions;
}

/**
 * Deterministically picks the question for a session step.
 *
 * Selection order:
 * 1. Validate seed/settings and clamp step to the session size.
 * 2. Apply explicit domain/topic filters (relaxing gracefully if empty).
 * 3. In adaptive/weak modes, prefer questions in hinted weak areas; fall back
 *    to the full eligible pool when no weak matches remain.
 * 4. Prefer the current adaptive difficulty tier, falling back to the nearest
 *    available tier.
 * 5. Never repeat an ID from `askedIds`.
 * 6. Balance across domains by preferring domains asked least so far.
 * 7. Choose deterministically using a seed+step PRNG.
 */
export function pickQuestion(
  catalog: readonly ArenaQuestion[],
  seed: string,
  step: number,
  settingsInput: unknown,
  askedIds: readonly string[] = [],
  currentDifficulty?: ArenaDifficulty | null,
  missedTopicHints?: unknown
): ArenaQuestion | null {
  const normalizedSeed = normalizeArenaSeed(seed);
  if (!normalizedSeed) return null;

  const settings = sanitizeArenaSettings(settingsInput);
  if (!settings) return null;

  if (!Number.isInteger(step) || step < 0 || step >= settings.count) return null;
  if (!Array.isArray(catalog) || catalog.length === 0) return null;

  const questions = catalog.filter(
    (question) =>
      isRecord(question) &&
      typeof question.id === "string" &&
      question.id.length > 0 &&
      typeof question.domain === "string" &&
      typeof question.topicSlug === "string" &&
      isArenaDifficulty(question.difficulty)
  );
  if (questions.length === 0) return null;

  const askedSet = new Set<string>();
  if (Array.isArray(askedIds)) {
    for (const item of askedIds) {
      if (typeof item === "string" && item.trim()) askedSet.add(item.trim());
    }
  }

  const targetDifficulty: ArenaDifficulty =
    isArenaDifficulty(currentDifficulty) ? currentDifficulty : settings.startDifficulty;
  const hints = sanitizeWeakHints(missedTopicHints);
  const weakTopics = new Set(hints.weakTopics);
  const weakDomains = new Set<string>(hints.weakDomains);

  const eligiblePool = pickBasePool(questions, settings);

  let focusPool = eligiblePool;
  const usesWeakFocus = settings.mode === "adaptive" || settings.mode === "weak";
  if (usesWeakFocus && (weakTopics.size > 0 || weakDomains.size > 0)) {
    const weakMatches = eligiblePool.filter(
      (question) => weakTopics.has(question.topicSlug) || weakDomains.has(question.domain)
    );
    if (weakMatches.length > 0) focusPool = weakMatches;
  }

  const candidatesWithin = (source: ArenaQuestion[]): ArenaQuestion[] => {
    const unasked = source.filter((question) => !askedSet.has(question.id));
    if (unasked.length === 0) return [];
    return filterByDifficulty(unasked, targetDifficulty);
  };

  let tierPool = candidatesWithin(focusPool);
  if (tierPool.length === 0 && focusPool !== eligiblePool) {
    tierPool = candidatesWithin(eligiblePool);
  }
  if (tierPool.length === 0) {
    tierPool = candidatesWithin(questions);
  }
  if (tierPool.length === 0) return null;

  const questionById = new Map<string, ArenaQuestion>();
  for (const question of questions) questionById.set(question.id, question);

  const askedDomainCounts = new Map<string, number>();
  for (const id of askedSet) {
    const askedQuestion = questionById.get(id);
    if (!askedQuestion) continue;
    askedDomainCounts.set(
      askedQuestion.domain,
      (askedDomainCounts.get(askedQuestion.domain) ?? 0) + 1
    );
  }

  let minDomainCount = Number.POSITIVE_INFINITY;
  for (const question of tierPool) {
    const count = askedDomainCounts.get(question.domain) ?? 0;
    if (count < minDomainCount) minDomainCount = count;
  }

  const balancedPool = tierPool
    .filter((question) => (askedDomainCounts.get(question.domain) ?? 0) === minDomainCount)
    .sort(compareQuestionIds);
  if (balancedPool.length === 0) return null;

  const rng = createSeededRng(`${normalizedSeed}:${step}`);
  const index = Math.floor(rng() * balancedPool.length);
  return balancedPool[index] ?? null;
}

/* -------------------------------------------------------------------------- */
/*  Answer parsing & scoring                                                  */
/* -------------------------------------------------------------------------- */

export function parseArenaAnswerBody(body: unknown): ArenaAnswerParseResult {
  if (!isRecord(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const seed = normalizeArenaSeed(body.seed);
  if (!seed) {
    return { ok: false, error: "A valid hexadecimal seed is required." };
  }

  const settings = sanitizeArenaSettings(body.settings);
  if (!settings) {
    return { ok: false, error: "Invalid arena settings." };
  }

  const rawStep = body.step;
  if (
    typeof rawStep !== "number" ||
    !Number.isInteger(rawStep) ||
    rawStep < 0 ||
    rawStep >= settings.count
  ) {
    return {
      ok: false,
      error: `step must be an integer between 0 and ${settings.count - 1}.`,
    };
  }

  if (typeof body.questionId !== "string") {
    return { ok: false, error: "questionId must be a string." };
  }
  const questionId = body.questionId.trim();
  if (!questionId || questionId.length > 200) {
    return { ok: false, error: "questionId is invalid." };
  }

  if (!("selectedIndex" in body)) {
    return { ok: false, error: "selectedIndex is required (integer or null)." };
  }
  const rawSelectedIndex = body.selectedIndex;
  if (
    !(
      rawSelectedIndex === null ||
      (typeof rawSelectedIndex === "number" && Number.isInteger(rawSelectedIndex))
    )
  ) {
    return { ok: false, error: "selectedIndex must be an integer or null." };
  }

  const rawAskedIds = body.askedIds === undefined ? [] : body.askedIds;
  if (!Array.isArray(rawAskedIds)) {
    return { ok: false, error: "askedIds must be an array of strings." };
  }
  if (rawAskedIds.length > settings.count) {
    return {
      ok: false,
      error: `askedIds cannot contain more than ${settings.count} entries.`,
    };
  }
  const askedIds: string[] = [];
  const askedSeen = new Set<string>();
  for (const item of rawAskedIds) {
    if (typeof item !== "string") {
      return { ok: false, error: "askedIds must contain only strings." };
    }
    const id = item.trim();
    if (!id || id.length > 200) {
      return { ok: false, error: "askedIds contains an invalid id." };
    }
    if (!askedSeen.has(id)) {
      askedSeen.add(id);
      askedIds.push(id);
    }
  }
  if (askedIds.length > rawStep) {
    return {
      ok: false,
      error: "askedIds cannot include more questions than previous steps.",
    };
  }

  const rawDifficulty =
    body.currentDifficulty !== undefined ? body.currentDifficulty : body.difficulty;
  let currentDifficulty: ArenaDifficulty = settings.startDifficulty;
  if (rawDifficulty !== undefined && rawDifficulty !== null) {
    if (!isArenaDifficulty(rawDifficulty)) {
      return { ok: false, error: "currentDifficulty must be easy, medium, or hard." };
    }
    currentDifficulty = rawDifficulty;
  }

  const rawStreak = body.streak !== undefined ? body.streak : body.streakCorrect;
  let streak = 0;
  if (rawStreak !== undefined && rawStreak !== null) {
    if (typeof rawStreak !== "number" || !Number.isFinite(rawStreak)) {
      return { ok: false, error: "streak must be a finite number." };
    }
    streak = Math.min(MAX_STREAK, Math.max(0, Math.floor(rawStreak)));
  }

  const hints = extractArenaWeakHints(body);

  return {
    ok: true,
    request: {
      seed,
      settings,
      step: rawStep,
      questionId,
      selectedIndex: rawSelectedIndex as number | null,
      askedIds,
      currentDifficulty,
      streak,
      hints,
    },
  };
}

/**
 * Server-authoritative scoring for one arena answer.
 *
 * The expected question is re-derived from the seed/settings/step/askedIds/
 * difficulty/hints. If the submitted questionId does not match the derived
 * question, the answer is rejected instead of graded.
 */
export function scoreArenaAnswer(
  catalog: readonly ArenaQuestion[],
  input: unknown
): ArenaScoreOutcome {
  const parsed = parseArenaAnswerBody(input);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error, code: "invalid-input" };
  }
  const request = parsed.request;

  const expected = pickQuestion(
    catalog,
    request.seed,
    request.step,
    request.settings,
    request.askedIds,
    request.currentDifficulty,
    request.hints
  );
  if (!expected) {
    return {
      ok: false,
      error: "No question could be derived for this step.",
      code: "no-question",
    };
  }
  if (expected.id !== request.questionId) {
    return {
      ok: false,
      error: "Question mismatch: the submitted question does not match this session step.",
      code: "question-mismatch",
    };
  }

  const selectedIndex =
    typeof request.selectedIndex === "number" &&
    request.selectedIndex >= 0 &&
    request.selectedIndex < expected.options.length
      ? request.selectedIndex
      : null;
  const correct = selectedIndex !== null && selectedIndex === expected.correctIndex;
  const streak = correct ? Math.min(MAX_STREAK, request.streak + 1) : 0;
  const nextDifficulty = nextDifficultyAfterAnswer(
    request.currentDifficulty,
    correct,
    streak
  );

  let done = request.step + 1 >= request.settings.count;
  let nextQuestion: PublicArenaQuestion | undefined;
  if (!done) {
    const nextAskedIds = [...request.askedIds, expected.id];
    const next = pickQuestion(
      catalog,
      request.seed,
      request.step + 1,
      request.settings,
      nextAskedIds,
      nextDifficulty,
      request.hints
    );
    if (next) nextQuestion = toPublicQuestion(next);
    else done = true;
  }

  const result: ArenaAnswerResult = {
    questionId: expected.id,
    step: request.step,
    total: request.settings.count,
    selectedIndex,
    correct,
    correctIndex: expected.correctIndex,
    explanation: expected.explanation,
    topicPath: expected.topicPath,
    topicSlug: expected.topicSlug,
    topicTitle: expected.topicTitle,
    domain: expected.domain,
    domainName: expected.domainName,
    difficulty: expected.difficulty,
    nextDifficulty,
    streak,
    done,
    ...(nextQuestion ? { nextQuestion } : {}),
  };

  return { ok: true, result };
}
