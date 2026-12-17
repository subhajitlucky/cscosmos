"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Flame,
  Layers3,
  ListChecks,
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
  CARD,
  DIFFICULTY_LABELS,
  MODE_LABELS,
  PRIMARY_BUTTON,
  SMALL_BUTTON,
  cx,
  formatCount,
  modeBadgeClass,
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
    description: "Difficulty steps up or down with you, and weak areas get priority.",
    icon: Sparkles,
  },
  {
    value: "mixed",
    title: "Mixed",
    description: "Balanced random questions across your chosen domains and topics.",
    icon: Shuffle,
  },
  {
    value: "weak",
    title: "Weak areas",
    description: "Concentrates on your lowest-mastery topics and recent arena misses.",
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
    "inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    active
      ? "border-foreground bg-foreground text-background"
      : "border-border bg-card text-foreground hover:bg-secondary/50"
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
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-8 md:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/5 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl"
        />
        <div className="relative space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-foreground">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Free practice mode
            </span>
            <span>No paywall</span>
            <span aria-hidden="true">·</span>
            <span>Local-first progress</span>
          </div>
          <div className="max-w-3xl space-y-3">
            <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl md:text-5xl">
              Adaptive Problem Arena
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Mixed-topic practice drawn from {formatCount(meta.totalQuestions)} questions across{" "}
              {meta.totalTopics} CSCosmos topics. The arena adapts difficulty after every answer,
              leans into your weak areas, and validates each response on the server — then queues
              missed concepts for spaced review.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/30 px-3 py-1.5">
              <ListChecks className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {formatCount(meta.totalQuestions)} questions
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/30 px-3 py-1.5">
              <Layers3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {meta.totalEngines} engines · {meta.totalTopics} topics
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/30 px-3 py-1.5">
              <Target className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {meta.domains.length} domains
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/30 px-3 py-1.5">
              <Flame className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Server-validated answers
            </li>
          </ul>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <form
          onSubmit={handleSubmit}
          aria-busy={starting}
          className={cx(CARD, "min-w-0 space-y-7 p-5 sm:p-6")}
        >
          <fieldset className="min-w-0 space-y-3">
            <legend className="text-sm font-bold text-foreground">Focus mode</legend>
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
                        "flex h-full flex-col gap-1.5 rounded-xl border p-3.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                        checked
                          ? "border-foreground bg-secondary/60"
                          : "border-border bg-card hover:bg-secondary/30"
                      )}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {option.title}
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset className="min-w-0 space-y-2.5">
              <legend className="text-sm font-bold text-foreground">Session length</legend>
              <div className="grid grid-cols-3 gap-2">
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
                          "flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                          checked
                            ? "border-foreground bg-secondary/60"
                            : "border-border hover:bg-secondary/30"
                        )}
                      >
                        <span className="text-base font-bold text-foreground">{option.value}</span>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          {option.hint}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="min-w-0 space-y-2.5">
              <legend className="text-sm font-bold text-foreground">Starting difficulty</legend>
              <div className="grid grid-cols-3 gap-2">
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
                          "flex items-center justify-center rounded-xl border px-2 py-3 text-xs font-semibold transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                          checked
                            ? "border-foreground bg-secondary/60 text-foreground"
                            : "border-border text-muted-foreground hover:bg-secondary/30"
                        )}
                      >
                        {DIFFICULTY_LABELS[difficulty]}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Two correct answers in a row bump difficulty up; one miss eases it down.
              </p>
            </fieldset>
          </div>

          <section aria-labelledby="arena-domains-label" className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="arena-domains-label" className="text-sm font-bold text-foreground">
                Domains{" "}
                <span className="ml-1 text-xs font-normal text-muted-foreground">(optional)</span>
              </h3>
              {(hasFilters || topicQuery) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
                        active ? "opacity-80" : "text-muted-foreground"
                      )}
                    >
                      {formatCount(domain.count)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Leave empty to mix every domain, or select domains to narrow the question pool.
            </p>
          </section>

          <section aria-labelledby="arena-topics-label" className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="arena-topics-label" className="text-sm font-bold text-foreground">
                Topics{" "}
                <span className="ml-1 text-xs font-normal text-muted-foreground">(optional)</span>
              </h3>
              <span className="text-[11px] text-muted-foreground">
                {topics.length > 0 ? `${topics.length} selected` : "All topics"}
              </span>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={topicQuery}
                onChange={(event) => setTopicQuery(event.target.value)}
                placeholder="Search topics by name or domain…"
                aria-label="Search topics"
                className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-foreground bg-foreground px-2.5 py-1 text-[11px] font-medium text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        <span className="truncate">{topic?.title ?? slug}</span>
                        <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-secondary/10 p-2">
              {filteredTopics.length === 0 ? (
                <p className="px-2 py-3 text-xs text-muted-foreground">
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
                              active ? "opacity-80" : "text-muted-foreground"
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
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Search and select one or more topics, or leave empty for everything in your selected
              domains.
            </p>
          </section>

          <div className="rounded-xl border border-border bg-secondary/20 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            {hasFilters ? (
              matchingCount > 0 ? (
                <>
                  <strong className="font-semibold text-foreground">
                    {formatCount(matchingCount)}
                  </strong>{" "}
                  question{matchingCount === 1 ? "" : "s"} match your filters.
                </>
              ) : (
                <span className="text-amber-700 dark:text-amber-300">
                  No exact matches for this combination — the arena will relax filters gracefully
                  instead of leaving you stuck.
                </span>
              )
            ) : (
              <>
                <strong className="font-semibold text-foreground">
                  {formatCount(meta.totalQuestions)}
                </strong>{" "}
                questions available across {meta.topics.length} topics and {meta.domains.length}{" "}
                domains.
              </>
            )}
            {(mode === "adaptive" || mode === "weak") && weakTopicTitles.length > 0 && (
              <>
                {" "}
                Weak-area focus will prioritise{" "}
                <span className="font-medium text-foreground">
                  {weakTopicTitles.join(", ")}
                  {weakAreas.hints.weakTopics.length > 3
                    ? ` and ${weakAreas.hints.weakTopics.length - 3} more`
                    : ""}
                </span>
                .
              </>
            )}
          </div>

          {startError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">Could not start the session</p>
                <p className="mt-0.5 break-words">{startError}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={starting}
              aria-busy={starting}
              className={PRIMARY_BUTTON}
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
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Free forever. No account required. Answers stay hidden until you submit.
            </p>
          </div>
        </form>

        <aside className="min-w-0 space-y-6">
          <WeakAreasPreview weakAreas={weakAreas} mounted={mounted} />
          <RecentSessions
            history={history}
            mounted={mounted}
            onClearHistory={onClearHistory}
          />
          <section className={cx(CARD, "min-w-0 space-y-3 p-5")}>
            <h2 className="text-sm font-bold text-foreground">Keep the loop going</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Missed arena concepts are queued for spaced review automatically. Pair the arena with
              your mastery dashboard and review queue.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/mastery" className={cx(SMALL_BUTTON, "px-3")}>
                Mastery dashboard
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/review" className={cx(SMALL_BUTTON, "px-3")}>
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
    <section className={cx(CARD, "min-w-0 space-y-4 p-5")} aria-labelledby="arena-weak-heading">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="arena-weak-heading" className="text-sm font-bold text-foreground">
            Weak areas preview
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Computed in your browser from local mastery, notes, and past arena misses.
          </p>
        </div>
        <Target className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>
      {!mounted ? (
        <div className="space-y-2" aria-busy="true">
          <div className="h-3 w-3/4 rounded bg-secondary" />
          <div className="h-3 w-1/2 rounded bg-secondary" />
          <span className="sr-only">Checking local learning signals…</span>
        </div>
      ) : !weakAreas.hasSignals ? (
        <div className="rounded-xl border border-dashed border-border bg-secondary/20 p-3.5 text-xs leading-relaxed text-muted-foreground">
          No weak spots detected yet. Visit a few topics, complete reviews, or finish an arena
          session and your weakest areas will surface here automatically.
        </div>
      ) : (
        <>
          {weakAreas.topicInsights.length > 0 && (
            <ul className="space-y-2">
              {weakAreas.topicInsights.slice(0, 4).map((insight) => (
                <li
                  key={insight.slug}
                  className="rounded-xl border border-border bg-secondary/20 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={insight.path}
                      className="min-w-0 break-words text-xs font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {insight.title}
                    </Link>
                    <span className="max-w-[45%] shrink-0 truncate rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                      {insight.domainName}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {insight.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {weakAreas.domainInsights.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Weakest domains
              </p>
              <div className="flex flex-wrap gap-1.5">
                {weakAreas.domainInsights.map((domain) => (
                  <span
                    key={domain.key}
                    className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-foreground"
                  >
                    <span className="truncate">{domain.name}</span>
                    {domain.missedCount > 0 && (
                      <span className="shrink-0 text-muted-foreground">
                        · {domain.missedCount} missed
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Signals: {weakAreas.signals.completed} completed · {weakAreas.signals.reviews} reviews ·{" "}
            {weakAreas.signals.notes} notes · {weakAreas.signals.recentMistakes} recent misses
          </p>
        </>
      )}
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Nothing leaves your device except capped topic and domain hints used to steer selection.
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
    <section className={cx(CARD, "min-w-0 space-y-4 p-5")} aria-labelledby="arena-recent-heading">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="arena-recent-heading" className="text-sm font-bold text-foreground">
            Recent arena sessions
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Last {ARENA_HISTORY_LIMIT} sessions are saved locally in this browser.
          </p>
        </div>
        <RotateCcw className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>

      {!mounted ? (
        <div className="space-y-2" aria-busy="true">
          <div className="h-14 rounded-xl bg-secondary/50" />
          <div className="h-14 rounded-xl bg-secondary/30" />
          <span className="sr-only">Loading recent sessions…</span>
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-secondary/20 p-3.5 text-xs leading-relaxed text-muted-foreground">
          Your finished sessions, scores, and weakest domains will appear here. History never
          leaves this browser.
        </div>
      ) : (
        <>
          <ul className="space-y-2.5">
            {history.slice(0, 4).map((entry) => (
              <li key={entry.id} className="rounded-xl border border-border bg-secondary/20 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span
                      className={cx(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                        modeBadgeClass(entry.mode)
                      )}
                    >
                      {MODE_LABELS[entry.mode]}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {formatSessionDate(entry.completedAt)}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-foreground">
                    {entry.percent}%
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-foreground">
                  {entry.correct}/{entry.count} correct ·{" "}
                  <span className="text-muted-foreground">
                    {DIFFICULTY_LABELS[entry.startDifficulty]} →{" "}
                    {DIFFICULTY_LABELS[entry.finalDifficulty]}
                  </span>
                </p>
                {entry.domains.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {entry.domains.slice(0, 3).map((domain) => {
                      const pct = percent(domain.correct, domain.total);
                      return (
                        <li key={domain.domain} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                            <span className="min-w-0 truncate">{domain.domainName}</span>
                            <span className="shrink-0">
                              {domain.correct}/{domain.total}
                            </span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-foreground/70"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {entry.missed.length > 0 && (
                  <p className="mt-2 break-words text-[10px] leading-relaxed text-muted-foreground">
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
          <div className="flex flex-wrap items-center gap-2">
            {confirming ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirming(false);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="text-[11px] font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
