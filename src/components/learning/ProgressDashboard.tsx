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
        className="glass-card rounded-2xl border border-border p-8 text-sm text-muted-foreground"
      >
        Loading progress…
      </div>
    );
  }

  const remainingTopicWord = overall.remaining === 1 ? "topic" : "topics";

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <section
          aria-labelledby="overall-completion-heading"
          className="glass-card flex h-full flex-col rounded-2xl border border-border p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Overall
              </p>
              <h3
                id="overall-completion-heading"
                className="mt-1 text-base font-bold text-foreground"
              >
                Completion
              </h3>
            </div>
            <span className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Active catalog
            </span>
          </div>

          <div className="mt-5 flex flex-1 flex-col items-center gap-5 sm:flex-row">
            <ProgressRing
              percent={overall.percent}
              completed={overall.completed}
              total={overall.total}
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold leading-snug text-foreground">
                {overall.completed} of {overall.total} active topics complete
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {overall.total === 0
                  ? "No active topics are published yet."
                  : overall.remaining === 0
                    ? "Every active topic is cleared. Browse the catalog for what's next."
                    : `${overall.remaining} ${remainingTopicWord} remaining across ${activeDomainCount} domains.`}
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border/70 bg-background/40 px-3 py-2.5 text-left">
                  <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Visited
                  </dt>
                  <dd className="mt-1 text-lg font-black leading-none text-foreground tabular-nums">
                    {visitedCount}
                  </dd>
                  <dd className="mt-1 text-[11px] text-muted-foreground">
                    unique topics
                  </dd>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/40 px-3 py-2.5 text-left">
                  <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Longest streak
                  </dt>
                  <dd className="mt-1 text-lg font-black leading-none text-foreground tabular-nums">
                    {longestStreak}d
                  </dd>
                  <dd className="mt-1 text-[11px] text-muted-foreground">
                    personal best
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <div className="h-full lg:col-span-7">
          <ActivityHeatmap visited={state.visited} now={now} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="h-full lg:col-span-7">
          <DomainMastery domains={domainProgress} />
        </div>
        <div className="h-full lg:col-span-5">
          <MilestoneCard completedCount={overall.completed} loggedIn={loggedIn} />
        </div>
      </div>

      <section
        aria-labelledby="recent-activity-heading"
        className="glass-card rounded-2xl border border-border p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              History
            </p>
            <h3
              id="recent-activity-heading"
              className="mt-1 text-base font-bold text-foreground"
            >
              Recent activity
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link
              href="/bookmarks"
              className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Bookmarks
            </Link>
            <Link
              href="/topics"
              className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Browse topics
            </Link>
          </div>
        </div>

        {recent.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-background/40 px-4 py-5 text-sm text-muted-foreground">
            No activity yet. Open a topic and it will appear here.
          </p>
        ) : (
          <ul className="mt-4 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
            {recent.map(({ topic, timestamp }) => {
              const activityDate = formatActivityDate(timestamp);
              return (
                <li
                  key={topic.slug}
                  className="flex min-w-0 items-center justify-between gap-3 bg-card px-4 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={topic.canonicalPath}
                      title={topic.name}
                      className="block truncate rounded-sm text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      {topic.name}
                    </Link>
                    <p className="mt-0.5 truncate text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      {topic.domain}
                    </p>
                  </div>
                  <time
                    dateTime={activityDate.dateTime}
                    className="shrink-0 text-xs text-muted-foreground"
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
