"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { domains } from "@/data/domains";
import { topics, type Topic } from "@/data/topics";
import {
  LEARNING_EVENT,
  getLongestStreak,
  readLearningState,
  type LearningState,
} from "@/lib/local-learning";
import {
  calculateDomainProgress,
  calculateOverallProgress,
} from "@/lib/progress-dashboard";
import { ProgressRing } from "@/components/learning/ProgressRing";
import { ActivityHeatmap } from "@/components/learning/ActivityHeatmap";
import { DomainMastery } from "@/components/learning/DomainMastery";
import { MilestoneCard } from "@/components/learning/MilestoneCard";

const EMPTY: LearningState = { bookmarks: [], completed: [], visited: {} };

function formatActivityDate(timestamp: number): { label: string; dateTime?: string } {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return { label: "—" };
  return {
    label: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    dateTime: date.toISOString(),
  };
}

export function ProgressDashboard({
  loggedIn = false,
}: {
  loggedIn?: boolean;
} = {}) {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<LearningState>(EMPTY);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const sync = () => {
      setState(readLearningState());
      setNow(Date.now());
    };
    sync();
    setMounted(true);
    window.addEventListener(LEARNING_EVENT, sync);
    return () => window.removeEventListener(LEARNING_EVENT, sync);
  }, []);

  const activeTopics = useMemo(
    () => topics.filter((topic) => topic.status === "active"),
    []
  );
  const overall = useMemo(
    () => calculateOverallProgress(activeTopics, state.completed),
    [activeTopics, state.completed]
  );
  const domainProgress = useMemo(
    () => calculateDomainProgress(domains, activeTopics, state.completed),
    [activeTopics, state.completed]
  );
  const visitedCount = useMemo(
    () => activeTopics.filter((topic) => Boolean(state.visited[topic.slug])).length,
    [activeTopics, state.visited]
  );
  const longestStreak = getLongestStreak(state.visited);
  const activeDomainCount = domainProgress.filter((domain) => domain.total > 0).length;

  const recent = useMemo(() => {
    return Object.entries(state.visited)
      .filter(([, timestamp]) => typeof timestamp === "number" && Number.isFinite(timestamp))
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([slug, timestamp]) => ({
        topic: topics.find((topic) => topic.slug === slug),
        timestamp,
      }))
      .filter((item): item is { topic: Topic; timestamp: number } => Boolean(item.topic));
  }, [state.visited]);

  if (!mounted || now === 0) {
    return (
      <div
        role="status"
        className="csc-surface p-8 text-sm text-[var(--csc-muted)]"
      >
        Loading progress…
      </div>
    );
  }

  const remainingTopicWord = overall.remaining === 1 ? "topic" : "topics";

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="overall-completion-heading"
          className="csc-surface flex h-full flex-col p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--csc-muted)]">Overall</p>
              <h3
                id="overall-completion-heading"
                className="display mt-1 text-[1.35rem] font-bold leading-tight text-foreground"
              >
                Completion
              </h3>
            </div>
            <span className="text-xs text-[var(--csc-muted)]">Active catalog</span>
          </div>

          <div className="mt-6 flex flex-1 flex-col items-center gap-6 sm:flex-row">
            <ProgressRing
              percent={overall.percent}
              completed={overall.completed}
              total={overall.total}
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-base font-semibold leading-snug text-foreground">
                {overall.completed} of {overall.total} active topics complete
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--csc-muted)]">
                {overall.total === 0
                  ? "No active topics are published yet."
                  : overall.remaining === 0
                    ? "Every active topic is cleared. Browse the catalog for what's next."
                    : `${overall.remaining} ${remainingTopicWord} remaining across ${activeDomainCount} domains.`}
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--csc-line)] pt-4 text-left">
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--csc-muted)]">Visited</dt>
                  <dd className="display mt-1.5 text-[1.75rem] font-extrabold leading-none text-foreground tabular-nums">
                    {visitedCount}
                  </dd>
                  <dd className="mt-1 text-xs text-[var(--csc-muted)]">unique topics</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--csc-muted)]">
                    Longest streak
                  </dt>
                  <dd className="display mt-1.5 text-[1.75rem] font-extrabold leading-none text-foreground tabular-nums">
                    {longestStreak}d
                  </dd>
                  <dd className="mt-1 text-xs text-[var(--csc-muted)]">personal best</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <div className="h-full lg:col-span-7">
          <ActivityHeatmap visited={state.visited} now={now} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="h-full lg:col-span-7">
          <DomainMastery domains={domainProgress} />
        </div>
        <div className="h-full lg:col-span-5">
          <MilestoneCard completedCount={overall.completed} loggedIn={loggedIn} />
        </div>
      </div>

      <section
        aria-labelledby="recent-activity-heading"
        className="csc-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--csc-muted)]">History</p>
            <h3
              id="recent-activity-heading"
              className="display mt-1 text-[1.35rem] font-bold leading-tight text-foreground"
            >
              Recent activity
            </h3>
          </div>
          <div className="flex items-center gap-5 text-xs font-semibold">
            <Link
              href="/bookmarks"
              className="focus-ring rounded-sm text-[var(--csc-muted)] transition-colors hover:text-foreground"
            >
              Bookmarks
            </Link>
            <Link
              href="/topics"
              className="focus-ring rounded-sm text-[var(--csc-muted)] transition-colors hover:text-foreground"
            >
              Browse topics
            </Link>
          </div>
        </div>

        {recent.length === 0 ? (
          <p className="mt-5 border-t border-[var(--csc-line)] pt-5 text-sm text-[var(--csc-muted)]">
            No activity yet. Open a topic and it will appear here.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-[var(--csc-line)] border-t border-[var(--csc-line)]">
            {recent.map(({ topic, timestamp }) => {
              const activityDate = formatActivityDate(timestamp);
              return (
                <li
                  key={topic.slug}
                  className="flex min-w-0 items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <Link
                      href={topic.canonicalPath}
                      title={topic.name}
                      className="focus-ring block truncate rounded-sm text-sm font-semibold text-foreground transition-colors hover:text-primary"
                    >
                      {topic.name}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-[var(--csc-muted)]">
                      {topic.domain}
                    </p>
                  </div>
                  <time
                    dateTime={activityDate.dateTime}
                    className="shrink-0 text-xs text-[var(--csc-muted)] tabular-nums"
                  >
                    {activityDate.label}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
