"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";
import { domains } from "@/data/domains";
import { topics } from "@/data/topics";
import type { LearningState } from "@/lib/local-learning";
import {
  buildDailyPlan,
  calculateDomainMastery,
  calculateOverallMastery,
  findWeakArea,
  getMasteryStreak,
  isTopicUnlocked,
  queueTopicForReview,
  recordTopicReview,
  summarizeReviews,
  type MasteryTopic,
  type ReviewRating,
  type ReviewStore,
} from "@/lib/mastery";
import { useMasteryState } from "./useMasteryState";
import { SummaryCards } from "./SummaryCards";
import { DailyPlanSection } from "./DailyPlanSection";
import { ReviewQueueSection } from "./ReviewQueueSection";
import { DomainBreakdown } from "./DomainBreakdown";
import { RATING_CONFIG, formatShortDate } from "./mastery-ui";

function isVisited(visited: Record<string, number>, slug: string): boolean {
  const value = visited[slug];
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function MasteryDashboard() {
  const snapshot = useMasteryState();

  if (!snapshot.mounted || snapshot.now === 0) {
    return <MasteryDashboardSkeleton />;
  }

  return (
    <MasteryDashboardContent
      learning={snapshot.learning}
      reviews={snapshot.reviews}
      now={snapshot.now}
    />
  );
}

function MasteryDashboardContent({
  learning,
  reviews,
  now,
}: {
  learning: LearningState;
  reviews: ReviewStore;
  now: number;
}) {
  const [feedback, setFeedback] = useState("");

  const activeTopics = useMemo(
    () => topics.filter((topic) => topic.status === "active"),
    []
  );
  const completedSet = useMemo(() => new Set(learning.completed), [learning.completed]);

  const overall = useMemo(
    () => calculateOverallMastery(topics, learning, reviews, now),
    [learning, reviews, now]
  );
  const domainMastery = useMemo(
    () => calculateDomainMastery(domains, topics, learning, reviews, now),
    [learning, reviews, now]
  );
  const weakArea = useMemo(() => findWeakArea(domainMastery), [domainMastery]);
  const summary = useMemo(() => summarizeReviews(topics, reviews, now), [reviews, now]);
  const streak = useMemo(
    () => getMasteryStreak(learning, reviews, now),
    [learning, reviews, now]
  );
  const plan = useMemo(
    () => buildDailyPlan({ topics, domains, learning, reviews, now, limit: 3 }),
    [learning, reviews, now]
  );

  const hasActivity = useMemo(() => {
    const visitedAny = Object.values(learning.visited).some(
      (value) => typeof value === "number" && Number.isFinite(value) && value > 0
    );
    return visitedAny || learning.completed.length > 0 || Object.keys(reviews.reviews).length > 0;
  }, [learning, reviews]);

  const hasReviewableTopics = useMemo(
    () =>
      activeTopics.some(
        (topic) => completedSet.has(topic.slug) || isVisited(learning.visited, topic.slug)
      ),
    [activeTopics, completedSet, learning.visited]
  );

  const eligibleTopics = useMemo(
    () =>
      activeTopics.filter(
        (topic) =>
          !reviews.reviews[topic.slug] &&
          (completedSet.has(topic.slug) || isVisited(learning.visited, topic.slug))
      ),
    [activeTopics, reviews.reviews, completedSet, learning.visited]
  );

  const recommendedTopic = useMemo<MasteryTopic | null>(() => {
    if (!weakArea) return null;
    const fromPlan = plan.find(
      (item) => item.topic.domain === weakArea.domainKey && !item.locked
    );
    if (fromPlan) return fromPlan.topic;

    const inDomain = activeTopics.filter((topic) => topic.domain === weakArea.domainKey);
    const unlockedIncomplete = inDomain.filter(
      (topic) => !completedSet.has(topic.slug) && isTopicUnlocked(topic, topics, completedSet)
    );
    const visitedIncomplete = unlockedIncomplete.find((topic) =>
      isVisited(learning.visited, topic.slug)
    );
    return visitedIncomplete ?? unlockedIncomplete[0] ?? null;
  }, [weakArea, plan, activeTopics, completedSet, learning.visited]);

  const handleRate = useCallback((slug: string, rating: ReviewRating) => {
    const topic = topics.find((item) => item.slug === slug);
    const name = topic?.name ?? slug;
    const outcome = recordTopicReview(slug, rating, Date.now());
    const days = outcome.state.intervalDays;
    const dayWord = days === 1 ? "day" : "days";
    setFeedback(
      `${name} rated ${RATING_CONFIG[rating].label} — next review in ${days} ${dayWord} (${formatShortDate(outcome.state.dueAt)}).`
    );
  }, []);

  const handleMarkReviewed = useCallback((slug: string) => {
    const topic = topics.find((item) => item.slug === slug);
    const name = topic?.name ?? slug;
    const outcome = recordTopicReview(slug, "good", Date.now());
    const days = outcome.state.intervalDays;
    const dayWord = days === 1 ? "day" : "days";
    setFeedback(
      `Marked ${name} as reviewed (Good) — next review in ${days} ${dayWord} (${formatShortDate(outcome.state.dueAt)}).`
    );
  }, []);

  const handleQueue = useCallback((slug: string) => {
    const topic = topics.find((item) => item.slug === slug);
    const name = topic?.name ?? slug;
    const outcome = queueTopicForReview(slug, Date.now());
    setFeedback(
      outcome.added
        ? `${name} added to the review queue. Rate it above whenever you're ready.`
        : `${name} is already in your review queue.`
    );
  }, []);

  return (
    <div className="space-y-6 md:space-y-8">
      <SummaryCards overall={overall} summary={summary} streak={streak} now={now} />

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={
            feedback
              ? "pointer-events-auto flex max-w-xl items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-card px-4 py-3 text-sm text-foreground shadow-lg"
              : "sr-only"
          }
        >
          {feedback && (
            <>
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback("")}
                aria-label="Dismiss review update"
                className="-mr-1 ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {!hasActivity && <EmptyStateCallout />}

      <DailyPlanSection
        plan={plan}
        learning={learning}
        reviews={reviews}
        now={now}
        onMarkReviewed={handleMarkReviewed}
      />

      <ReviewQueueSection
        due={summary.due}
        upcoming={summary.upcoming}
        eligibleTopics={eligibleTopics}
        hasReviewableTopics={hasReviewableTopics}
        now={now}
        onRate={handleRate}
        onQueue={handleQueue}
      />

      <DomainBreakdown
        domainMastery={domainMastery}
        weakArea={weakArea}
        recommendedTopic={recommendedTopic}
        hasActivity={hasActivity}
      />

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Mastery scores and review history are stored only in this browser. Progress changes
        on any topic page update this dashboard immediately and across open tabs.
      </p>
    </div>
  );
}

function EmptyStateCallout() {
  return (
    <section
      aria-labelledby="mastery-empty-heading"
      className="glass-card flex min-w-0 flex-col gap-4 rounded-2xl border border-dashed border-border p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/60 text-foreground"
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2
            id="mastery-empty-heading"
            className="text-base font-bold leading-snug text-foreground"
          >
            No activity yet — your mastery map starts with one topic.
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Open any topic or start today&apos;s three-topic plan below. Visits, completions,
            and reviews update your mastery score, weak area, and review queue automatically.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 lg:shrink-0">
        <Link
          href="/topics"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
        >
          Browse topics
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <a
          href="#daily-plan"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50 focus-ring"
        >
          Start today&apos;s plan
        </a>
      </div>
    </section>
  );
}

function MasteryDashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 md:space-y-5">
      <span className="sr-only">Loading your mastery dashboard…</span>
      <div
        className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
        aria-hidden="true"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="glass-card h-[148px] animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="glass-card h-72 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
          />
        ))}
      </div>
      <div
        className="glass-card h-56 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
        aria-hidden="true"
      />
    </div>
  );
}
