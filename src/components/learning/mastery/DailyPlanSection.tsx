"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { LearningState } from "@/lib/local-learning";
import {
  calculateTopicMastery,
  type DailyPlanItem,
  type ReviewStore,
} from "@/lib/mastery";
import {
  DOMAIN_BY_KEY,
  describeNextReview,
  levelTextClass,
} from "./mastery-ui";

interface DailyPlanSectionProps {
  plan: DailyPlanItem[];
  learning: LearningState;
  reviews: ReviewStore;
  now: number;
  onMarkReviewed: (slug: string) => void;
}

export function DailyPlanSection({
  plan,
  learning,
  reviews,
  now,
  onMarkReviewed,
}: DailyPlanSectionProps) {
  const totalMinutes = plan.reduce((sum, item) => sum + item.topic.estimatedMinutes, 0);

  return (
    <section
      id="daily-plan"
      aria-labelledby="daily-plan-heading"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2
            id="daily-plan-heading"
            className="display text-[2.1rem] font-extrabold leading-[0.95] text-[var(--csc-ink)] sm:text-[2.6rem]"
          >
            Daily plan
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--csc-muted)]">
            Three deterministic picks for today: continue, advance, and broaden.
          </p>
        </div>
        <p className="text-xs font-medium text-[var(--csc-muted)] tabular-nums">
          {plan.length} focus topic{plan.length === 1 ? "" : "s"}
          {plan.length > 0 && ` · ~${totalMinutes} min`}
        </p>
      </div>

      {plan.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--csc-line)] p-6 text-sm text-[var(--csc-muted)]">
          No active topics are available to plan yet.{" "}
          <Link
            href="/topics"
            className="rounded-sm font-semibold text-[var(--csc-ink)] underline underline-offset-4 focus-ring"
          >
            Browse topics
          </Link>
        </div>
      ) : (
        <ol className="grid list-none grid-cols-1 border-y border-[var(--csc-line)] p-0 md:grid-cols-3">
          {plan.map((item, index) => {
            const { topic } = item;
            const domain = DOMAIN_BY_KEY.get(topic.domain);
            const mastery = calculateTopicMastery(topic.slug, learning, reviews, now);

            let reviewNote: string | null = null;
            if (mastery.review) {
              if (mastery.review.reps === 0) reviewNote = "In review queue";
              else if (mastery.reviewDue) reviewNote = "Review due now";
              else reviewNote = `Next review ${describeNextReview(mastery.review.dueAt, now)}`;
            }

            return (
              <li
                key={topic.slug}
                className="min-w-0 border-b border-[var(--csc-line)] py-6 last:border-b-0 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0 md:last:pr-0"
              >
                <article className="flex h-full min-w-0 flex-col">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-[11px] text-[var(--csc-muted)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${levelTextClass(mastery.level)}`}
                    >
                      {mastery.levelLabel}
                    </span>
                  </div>

                  <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[var(--csc-muted)]">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${domain?.color ?? "bg-primary"}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{domain?.name ?? topic.domain}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{topic.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.estimatedMinutes} min</span>
                  </div>

                  <h3 className="display mt-2.5 break-words text-[1.55rem] font-bold leading-[1.02] text-[var(--csc-ink)] sm:text-[1.7rem]">
                    <Link
                      href={topic.canonicalPath}
                      className="rounded-sm underline-offset-4 hover:underline focus-ring"
                    >
                      {topic.name}
                    </Link>
                  </h3>
                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[var(--csc-muted)]">
                    {topic.shortDescription}
                  </p>

                  <div className="mt-4 border-l border-[var(--csc-line-strong)] pl-3">
                    <p className="text-[11px] font-semibold text-[var(--csc-muted)]">
                      {item.reasonLabel}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--csc-ink)]">
                      {item.reasonText}
                    </p>
                  </div>

                  <div className="mt-auto space-y-2.5 pt-6">
                    {reviewNote && (
                      <p className="text-[11px] font-medium text-[var(--csc-muted)]">{reviewNote}</p>
                    )}
                    <div className="flex flex-col gap-2">
                      <Link
                        href={topic.canonicalPath}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--csc-ink)] px-4 text-xs font-semibold text-[var(--csc-bg)] transition-transform duration-200 hover:-translate-y-0.5 focus-ring"
                      >
                        {item.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => onMarkReviewed(topic.slug)}
                        disabled={item.locked}
                        aria-label={`Mark ${topic.name} as reviewed with a Good rating`}
                        title={
                          item.locked
                            ? "Complete the prerequisite first"
                            : "Log a Good review and schedule the next one"
                        }
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-[var(--csc-ink)] transition-colors duration-200 hover:bg-[var(--csc-bg)] focus-ring disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark reviewed
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
