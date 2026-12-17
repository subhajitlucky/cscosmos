"use client";

import type { ReactNode } from "react";
import { CalendarClock, CheckCircle2, Flame, Target } from "lucide-react";
import type { MasteryStreak, OverallMastery, ReviewSummary } from "@/lib/mastery";
import { dailyGoalSummary, formatDayLabel } from "./mastery-ui";

interface SummaryCardsProps {
  overall: OverallMastery;
  summary: ReviewSummary;
  streak: MasteryStreak;
  now: number;
}

function IconWrap({ children }: { children: ReactNode }) {
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/60 text-foreground"
      aria-hidden="true"
    >
      {children}
    </span>
  );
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
      <ul className="grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <li className="glass-card min-w-0 rounded-2xl border border-border p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Overall mastery
              </h3>
              <p className="mt-2 flex items-baseline gap-1 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground tabular-nums">
                {overall.percent}
                <span className="text-lg font-bold text-muted-foreground">%</span>
              </p>
            </div>
            <IconWrap>
              <Target className="h-4 w-4" />
            </IconWrap>
          </div>
          <div
            role="progressbar"
            aria-label="Overall mastery"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={overall.percent}
            aria-valuetext={`${overall.percent}% average mastery across ${overall.total} active topics`}
            className="mt-4 h-2 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
            {overall.total === 0
              ? "No active topics published yet."
              : `${overall.mastered} mastered · ${overall.practicing} practicing · ${overall.learning} learning of ${overall.total}`}
          </p>
        </li>

        <li className="glass-card min-w-0 rounded-2xl border border-border p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Due reviews
              </h3>
              <p className="mt-2 flex items-baseline gap-1.5 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground tabular-nums">
                {summary.dueCount}
                <span className="text-xs font-semibold text-muted-foreground">due now</span>
              </p>
            </div>
            <IconWrap>
              <CalendarClock className="h-4 w-4" />
            </IconWrap>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span className="truncate">
              {summary.overdueCount > 0
                ? `${summary.overdueCount} overdue`
                : summary.upcomingCount > 0
                  ? `${summary.upcomingCount} upcoming`
                  : "Queue clear"}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{summary.scheduledCount} in rotation</span>
          </div>
          <p
            className={`mt-2 text-xs leading-relaxed ${
              summary.dueCount > 0 && summary.overdueCount > 0
                ? "font-medium text-rose-700 dark:text-rose-300"
                : "text-muted-foreground"
            }`}
          >
            {dueSub}
          </p>
        </li>

        <li className="glass-card min-w-0 rounded-2xl border border-border p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Daily goal
              </h3>
              <p className="mt-2 flex items-baseline gap-1 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground tabular-nums">
                {shownCompleted}
                <span className="text-lg font-bold text-muted-foreground">/{goal.goal}</span>
              </p>
            </div>
            <IconWrap>
              <CheckCircle2 className="h-4 w-4" />
            </IconWrap>
          </div>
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
                className={`h-2 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                  segment < shownCompleted
                    ? goal.met
                      ? "bg-emerald-500"
                      : "bg-primary"
                    : "bg-secondary"
                }`}
              />
            ))}
          </div>
          <p
            className={`mt-2.5 text-xs leading-relaxed ${
              goal.met
                ? "font-medium text-emerald-700 dark:text-emerald-300"
                : "text-muted-foreground"
            }`}
          >
            {dailyGoalSummary(goal)}
          </p>
        </li>

        <li className="glass-card min-w-0 rounded-2xl border border-border p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Current streak
              </h3>
              <p className="mt-2 flex items-baseline gap-1.5 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground tabular-nums">
                {streak.current}
                <span className="text-xs font-semibold text-muted-foreground">
                  {streak.current === 1 ? "day" : "days"}
                </span>
              </p>
            </div>
            <IconWrap>
              <Flame
                className={`h-4 w-4 ${streak.current > 0 ? "text-orange-600 dark:text-orange-400" : ""}`}
              />
            </IconWrap>
          </div>
          <p className="mt-4 text-[11px] font-medium text-muted-foreground">
            {streak.activeDays} active day{streak.activeDays === 1 ? "" : "s"} on record
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{streakSub}</p>
        </li>
      </ul>
    </section>
  );
}
