"use client";

import { useMemo } from "react";
import {
  ACTIVITY_HEATMAP_WEEKS,
  buildActivityHeatmap,
  type ActivityLevel,
} from "@/lib/progress-dashboard";

const LEVEL_CLASSES: Record<ActivityLevel, string> = {
  0: "bg-[var(--csc-surface-2)]",
  1: "bg-primary/20",
  2: "bg-primary/40",
  3: "bg-primary/60",
  4: "bg-primary/90",
};

const LEVELS: ActivityLevel[] = [0, 1, 2, 3, 4];
const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""] as const;
const GRID_TEMPLATE_ROWS = "repeat(7, minmax(0, 1fr))";

export function ActivityHeatmap({
  visited,
  now,
}: {
  visited: Record<string, number>;
  now: number;
}) {
  const heatmap = useMemo(
    () => buildActivityHeatmap(visited, now, ACTIVITY_HEATMAP_WEEKS),
    [visited, now]
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    []
  );

  const rangeLabel = useMemo(() => {
    const start = new Date(heatmap.startTimestamp);
    const end = new Date(heatmap.endTimestamp);
    const shortFormatter = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    });
    const startLabel =
      start.getFullYear() === end.getFullYear()
        ? shortFormatter.format(start)
        : new Intl.DateTimeFormat(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          }).format(start);
    return `${startLabel} – ${shortFormatter.format(end)}`;
  }, [heatmap.startTimestamp, heatmap.endTimestamp]);

  const elapsedDays = useMemo(
    () =>
      heatmap.weeks.reduce(
        (count, week) => count + week.days.filter((day) => !day.isFuture).length,
        0
      ),
    [heatmap.weeks]
  );

  const activeDayCells = useMemo(
    () =>
      heatmap.weeks
        .flatMap((week) => week.days)
        .filter((day) => day.count > 0)
        .map((day) => ({
          dateKey: day.dateKey,
          label: dateFormatter.format(new Date(day.timestamp)),
          count: day.count,
        })),
    [heatmap.weeks, dateFormatter]
  );

  const heatmapSummary = `Activity heatmap for the last ${ACTIVITY_HEATMAP_WEEKS} weeks (${rangeLabel}): ${heatmap.activeDays} active day${
    heatmap.activeDays === 1 ? "" : "s"
  }, ${heatmap.totalVisits} topic visit${heatmap.totalVisits === 1 ? "" : "s"}.`;

  return (
    <section
      aria-labelledby="activity-heatmap-heading"
      className="csc-surface flex h-full flex-col p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-xs font-medium text-[var(--csc-muted)]">Consistency</p>
          <h3
            id="activity-heatmap-heading"
            className="display mt-1 text-[1.35rem] font-bold leading-tight text-foreground"
          >
            Activity
          </h3>
        </div>
        <p className="text-xs text-[var(--csc-muted)]">{rangeLabel}</p>
      </div>

      <p className="sr-only">
        {activeDayCells.length === 0
          ? `No visits recorded in the last ${ACTIVITY_HEATMAP_WEEKS} weeks.`
          : `Active days in the last ${ACTIVITY_HEATMAP_WEEKS} weeks: ${activeDayCells
              .map(
                (day) =>
                  `${day.label} (${day.count} ${day.count === 1 ? "visit" : "visits"})`
              )
              .join(", ")}.`}
      </p>

      <div className="mt-6 flex flex-1 flex-col justify-center gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="img"
          aria-label={heatmapSummary}
          className="mx-auto w-fit shrink-0 sm:mx-0"
        >
          <div className="flex gap-2" aria-hidden="true">
            <div
              className="grid gap-1"
              style={{ gridTemplateRows: GRID_TEMPLATE_ROWS }}
            >
              {WEEKDAY_LABELS.map((label, index) => (
                <span
                  key={index}
                  className="flex h-4 items-center text-[9px] leading-none text-[var(--csc-muted)]"
                >
                  {label}
                </span>
              ))}
            </div>
            <div
              className="grid grid-flow-col gap-1"
              style={{ gridTemplateRows: GRID_TEMPLATE_ROWS }}
            >
              {heatmap.weeks.flatMap((week) =>
                week.days.map((day) => {
                  const dateLabel = dateFormatter.format(new Date(day.timestamp));
                  const title = day.isFuture
                    ? undefined
                    : day.count > 0
                      ? `${day.count} ${day.count === 1 ? "visit" : "visits"} on ${dateLabel}`
                      : `No visits on ${dateLabel}`;
                  return (
                    <span
                      key={day.dateKey}
                      title={title}
                      className={`h-4 w-4 rounded-[3px] ${
                        day.isFuture ? "bg-transparent" : LEVEL_CLASSES[day.level]
                      }`}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        <dl className="grid w-full grid-cols-2 gap-4 border-t border-[var(--csc-line)] pt-4 sm:w-40 sm:grid-cols-1 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">Active days</dt>
            <dd className="display mt-1.5 flex items-baseline gap-1.5 text-[1.9rem] font-extrabold leading-none text-foreground tabular-nums">
              {heatmap.activeDays}
              <span className="text-xs font-medium tracking-normal text-[var(--csc-muted)]">
                / {elapsedDays}
              </span>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">Visits</dt>
            <dd className="display mt-1.5 text-[1.9rem] font-extrabold leading-none text-foreground tabular-nums">
              {heatmap.totalVisits}
            </dd>
          </div>
        </dl>
      </div>

      {!heatmap.hasActivity && (
        <p className="mt-4 text-xs leading-relaxed text-[var(--csc-muted)]">
          No visits in the last {ACTIVITY_HEATMAP_WEEKS} weeks yet. Open any topic and it
          will start filling in this calendar.
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--csc-line)] pt-3.5">
        <span className="text-xs text-[var(--csc-muted)]">Each square is one day</span>
        <span
          className="inline-flex items-center gap-1.5 text-xs text-[var(--csc-muted)]"
          aria-hidden="true"
        >
          Less
          {LEVELS.map((level) => (
            <span
              key={level}
              className={`h-2.5 w-2.5 rounded-[2px] ${LEVEL_CLASSES[level]}`}
            />
          ))}
          More
        </span>
      </div>
    </section>
  );
}
