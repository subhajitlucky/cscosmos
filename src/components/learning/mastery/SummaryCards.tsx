"use client";

import { CalendarClock, CheckCircle2, Flame, Target } from "lucide-react";
import type { MasteryStreak, OverallMastery, ReviewSummary } from "@/lib/mastery";
import { dailyGoalSummary, formatDayLabel } from "./mastery-ui";

interface SummaryCardsProps {
  overall: OverallMastery;
  summary: ReviewSummary;
  streak: MasteryStreak;
  now: number;
}

export function SummaryCards({ overall, summary, streak, now }: SummaryCardsProps) {
  const goal = summary.dailyGoal;
  const shownCompleted = Math.min(goal.completed, goal.goal);
  const goalSegments = Array.from({ length: goal.goal }, (_, index) => index);

  const dueSub =
    summary.dueCount > 0
      ? summary.overdueCount > 0
        ? `${summary.overdueCount} overdue — clear ${summary.overdueCount === 1 ? "it" : "those"} first.`
        : "Ready for review right now."
      : summary.nextUpcomingAt !== null
        ? `Next review ${formatDayLabel(summary.nextUpcomingAt, now).toLowerCase()}.`
        : "Nothing scheduled yet.";

  const streakSub =
    streak.current > 0
      ? `Longest ${streak.longest}d · visits + reviews`
      : streak.longest > 0
        ? `Longest ${streak.longest}d · visit or review today to restart`
        : "Visit or review a topic to start a streak.";

  return (
    <section aria-labelledby="mastery-summary-heading">
      <h2 id="mastery-summary-heading" className="sr-only">
        Mastery summary
      </h2>
      <ul className="grid list-none grid-cols-2 gap-px border-y border-[var(--csc-line)] bg-[var(--csc-line)] p-0 xl:grid-cols-4">
        <li className="min-w-0 bg-[var(--csc-bg)] px-4 py-5 sm:px-6 sm:py-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[var(--csc-muted)]">Overall mastery</h3>
            <Target className="h-3.5 w-3.5 shrink-0 text-[var(--csc-muted)]" aria-hidden="true" />
          </div>
          <p className="mt-3 flex items-baseline gap-1">
            <span className="display text-4xl font-extrabold leading-none text-[var(--csc-ink)] tabular-nums sm:text-[3.1rem]">
              {overall.percent}
            </span>
            <span className="text-base font-bold text-[var(--csc-muted)]">%</span>
          </p>
          <div
            role="progressbar"
            aria-label="Overall mastery"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={overall.percent}
            aria-valuetext={`${overall.percent}% average mastery across ${overall.total} active topics`}
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--csc-muted)]">
            {overall.total === 0
              ? "No active topics published yet."
              : `${overall.mastered} mastered · ${overall.practicing} practicing · ${overall.learning} learning of ${overall.total}`}
          </p>
        </li>

        <li className="min-w-0 bg-[var(--csc-bg)] px-4 py-5 sm:px-6 sm:py-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[var(--csc-muted)]">Due reviews</h3>
            <CalendarClock
              className="h-3.5 w-3.5 shrink-0 text-[var(--csc-muted)]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 flex items-baseline gap-1.5">
            <span className="display text-4xl font-extrabold leading-none text-[var(--csc-ink)] tabular-nums sm:text-[3.1rem]">
              {summary.dueCount}
            </span>
            <span className="text-xs font-semibold text-[var(--csc-muted)]">due now</span>
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium text-[var(--csc-muted)]">
            <span>
              {summary.overdueCount > 0
                ? `${summary.overdueCount} overdue`
                : summary.upcomingCount > 0
                  ? `${summary.upcomingCount} upcoming`
                  : "Queue clear"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{summary.scheduledCount} in rotation</span>
          </p>
          <p
            className={`mt-1.5 text-[11px] leading-relaxed ${
              summary.dueCount > 0 && summary.overdueCount > 0
                ? "font-medium text-rose-700 dark:text-rose-300"
                : "text-[var(--csc-muted)]"
            }`}
          >
            {dueSub}
          </p>
        </li>

        <li className="min-w-0 bg-[var(--csc-bg)] px-4 py-5 sm:px-6 sm:py-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[var(--csc-muted)]">Daily goal</h3>
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[var(--csc-muted)]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 flex items-baseline gap-1">
            <span className="display text-4xl font-extrabold leading-none text-[var(--csc-ink)] tabular-nums sm:text-[3.1rem]">
              {shownCompleted}
            </span>
            <span className="text-base font-bold text-[var(--csc-muted)]">/{goal.goal}</span>
          </p>
          <div
            role="progressbar"
            aria-label="Daily review goal"
            aria-valuemin={0}
            aria-valuemax={goal.goal}
            aria-valuenow={shownCompleted}
            aria-valuetext={`${shownCompleted} of ${goal.goal} topics reviewed today`}
            className="mt-4 flex items-center gap-1.5"
          >
            {goalSegments.map((segment) => (
              <span
                key={segment}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                  segment < shownCompleted ? "bg-primary" : "bg-[var(--csc-surface-2)]"
                }`}
              />
            ))}
          </div>
          <p
            className={`mt-3 text-[11px] leading-relaxed ${
              goal.met
                ? "font-medium text-emerald-700 dark:text-emerald-300"
                : "text-[var(--csc-muted)]"
            }`}
          >
            {dailyGoalSummary(goal)}
          </p>
        </li>

        <li className="min-w-0 bg-[var(--csc-bg)] px-4 py-5 sm:px-6 sm:py-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[var(--csc-muted)]">Current streak</h3>
            <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--csc-muted)]" aria-hidden="true" />
          </div>
          <p className="mt-3 flex items-baseline gap-1.5">
            <span className="display text-4xl font-extrabold leading-none text-[var(--csc-ink)] tabular-nums sm:text-[3.1rem]">
              {streak.current}
            </span>
            <span className="text-xs font-semibold text-[var(--csc-muted)]">
              {streak.current === 1 ? "day" : "days"}
            </span>
          </p>
          <p className="mt-4 text-[11px] font-medium text-[var(--csc-muted)]">
            {streak.activeDays} active day{streak.activeDays === 1 ? "" : "s"} on record
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--csc-muted)]">{streakSub}</p>
        </li>
      </ul>
    </section>
  );
}
