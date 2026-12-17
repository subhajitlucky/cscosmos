"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Target,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import type {
  ArenaCatalogMeta,
  ArenaCount,
  ArenaDifficulty,
  ArenaMode,
  ArenaSettings,
  ArenaWeakHints,
} from "@/lib/arena";
import { ARENA_HISTORY_LIMIT, type ArenaHistoryEntry } from "./arena-storage";
import type { WeakAreasResult } from "./weakness";
import {
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PRIMARY_BUTTON,
  SMALL_BUTTON,
  cx,
  formatCount,
  percent,
} from "./ui";

interface ArenaSetupProps {
  meta: ArenaCatalogMeta;
  weakAreas: WeakAreasResult;
  history: ArenaHistoryEntry[];
  mounted: boolean;
  starting: boolean;
  startError: string | null;
  initialSettings: ArenaSettings | null;
  onStart: (settings: ArenaSettings, hints: ArenaWeakHints) => void;
  onClearHistory: () => void;
}

const MODE_OPTIONS: Array<{
  value: ArenaMode;
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    value: "adaptive",
    title: "Adaptive",
    description: "Difficulty follows you; weak areas get priority.",
    icon: Sparkles,
  },
  {
    value: "mixed",
    title: "Mixed",
    description: "Balanced random mix across your chosen scope.",
    icon: Shuffle,
  },
  {
    value: "weak",
    title: "Weak areas",
    description: "Focus on low-mastery topics and recent misses.",
    icon: Target,
  },
];

const COUNT_OPTIONS: Array<{ value: ArenaCount; hint: string }> = [
  { value: 3, hint: "Warm-up" },
  { value: 5, hint: "Standard" },
  { value: 10, hint: "Deep dive" },
];

const DIFFICULTY_OPTIONS: ArenaDifficulty[] = ["easy", "medium", "hard"];

function chipClass(active: boolean): string {
  return cx(
    "inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    active
      ? "border-transparent bg-[var(--csc-ink)] text-[var(--csc-bg)]"
      : "border-[var(--csc-line)] bg-transparent text-[var(--csc-ink)] hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-bg)]"
  );
}

function formatSessionDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
      new Date(timestamp)
    );
  } catch {
    return "";
  }
}

export default function ArenaSetup({
  meta,
  weakAreas,
  history,
  mounted,
  starting,
  startError,
  initialSettings,
  onStart,
  onClearHistory,
}: ArenaSetupProps) {
  const [mode, setMode] = useState<ArenaMode>(initialSettings?.mode ?? "adaptive");
  const [count, setCount] = useState<ArenaCount>(initialSettings?.count ?? 5);
  const [startDifficulty, setStartDifficulty] = useState<ArenaDifficulty>(
    initialSettings?.startDifficulty ?? "medium"
  );
  const [domains, setDomains] = useState<string[]>(initialSettings?.domains ?? []);
  const [topics, setTopics] = useState<string[]>(initialSettings?.topics ?? []);
  const [topicQuery, setTopicQuery] = useState("");

  const topicBySlug = useMemo(
    () => new Map(meta.topics.map((topic) => [topic.slug, topic])),
    [meta.topics]
  );

  const filteredTopics = useMemo(() => {
    const query = topicQuery.trim().toLowerCase();
    if (!query) return meta.topics;
    return meta.topics.filter((topic) =>
      [topic.title, topic.slug, topic.domainName, topic.domain]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [meta.topics, topicQuery]);

  const matchingCount = useMemo(() => {
    return meta.topics.reduce((sum, topic) => {
      if (domains.length > 0 && !domains.includes(topic.domain)) return sum;
      if (topics.length > 0 && !topics.includes(topic.slug)) return sum;
      return sum + topic.count;
    }, 0);
  }, [domains, meta.topics, topics]);

  const hasFilters = domains.length > 0 || topics.length > 0;
  const weakTopicTitles = weakAreas.hints.weakTopics
    .map((slug) => topicBySlug.get(slug)?.title ?? slug)
    .slice(0, 3);

  const toggleDomain = (key: string) => {
    setDomains((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    );
  };

  const toggleTopic = (slug: string) => {
    setTopics((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]
    );
  };

  const clearFilters = () => {
    setDomains([]);
    setTopics([]);
    setTopicQuery("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (starting) return;
    const settings: ArenaSettings = {
      mode,
      domains,
      topics,
      count,
      startDifficulty,
    };
    const hints: ArenaWeakHints =
      mode === "mixed" ? { weakTopics: [], weakDomains: [] } : weakAreas.hints;
    onStart(settings, hints);
  };

  return (
    <div>
      <header className="pb-10 sm:pb-12">
        <p className="csc-kicker csc-rise">Adaptive practice</p>
        <h1 className="csc-page-title csc-rise csc-rise-1 mt-5">Adaptive Problem Arena</h1>
        <p className="csc-lede csc-rise csc-rise-2 mt-5">
          Mixed-topic practice drawn from {formatCount(meta.totalQuestions)} questions — difficulty
          adapts after every answer and misses queue for review.
        </p>
        <p className="csc-rise csc-rise-3 mt-4 text-xs font-medium text-[var(--csc-muted)]">
          {formatCount(meta.totalQuestions)} questions · {meta.totalTopics} topics ·{" "}
          {meta.domains.length} domains
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:gap-10">
        <form
          onSubmit={handleSubmit}
          aria-busy={starting}
          className="min-w-0 space-y-8 rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 text-[var(--csc-ink)] sm:p-8"
        >
          <fieldset className="min-w-0 space-y-3">
            <legend className="text-sm font-semibold text-[var(--csc-ink)]">Focus mode</legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {MODE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const checked = mode === option.value;
                return (
                  <label key={option.value} className="relative block min-w-0 cursor-pointer">
                    <input
                      type="radio"
                      name="arena-mode"
                      value={option.value}
                      checked={checked}
                      onChange={() => setMode(option.value)}
                      className="peer sr-only"
                    />
                    <span
                      className={cx(
                        "flex h-full flex-col gap-1.5 rounded-2xl border p-4 transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                        checked
                          ? "border-[var(--csc-ink)] bg-[var(--csc-bg)]"
                          : "border-[var(--csc-line)] bg-transparent hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-bg)]"
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-semibold text-[var(--csc-ink)]">
                          <Icon
                            className={cx(
                              "h-4 w-4 shrink-0",
                              checked ? "text-[var(--csc-ink)]" : "text-[var(--csc-muted)]"
                            )}
                            aria-hidden="true"
                          />
                          {option.title}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cx(
                            "h-2 w-2 shrink-0 rounded-full transition-colors",
                            checked
                              ? "bg-[var(--csc-accent)] ring-1 ring-[var(--csc-line-strong)]"
                              : "bg-[var(--csc-line-strong)]"
                          )}
                        />
                      </span>
                      <span className="text-xs leading-relaxed text-[var(--csc-muted)]">
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-6 sm:grid-cols-2">
            <fieldset className="min-w-0 space-y-2.5">
              <legend className="text-sm font-semibold text-[var(--csc-ink)]">
                Session length
              </legend>
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-bg)] p-1">
                {COUNT_OPTIONS.map((option) => {
                  const checked = count === option.value;
                  return (
                    <label key={option.value} className="block min-w-0 cursor-pointer">
                      <input
                        type="radio"
                        name="arena-count"
                        value={option.value}
                        checked={checked}
                        onChange={() => setCount(option.value)}
                        className="peer sr-only"
                      />
                      <span
                        className={cx(
                          "flex flex-col items-center rounded-xl px-2 py-2.5 text-center transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                          checked
                            ? "bg-[var(--csc-ink)] text-[var(--csc-bg)]"
                            : "text-[var(--csc-ink)] hover:bg-[var(--csc-surface-2)]"
                        )}
                      >
                        <span className="display text-2xl font-bold leading-none tabular-nums">
                          {option.value}
                        </span>
                        <span
                          className={cx(
                            "mt-1 text-[11px] font-medium",
                            checked
                              ? "text-[var(--csc-bg)] opacity-75"
                              : "text-[var(--csc-muted)]"
                          )}
                        >
                          {option.hint}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="min-w-0 space-y-2.5">
              <legend className="text-sm font-semibold text-[var(--csc-ink)]">
                Starting difficulty
              </legend>
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-bg)] p-1">
                {DIFFICULTY_OPTIONS.map((difficulty) => {
                  const checked = startDifficulty === difficulty;
                  return (
                    <label key={difficulty} className="block min-w-0 cursor-pointer">
                      <input
                        type="radio"
                        name="arena-difficulty"
                        value={difficulty}
                        checked={checked}
                        onChange={() => setStartDifficulty(difficulty)}
                        className="peer sr-only"
                      />
                      <span
                        className={cx(
                          "flex items-center justify-center rounded-xl px-2 py-3 text-xs font-semibold transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                          checked
                            ? "bg-[var(--csc-ink)] text-[var(--csc-bg)]"
                            : "text-[var(--csc-muted)] hover:bg-[var(--csc-surface-2)] hover:text-[var(--csc-ink)]"
                        )}
                      >
                        {DIFFICULTY_LABELS[difficulty]}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--csc-muted)]">
                Two correct in a row raise difficulty; one miss eases it down.
              </p>
            </fieldset>
          </div>

          <section aria-labelledby="arena-domains-label" className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="arena-domains-label" className="text-sm font-semibold text-[var(--csc-ink)]">
                Domains{" "}
                <span className="ml-1 text-xs font-normal text-[var(--csc-muted)]">(optional)</span>
              </h3>
              {(hasFilters || topicQuery) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[var(--csc-muted)] underline underline-offset-4 hover:text-[var(--csc-ink)] focus-ring"
                >
                  Clear filters
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={domains.length === 0}
                onClick={() => setDomains([])}
                className={chipClass(domains.length === 0)}
              >
                All domains
              </button>
              {meta.domains.map((domain) => {
                const active = domains.includes(domain.key);
                return (
                  <button
                    key={domain.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDomain(domain.key)}
                    className={chipClass(active)}
                  >
                    {active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                    <span className="break-words">{domain.name}</span>
                    <span
                      className={cx(
                        "shrink-0 text-[10px]",
                        active ? "text-[var(--csc-bg)] opacity-70" : "text-[var(--csc-muted)]"
                      )}
                    >
                      {formatCount(domain.count)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="arena-topics-label" className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="arena-topics-label" className="text-sm font-semibold text-[var(--csc-ink)]">
                Topics{" "}
                <span className="ml-1 text-xs font-normal text-[var(--csc-muted)]">(optional)</span>
              </h3>
              <span className="text-[11px] text-[var(--csc-muted)]">
                {topics.length > 0 ? `${topics.length} selected` : "All topics"}
              </span>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--csc-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={topicQuery}
                onChange={(event) => setTopicQuery(event.target.value)}
                placeholder="Search topics by name or domain…"
                aria-label="Search topics"
                className="h-11 w-full rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-bg)] pl-10 pr-3 text-sm text-[var(--csc-ink)] placeholder:text-[var(--csc-muted)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {topics.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Selected topics">
                {topics.map((slug) => {
                  const topic = topicBySlug.get(slug);
                  return (
                    <li key={slug} className="min-w-0 max-w-full">
                      <button
                        type="button"
                        onClick={() => toggleTopic(slug)}
                        aria-label={`Remove ${topic?.title ?? slug}`}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-transparent bg-[var(--csc-ink)] px-3 py-1.5 text-[11px] font-medium text-[var(--csc-bg)] focus-ring"
                      >
                        <span className="truncate">{topic?.title ?? slug}</span>
                        <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="max-h-56 overflow-y-auto rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-bg)] p-2.5">
              {filteredTopics.length === 0 ? (
                <p className="px-2 py-3 text-xs text-[var(--csc-muted)]">
                  No topics match &ldquo;{topicQuery.trim()}&rdquo;.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {filteredTopics.map((topic) => {
                    const active = topics.includes(topic.slug);
                    return (
                      <li key={topic.slug} className="min-w-0 max-w-full">
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTopic(topic.slug)}
                          className={chipClass(active)}
                        >
                          {active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                          <span className="break-words">{topic.title}</span>
                          <span
                            className={cx(
                              "shrink-0 text-[10px]",
                              active
                                ? "text-[var(--csc-bg)] opacity-70"
                                : "text-[var(--csc-muted)]"
                            )}
                          >
                            {topic.count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <div className="flex flex-col gap-1.5 border-t border-[var(--csc-line)] pt-5 text-xs leading-relaxed text-[var(--csc-muted)] sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <p>
              {hasFilters ? (
                matchingCount > 0 ? (
                  <>
                    <strong className="font-semibold text-[var(--csc-ink)]">
                      {formatCount(matchingCount)}
                    </strong>{" "}
                    question{matchingCount === 1 ? "" : "s"} match your filters.
                  </>
                ) : (
                  <span className="text-amber-800 dark:text-amber-300">
                    No exact matches — the arena will relax filters gracefully.
                  </span>
                )
              ) : (
                <>
                  <strong className="font-semibold text-[var(--csc-ink)]">
                    {formatCount(meta.totalQuestions)}
                  </strong>{" "}
                  questions across {meta.topics.length} topics and {meta.domains.length} domains.
                </>
              )}
            </p>
            {(mode === "adaptive" || mode === "weak") && weakTopicTitles.length > 0 && (
              <p className="sm:text-right">
                Prioritising{" "}
                <span className="font-medium text-[var(--csc-ink)]">
                  {weakTopicTitles.join(", ")}
                  {weakAreas.hints.weakTopics.length > 3
                    ? ` +${weakAreas.hints.weakTopics.length - 3} more`
                    : ""}
                </span>
                .
              </p>
            )}
          </div>

          {startError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">Could not start the session</p>
                <p className="mt-0.5 break-words">{startError}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-[var(--csc-line)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={starting}
              aria-busy={starting}
              className={cx(PRIMARY_BUTTON, "w-full sm:w-auto")}
            >
              {starting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Preparing session…
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Start session
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
            <p className="text-xs leading-relaxed text-[var(--csc-muted)] sm:text-right">
              Free, no account needed. Answers stay hidden until you submit.
            </p>
          </div>
        </form>

        <aside className="min-w-0 space-y-8 lg:border-l lg:border-[var(--csc-line)] lg:pl-8">
          <WeakAreasPreview weakAreas={weakAreas} mounted={mounted} />
          <RecentSessions
            history={history}
            mounted={mounted}
            onClearHistory={onClearHistory}
          />
          <section
            aria-labelledby="arena-loop-heading"
            className="min-w-0 border-t border-[var(--csc-line)] pt-6"
          >
            <h2 id="arena-loop-heading" className="text-sm font-semibold text-[var(--csc-ink)]">
              Keep the loop going
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
              Missed concepts flow straight into spaced review.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/mastery" className={cx(SMALL_BUTTON, "px-3.5")}>
                Mastery dashboard
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/review" className={cx(SMALL_BUTTON, "px-3.5")}>
                Spaced review
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function WeakAreasPreview({
  weakAreas,
  mounted,
}: {
  weakAreas: WeakAreasResult;
  mounted: boolean;
}) {
  return (
    <section
      className="min-w-0 border-t border-[var(--csc-line)] pt-6 first:border-t-0 first:pt-0"
      aria-labelledby="arena-weak-heading"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="arena-weak-heading" className="text-sm font-semibold text-[var(--csc-ink)]">
            Weak areas preview
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--csc-muted)]">
            From local mastery, notes, and past arena misses.
          </p>
        </div>
        <Target className="mt-0.5 h-4 w-4 shrink-0 text-[var(--csc-muted)]" aria-hidden="true" />
      </div>
      {!mounted ? (
        <div className="mt-4 space-y-2" aria-busy="true">
          <div className="h-3 w-3/4 animate-pulse rounded-full bg-[var(--csc-surface-2)] motion-reduce:animate-none" />
          <div className="h-3 w-1/2 animate-pulse rounded-full bg-[var(--csc-surface-2)] motion-reduce:animate-none" />
          <span className="sr-only">Checking local learning signals…</span>
        </div>
      ) : !weakAreas.hasSignals ? (
        <p className="mt-3 text-xs leading-relaxed text-[var(--csc-muted)]">
          No weak spots yet. Visit, review, or finish a session and your weakest areas will surface
          here.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {weakAreas.topicInsights.length > 0 && (
            <ul className="divide-y divide-[var(--csc-line)]">
              {weakAreas.topicInsights.slice(0, 4).map((insight) => (
                <li key={insight.slug} className="min-w-0 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-baseline justify-between gap-2">
                    <Link
                      href={insight.path}
                      className="min-w-0 break-words text-xs font-semibold text-[var(--csc-ink)] underline-offset-4 hover:underline focus-ring"
                    >
                      {insight.title}
                    </Link>
                    <span className="shrink-0 text-[10px] font-medium text-[var(--csc-muted)]">
                      {insight.domainName}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--csc-muted)]">
                    {insight.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {weakAreas.domainInsights.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-[var(--csc-ink)]">Weakest domains</p>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--csc-muted)]">
                {weakAreas.domainInsights.map((domain) => (
                  <span key={domain.key} className="min-w-0 break-words">
                    <span className="text-[var(--csc-ink)]">{domain.name}</span>
                    {domain.missedCount > 0 && ` · ${domain.missedCount} missed`}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-[var(--csc-muted)]">
            {weakAreas.signals.completed} completed · {weakAreas.signals.reviews} reviews ·{" "}
            {weakAreas.signals.notes} notes · {weakAreas.signals.recentMistakes} recent misses
          </p>
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-[var(--csc-muted)]">
        Hints stay on your device.
      </p>
    </section>
  );
}

function RecentSessions({
  history,
  mounted,
  onClearHistory,
}: {
  history: ArenaHistoryEntry[];
  mounted: boolean;
  onClearHistory: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section
      className="min-w-0 border-t border-[var(--csc-line)] pt-6"
      aria-labelledby="arena-recent-heading"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="arena-recent-heading" className="text-sm font-semibold text-[var(--csc-ink)]">
            Recent arena sessions
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--csc-muted)]">
            Last {ARENA_HISTORY_LIMIT} sessions, stored locally.
          </p>
        </div>
        <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[var(--csc-muted)]" aria-hidden="true" />
      </div>

      {!mounted ? (
        <div className="mt-4 space-y-2" aria-busy="true">
          <div className="h-14 animate-pulse rounded-2xl bg-[var(--csc-surface-2)] motion-reduce:animate-none" />
          <div className="h-14 animate-pulse rounded-2xl bg-[var(--csc-surface-2)] motion-reduce:animate-none" />
          <span className="sr-only">Loading recent sessions…</span>
        </div>
      ) : history.length === 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-[var(--csc-muted)]">
          Finished sessions, scores, and weakest domains will appear here — never leaving this
          browser.
        </p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-[var(--csc-line)]">
            {history.slice(0, 4).map((entry) => (
              <li key={entry.id} className="min-w-0 py-4 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] text-[var(--csc-muted)]">
                    <span className="font-semibold text-[var(--csc-ink)]">
                      {MODE_LABELS[entry.mode]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatSessionDate(entry.completedAt)}</span>
                  </div>
                  <span className="display shrink-0 text-xl font-bold leading-none text-[var(--csc-ink)] tabular-nums">
                    {entry.percent}%
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--csc-ink)]">
                  {entry.correct}/{entry.count} correct{" "}
                  <span className="text-[var(--csc-muted)]">
                    · {DIFFICULTY_LABELS[entry.startDifficulty]} →{" "}
                    {DIFFICULTY_LABELS[entry.finalDifficulty]}
                  </span>
                </p>
                {entry.domains.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {entry.domains.slice(0, 3).map((domain) => {
                      const pct = percent(domain.correct, domain.total);
                      return (
                        <li key={domain.domain} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--csc-muted)]">
                            <span className="min-w-0 truncate">{domain.domainName}</span>
                            <span className="shrink-0 tabular-nums">
                              {domain.correct}/{domain.total}
                            </span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-[var(--csc-surface-2)]">
                            <div
                              className="h-full rounded-full bg-[var(--csc-ink)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {entry.missed.length > 0 && (
                  <p className="mt-2.5 break-words text-[10px] leading-relaxed text-[var(--csc-muted)]">
                    Queued for review:{" "}
                    {[...new Set(entry.missed.map((missed) => missed.topicTitle))]
                      .slice(0, 2)
                      .join(", ")}
                    {new Set(entry.missed.map((missed) => missed.topicTitle)).size > 2
                      ? ` +${new Set(entry.missed.map((missed) => missed.topicTitle)).size - 2} more`
                      : ""}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {confirming ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirming(false);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-500/40 px-3 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/10 focus-ring dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="text-[11px] font-semibold text-[var(--csc-muted)] underline underline-offset-4 hover:text-[var(--csc-ink)] focus-ring"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--csc-muted)] underline underline-offset-4 hover:text-[var(--csc-ink)] focus-ring"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear local history
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
