"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Flame,
  RefreshCw,
} from "lucide-react";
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
      className="glass-card relative overflow-hidden rounded-2xl border border-border p-5 sm:p-6 md:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary/5 blur-3xl"
      />
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-stretch">
        <div className="flex min-w-0 flex-col justify-between gap-6">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              Overview
            </p>
            <h2
              id="progress-overview-heading"
              className="mt-1 text-2xl font-black tracking-tight text-foreground md:text-3xl"
            >
              {heading}
            </h2>
          </div>
          <dl className="grid gap-3 sm:grid-cols-3">
            <HeroStat
              label="Completed"
              value={mounted ? `${completedCount} / ${activeTopics.length} active` : "—"}
              note="topics complete"
              icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />}
            />
            <HeroStat
              label="Current streak"
              value={mounted ? `${currentStreak}d` : "—"}
              note={mounted && currentStreak > 0 ? "keep it alive" : "visit a topic today"}
              icon={<Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />}
            />
            <HeroStat
              label="Last synced"
              value={syncValue}
              note={syncNote}
              icon={<RefreshCw className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />}
            />
          </dl>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-background/50 p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              Next recommended
            </p>
            {!mounted ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Finding your next topic…
              </p>
            ) : nextTopic ? (
              <>
                <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground">
                  {nextTopic.name}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {nextTopic.shortDescription}
                </p>
                <p className="mt-2 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  {nextTopic.domain} · ~{nextTopic.estimatedMinutes} min
                </p>
              </>
            ) : (
              <>
                <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground">
                  All active topics complete
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  You have cleared all {activeTopics.length} active topics. Browse the catalog
                  for new material.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!mounted ? (
              <span className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-xs font-semibold text-muted-foreground">
                Loading…
              </span>
            ) : nextTopic ? (
              <>
                <Link
                  href={nextTopic.canonicalPath}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Continue learning
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/topics"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Browse topics
                </Link>
              </>
            ) : (
              <Link
                href="/topics"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
  icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <dt className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="mt-1.5 text-xl font-black leading-tight text-foreground tabular-nums">
        {value}
      </dd>
      <dd className="mt-0.5 text-[11px] text-muted-foreground">{note}</dd>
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
      className="rounded-2xl border border-border bg-card/40"
    >
      <h2 id="settings-backup-heading" className="text-base">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-4 text-left hover:bg-secondary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:px-5"
        >
          <span>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              Settings &amp; backup
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {loggedIn
                ? "Account sync, JSON backup/import, and leaderboard privacy."
                : "Local JSON backup/import, and what an account adds."}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-label="Settings and backup"
        hidden={!open}
        className="space-y-4 border-t border-border p-4 md:p-5"
      >
        {!loggedIn && (
          <p className="rounded-lg border border-border bg-background/50 px-3 py-2 text-xs text-muted-foreground">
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
