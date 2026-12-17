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
  levelBadgeClass,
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
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Today&apos;s focus
          </p>
          <h2
            id="daily-plan-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-foreground"
          >
            Daily plan
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Three deterministic picks: continue what you started, move your active domain
            forward, then broaden with a balanced new topic. Prerequisites are respected.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {plan.length} focus topic{plan.length === 1 ? "" : "s"}
          </span>
          {plan.length > 0 && (
            <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              ~{totalMinutes} min
            </span>
          )}
        </div>
      </div>

      {plan.length === 0 ? (
        <div className="glass-card rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          No active topics are available to plan yet.{" "}
          <Link
            href="/topics"
            className="rounded-sm font-semibold text-foreground underline underline-offset-4 focus-ring"
          >
            Browse topics
          </Link>
        </div>
      ) : (
        <ol className="grid list-none gap-4 p-0 md:grid-cols-3">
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
              <li key={topic.slug} className="min-w-0">
                <article className="glass-card flex h-full min-w-0 flex-col rounded-2xl border border-border p-5 transition-colors duration-200 hover:border-foreground/25">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Focus {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className={levelBadgeClass(mastery.level)}>{mastery.levelLabel}</span>
                  </div>

                  <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-muted-foreground">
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

                  <h3 className="mt-2 text-lg font-bold leading-snug text-foreground">
                    <Link
                      href={topic.canonicalPath}
                      className="rounded-sm hover:underline focus-ring"
                    >
                      {topic.name}
                    </Link>
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {topic.shortDescription}
                  </p>

                  <div className="mt-4 rounded-xl border border-border/70 bg-background/50 px-3 py-2.5">
                    <p className="break-words font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {item.reasonLabel}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                      {item.reasonText}
                    </p>
                  </div>

                  <div className="mt-auto space-y-2 pt-4">
                    {reviewNote && (
                      <p className="text-[11px] font-medium text-muted-foreground">
                        {reviewNote}
                      </p>
                    )}
                    <div className="flex flex-col gap-2">
                      <Link
                        href={topic.canonicalPath}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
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
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background/40 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-ring disabled:cursor-not-allowed disabled:opacity-50"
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
