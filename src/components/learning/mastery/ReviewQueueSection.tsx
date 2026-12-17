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
    <section aria-labelledby="review-queue-heading" className="scroll-mt-24 space-y-6">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2
            id="review-queue-heading"
            className="display text-[2.1rem] font-extrabold leading-[0.95] text-[var(--csc-ink)] sm:text-[2.6rem]"
          >
            Review queue
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--csc-muted)]">
            Rate each due topic honestly — intervals climb 1 → 3 → 7 → 14 → 30 days, and Again
            resets to 1 day.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--csc-muted)] tabular-nums">
          <span>
            <span className="font-semibold text-[var(--csc-ink)]">{due.length}</span> due
          </span>
          {overdueCount > 0 && (
            <span className="text-rose-700 dark:text-rose-300">
              <span className="font-semibold">{overdueCount}</span> overdue
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 lg:col-span-8">
          {due.length === 0 ? (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6 text-center sm:p-8">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--csc-line)] text-[var(--csc-muted)]"
                aria-hidden="true"
              >
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-lg font-bold text-[var(--csc-ink)]">
                Nothing due right now
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--csc-muted)]">
                {emptyDueMessage}
              </p>
            </div>
          ) : (
            <ul className="list-none divide-y divide-[var(--csc-line)] overflow-hidden rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-0">
              {due.map((item) => {
                const domain = DOMAIN_BY_KEY.get(item.topic.domain);
                const state = item.state;
                const meta =
                  state.lastReviewedAt !== null
                    ? `Last reviewed ${formatShortDate(state.lastReviewedAt)} · ${state.intervalDays}d interval · ease ${state.ease.toFixed(2)}`
                    : `Queued for first review · ease ${state.ease.toFixed(2)}`;

                return (
                  <li key={item.topic.slug} className="min-w-0 p-4 sm:p-6">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-2">
                      <div className="min-w-0 flex-1 basis-52">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[var(--csc-muted)]">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${domain?.color ?? "bg-primary"}`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 break-words">
                            {domain?.name ?? item.topic.domain}
                          </span>
                        </div>
                        <h3 className="display mt-1.5 break-words text-[1.35rem] font-bold leading-tight text-[var(--csc-ink)]">
                          <Link
                            href={item.topic.canonicalPath}
                            className="rounded-sm underline-offset-4 hover:underline focus-ring"
                          >
                            {item.topic.name}
                          </Link>
                        </h3>
                        <p className="mt-1 break-words text-[11px] leading-relaxed text-[var(--csc-muted)]">
                          {meta}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center text-[11px] font-semibold ${
                          item.overdue
                            ? "text-rose-700 dark:text-rose-300"
                            : "text-amber-800 dark:text-amber-300"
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
                            className={`flex min-h-11 min-w-0 items-center justify-between gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-200 focus-ring ${config.buttonClass}`}
                          >
                            <span>{config.label}</span>
                            <span className="text-[10px] font-semibold tabular-nums">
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

        <div className="min-w-0 lg:col-span-4">
          <div className="min-w-0 divide-y divide-[var(--csc-line)] rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)]">
            <section className="min-w-0 p-5 sm:p-6" aria-labelledby="upcoming-reviews-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="upcoming-reviews-heading" className="text-sm font-bold text-[var(--csc-ink)]">
                  Upcoming reviews
                </h3>
                <span className="text-[11px] font-medium text-[var(--csc-muted)] tabular-nums">
                  {upcoming.length} scheduled
                </span>
              </div>
              {upcomingPreview.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-[var(--csc-muted)]">
                  {due.length > 0
                    ? "No future reviews yet — rate the due topics and their next dates will appear here."
                    : "No future reviews scheduled. Rate a due topic or add one on demand to start the ladder."}
                </p>
              ) : (
                <ul className="mt-3 list-none divide-y divide-[var(--csc-line)] p-0">
                  {upcomingPreview.map((item) => (
                    <li
                      key={item.topic.slug}
                      className="flex min-w-0 items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <Link
                          href={item.topic.canonicalPath}
                          className="block break-words rounded-sm text-xs font-semibold leading-snug text-[var(--csc-ink)] hover:underline focus-ring"
                        >
                          {item.topic.name}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-[var(--csc-muted)]">
                          {describeUpcomingReview(item)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-[var(--csc-muted)] tabular-nums">
                        {item.state.intervalDays}d
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {upcoming.length > UPCOMING_PREVIEW_LIMIT && (
                <p className="mt-2.5 text-[11px] text-[var(--csc-muted)]">
                  +{upcoming.length - UPCOMING_PREVIEW_LIMIT} more scheduled
                </p>
              )}
            </section>

            <section className="min-w-0 p-5 sm:p-6" aria-labelledby="review-on-demand-heading">
              <h3 id="review-on-demand-heading" className="text-sm font-bold text-[var(--csc-ink)]">
                Review on demand
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
                Completed or visited topics not yet in your review cycle.
              </p>
              {eligibleTopics.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-[var(--csc-muted)]">
                  {hasReviewableTopics
                    ? "Every completed or visited topic is already in your review cycle."
                    : "Visit or complete a topic to unlock on-demand review."}
                </p>
              ) : (
                <ul className="mt-3 max-h-64 list-none divide-y divide-[var(--csc-line)] overflow-y-auto p-0 pr-1">
                  {eligibleTopics.map((topic) => {
                    const domain = DOMAIN_BY_KEY.get(topic.domain);
                    return (
                      <li
                        key={topic.slug}
                        className="flex min-w-0 items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${domain?.color ?? "bg-primary"}`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <Link
                              href={topic.canonicalPath}
                              className="block break-words rounded-sm text-xs font-semibold leading-snug text-[var(--csc-ink)] hover:underline focus-ring"
                            >
                              {topic.name}
                            </Link>
                            <p className="mt-0.5 break-words text-[11px] text-[var(--csc-muted)]">
                              {domain?.name ?? topic.domain}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQueue(topic.slug)}
                          aria-label={`Add ${topic.name} to review queue`}
                          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--csc-line-strong)] px-3 py-1 text-[11px] font-semibold text-[var(--csc-ink)] transition-colors duration-200 hover:border-[var(--csc-ink)] hover:bg-[var(--csc-bg)] focus-ring"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          Add
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
