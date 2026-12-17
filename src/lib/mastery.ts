import type { Domain, DomainKey } from "@/data/domains";
import type { LearningState } from "./local-learning";

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

export const MASTERY_REVIEW_STORAGE_KEY = "cscosmos:mastery:reviews:v1";
export const MASTERY_REVIEW_EVENT = "cscosmos:mastery:reviews-updated";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const DAILY_GOAL = 3;

/** SM-2-lite ladder in days. Again always resets to the first rung (1 day). */
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 2.8;

export type ReviewRating = "again" | "hard" | "good" | "easy";

export const REVIEW_RATINGS: readonly ReviewRating[] = ["again", "hard", "good", "easy"];

/* -------------------------------------------------------------------------- */
/*  Core types                                                                */
/* -------------------------------------------------------------------------- */

/** Structural subset of `Topic` needed by the pure mastery engine. */
export interface MasteryTopic {
  slug: string;
  name: string;
  domain: DomainKey;
  status: "active" | "coming-soon";
  canonicalPath: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  shortDescription: string;
  prerequisites: readonly string[];
}

export type DomainMetadata = Pick<Domain, "name" | "domainKey" | "color">;

export interface TopicReviewState {
  /** Total number of recorded reviews for this topic. */
  reps: number;
  /** Current interval in days (0 while queued but never reviewed). */
  intervalDays: number;
  /** Epoch milliseconds when the next review becomes due. */
  dueAt: number;
  /** Epoch milliseconds of the last review, or null for a queued-only topic. */
  lastReviewedAt: number | null;
  ease: number;
  lapses: number;
}

export interface ReviewStore {
  reviews: Record<string, TopicReviewState>;
  /** Local YYYY-MM-DD day key -> unique topic slugs reviewed that day. */
  daily: Record<string, string[]>;
}

export function createEmptyReviewStore(): ReviewStore {
  return { reviews: {}, daily: {} };
}

/* -------------------------------------------------------------------------- */
/*  Small pure helpers                                                        */
/* -------------------------------------------------------------------------- */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Local calendar day key (YYYY-MM-DD) matching the day the learner experienced. */
export function toLocalDayKey(timestamp: number): string {
  const date = new Date(Number.isFinite(timestamp) ? timestamp : 0);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Local midnight timestamp for the day containing `timestamp`. */
export function startOfLocalDay(timestamp: number): number {
  const date = new Date(Number.isFinite(timestamp) ? timestamp : 0);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function localDayOrdinal(timestamp: number): number {
  const date = new Date(Number.isFinite(timestamp) ? timestamp : 0);
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/** Signed number of local calendar days from `fromTimestamp` to `toTimestamp`. */
export function calendarDayDiff(fromTimestamp: number, toTimestamp: number): number {
  return localDayOrdinal(toTimestamp) - localDayOrdinal(fromTimestamp);
}

function readVisitedAt(visited: Record<string, number>, slug: string): number | null {
  const value = visited[slug];
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

function describeVisitDay(timestamp: number, now: number): string {
  const daysAgo = calendarDayDiff(timestamp, now);
  if (daysAgo <= 0) return "today";
  if (daysAgo === 1) return "yesterday";
  return `${daysAgo} days ago`;
}

/* -------------------------------------------------------------------------- */
/*  Spaced repetition scheduler (pure)                                        */
/* -------------------------------------------------------------------------- */

/** Ladder index for an interval: -1 means "new / not started". */
export function reviewStepIndex(intervalDays: number): number {
  if (!Number.isFinite(intervalDays) || intervalDays < REVIEW_INTERVALS[0]) return -1;
  let step = 0;
  for (let index = 0; index < REVIEW_INTERVALS.length; index += 1) {
    if (intervalDays >= REVIEW_INTERVALS[index]) step = index;
  }
  return step;
}

/**
 * Applies one rating to a topic's review state.
 *
 * Ladder: 1 -> 3 -> 7 -> 14 -> 30 days.
 * - Again: resets interval to 1 day, lowers ease, increments lapses.
 * - Hard: keeps the current rung (1 day for a new topic), lowers ease.
 * - Good: advances one rung.
 * - Easy: advances two rungs and raises ease (capped at 30 days).
 */
export function scheduleReview(
  current: TopicReviewState | undefined,
  rating: ReviewRating,
  now: number
): TopicReviewState {
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const base: TopicReviewState =
    current ??
    {
      reps: 0,
      intervalDays: 0,
      dueAt: safeNow,
      lastReviewedAt: null,
      ease: DEFAULT_EASE,
      lapses: 0,
    };

  const baseEase = Number.isFinite(base.ease) ? clamp(base.ease, MIN_EASE, MAX_EASE) : DEFAULT_EASE;
  const baseReps = Number.isFinite(base.reps) ? Math.max(0, Math.floor(base.reps)) : 0;
  const baseLapses = Number.isFinite(base.lapses) ? Math.max(0, Math.floor(base.lapses)) : 0;
  const currentStep = current ? reviewStepIndex(base.intervalDays) : -1;
  const lastStep = REVIEW_INTERVALS.length - 1;

  let nextStep: number;
  let nextEase = baseEase;
  let nextLapses = baseLapses;

  switch (rating) {
    case "again":
      nextStep = 0;
      nextEase = clamp(baseEase - 0.2, MIN_EASE, MAX_EASE);
      nextLapses = baseLapses + 1;
      break;
    case "hard":
      nextStep = Math.max(0, currentStep);
      nextEase = clamp(baseEase - 0.15, MIN_EASE, MAX_EASE);
      break;
    case "easy":
      nextStep = Math.min(lastStep, Math.max(0, currentStep + 2));
      nextEase = clamp(baseEase + 0.15, MIN_EASE, MAX_EASE);
      break;
    case "good":
    default:
      nextStep = Math.min(lastStep, Math.max(0, currentStep + 1));
      break;
  }

  const intervalDays = REVIEW_INTERVALS[nextStep];

  return {
    reps: baseReps + 1,
    intervalDays,
    dueAt: safeNow + intervalDays * DAY_MS,
    lastReviewedAt: safeNow,
    ease: roundTo(nextEase, 2),
    lapses: nextLapses,
  };
}

/** Interval (in days) that a rating would schedule, without mutating anything. */
export function previewIntervalDays(
  current: TopicReviewState | undefined,
  rating: ReviewRating
): number {
  return scheduleReview(current, rating, 0).intervalDays;
}

/** Records a rating in the store and logs the topic in today's daily goal. */
export function applyReview(
  store: ReviewStore,
  slug: string,
  rating: ReviewRating,
  now: number
): { store: ReviewStore; state: TopicReviewState } {
  const state = scheduleReview(store.reviews[slug], rating, now);
  const dayKey = toLocalDayKey(now);
  const existingDay = Array.isArray(store.daily[dayKey]) ? store.daily[dayKey] : [];
  const nextDay = existingDay.includes(slug) ? existingDay : [...existingDay, slug];

  return {
    state,
    store: {
      reviews: { ...store.reviews, [slug]: state },
      daily: { ...store.daily, [dayKey]: nextDay },
    },
  };
}

/**
 * Adds a completed or visited topic to the due queue without wiping any
 * existing progress. Already-scheduled topics are returned untouched.
 */
export function addToReviewQueue(
  store: ReviewStore,
  slug: string,
  now: number
): { store: ReviewStore; state: TopicReviewState; added: boolean } {
  const existing = store.reviews[slug];
  if (existing) return { store, state: existing, added: false };

  const state: TopicReviewState = {
    reps: 0,
    intervalDays: 0,
    dueAt: now,
    lastReviewedAt: null,
    ease: DEFAULT_EASE,
    lapses: 0,
  };

  return {
    state,
    added: true,
    store: {
      ...store,
      reviews: { ...store.reviews, [slug]: state },
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Storage (SSR-safe, malformed-JSON resilient)                              */
/* -------------------------------------------------------------------------- */

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function sanitizeReviewState(value: unknown): TopicReviewState | null {
  if (!isPlainObject(value)) return null;

  const dueAt = value.dueAt;
  if (typeof dueAt !== "number" || !Number.isFinite(dueAt) || dueAt < 0) return null;

  const reps =
    typeof value.reps === "number" && Number.isFinite(value.reps)
      ? Math.max(0, Math.floor(value.reps))
      : 0;
  const intervalDays =
    typeof value.intervalDays === "number" && Number.isFinite(value.intervalDays)
      ? Math.max(0, value.intervalDays)
      : 0;
  const ease =
    typeof value.ease === "number" && Number.isFinite(value.ease)
      ? clamp(value.ease, MIN_EASE, MAX_EASE)
      : DEFAULT_EASE;
  const lapses =
    typeof value.lapses === "number" && Number.isFinite(value.lapses)
      ? Math.max(0, Math.floor(value.lapses))
      : 0;
  const lastReviewedAt =
    typeof value.lastReviewedAt === "number" &&
    Number.isFinite(value.lastReviewedAt) &&
    value.lastReviewedAt > 0
      ? value.lastReviewedAt
      : null;

  return {
    reps,
    intervalDays,
    dueAt,
    lastReviewedAt,
    ease: roundTo(ease, 2),
    lapses,
  };
}

/** Parses persisted review data, dropping malformed entries instead of throwing. */
export function parseReviewStore(raw: string | null | undefined): ReviewStore {
  const empty = createEmptyReviewStore();
  if (typeof raw !== "string" || raw.trim() === "") return empty;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return empty;
  }
  if (!isPlainObject(parsed)) return empty;

  const reviews: Record<string, TopicReviewState> = {};
  if (isPlainObject(parsed.reviews)) {
    for (const [slug, value] of Object.entries(parsed.reviews)) {
      if (!slug) continue;
      const state = sanitizeReviewState(value);
      if (state) reviews[slug] = state;
    }
  }

  const daily: Record<string, string[]> = {};
  if (isPlainObject(parsed.daily)) {
    for (const [dayKey, value] of Object.entries(parsed.daily)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey) || !Array.isArray(value)) continue;
      const uniqueSlugs = [
        ...new Set(
          value.filter((item): item is string => typeof item === "string" && item.length > 0)
        ),
      ];
      if (uniqueSlugs.length > 0) daily[dayKey] = uniqueSlugs;
    }
  }

  return { reviews, daily };
}

export function readReviewStore(): ReviewStore {
  if (!canUseStorage()) return createEmptyReviewStore();

  try {
    return parseReviewStore(window.localStorage.getItem(MASTERY_REVIEW_STORAGE_KEY));
  } catch {
    return createEmptyReviewStore();
  }
}

export function writeReviewStore(store: ReviewStore): void {
  if (!canUseStorage()) return;

  try {
    window.localStorage.setItem(MASTERY_REVIEW_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage can be unavailable (private mode/quota); the page stays usable.
    return;
  }

  try {
    window.dispatchEvent(new Event(MASTERY_REVIEW_EVENT));
  } catch {
    // Ignore environments where events cannot be dispatched.
  }
}

/** Reads, grades, persists, and returns the updated review outcome. */
export function recordTopicReview(
  slug: string,
  rating: ReviewRating,
  now: number = Date.now()
): { store: ReviewStore; state: TopicReviewState } {
  const outcome = applyReview(readReviewStore(), slug, rating, now);
  writeReviewStore(outcome.store);
  return outcome;
}

/** Queues a completed/visited topic for immediate review and persists it. */
export function queueTopicForReview(
  slug: string,
  now: number = Date.now()
): { store: ReviewStore; state: TopicReviewState; added: boolean } {
  const outcome = addToReviewQueue(readReviewStore(), slug, now);
  if (outcome.added) writeReviewStore(outcome.store);
  return outcome;
}

/**
 * Re-queues a topic immediately after a missed practice question.
 * New topics enter the due queue; already-scheduled topics keep their history
 * but become due now and record a lapse.
 */
export function flagTopicForReview(
  slug: string,
  now: number = Date.now()
): { store: ReviewStore; state: TopicReviewState; added: boolean } {
  const store = readReviewStore();
  const existing = store.reviews[slug];
  if (!existing) {
    const outcome = addToReviewQueue(store, slug, now);
    if (outcome.added) writeReviewStore(outcome.store);
    return outcome;
  }
  const next: TopicReviewState = {
    ...existing,
    dueAt: Math.min(existing.dueAt, now),
    lapses: existing.lapses + 1,
  };
  const nextStore: ReviewStore = {
    ...store,
    reviews: { ...store.reviews, [slug]: next },
  };
  writeReviewStore(nextStore);
  return { store: nextStore, state: next, added: false };
}

/* -------------------------------------------------------------------------- */
/*  Review queue / daily goal / streak                                        */
/* -------------------------------------------------------------------------- */

export interface ReviewQueueItem {
  topic: MasteryTopic;
  state: TopicReviewState;
  overdue: boolean;
  overdueDays: number;
  daysUntilDue: number;
}

function buildReviewItem(topic: MasteryTopic, state: TopicReviewState, now: number): ReviewQueueItem {
  const overdue = state.dueAt < startOfLocalDay(now);
  const overdueDays = overdue ? Math.max(1, calendarDayDiff(state.dueAt, now)) : 0;
  return {
    topic,
    state,
    overdue,
    overdueDays,
    daysUntilDue: calendarDayDiff(now, state.dueAt),
  };
}

function activeUniqueTopics(topics: readonly MasteryTopic[]): MasteryTopic[] {
  const seen = new Set<string>();
  const active: MasteryTopic[] = [];
  for (const topic of topics) {
    if (topic.status !== "active" || seen.has(topic.slug)) continue;
    seen.add(topic.slug);
    active.push(topic);
  }
  return active;
}

function sortByDueThenSlug(a: ReviewQueueItem, b: ReviewQueueItem): number {
  return a.state.dueAt - b.state.dueAt || compareStrings(a.topic.slug, b.topic.slug);
}

/** Reviews whose dueAt is at or before `now`, most overdue first. */
export function getDueReviews(
  topics: readonly MasteryTopic[],
  store: ReviewStore,
  now: number
): ReviewQueueItem[] {
  const due: ReviewQueueItem[] = [];
  for (const topic of activeUniqueTopics(topics)) {
    const state = store.reviews[topic.slug];
    if (!state || state.dueAt > now) continue;
    due.push(buildReviewItem(topic, state, now));
  }
  return due.sort(sortByDueThenSlug);
}

/** Reviews due after `now`, soonest first. */
export function getUpcomingReviews(
  topics: readonly MasteryTopic[],
  store: ReviewStore,
  now: number
): ReviewQueueItem[] {
  const upcoming: ReviewQueueItem[] = [];
  for (const topic of activeUniqueTopics(topics)) {
    const state = store.reviews[topic.slug];
    if (!state || state.dueAt <= now) continue;
    upcoming.push(buildReviewItem(topic, state, now));
  }
  return upcoming.sort(sortByDueThenSlug);
}

export interface DailyGoalProgress {
  dateKey: string;
  goal: number;
  completed: number;
  remaining: number;
  percent: number;
  met: boolean;
  reviewedSlugs: string[];
}

/** Unique topics reviewed today against the daily goal (default 3). */
export function getDailyGoalProgress(
  store: ReviewStore,
  now: number,
  goal: number = DAILY_GOAL
): DailyGoalProgress {
  const safeGoal = Number.isFinite(goal) ? Math.max(1, Math.floor(goal)) : DAILY_GOAL;
  const dateKey = toLocalDayKey(now);
  const raw = store.daily[dateKey];
  const reviewedSlugs = Array.isArray(raw)
    ? [
        ...new Set(
          raw.filter((slug): slug is string => typeof slug === "string" && slug.length > 0)
        ),
      ]
    : [];
  const completed = reviewedSlugs.length;

  return {
    dateKey,
    goal: safeGoal,
    completed,
    remaining: Math.max(0, safeGoal - completed),
    percent: Math.min(100, Math.round((completed / safeGoal) * 100)),
    met: completed >= safeGoal,
    reviewedSlugs,
  };
}

export interface ReviewSummary {
  due: ReviewQueueItem[];
  upcoming: ReviewQueueItem[];
  dueCount: number;
  overdueCount: number;
  upcomingCount: number;
  scheduledCount: number;
  nextUpcomingAt: number | null;
  dailyGoal: DailyGoalProgress;
}

export function summarizeReviews(
  topics: readonly MasteryTopic[],
  store: ReviewStore,
  now: number,
  goal: number = DAILY_GOAL
): ReviewSummary {
  const due = getDueReviews(topics, store, now);
  const upcoming = getUpcomingReviews(topics, store, now);
  const active = activeUniqueTopics(topics);
  const scheduledCount = active.filter((topic) => Boolean(store.reviews[topic.slug])).length;

  return {
    due,
    upcoming,
    dueCount: due.length,
    overdueCount: due.filter((item) => item.overdue).length,
    upcomingCount: upcoming.length,
    scheduledCount,
    nextUpcomingAt: upcoming[0]?.state.dueAt ?? null,
    dailyGoal: getDailyGoalProgress(store, now, goal),
  };
}

export interface MasteryStreak {
  current: number;
  longest: number;
  activeDays: number;
}

function parseDayKey(dayKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  if (!Number.isFinite(utc)) return null;
  return utc;
}

/** Current and longest streak from visits, reviews, and logged review days. */
export function getMasteryStreak(
  learning: LearningState,
  store: ReviewStore,
  now: number
): MasteryStreak {
  const days = new Set<string>();

  for (const timestamp of Object.values(learning.visited)) {
    if (typeof timestamp === "number" && Number.isFinite(timestamp) && timestamp > 0) {
      days.add(toLocalDayKey(timestamp));
    }
  }
  for (const review of Object.values(store.reviews)) {
    if (
      review.lastReviewedAt !== null &&
      Number.isFinite(review.lastReviewedAt) &&
      review.lastReviewedAt > 0
    ) {
      days.add(toLocalDayKey(review.lastReviewedAt));
    }
  }
  for (const [dayKey, slugs] of Object.entries(store.daily)) {
    if (Array.isArray(slugs) && slugs.length > 0 && parseDayKey(dayKey) !== null) {
      days.add(dayKey);
    }
  }

  if (days.size === 0) return { current: 0, longest: 0, activeDays: 0 };

  const cursorDate = new Date(Number.isFinite(now) ? now : Date.now());
  const cursor = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate());
  if (!days.has(toLocalDayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let current = 0;
  while (days.has(toLocalDayKey(cursor.getTime())) && current < 10000) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const ordinals = [...days]
    .map(parseDayKey)
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous: number | null = null;
  for (const ordinal of ordinals) {
    if (previous !== null && ordinal - previous === DAY_MS) {
      run += 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    previous = ordinal;
  }

  return { current, longest, activeDays: days.size };
}

/* -------------------------------------------------------------------------- */
/*  Mastery scoring                                                           */
/* -------------------------------------------------------------------------- */

export type MasteryLevel = "not-started" | "learning" | "practicing" | "mastered";

export const MASTERY_LEVEL_LABELS: Record<MasteryLevel, string> = {
  "not-started": "Not started",
  learning: "Learning",
  practicing: "Practicing",
  mastered: "Mastered",
};

/**
 * Transparent 0-100 mastery score:
 * - Completion: 45 points (completed flag)
 * - Exploration: 15 points (has been visited)
 * - Review reps: up to 25 points (5 per review, capped at 5 reviews)
 * - Retention: up to 10 points (ease, minus 2 per lapse, floored at 0)
 * - Recency: up to 5 points (activity within 14 / 30 / 90 days)
 *
 * `LearningState.visited` stores one latest-visit timestamp per topic, so a
 * visit contributes its presence as exploration plus its timestamp as recency;
 * repeated exposures are captured by review reps and ease.
 */
export const MASTERY_WEIGHTS = {
  completion: 45,
  exploration: 15,
  reviewRepsPerRep: 5,
  reviewReps: 25,
  retention: 10,
  recency: 5,
  lapsePenalty: 2,
} as const;

export const MASTERY_PRACTICING_THRESHOLD = 45;
export const MASTERY_MASTERED_THRESHOLD = 80;

export interface MasteryBreakdown {
  completion: number;
  exploration: number;
  reviewReps: number;
  retention: number;
  recency: number;
}

export interface TopicMastery {
  slug: string;
  score: number;
  level: MasteryLevel;
  levelLabel: string;
  breakdown: MasteryBreakdown;
  completed: boolean;
  visited: boolean;
  lastVisitedAt: number | null;
  lastReviewedAt: number | null;
  lastActivityAt: number | null;
  reps: number;
  lapses: number;
  ease: number | null;
  review: TopicReviewState | null;
  reviewDue: boolean;
  reviewOverdue: boolean;
  nextDueAt: number | null;
}

function masteryLevelFor(score: number, hasSignal: boolean): MasteryLevel {
  if (!hasSignal) return "not-started";
  if (score >= MASTERY_MASTERED_THRESHOLD) return "mastered";
  if (score >= MASTERY_PRACTICING_THRESHOLD) return "practicing";
  return "learning";
}

function computeTopicMastery(
  slug: string,
  completedSet: ReadonlySet<string>,
  visitedMap: Record<string, number>,
  reviews: Record<string, TopicReviewState>,
  now: number
): TopicMastery {
  const completed = completedSet.has(slug);
  const lastVisitedAt = readVisitedAt(visitedMap, slug);
  const visited = lastVisitedAt !== null;
  const review = reviews[slug] ?? null;

  const reps =
    review && Number.isFinite(review.reps) ? Math.max(0, Math.floor(review.reps)) : 0;
  const lapses =
    review && Number.isFinite(review.lapses) ? Math.max(0, Math.floor(review.lapses)) : 0;
  const reviewEase =
    review && Number.isFinite(review.ease) ? clamp(review.ease, MIN_EASE, MAX_EASE) : DEFAULT_EASE;
  const lastReviewedAt =
    review &&
    review.lastReviewedAt !== null &&
    Number.isFinite(review.lastReviewedAt) &&
    review.lastReviewedAt > 0
      ? review.lastReviewedAt
      : null;

  const completion = completed ? MASTERY_WEIGHTS.completion : 0;
  const exploration = visited ? MASTERY_WEIGHTS.exploration : 0;
  const reviewReps = Math.min(
    MASTERY_WEIGHTS.reviewReps,
    reps * MASTERY_WEIGHTS.reviewRepsPerRep
  );

  let retention = 0;
  if (review && reps > 0) {
    const easeRatio = clamp((reviewEase - MIN_EASE) / (MAX_EASE - MIN_EASE), 0, 1);
    retention = Math.max(
      0,
      Math.round(easeRatio * MASTERY_WEIGHTS.retention) - lapses * MASTERY_WEIGHTS.lapsePenalty
    );
  }

  const lastActivityAt = Math.max(lastVisitedAt ?? 0, lastReviewedAt ?? 0);
  let recency = 0;
  if (lastActivityAt > 0) {
    const daysSince = Math.max(0, calendarDayDiff(lastActivityAt, now));
    recency =
      daysSince <= 14
        ? MASTERY_WEIGHTS.recency
        : daysSince <= 30
          ? 3
          : daysSince <= 90
            ? 1
            : 0;
  }

  const score = clamp(
    Math.round(completion + exploration + reviewReps + retention + recency),
    0,
    100
  );
  const hasSignal = completed || visited || reps > 0;
  const level = masteryLevelFor(score, hasSignal);
  const dueAt = review && Number.isFinite(review.dueAt) ? review.dueAt : null;

  return {
    slug,
    score,
    level,
    levelLabel: MASTERY_LEVEL_LABELS[level],
    breakdown: { completion, exploration, reviewReps, retention, recency },
    completed,
    visited,
    lastVisitedAt,
    lastReviewedAt,
    lastActivityAt: lastActivityAt > 0 ? lastActivityAt : null,
    reps,
    lapses,
    ease: review ? reviewEase : null,
    review,
    reviewDue: dueAt !== null && dueAt <= now,
    reviewOverdue: dueAt !== null && dueAt < startOfLocalDay(now),
    nextDueAt: dueAt,
  };
}

export function calculateTopicMastery(
  slug: string,
  learning: LearningState,
  store: ReviewStore,
  now: number
): TopicMastery {
  return computeTopicMastery(
    slug,
    new Set(learning.completed),
    learning.visited,
    store.reviews,
    now
  );
}

export interface OverallMastery {
  percent: number;
  total: number;
  mastered: number;
  practicing: number;
  learning: number;
  notStarted: number;
  completed: number;
  visited: number;
  reviewed: number;
}

/** Average mastery score across active topics, plus level counts. */
export function calculateOverallMastery(
  topics: readonly MasteryTopic[],
  learning: LearningState,
  store: ReviewStore,
  now: number
): OverallMastery {
  const active = activeUniqueTopics(topics);
  const completedSet = new Set(learning.completed);
  let scoreSum = 0;
  let mastered = 0;
  let practicing = 0;
  let learningCount = 0;
  let notStarted = 0;
  let completed = 0;
  let visited = 0;
  let reviewed = 0;

  for (const topic of active) {
    const mastery = computeTopicMastery(
      topic.slug,
      completedSet,
      learning.visited,
      store.reviews,
      now
    );
    scoreSum += mastery.score;
    if (mastery.completed) completed += 1;
    if (mastery.visited) visited += 1;
    if (mastery.reps > 0) reviewed += 1;
    if (mastery.level === "mastered") mastered += 1;
    else if (mastery.level === "practicing") practicing += 1;
    else if (mastery.level === "learning") learningCount += 1;
    else notStarted += 1;
  }

  const total = active.length;
  return {
    percent: total === 0 ? 0 : Math.round(scoreSum / total),
    total,
    mastered,
    practicing,
    learning: learningCount,
    notStarted,
    completed,
    visited,
    reviewed,
  };
}

export interface DomainMasterySummary {
  name: string;
  domainKey: DomainKey;
  color: string;
  percent: number;
  total: number;
  mastered: number;
  practicing: number;
  learning: number;
  notStarted: number;
  completed: number;
  visited: number;
}

/** Per-domain average mastery across active topics, preserving domain order. */
export function calculateDomainMastery(
  domains: readonly DomainMetadata[],
  topics: readonly MasteryTopic[],
  learning: LearningState,
  store: ReviewStore,
  now: number
): DomainMasterySummary[] {
  const active = activeUniqueTopics(topics);
  const completedSet = new Set(learning.completed);
  const masteriesByDomain = new Map<DomainKey, TopicMastery[]>();

  for (const topic of active) {
    const mastery = computeTopicMastery(
      topic.slug,
      completedSet,
      learning.visited,
      store.reviews,
      now
    );
    const list = masteriesByDomain.get(topic.domain);
    if (list) list.push(mastery);
    else masteriesByDomain.set(topic.domain, [mastery]);
  }

  return domains.map((domain) => {
    const items = masteriesByDomain.get(domain.domainKey) ?? [];
    const total = items.length;
    const scoreSum = items.reduce((sum, item) => sum + item.score, 0);
    const summary: DomainMasterySummary = {
      name: domain.name,
      domainKey: domain.domainKey,
      color: domain.color,
      percent: total === 0 ? 0 : Math.round(scoreSum / total),
      total,
      mastered: 0,
      practicing: 0,
      learning: 0,
      notStarted: 0,
      completed: 0,
      visited: 0,
    };

    for (const item of items) {
      if (item.level === "mastered") summary.mastered += 1;
      else if (item.level === "practicing") summary.practicing += 1;
      else if (item.level === "learning") summary.learning += 1;
      else summary.notStarted += 1;
      if (item.completed) summary.completed += 1;
      if (item.visited) summary.visited += 1;
    }

    return summary;
  });
}

/**
 * Lowest-mastery domain with active topics. Ties break toward less engagement
 * (fewer mastered, then fewer visited/completed) and finally domain order.
 */
export function findWeakArea(
  domainMastery: readonly DomainMasterySummary[]
): DomainMasterySummary | null {
  let weakest: DomainMasterySummary | null = null;

  for (const summary of domainMastery) {
    if (summary.total <= 0) continue;
    if (!weakest) {
      weakest = summary;
      continue;
    }
    if (summary.percent !== weakest.percent) {
      if (summary.percent < weakest.percent) weakest = summary;
      continue;
    }
    if (summary.mastered !== weakest.mastered) {
      if (summary.mastered < weakest.mastered) weakest = summary;
      continue;
    }
    const summaryEngagement = summary.visited + summary.completed;
    const weakestEngagement = weakest.visited + weakest.completed;
    if (summaryEngagement < weakestEngagement) weakest = summary;
  }

  return weakest;
}

/* -------------------------------------------------------------------------- */
/*  Deterministic daily plan                                                  */
/* -------------------------------------------------------------------------- */

export type DailyPlanReason = "continue" | "in-progress-domain" | "new" | "review";

export interface DailyPlanItem {
  topic: MasteryTopic;
  reason: DailyPlanReason;
  reasonLabel: string;
  reasonText: string;
  ctaLabel: string;
  locked: boolean;
}

export interface DailyPlanInput {
  topics: readonly MasteryTopic[];
  domains: readonly DomainMetadata[];
  learning: LearningState;
  reviews: ReviewStore;
  now: number;
  limit?: number;
}

/** A topic is unlocked when every active-catalog prerequisite is completed. */
export function isTopicUnlocked(
  topic: Pick<MasteryTopic, "prerequisites">,
  topics: readonly Pick<MasteryTopic, "slug" | "status">[],
  completedSlugs: Iterable<string>
): boolean {
  const completed = new Set(completedSlugs);
  const activeSlugs = new Set<string>();
  for (const candidate of topics) {
    if (candidate.status === "active") activeSlugs.add(candidate.slug);
  }
  return topic.prerequisites.every(
    (prerequisite) => !activeSlugs.has(prerequisite) || completed.has(prerequisite)
  );
}

interface DomainPlanStats {
  total: number;
  completed: number;
  visited: number;
  engaged: number;
  lastActivity: number;
}

/**
 * Deterministic three-topic daily plan:
 * 1. Continue active topics that were visited but not completed (newest first).
 * 2. Advance the most recently active in-progress domain with its next new topic.
 * 3. Balance new topics toward untouched / least-engaged domains, respecting
 *    active-catalog prerequisites.
 * 4. Fall back to due reviews, revisits, then locked topics only when needed.
 */
export function buildDailyPlan(input: DailyPlanInput): DailyPlanItem[] {
  const { topics, domains, learning, reviews, now } = input;
  const requestedLimit = input.limit ?? 3;
  const limit = Number.isFinite(requestedLimit) ? Math.max(0, Math.floor(requestedLimit)) : 3;
  if (limit === 0) return [];

  const activeTopics = activeUniqueTopics(topics);
  if (activeTopics.length === 0) return [];

  const activeSlugs = new Set(activeTopics.map((topic) => topic.slug));
  const topicBySlug = new Map(activeTopics.map((topic) => [topic.slug, topic]));
  const orderBySlug = new Map(activeTopics.map((topic, index) => [topic.slug, index]));
  const completed = new Set(learning.completed);
  const visitedAt = (slug: string): number | null => readVisitedAt(learning.visited, slug);
  const reviewOf = (slug: string): TopicReviewState | undefined => reviews.reviews[slug];

  const domainInfo = new Map<DomainKey, { name: string; order: number }>();
  domains.forEach((domain, index) => {
    if (!domainInfo.has(domain.domainKey)) {
      domainInfo.set(domain.domainKey, { name: domain.name, order: index });
    }
  });
  for (const topic of activeTopics) {
    if (!domainInfo.has(topic.domain)) {
      domainInfo.set(topic.domain, { name: topic.domain, order: domainInfo.size });
    }
  }
  const domainName = (key: DomainKey): string => domainInfo.get(key)?.name ?? key;
  const domainOrder = (key: DomainKey): number => domainInfo.get(key)?.order ?? Number.MAX_SAFE_INTEGER;

  const unmetPrerequisites = (topic: MasteryTopic): string[] =>
    topic.prerequisites.filter((prerequisite) => activeSlugs.has(prerequisite) && !completed.has(prerequisite));
  const unlocked = (topic: MasteryTopic): boolean => unmetPrerequisites(topic).length === 0;

  const statsByDomain = new Map<DomainKey, DomainPlanStats>();
  for (const topic of activeTopics) {
    let stats = statsByDomain.get(topic.domain);
    if (!stats) {
      stats = { total: 0, completed: 0, visited: 0, engaged: 0, lastActivity: 0 };
      statsByDomain.set(topic.domain, stats);
    }
    stats.total += 1;
    const isCompleted = completed.has(topic.slug);
    const visitedTimestamp = visitedAt(topic.slug);
    const review = reviewOf(topic.slug);
    const reviewedTimestamp =
      review && review.lastReviewedAt !== null && Number.isFinite(review.lastReviewedAt) && review.lastReviewedAt > 0
        ? review.lastReviewedAt
        : 0;
    const reviewed = Boolean(review && Number.isFinite(review.reps) && review.reps > 0);

    if (isCompleted) stats.completed += 1;
    if (visitedTimestamp !== null) stats.visited += 1;
    if (isCompleted || visitedTimestamp !== null || reviewed) stats.engaged += 1;
    stats.lastActivity = Math.max(stats.lastActivity, visitedTimestamp ?? 0, reviewedTimestamp);
  }

  const inProgressDomains = [...statsByDomain.entries()]
    .filter(([, stats]) => stats.total > 0 && stats.engaged > 0 && stats.completed < stats.total)
    .sort(([keyA, a], [keyB, b]) => {
      if (a.lastActivity !== b.lastActivity) return b.lastActivity - a.lastActivity;
      const ratioA = a.engaged / a.total;
      const ratioB = b.engaged / b.total;
      if (ratioA !== ratioB) return ratioB - ratioA;
      return domainOrder(keyA) - domainOrder(keyB);
    })
    .map(([key]) => key);

  const plan: DailyPlanItem[] = [];
  const chosen = new Set<string>();
  const byCatalog = (a: MasteryTopic, b: MasteryTopic): number =>
    (orderBySlug.get(a.slug) ?? 0) - (orderBySlug.get(b.slug) ?? 0);

  const push = (topic: MasteryTopic, item: Omit<DailyPlanItem, "topic">): void => {
    if (plan.length >= limit || chosen.has(topic.slug)) return;
    chosen.add(topic.slug);
    plan.push({ topic, ...item });
  };

  // 1. Continue visited-but-not-completed topics, most recently visited first.
  const continueTopics = activeTopics
    .filter(
      (topic) =>
        !completed.has(topic.slug) && visitedAt(topic.slug) !== null && unlocked(topic)
    )
    .sort((a, b) => {
      const visitedA = visitedAt(a.slug) ?? 0;
      const visitedB = visitedAt(b.slug) ?? 0;
      return visitedB - visitedA || byCatalog(a, b);
    });

  for (const topic of continueTopics) {
    if (plan.length >= limit) break;
    const visitedTimestamp = visitedAt(topic.slug);
    if (visitedTimestamp === null) continue;
    push(topic, {
      reason: "continue",
      reasonLabel: "Continue",
      reasonText: `Visited ${describeVisitDay(visitedTimestamp, now)} — finish what you started.`,
      ctaLabel: "Continue learning",
      locked: false,
    });
  }

  // 2. Next new topic in each in-progress domain, most recently active first.
  for (const domainKey of inProgressDomains) {
    if (plan.length >= limit) break;
    const candidate = activeTopics.find(
      (topic) =>
        topic.domain === domainKey &&
        !chosen.has(topic.slug) &&
        !completed.has(topic.slug) &&
        visitedAt(topic.slug) === null &&
        unlocked(topic)
    );
    if (!candidate) continue;
    push(candidate, {
      reason: "in-progress-domain",
      reasonLabel: `Next in ${domainName(domainKey)}`,
      reasonText: `You're already moving in ${domainName(domainKey)} — keep the momentum going.`,
      ctaLabel: "Start learning",
      locked: false,
    });
  }

  // 3. Balanced new topics: fewest slots in this plan, least-engaged domain,
  //    then least recently active domain, then catalog order.
  while (plan.length < limit) {
    const pool = activeTopics.filter(
      (topic) =>
        !chosen.has(topic.slug) &&
        !completed.has(topic.slug) &&
        visitedAt(topic.slug) === null &&
        unlocked(topic)
    );
    if (pool.length === 0) break;

    const planCountByDomain = new Map<DomainKey, number>();
    for (const item of plan) {
      planCountByDomain.set(item.topic.domain, (planCountByDomain.get(item.topic.domain) ?? 0) + 1);
    }

    const ranked = pool
      .map((topic) => {
        const stats = statsByDomain.get(topic.domain);
        return {
          topic,
          planCount: planCountByDomain.get(topic.domain) ?? 0,
          engagementRatio: stats && stats.total > 0 ? stats.engaged / stats.total : 0,
          lastActivity: stats?.lastActivity ?? 0,
          order: orderBySlug.get(topic.slug) ?? 0,
        };
      })
      .sort(
        (a, b) =>
          a.planCount - b.planCount ||
          a.engagementRatio - b.engagementRatio ||
          a.lastActivity - b.lastActivity ||
          a.order - b.order
      );

    const pick = ranked[0];
    if (!pick) break;
    const stats = statsByDomain.get(pick.topic.domain);
    const untouched = (stats?.engaged ?? 0) === 0;
    const name = domainName(pick.topic.domain);
    push(pick.topic, {
      reason: "new",
      reasonLabel: "New topic",
      reasonText: untouched
        ? `Explore ${name} — a domain you haven't started yet.`
        : `A fresh pick in ${name} to broaden your coverage.`,
      ctaLabel: "Start learning",
      locked: false,
    });
  }

  // 4a. Fallback: scheduled reviews that are already due.
  if (plan.length < limit) {
    const duePool = activeTopics
      .filter((topic) => {
        if (chosen.has(topic.slug)) return false;
        const review = reviewOf(topic.slug);
        return Boolean(review && review.dueAt <= now);
      })
      .sort((a, b) => {
        const dueA = reviewOf(a.slug)?.dueAt ?? 0;
        const dueB = reviewOf(b.slug)?.dueAt ?? 0;
        return dueA - dueB || byCatalog(a, b);
      });
    for (const topic of duePool) {
      if (plan.length >= limit) break;
      push(topic, {
        reason: "review",
        reasonLabel: "Due review",
        reasonText: "Scheduled for review — strengthen retention before it fades.",
        ctaLabel: "Review topic",
        locked: false,
      });
    }
  }

  // 4b. Fallback: completed topics, least recently reviewed first.
  if (plan.length < limit) {
    const completedPool = activeTopics
      .filter((topic) => !chosen.has(topic.slug) && completed.has(topic.slug))
      .sort((a, b) => {
        const reviewedA = reviewOf(a.slug)?.lastReviewedAt ?? 0;
        const reviewedB = reviewOf(b.slug)?.lastReviewedAt ?? 0;
        return reviewedA - reviewedB || byCatalog(a, b);
      });
    for (const topic of completedPool) {
      if (plan.length >= limit) break;
      push(topic, {
        reason: "review",
        reasonLabel: "Revisit",
        reasonText: "Already completed — revisit it to keep mastery sharp.",
        ctaLabel: "Review topic",
        locked: false,
      });
    }
  }

  // 4c. Fallback: locked topics (their prerequisite came first in the catalog
  //     or all unlocked options were already chosen).
  if (plan.length < limit) {
    const lockedPool = activeTopics.filter(
      (topic) =>
        !chosen.has(topic.slug) && !completed.has(topic.slug) && !unlocked(topic)
    );
    for (const topic of lockedPool) {
      if (plan.length >= limit) break;
      const missingNames = unmetPrerequisites(topic).map(
        (prerequisite) => topicBySlug.get(prerequisite)?.name ?? prerequisite
      );
      push(topic, {
        reason: "new",
        reasonLabel: "Prerequisite",
        reasonText: `Complete ${missingNames.join(", ")} first to unlock this topic.`,
        ctaLabel: "Preview topic",
        locked: true,
      });
    }
  }

  // 4d. Last resort: any remaining active topics (for tiny catalogs or locked
  //     visited-not-completed topics).
  if (plan.length < limit) {
    for (const topic of activeTopics) {
      if (plan.length >= limit) break;
      if (chosen.has(topic.slug)) continue;
      const isCompleted = completed.has(topic.slug);
      push(topic, {
        reason: "review",
        reasonLabel: isCompleted ? "Revisit" : "Continue",
        reasonText: isCompleted
          ? "Revisit a familiar topic to keep it sharp."
          : "Keep building momentum on this topic.",
        ctaLabel: isCompleted ? "Review topic" : "Continue learning",
        locked: false,
      });
    }
  }

  return plan;
}
