"use client";

import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";
import {
  REVIEW_RATINGS,
  previewIntervalDays,
  type MasteryTopic,
  type ReviewQueueItem,
  type ReviewRating,
} from "@/lib/mastery";
import {
  DOMAIN_BY_KEY,
  RATING_CONFIG,
  describeNextReview,
  describeUpcomingReview,
  formatShortDate,
} from "./mastery-ui";

interface ReviewQueueSectionProps {
  due: ReviewQueueItem[];
  upcoming: ReviewQueueItem[];
  eligibleTopics: MasteryTopic[];
  hasReviewableTopics: boolean;
  now: number;
  onRate: (slug: string, rating: ReviewRating) => void;
  onQueue: (slug: string) => void;
}

const UPCOMING_PREVIEW_LIMIT = 5;

export function ReviewQueueSection({
  due,
  upcoming,
  eligibleTopics,
  hasReviewableTopics,
  now,
  onRate,
  onQueue,
}: ReviewQueueSectionProps) {
  const overdueCount = due.filter((item) => item.overdue).length;
  const upcomingPreview = upcoming.slice(0, UPCOMING_PREVIEW_LIMIT);

  const emptyDueMessage =
    upcoming.length > 0
      ? `You're caught up. Next review ${describeNextReview(upcoming[0].state.dueAt, now)} (${formatShortDate(upcoming[0].state.dueAt)}).`
      : eligibleTopics.length > 0
        ? "Nothing is scheduled right now. Add a completed or visited topic from Review on demand to start its spaced-repetition ladder."
        : "No reviews yet. Open a topic to start learning — completed or visited topics can then join your review ladder.";

  return (
    <section aria-labelledby="review-queue-heading" className="scroll-mt-24 space-y-4">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Spaced repetition
          </p>
          <h2
            id="review-queue-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-foreground"
          >
            Review queue
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Rate each due topic honestly. Intervals climb a 1 → 3 → 7 → 14 → 30 day ladder;
            Again resets to 1 day. Every rating counts toward your daily goal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {due.length} due
          </span>
          {overdueCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              {overdueCount} overdue
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="min-w-0 space-y-3 lg:col-span-8">
          {due.length === 0 ? (
            <div className="glass-card flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-6 text-center sm:p-8">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-secondary/60 text-foreground"
                aria-hidden="true"
              >
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-lg font-bold text-foreground">Nothing due right now</h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                {emptyDueMessage}
              </p>
            </div>
          ) : (
            <ul className="list-none space-y-3 p-0">
              {due.map((item) => {
                const domain = DOMAIN_BY_KEY.get(item.topic.domain);
                const state = item.state;
                const meta =
                  state.lastReviewedAt !== null
                    ? `Last reviewed ${formatShortDate(state.lastReviewedAt)} · ${state.intervalDays}d interval · ease ${state.ease.toFixed(2)}`
                    : `Queued for first review · ease ${state.ease.toFixed(2)}`;

                return (
                  <li
                    key={item.topic.slug}
                    className="glass-card min-w-0 rounded-2xl border border-border p-4 sm:p-5"
                  >
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-2">
                      <div className="min-w-0 flex-1 basis-52">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-muted-foreground">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${domain?.color ?? "bg-primary"}`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 break-words">
                            {domain?.name ?? item.topic.domain}
                          </span>
                        </div>
                        <h3 className="mt-1 break-words text-base font-bold leading-snug text-foreground">
                          <Link
                            href={item.topic.canonicalPath}
                            className="rounded-sm hover:underline focus-ring"
                          >
                            {item.topic.name}
                          </Link>
                        </h3>
                        <p className="mt-1 break-words text-[11px] leading-relaxed text-muted-foreground">
                          {meta}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          item.overdue
                            ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {item.overdue ? `${item.overdueDays}d overdue` : "Due today"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {REVIEW_RATINGS.map((rating) => {
                        const config = RATING_CONFIG[rating];
                        const days = previewIntervalDays(state, rating);
                        const dayWord = days === 1 ? "day" : "days";
                        return (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => onRate(item.topic.slug, rating)}
                            aria-label={`${config.label} for ${item.topic.name}, next review in ${days} ${dayWord}`}
                            title={`${config.description} (next in ${days} ${dayWord})`}
                            className={`flex min-h-10 min-w-0 items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors focus-ring sm:px-3 ${config.buttonClass}`}
                          >
                            <span>{config.label}</span>
                            <span className="font-mono text-[10px] font-medium opacity-80">
                              {days}d
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-4">
          <div className="glass-card min-w-0 rounded-2xl border border-border p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground">Upcoming reviews</h3>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {upcoming.length} scheduled
              </span>
            </div>
            {upcomingPreview.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {due.length > 0
                  ? "No future reviews yet — rate the due topics and their next dates will appear here."
                  : "No future reviews scheduled. Rate a due topic or add one on demand to start the ladder."}
              </p>
            ) : (
              <ul className="mt-3 list-none space-y-2.5 p-0">
                {upcomingPreview.map((item) => (
                  <li
                    key={item.topic.slug}
                    className="flex min-w-0 items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={item.topic.canonicalPath}
                        className="block break-words rounded-sm text-xs font-semibold leading-snug text-foreground hover:underline focus-ring"
                      >
                        {item.topic.name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {describeUpcomingReview(item)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-border bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {item.state.intervalDays}d
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {upcoming.length > UPCOMING_PREVIEW_LIMIT && (
              <p className="mt-2.5 text-[11px] text-muted-foreground">
                +{upcoming.length - UPCOMING_PREVIEW_LIMIT} more scheduled
              </p>
            )}
          </div>

          <div className="glass-card min-w-0 rounded-2xl border border-border p-5">
            <h3 className="text-sm font-bold text-foreground">Review on demand</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Completed or visited topics you haven&apos;t scheduled yet. Add one to the queue
              to review it right away.
            </p>
            {eligibleTopics.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-border bg-background/40 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
                {hasReviewableTopics
                  ? "Every completed or visited topic is already in your review cycle."
                  : "Visit or complete a topic to unlock on-demand review."}
              </p>
            ) : (
              <ul className="mt-3 max-h-64 list-none space-y-1.5 overflow-y-auto p-0 pr-1">
                {eligibleTopics.map((topic) => {
                  const domain = DOMAIN_BY_KEY.get(topic.domain);
                  return (
                    <li
                      key={topic.slug}
                      className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/40 px-2.5 py-2"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${domain?.color ?? "bg-primary"}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <Link
                            href={topic.canonicalPath}
                            className="block break-words rounded-sm text-xs font-semibold leading-snug text-foreground hover:underline focus-ring"
                          >
                            {topic.name}
                          </Link>
                          <p className="mt-0.5 break-words font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            {domain?.name ?? topic.domain}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQueue(topic.slug)}
                        aria-label={`Add ${topic.name} to review queue`}
                        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-ring"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        Add
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
