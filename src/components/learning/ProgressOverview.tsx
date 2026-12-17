"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { topics } from "@/data/topics";
import {
  LEARNING_EVENT,
  LEARNING_STORAGE_KEY,
  SYNC_AT_STORAGE_KEY,
  SYNC_EVENT,
  SYNC_VERSION_STORAGE_KEY,
  getCurrentStreak,
  readLearningState,
  readSyncAt,
  readSyncVersion,
  type LearningState,
} from "@/lib/local-learning";
import { formatRelativeTime } from "@/lib/learning-export";
import { SyncLearning } from "@/components/learning/SyncLearning";
import { DataPortability } from "@/components/learning/DataPortability";
import LeaderboardOptIn from "@/components/learning/LeaderboardOptIn";

const EMPTY: LearningState = { bookmarks: [], completed: [], visited: {} };

export function ProgressOverview({ loggedIn }: { loggedIn: boolean }) {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<LearningState>(EMPTY);
  const [syncVersion, setSyncVersion] = useState<number | null>(null);
  const [syncAt, setSyncAt] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const syncLearning = () => setState(readLearningState());
    const syncMeta = () => {
      setSyncVersion(readSyncVersion());
      setSyncAt(readSyncAt());
      setNow(Date.now());
    };

    syncLearning();
    syncMeta();
    setMounted(true);

    window.addEventListener(LEARNING_EVENT, syncLearning);
    window.addEventListener(SYNC_EVENT, syncMeta);
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === LEARNING_STORAGE_KEY ||
        event.key === SYNC_VERSION_STORAGE_KEY ||
        event.key === SYNC_AT_STORAGE_KEY
      ) {
        syncLearning();
        syncMeta();
      }
    };
    window.addEventListener("storage", onStorage);
    const interval = window.setInterval(syncMeta, 60_000);

    return () => {
      window.removeEventListener(LEARNING_EVENT, syncLearning);
      window.removeEventListener(SYNC_EVENT, syncMeta);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(interval);
    };
  }, []);

  const activeTopics = useMemo(
    () => topics.filter((topic) => topic.status === "active"),
    []
  );
  const completedSet = useMemo(() => new Set(state.completed), [state.completed]);
  const completedCount = useMemo(
    () => activeTopics.filter((topic) => completedSet.has(topic.slug)).length,
    [activeTopics, completedSet]
  );
  const nextTopic = useMemo(
    () => activeTopics.find((topic) => !completedSet.has(topic.slug)) ?? null,
    [activeTopics, completedSet]
  );
  const currentStreak = getCurrentStreak(state.visited);

  const allComplete = activeTopics.length > 0 && completedCount === activeTopics.length;
  const relativeSync =
    mounted && syncAt ? formatRelativeTime(syncAt, now) : null;
  const syncValue = !mounted
    ? "—"
    : relativeSync ?? (syncVersion !== null ? "Previously" : "Never");
  const syncNote = !mounted
    ? ""
    : syncVersion !== null
      ? `version ${syncVersion}`
      : loggedIn
        ? "Not synced yet"
        : "Local device only";

  const heading = !mounted
    ? "Your learning snapshot"
    : allComplete
      ? "Every active topic cleared"
      : completedCount === 0
        ? "Start your learning path"
        : "Keep your momentum going";

  return (
    <section
      aria-labelledby="progress-overview-heading"
      className="csc-surface overflow-hidden p-5 sm:p-7 md:p-9"
    >
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-7">
          <div>
            <p className="text-xs font-medium text-[var(--csc-muted)]">Overview</p>
            <h2
              id="progress-overview-heading"
              className="display mt-2 text-[clamp(1.75rem,2.7vw,2.35rem)] font-extrabold leading-[0.98] text-foreground"
            >
              {heading}
            </h2>
          </div>

          <dl className="grid grid-cols-1 border-t border-[var(--csc-line)] sm:grid-cols-3 sm:divide-x sm:divide-[var(--csc-line)]">
            <HeroStat
              label="Completed"
              value={
                mounted ? `${completedCount} / ${activeTopics.length}` : "—"
              }
              note={mounted ? "active topics" : ""}
            />
            <HeroStat
              label="Current streak"
              value={mounted ? `${currentStreak}d` : "—"}
              note={
                mounted
                  ? currentStreak > 0
                    ? "keep it alive"
                    : "visit a topic today"
                  : ""
              }
            />
            <HeroStat
              label="Last synced"
              value={syncValue}
              note={syncNote}
            />
          </dl>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-6 border-t border-[var(--csc-line)] pt-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--csc-muted)]">Next recommended</p>
            {!mounted ? (
              <p className="mt-3 text-sm text-[var(--csc-muted)]">
                Finding your next topic…
              </p>
            ) : nextTopic ? (
              <>
                <h3 className="display mt-2.5 break-words text-[clamp(1.45rem,2.2vw,1.95rem)] font-bold leading-[1.04] text-foreground">
                  {nextTopic.name}
                </h3>
                <p className="mt-2.5 text-xs text-[var(--csc-muted)]">
                  <span className="capitalize">{nextTopic.domain}</span> · ~
                  {nextTopic.estimatedMinutes} min
                </p>
              </>
            ) : (
              <>
                <h3 className="display mt-2.5 text-[clamp(1.45rem,2.2vw,1.95rem)] font-bold leading-[1.04] text-foreground">
                  All active topics complete
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--csc-muted)]">
                  You have cleared all {activeTopics.length} active topics. Browse the catalog
                  for new material.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!mounted ? (
              <span className="inline-flex h-11 items-center text-sm text-[var(--csc-muted)]">
                Loading…
              </span>
            ) : nextTopic ? (
              <>
                <Link
                  href={nextTopic.canonicalPath}
                  className="csc-btn csc-btn-primary h-11 min-h-0 px-5 text-xs"
                >
                  Continue learning
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/topics"
                  className="csc-btn csc-btn-ghost h-11 min-h-0 px-5 text-xs"
                >
                  Browse topics
                </Link>
              </>
            ) : (
              <Link
                href="/topics"
                className="csc-btn csc-btn-primary h-11 min-h-0 px-5 text-xs"
              >
                Browse topics
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroStat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="min-w-0 border-b border-[var(--csc-line)] px-0 py-4 last:border-b-0 sm:border-b-0 sm:px-5 sm:first:pl-0 sm:last:pr-0">
      <dt className="text-xs font-medium text-[var(--csc-muted)]">{label}</dt>
      <dd className="display mt-2 break-words text-[1.9rem] font-extrabold leading-none text-foreground tabular-nums">
        {value}
      </dd>
      <dd className="mt-1.5 min-h-[1rem] text-xs text-[var(--csc-muted)]">{note}</dd>
    </div>
  );
}

export function ProgressSettingsPanel({
  loggedIn,
  leaderboardOptIn,
}: {
  loggedIn: boolean;
  leaderboardOptIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const panelId = "settings-backup-panel";

  return (
    <section
      aria-labelledby="settings-backup-heading"
      className="border-y border-[var(--csc-line)]"
    >
      <h2 id="settings-backup-heading" className="text-base">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="focus-ring flex w-full items-center justify-between gap-4 py-5 text-left"
        >
          <span className="min-w-0">
            <span className="display block text-xl font-extrabold tracking-[-0.04em] text-foreground sm:text-2xl">
              Settings &amp; backup
            </span>
            <span className="mt-1.5 block text-sm font-normal leading-relaxed text-[var(--csc-muted)]">
              {loggedIn
                ? "Account sync, JSON backup/import, and leaderboard privacy."
                : "Local JSON backup/import, and what an account adds."}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] text-[var(--csc-muted)] transition-colors"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-label="Settings and backup"
        hidden={!open}
        className="divide-y divide-[var(--csc-line)] border-t border-[var(--csc-line)]"
      >
        {!loggedIn && (
          <p className="py-4 text-sm leading-relaxed text-[var(--csc-muted)]">
            Your progress is saved locally on this device. Sign in to sync progress, bookmarks,
            and notes across devices and keep an account backup.
          </p>
        )}
        <SyncLearning loggedIn={loggedIn} />
        <DataPortability />
        {loggedIn && <LeaderboardOptIn initialOptIn={leaderboardOptIn} />}
      </div>
    </section>
  );
}
