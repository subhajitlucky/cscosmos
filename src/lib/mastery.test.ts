import { afterEach, describe, expect, it, vi } from "vitest";
import { domains as catalogDomains, type DomainKey } from "@/data/domains";
import { topics as catalogTopics } from "@/data/topics";
import type { LearningState } from "./local-learning";
import {
  DAILY_GOAL,
  DAY_MS,
  MASTERY_REVIEW_EVENT,
  MASTERY_REVIEW_STORAGE_KEY,
  addToReviewQueue,
  applyReview,
  buildDailyPlan,
  calculateDomainMastery,
  calculateOverallMastery,
  calculateTopicMastery,
  createEmptyReviewStore,
  findWeakArea,
  getDailyGoalProgress,
  getDueReviews,
  getMasteryStreak,
  getUpcomingReviews,
  isTopicUnlocked,
  parseReviewStore,
  previewIntervalDays,
  queueTopicForReview,
  readReviewStore,
  recordTopicReview,
  reviewStepIndex,
  scheduleReview,
  summarizeReviews,
  toLocalDayKey,
  writeReviewStore,
  type DomainMetadata,
  type MasteryTopic,
  type ReviewStore,
  type TopicReviewState,
} from "./mastery";

const NOW = new Date(2026, 11, 16, 12, 0, 0).getTime();
const DAY = DAY_MS;

function daysAgo(days: number, hour = 12): number {
  return new Date(2026, 11, 16 - days, hour, 0, 0).getTime();
}

function daysFromNow(days: number, hour = 12): number {
  return new Date(2026, 11, 16 + days, hour, 0, 0).getTime();
}

function emptyLearning(overrides: Partial<LearningState> = {}): LearningState {
  return { bookmarks: [], completed: [], visited: {}, ...overrides };
}

function makeTopic(
  slug: string,
  name: string,
  domain: DomainKey,
  overrides: Partial<MasteryTopic> = {}
): MasteryTopic {
  return {
    slug,
    name,
    domain,
    status: "active",
    canonicalPath: `/${domain}/${slug}`,
    difficulty: "intermediate",
    estimatedMinutes: 30,
    shortDescription: `Learn ${name}.`,
    prerequisites: [],
    ...overrides,
  };
}

const DOMAINS: DomainMetadata[] = [
  { name: "Full Stack Development", domainKey: "fullstack", color: "bg-blue-500" },
  { name: "Data Structures & Algorithms", domainKey: "dsa", color: "bg-green-500" },
  { name: "Web3 & Blockchain", domainKey: "web3", color: "bg-purple-500" },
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

function storeWith(reviews: Record<string, TopicReviewState>, daily: Record<string, string[]> = {}): ReviewStore {
  return { reviews, daily };
}

/* -------------------------------------------------------------------------- */
/*  Mastery scoring                                                           */
/* -------------------------------------------------------------------------- */

describe("mastery scoring", () => {
  it("marks a topic with no signals as not started", () => {
    const result = calculateTopicMastery("a", emptyLearning(), createEmptyReviewStore(), NOW);
    expect(result.score).toBe(0);
    expect(result.level).toBe("not-started");
    expect(result.levelLabel).toBe("Not started");
    expect(result.breakdown).toEqual({
      completion: 0,
      exploration: 0,
      reviewReps: 0,
      retention: 0,
      recency: 0,
    });
    expect(result.review).toBeNull();
    expect(result.reviewDue).toBe(false);
  });

  it("gives a recently visited topic a learning score", () => {
    const learning = emptyLearning({ visited: { a: NOW } });
    const result = calculateTopicMastery("a", learning, createEmptyReviewStore(), NOW);
    expect(result.breakdown).toEqual({
      completion: 0,
      exploration: 15,
      reviewReps: 0,
      retention: 0,
      recency: 5,
    });
    expect(result.score).toBe(20);
    expect(result.level).toBe("learning");
    expect(result.visited).toBe(true);
  });

  it("decays the recency component by tier", () => {
    const recencyFor = (visitedAt: number) =>
      calculateTopicMastery("a", emptyLearning({ visited: { a: visitedAt } }), createEmptyReviewStore(), NOW)
        .breakdown.recency;

    expect(recencyFor(daysAgo(10))).toBe(5);
    expect(recencyFor(daysAgo(20))).toBe(3);
    expect(recencyFor(daysAgo(60))).toBe(1);
    expect(recencyFor(daysAgo(120))).toBe(0);
    expect(recencyFor(daysFromNow(3))).toBe(5);
  });

  it("treats a completed topic as practicing even without a visit", () => {
    const learning = emptyLearning({ completed: ["a"] });
    const result = calculateTopicMastery("a", learning, createEmptyReviewStore(), NOW);
    expect(result.breakdown.completion).toBe(45);
    expect(result.score).toBe(45);
    expect(result.level).toBe("practicing");
    expect(result.levelLabel).toBe("Practicing");
  });

  it("reaches mastery only with sustained reviews and completion", () => {
    const learning = emptyLearning({ completed: ["a"], visited: { a: NOW } });
    const review = makeReviewState({
      reps: 3,
      intervalDays: 14,
      dueAt: daysFromNow(14),
      lastReviewedAt: NOW,
      ease: 2.5,
    });
    const result = calculateTopicMastery("a", learning, storeWith({ a: review }), NOW);
    expect(result.breakdown).toEqual({
      completion: 45,
      exploration: 15,
      reviewReps: 15,
      retention: 8,
      recency: 5,
    });
    expect(result.score).toBe(88);
    expect(result.level).toBe("mastered");
    expect(result.levelLabel).toBe("Mastered");

    const oneRep = calculateTopicMastery(
      "a",
      learning,
      storeWith({ a: { ...review, reps: 1 } }),
      NOW
    );
    expect(oneRep.score).toBe(78);
    expect(oneRep.level).toBe("practicing");
  });

  it("can reach practicing through reviews without completion", () => {
    const learning = emptyLearning({ visited: { a: NOW } });
    const review = makeReviewState({ reps: 5, lastReviewedAt: NOW, dueAt: daysFromNow(30), ease: 2.5 });
    const result = calculateTopicMastery("a", learning, storeWith({ a: review }), NOW);
    expect(result.score).toBe(53);
    expect(result.level).toBe("practicing");
    expect(result.breakdown.reviewReps).toBe(25);
  });

  it("penalises lapses in the retention component without going negative", () => {
    const learning = emptyLearning({ completed: ["a"], visited: { a: NOW } });
    const withTwoLapses = makeReviewState({
      reps: 5,
      lastReviewedAt: NOW,
      dueAt: daysFromNow(30),
      ease: 2.5,
      lapses: 2,
    });
    const result = calculateTopicMastery("a", learning, storeWith({ a: withTwoLapses }), NOW);
    expect(result.breakdown.retention).toBe(4);

    const lowEase = makeReviewState({
      reps: 5,
      lastReviewedAt: NOW,
      dueAt: daysFromNow(30),
      ease: 1.3,
      lapses: 4,
    });
    expect(
      calculateTopicMastery("a", learning, storeWith({ a: lowEase }), NOW).breakdown.retention
    ).toBe(0);
  });

  it("flags due and overdue reviews against local days", () => {
    const learning = emptyLearning({ completed: ["a"] });
    const dueToday = calculateTopicMastery(
      "a",
      learning,
      storeWith({ a: makeReviewState({ reps: 1, dueAt: NOW - 60 * 60 * 1000, lastReviewedAt: daysAgo(1) }) }),
      NOW
    );
    expect(dueToday.reviewDue).toBe(true);
    expect(dueToday.reviewOverdue).toBe(false);
    expect(dueToday.nextDueAt).toBe(NOW - 60 * 60 * 1000);

    const overdue = calculateTopicMastery(
      "a",
      learning,
      storeWith({ a: makeReviewState({ reps: 1, dueAt: daysAgo(1), lastReviewedAt: daysAgo(2) }) }),
      NOW
    );
    expect(overdue.reviewDue).toBe(true);
    expect(overdue.reviewOverdue).toBe(true);

    const future = calculateTopicMastery(
      "a",
      learning,
      storeWith({ a: makeReviewState({ reps: 1, dueAt: daysFromNow(3), lastReviewedAt: NOW }) }),
      NOW
    );
    expect(future.reviewDue).toBe(false);
    expect(future.reviewOverdue).toBe(false);
  });

  it("aggregates overall mastery across active unique topics only", () => {
    const topics: MasteryTopic[] = [
      makeTopic("a", "A", "fullstack"),
      makeTopic("b", "B", "fullstack"),
      makeTopic("c", "C", "dsa"),
      makeTopic("d", "D", "dsa", { status: "coming-soon" }),
      makeTopic("a", "A duplicate", "fullstack"),
    ];
    const learning = emptyLearning({ completed: ["a", "d"], visited: { a: NOW, c: NOW, d: NOW } });
    const overall = calculateOverallMastery(topics, learning, createEmptyReviewStore(), NOW);

    expect(overall.total).toBe(3);
    expect(overall.completed).toBe(1);
    expect(overall.visited).toBe(2);
    expect(overall.reviewed).toBe(0);
    expect(overall.practicing).toBe(1);
    expect(overall.learning).toBe(1);
    expect(overall.notStarted).toBe(1);
    expect(overall.mastered).toBe(0);
    expect(overall.percent).toBe(28); // (65 + 0 + 20) / 3 = 28.33
  });

  it("aggregates per-domain mastery in domain order and identifies the weak area", () => {
    const topics: MasteryTopic[] = [
      makeTopic("fs-a", "FS A", "fullstack"),
      makeTopic("fs-b", "FS B", "fullstack"),
      makeTopic("dsa-a", "DSA A", "dsa"),
    ];
    const learning = emptyLearning({ completed: ["fs-a"], visited: { "fs-a": NOW, "dsa-a": NOW } });

    const domainMastery = calculateDomainMastery(
      DOMAINS,
      topics,
      learning,
      createEmptyReviewStore(),
      NOW
    );

    expect(domainMastery.map((domain) => domain.domainKey)).toEqual(["fullstack", "dsa", "web3"]);
    expect(domainMastery[0]).toMatchObject({
      percent: 33,
      total: 2,
      practicing: 1,
      notStarted: 1,
      completed: 1,
      visited: 1,
    });
    expect(domainMastery[1]).toMatchObject({ percent: 20, total: 1, learning: 1, visited: 1 });
    expect(domainMastery[2]).toMatchObject({ percent: 0, total: 0 });

    const weak = findWeakArea(domainMastery);
    expect(weak?.domainKey).toBe("dsa");
  });

  it("returns null for a weak area when no domain has active topics", () => {
    const topics = [makeTopic("x", "X", "fullstack", { status: "coming-soon" })];
    const domainMastery = calculateDomainMastery(
      DOMAINS,
      topics,
      emptyLearning(),
      createEmptyReviewStore(),
      NOW
    );
    expect(findWeakArea(domainMastery)).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/*  Spaced repetition scheduler                                               */
/* -------------------------------------------------------------------------- */

describe("spaced repetition scheduling", () => {
  it("maps intervals to ladder steps", () => {
    expect(reviewStepIndex(0)).toBe(-1);
    expect(reviewStepIndex(0.5)).toBe(-1);
    expect(reviewStepIndex(1)).toBe(0);
    expect(reviewStepIndex(3)).toBe(1);
    expect(reviewStepIndex(5)).toBe(1);
    expect(reviewStepIndex(7)).toBe(2);
    expect(reviewStepIndex(14)).toBe(3);
    expect(reviewStepIndex(30)).toBe(4);
    expect(reviewStepIndex(90)).toBe(4);
  });

  it("schedules a new topic from each rating", () => {
    const good = scheduleReview(undefined, "good", NOW);
    expect(good).toEqual({
      reps: 1,
      intervalDays: 1,
      dueAt: NOW + DAY,
      lastReviewedAt: NOW,
      ease: 2.5,
      lapses: 0,
    });

    const hard = scheduleReview(undefined, "hard", NOW);
    expect(hard.intervalDays).toBe(1);
    expect(hard.ease).toBe(2.35);

    const again = scheduleReview(undefined, "again", NOW);
    expect(again.intervalDays).toBe(1);
    expect(again.ease).toBe(2.3);
    expect(again.lapses).toBe(1);

    const easy = scheduleReview(undefined, "easy", NOW);
    expect(easy.intervalDays).toBe(3);
    expect(easy.ease).toBe(2.65);
    expect(easy.dueAt).toBe(NOW + 3 * DAY);
  });

  it("advances Good along the 1, 3, 7, 14, 30 day ladder and caps at 30", () => {
    let state: TopicReviewState | undefined;
    const intervals: number[] = [];
    for (let index = 0; index < 6; index += 1) {
      state = scheduleReview(state, "good", NOW + index * DAY);
      intervals.push(state.intervalDays);
    }
    expect(intervals).toEqual([1, 3, 7, 14, 30, 30]);
    expect(state?.reps).toBe(6);
    expect(state?.dueAt).toBe(NOW + 5 * DAY + 30 * DAY);
    expect(state?.lastReviewedAt).toBe(NOW + 5 * DAY);
  });

  it("keeps Hard on the current rung and lowers ease", () => {
    const sevenDay = makeReviewState({ reps: 2, intervalDays: 7, ease: 2.5, lastReviewedAt: daysAgo(7) });
    const hard = scheduleReview(sevenDay, "hard", NOW);
    expect(hard.intervalDays).toBe(7);
    expect(hard.ease).toBe(2.35);
    expect(hard.reps).toBe(3);
    expect(hard.dueAt).toBe(NOW + 7 * DAY);

    const queued = makeReviewState({ reps: 0, intervalDays: 0, ease: 2.5, lastReviewedAt: null });
    expect(scheduleReview(queued, "hard", NOW).intervalDays).toBe(1);
    expect(scheduleReview(queued, "good", NOW).intervalDays).toBe(1);
  });

  it("advances Easy by two rungs, caps at 30 and raises ease up to 2.8", () => {
    const oneDay = makeReviewState({ reps: 1, intervalDays: 1, ease: 2.5, lastReviewedAt: daysAgo(1) });
    const easyFromOne = scheduleReview(oneDay, "easy", NOW);
    expect(easyFromOne.intervalDays).toBe(7);
    expect(easyFromOne.ease).toBe(2.65);

    const threeDay = makeReviewState({ reps: 2, intervalDays: 3, ease: 2.5, lastReviewedAt: daysAgo(3) });
    expect(scheduleReview(threeDay, "easy", NOW).intervalDays).toBe(14);

    const fourteenDay = makeReviewState({ reps: 4, intervalDays: 14, ease: 2.7, lastReviewedAt: daysAgo(14) });
    const capped = scheduleReview(fourteenDay, "easy", NOW);
    expect(capped.intervalDays).toBe(30);
    expect(capped.ease).toBe(2.8);

    const thirtyDay = makeReviewState({ reps: 5, intervalDays: 30, ease: 2.8, lastReviewedAt: daysAgo(30) });
    const maxed = scheduleReview(thirtyDay, "easy", NOW);
    expect(maxed.intervalDays).toBe(30);
    expect(maxed.ease).toBe(2.8);
  });

  it("resets Again to 1 day, increments lapses and floors ease at 1.3", () => {
    const mastered = makeReviewState({
      reps: 5,
      intervalDays: 30,
      ease: 2.5,
      lapses: 0,
      lastReviewedAt: daysAgo(30),
    });
    const lapsed = scheduleReview(mastered, "again", NOW);
    expect(lapsed.intervalDays).toBe(1);
    expect(lapsed.dueAt).toBe(NOW + DAY);
    expect(lapsed.lastReviewedAt).toBe(NOW);
    expect(lapsed.ease).toBe(2.3);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.reps).toBe(6);

    let repeated: TopicReviewState = mastered;
    for (let index = 0; index < 10; index += 1) {
      repeated = scheduleReview(repeated, "again", NOW + index * DAY);
    }
    expect(repeated.intervalDays).toBe(1);
    expect(repeated.ease).toBe(1.3);
    expect(repeated.lapses).toBe(10);

    const afterReset = scheduleReview(lapsed, "good", NOW + DAY);
    expect(afterReset.intervalDays).toBe(3);
  });

  it("previews the same interval the scheduler would apply", () => {
    const newState = undefined;
    expect(previewIntervalDays(newState, "again")).toBe(1);
    expect(previewIntervalDays(newState, "hard")).toBe(1);
    expect(previewIntervalDays(newState, "good")).toBe(1);
    expect(previewIntervalDays(newState, "easy")).toBe(3);

    const sevenDay = makeReviewState({ reps: 2, intervalDays: 7, ease: 2.5 });
    for (const rating of ["again", "hard", "good", "easy"] as const) {
      expect(previewIntervalDays(sevenDay, rating)).toBe(
        scheduleReview(sevenDay, rating, NOW).intervalDays
      );
    }
    expect(previewIntervalDays(sevenDay, "again")).toBe(1);
    expect(previewIntervalDays(sevenDay, "hard")).toBe(7);
    expect(previewIntervalDays(sevenDay, "good")).toBe(14);
    expect(previewIntervalDays(sevenDay, "easy")).toBe(30);
  });
});

/* -------------------------------------------------------------------------- */
/*  Due queue, daily goal, streak                                             */
/* -------------------------------------------------------------------------- */

describe("review queue, daily goal and streak", () => {
  const topics: MasteryTopic[] = [
    makeTopic("a", "Alpha", "fullstack"),
    makeTopic("b", "Beta", "dsa"),
    makeTopic("c", "Gamma", "web3"),
    makeTopic("planned", "Planned", "fullstack", { status: "coming-soon" }),
  ];

  it("splits due and upcoming reviews, sorts by dueAt, and computes overdue days", () => {
    const store = storeWith({
      a: makeReviewState({ reps: 1, dueAt: NOW - 2 * 60 * 60 * 1000, lastReviewedAt: daysAgo(1) }),
      b: makeReviewState({ reps: 2, dueAt: daysAgo(1), lastReviewedAt: daysAgo(4) }),
      c: makeReviewState({ reps: 1, dueAt: daysFromNow(1), lastReviewedAt: NOW }),
      planned: makeReviewState({ reps: 1, dueAt: daysAgo(3), lastReviewedAt: daysAgo(4) }),
      orphan: makeReviewState({ reps: 1, dueAt: daysAgo(3), lastReviewedAt: daysAgo(4) }),
    });

    const due = getDueReviews(topics, store, NOW);
    expect(due.map((item) => item.topic.slug)).toEqual(["b", "a"]);
    expect(due[0]).toMatchObject({ overdue: true, overdueDays: 1, daysUntilDue: -1 });
    expect(due[1]).toMatchObject({ overdue: false, overdueDays: 0, daysUntilDue: 0 });

    const upcoming = getUpcomingReviews(topics, store, NOW);
    expect(upcoming.map((item) => item.topic.slug)).toEqual(["c"]);
    expect(upcoming[0]).toMatchObject({ overdue: false, daysUntilDue: 1 });

    const summary = summarizeReviews(topics, store, NOW);
    expect(summary.dueCount).toBe(2);
    expect(summary.overdueCount).toBe(1);
    expect(summary.upcomingCount).toBe(1);
    expect(summary.scheduledCount).toBe(3);
    expect(summary.nextUpcomingAt).toBe(daysFromNow(1));
    expect(summary.dailyGoal.goal).toBe(DAILY_GOAL);
  });

  it("tracks daily goal progress from unique topics reviewed today", () => {
    let store = createEmptyReviewStore();
    const today = toLocalDayKey(NOW);

    store = applyReview(store, "a", "good", NOW).store;
    store = applyReview(store, "b", "again", NOW).store;
    store = applyReview(store, "a", "easy", NOW).store;

    expect(store.daily[today]).toEqual(["a", "b"]);
    let goal = getDailyGoalProgress(store, NOW);
    expect(goal).toMatchObject({
      dateKey: today,
      goal: 3,
      completed: 2,
      remaining: 1,
      percent: 67,
      met: false,
    });
    expect(goal.reviewedSlugs).toEqual(["a", "b"]);

    store = applyReview(store, "c", "good", NOW).store;
    goal = getDailyGoalProgress(store, NOW);
    expect(goal).toMatchObject({ completed: 3, remaining: 0, percent: 100, met: true });

    store = applyReview(store, "d", "good", NOW).store;
    goal = getDailyGoalProgress(store, NOW);
    expect(goal).toMatchObject({ completed: 4, remaining: 0, percent: 100, met: true });

    // Next local day starts a fresh daily goal.
    const tomorrow = getDailyGoalProgress(store, daysFromNow(1));
    expect(tomorrow).toMatchObject({ completed: 0, remaining: 3, percent: 0, met: false });
  });

  it("applyReview updates state and daily log immutably", () => {
    const initial = createEmptyReviewStore();
    const outcome = applyReview(initial, "a", "good", NOW);
    expect(initial).toEqual(createEmptyReviewStore());
    expect(outcome.state.reps).toBe(1);
    expect(outcome.state.intervalDays).toBe(1);
    expect(outcome.store.reviews.a).toEqual(outcome.state);
    expect(outcome.store.daily[toLocalDayKey(NOW)]).toEqual(["a"]);
  });

  it("queues a topic once without wiping existing progress", () => {
    const queued = addToReviewQueue(createEmptyReviewStore(), "a", NOW);
    expect(queued.added).toBe(true);
    expect(queued.state).toEqual({
      reps: 0,
      intervalDays: 0,
      dueAt: NOW,
      lastReviewedAt: null,
      ease: 2.5,
      lapses: 0,
    });
    expect(getDueReviews(topics, queued.store, NOW).map((item) => item.topic.slug)).toEqual(["a"]);

    const second = addToReviewQueue(queued.store, "a", NOW + DAY);
    expect(second.added).toBe(false);
    expect(second.state).toEqual(queued.state);
    expect(second.store).toBe(queued.store);

    const reviewed = applyReview(queued.store, "a", "good", NOW).store;
    const third = addToReviewQueue(reviewed, "a", NOW + DAY);
    expect(third.added).toBe(false);
    expect(third.state.reps).toBe(1);
    expect(third.state.intervalDays).toBe(1);
  });

  it("computes current and longest streaks across visits, reviews, and daily logs", () => {
    const empty = getMasteryStreak(emptyLearning(), createEmptyReviewStore(), NOW);
    expect(empty).toEqual({ current: 0, longest: 0, activeDays: 0 });

    const learning = emptyLearning({
      visited: { a: NOW, b: daysAgo(1) },
    });
    const store = storeWith(
      { c: makeReviewState({ reps: 1, lastReviewedAt: daysAgo(5), dueAt: daysFromNow(1) }) },
      {
        [toLocalDayKey(daysAgo(2))]: ["x"],
        [toLocalDayKey(daysAgo(3))]: ["y"],
      }
    );
    const streak = getMasteryStreak(learning, store, NOW);
    expect(streak).toEqual({ current: 4, longest: 4, activeDays: 5 });
  });

  it("keeps the current streak alive from yesterday when today has no activity", () => {
    const learning = emptyLearning({ visited: { a: daysAgo(1), b: daysAgo(2) } });
    const streak = getMasteryStreak(learning, createEmptyReviewStore(), NOW);
    expect(streak.current).toBe(2);
    expect(streak.longest).toBe(2);
  });
});

/* -------------------------------------------------------------------------- */
/*  Daily plan                                                                */
/* -------------------------------------------------------------------------- */

describe("daily plan selection", () => {
  const fs1 = makeTopic("fs-1", "HTTP", "fullstack");
  const fs2 = makeTopic("fs-2", "CSS", "fullstack", { prerequisites: ["fs-1"] });
  const fs3 = makeTopic("fs-3", "JS", "fullstack");
  const dsa1 = makeTopic("dsa-1", "Arrays", "dsa");
  const dsa2 = makeTopic("dsa-2", "Sorting", "dsa");
  const web31 = makeTopic("web3-1", "Blockchain", "web3");
  const baseTopics: MasteryTopic[] = [fs1, fs2, fs3, dsa1, dsa2, web31];

  function plan(
    learning: LearningState,
    topics: MasteryTopic[] = baseTopics,
    reviews: ReviewStore = createEmptyReviewStore(),
    limit?: number
  ) {
    return buildDailyPlan({
      topics,
      domains: DOMAINS,
      learning,
      reviews,
      now: NOW,
      limit,
    });
  }

  it("is deterministic and returns three balanced new topics on an empty state", () => {
    const learning = emptyLearning();
    const first = plan(learning);
    const second = plan(learning);
    expect(first).toEqual(second);
    expect(first).toHaveLength(3);
    expect(first.map((item) => item.topic.slug)).toEqual(["fs-1", "dsa-1", "web3-1"]);
    expect(first.every((item) => item.reason === "new")).toBe(true);
    expect(first.every((item) => item.ctaLabel === "Start learning")).toBe(true);
    expect(first.every((item) => item.locked === false)).toBe(true);
    // fs-2 is gated by fs-1 and must not appear.
    expect(first.map((item) => item.topic.slug)).not.toContain("fs-2");
  });

  it("does not mutate its inputs", () => {
    const learning = emptyLearning({ visited: { [fs1.slug]: daysAgo(2) } });
    const reviews = createEmptyReviewStore();
    const learningSnapshot = JSON.stringify(learning);
    const reviewsSnapshot = JSON.stringify(reviews);
    plan(learning, baseTopics, reviews);
    expect(JSON.stringify(learning)).toBe(learningSnapshot);
    expect(JSON.stringify(reviews)).toBe(reviewsSnapshot);
  });

  it("prefers visited-but-not-completed topics, most recently visited first", () => {
    const learning = emptyLearning({
      visited: { [fs3.slug]: daysAgo(1), [fs1.slug]: daysAgo(3) },
    });
    const items = plan(learning);
    expect(items.map((item) => item.topic.slug)).toEqual(["fs-3", "fs-1", "dsa-1"]);
    expect(items[0]).toMatchObject({
      reason: "continue",
      reasonLabel: "Continue",
      ctaLabel: "Continue learning",
      locked: false,
    });
    expect(items[0].reasonText).toContain("yesterday");
    expect(items[1].reasonText).toContain("3 days ago");
    expect(items[2].reason).toBe("new");
  });

  it("advances the next topic in an in-progress domain once prerequisites are met", () => {
    const learning = emptyLearning({ completed: ["fs-1"] });
    const items = plan(learning);
    expect(items.map((item) => item.topic.slug)).toEqual(["fs-2", "dsa-1", "web3-1"]);
    expect(items[0]).toMatchObject({
      reason: "in-progress-domain",
      reasonLabel: "Next in Full Stack Development",
      ctaLabel: "Start learning",
    });
  });

  it("ranks in-progress domains by most recent activity", () => {
    const learning = emptyLearning({
      completed: ["fs-1"],
      visited: { "fs-1": daysAgo(5), "dsa-1": NOW },
    });
    const items = plan(learning);
    expect(items.map((item) => item.topic.slug)).toEqual(["dsa-1", "dsa-2", "fs-2"]);
    expect(items.map((item) => item.reason)).toEqual([
      "continue",
      "in-progress-domain",
      "in-progress-domain",
    ]);
  });

  it("ignores coming-soon topics and respects active prerequisites only", () => {
    const planned = makeTopic("planned", "Planned", "fullstack", { status: "coming-soon" });
    const ghostPrereq = makeTopic("ghosted", "Ghosted", "dsa", { prerequisites: ["missing"] });
    const plannedPrereq = makeTopic("needs-planned", "Needs Planned", "dsa", {
      prerequisites: ["planned"],
    });
    const topics = [planned, ...baseTopics, ghostPrereq, plannedPrereq];
    const items = plan(emptyLearning(), topics);
    expect(items.every((item) => item.topic.slug !== "planned")).toBe(true);

    const completed = new Set<string>();
    expect(isTopicUnlocked(fs2, topics, completed)).toBe(false);
    expect(isTopicUnlocked(fs2, topics, new Set(["fs-1"]))).toBe(true);
    expect(isTopicUnlocked(ghostPrereq, topics, completed)).toBe(true);
    expect(isTopicUnlocked(plannedPrereq, topics, completed)).toBe(true);
  });

  it("falls back to locked topics with a prerequisite reason when nothing else remains", () => {
    const items = plan(emptyLearning(), [fs1, fs2], createEmptyReviewStore(), 2);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ reason: "new", locked: false });
    expect(items[0].topic.slug).toBe("fs-1");
    expect(items[1]).toMatchObject({
      reason: "new",
      reasonLabel: "Prerequisite",
      ctaLabel: "Preview topic",
      locked: true,
    });
    expect(items[1].topic.slug).toBe("fs-2");
    expect(items[1].reasonText).toBe("Complete HTTP first to unlock this topic.");
  });

  it("falls back to due reviews and revisits when every topic is completed", () => {
    const a = makeTopic("a", "Alpha", "fullstack");
    const b = makeTopic("b", "Beta", "dsa");
    const learning = emptyLearning({ completed: ["a", "b"] });
    const reviews = storeWith({
      a: makeReviewState({
        reps: 2,
        intervalDays: 1,
        dueAt: daysAgo(1),
        lastReviewedAt: daysAgo(2),
      }),
    });
    const items = plan(learning, [a, b], reviews);
    expect(items.map((item) => item.topic.slug)).toEqual(["a", "b"]);
    expect(items[0]).toMatchObject({ reason: "review", reasonLabel: "Due review", ctaLabel: "Review topic" });
    expect(items[1]).toMatchObject({ reason: "review", reasonLabel: "Revisit", ctaLabel: "Review topic" });
  });

  it("returns an empty plan when there are no active topics or the limit is zero", () => {
    expect(plan(emptyLearning(), [makeTopic("x", "X", "dsa", { status: "coming-soon" })])).toEqual([]);
    expect(plan(emptyLearning(), baseTopics, createEmptyReviewStore(), 0)).toEqual([]);
    expect(plan(emptyLearning(), baseTopics, createEmptyReviewStore(), 1)).toHaveLength(1);
  });

  it("produces three unlocked active picks across domains with the live catalog", () => {
    const emptyPlan = buildDailyPlan({
      topics: catalogTopics,
      domains: catalogDomains,
      learning: emptyLearning(),
      reviews: createEmptyReviewStore(),
      now: NOW,
    });
    expect(emptyPlan).toHaveLength(3);
    expect(emptyPlan.every((item) => item.topic.status === "active" && !item.locked)).toBe(true);
    expect(new Set(emptyPlan.map((item) => item.topic.domain)).size).toBe(3);

    const allCompleted = catalogTopics
      .filter((topic) => topic.status === "active")
      .map((topic) => topic.slug);
    const completedPlan = buildDailyPlan({
      topics: catalogTopics,
      domains: catalogDomains,
      learning: emptyLearning({ completed: allCompleted }),
      reviews: createEmptyReviewStore(),
      now: NOW,
    });
    expect(completedPlan).toHaveLength(3);
    expect(completedPlan.every((item) => item.topic.status === "active")).toBe(true);
  });
});

/* -------------------------------------------------------------------------- */
/*  Storage resilience                                                        */
/* -------------------------------------------------------------------------- */

class FakeStorage {
  private data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

function installFakeWindow() {
  const localStorage = new FakeStorage();
  const events: string[] = [];
  const win = {
    localStorage,
    dispatchEvent: (event: Event) => {
      events.push(event.type);
      return true;
    },
  };
  vi.stubGlobal("window", win);
  return { localStorage, events };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("review storage", () => {
  it("parses valid persisted data", () => {
    const state = makeReviewState({
      reps: 2,
      intervalDays: 3,
      dueAt: daysFromNow(3),
      lastReviewedAt: NOW,
      ease: 2.35,
      lapses: 1,
    });
    const raw = JSON.stringify({
      reviews: { a: state },
      daily: { "2026-12-16": ["a"], "2026-12-15": ["b"] },
    });
    expect(parseReviewStore(raw)).toEqual({
      reviews: { a: state },
      daily: { "2026-12-16": ["a"], "2026-12-15": ["b"] },
    });
  });

  it("returns an empty store for malformed JSON and non-object payloads", () => {
    const empty = createEmptyReviewStore();
    expect(parseReviewStore(null)).toEqual(empty);
    expect(parseReviewStore(undefined)).toEqual(empty);
    expect(parseReviewStore("")).toEqual(empty);
    expect(parseReviewStore("{not json")).toEqual(empty);
    expect(parseReviewStore("[]")).toEqual(empty);
    expect(parseReviewStore("null")).toEqual(empty);
    expect(parseReviewStore("42")).toEqual(empty);
    expect(parseReviewStore('"text"')).toEqual(empty);
  });

  it("sanitises malformed review entries and daily logs without throwing", () => {
    const raw = JSON.stringify({
      reviews: {
        good: {
          reps: 2,
          intervalDays: 3,
          dueAt: 123,
          lastReviewedAt: 100,
          ease: 2.5,
          lapses: 1,
        },
        badDue: { reps: 1, intervalDays: 1, dueAt: "soon", lastReviewedAt: 100, ease: 2.5, lapses: 0 },
        clamped: {
          reps: "many",
          intervalDays: -4,
          dueAt: 50,
          lastReviewedAt: -1,
          ease: 99,
          lapses: -3,
        },
        arrayValue: [],
        nullValue: null,
      },
      daily: {
        "2026-12-16": ["a", "a", 42, "b", ""],
        "not-a-day": ["a"],
        "2026-12-15": "nope",
        "2026-12-14": [],
      },
    });

    const parsed = parseReviewStore(raw);
    expect(Object.keys(parsed.reviews)).toEqual(["good", "clamped"]);
    expect(parsed.reviews.good).toEqual({
      reps: 2,
      intervalDays: 3,
      dueAt: 123,
      lastReviewedAt: 100,
      ease: 2.5,
      lapses: 1,
    });
    expect(parsed.reviews.clamped).toEqual({
      reps: 0,
      intervalDays: 0,
      dueAt: 50,
      lastReviewedAt: null,
      ease: 2.8,
      lapses: 0,
    });
    expect(parsed.daily).toEqual({ "2026-12-16": ["a", "b"] });
  });

  it("is SSR-safe when window is unavailable", () => {
    expect(typeof window).toBe("undefined");
    expect(readReviewStore()).toEqual(createEmptyReviewStore());
    expect(() => writeReviewStore(createEmptyReviewStore())).not.toThrow();

    const outcome = recordTopicReview("a", "good", NOW);
    expect(outcome.state.intervalDays).toBe(1);
    expect(readReviewStore()).toEqual(createEmptyReviewStore());

    const queued = queueTopicForReview("a", NOW);
    expect(queued.added).toBe(true);
    expect(queued.state.dueAt).toBe(NOW);
  });

  it("reads, writes, persists ratings, and dispatches the review event in the browser", () => {
    const { localStorage, events } = installFakeWindow();

    const initial = applyReview(createEmptyReviewStore(), "a", "good", NOW);
    writeReviewStore(initial.store);
    expect(events).toContain(MASTERY_REVIEW_EVENT);
    expect(readReviewStore()).toEqual(initial.store);

    recordTopicReview("b", "easy", NOW);
    const persisted = readReviewStore();
    expect(persisted.reviews.a.intervalDays).toBe(1);
    expect(persisted.reviews.b.intervalDays).toBe(3);
    expect(persisted.daily[toLocalDayKey(NOW)]).toEqual(["a", "b"]);

    const queued = queueTopicForReview("c", NOW);
    expect(queued.added).toBe(true);
    expect(readReviewStore().reviews.c).toMatchObject({ reps: 0, dueAt: NOW, lastReviewedAt: null });
    const duplicate = queueTopicForReview("c", NOW);
    expect(duplicate.added).toBe(false);

    localStorage.setItem(MASTERY_REVIEW_STORAGE_KEY, "{broken");
    expect(readReviewStore()).toEqual(createEmptyReviewStore());
  });

  it("survives storage getItem/setItem failures", () => {
    const events: string[] = [];
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("quota");
        },
      },
      dispatchEvent: (event: Event) => {
        events.push(event.type);
        return true;
      },
    });

    expect(readReviewStore()).toEqual(createEmptyReviewStore());
    expect(() => writeReviewStore(createEmptyReviewStore())).not.toThrow();
    expect(events).toEqual([]);
    expect(recordTopicReview("a", "good", NOW).state.reps).toBe(1);
  });
});
