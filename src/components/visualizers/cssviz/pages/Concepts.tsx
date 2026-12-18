'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Filter, Search, Sparkles, Trophy, X } from 'lucide-react';
import clsx from 'clsx';
import { CSS_CURRICULUM, CSS_TRACKS } from '../data/curriculum';
import { CSS_LESSONS } from '../data/lessons';
import { cssProblems } from '../data/problems';
import { topics } from '../data/topics';
import { useConceptProgress } from '../hooks/useConceptProgress';
import { BASE } from '../constants';

const DIFFICULTIES = ['All', 'Foundation', 'Intermediate', 'Advanced'] as const;

const topicByPath = new Map(topics.map((topic) => [topic.path, topic]));

function formatDifficulty(difficulty: string | undefined): 'Foundation' | 'Intermediate' | 'Advanced' {
  if (difficulty === 'advanced') return 'Advanced';
  if (difficulty === 'intermediate') return 'Intermediate';
  return 'Foundation';
}

function difficultyBadgeClass(difficulty: string) {
  switch (difficulty) {
    case 'Foundation':
      return 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border-emerald-600/30';
    case 'Intermediate':
      return 'text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-600/30';
    case 'Advanced':
      return 'text-red-800 dark:text-red-300 bg-red-500/10 border-red-600/30';
    default:
      return 'text-muted-foreground bg-muted border-border';
  }
}

export default function Concepts() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [selectedTrack, setSelectedTrack] = useState<string>('All');
  const { mounted, isComplete, completedCount } = useConceptProgress();

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const enriched = useMemo(
    () =>
      CSS_CURRICULUM.map((item) => {
        const topic = topicByPath.get(item.path);
        const lesson = CSS_LESSONS[item.path];
        return {
          ...item,
          summary: topic?.summary ?? '',
          tags: topic?.tags ?? [],
          difficulty: formatDifficulty(topic?.difficulty),
          minutes: lesson?.minutes ?? 5,
        };
      }),
    [],
  );

  const filteredTracks = useMemo(() => {
    return CSS_TRACKS.map((track) => {
      if (selectedTrack !== 'All' && track.id !== selectedTrack) {
        return { ...track, items: [] as typeof enriched };
      }
      const items = enriched.filter((item) => {
        if (item.trackId !== track.id) return false;
        const matchesDifficulty = selectedDifficulty === 'All' || item.difficulty === selectedDifficulty;
        const haystack = [item.label, item.summary, track.name, track.title, ...item.tags, item.path]
          .join(' ')
          .toLowerCase();
        const matchesQuery = !normalizedSearch || haystack.includes(normalizedSearch);
        return matchesDifficulty && matchesQuery;
      });
      return { ...track, items };
    }).filter((track) => track.items.length > 0);
  }, [enriched, normalizedSearch, selectedDifficulty, selectedTrack]);

  const filteredCount = filteredTracks.reduce((sum, track) => sum + track.items.length, 0);
  const hasFilters = Boolean(normalizedSearch) || selectedDifficulty !== 'All' || selectedTrack !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDifficulty('All');
    setSelectedTrack('All');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-4">
      <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[64ch]">
          <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Concept library
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            CSS Concepts
          </h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            {CSS_CURRICULUM.length} individual lessons across {CSS_TRACKS.length} tracks. Every lesson has a plain-English big idea, a live sandbox, and quick checks.
            {mounted && completedCount > 0 ? ` You have completed ${completedCount} of ${CSS_CURRICULUM.length}.` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`${BASE}/lab`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            CSS Tinker Lab
          </Link>
          <Link
            href={`${BASE}/problems`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Trophy className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
            {cssProblems.length} CSS Challenges
          </Link>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="css-concept-search" className="sr-only">
              Search concepts
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="css-concept-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search concepts (flexbox, subgrid, oklch...)"
              className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <label htmlFor="css-track-filter" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Filter className="h-3.5 w-3.5" aria-hidden="true" /> Track
              </label>
              <select
                id="css-track-filter"
                value={selectedTrack}
                onChange={(event) => setSelectedTrack(event.target.value)}
                className="w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary sm:w-auto"
              >
                <option value="All">All tracks ({CSS_TRACKS.length})</option>
                {CSS_TRACKS.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-card p-1" role="group" aria-label="Filter by difficulty">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  aria-pressed={selectedDifficulty === diff}
                  className={clsx(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    selectedDifficulty === diff
                      ? 'bg-primary font-bold text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-mono text-muted-foreground" role="status" aria-live="polite">
            Showing {filteredCount} of {CSS_CURRICULUM.length} concepts
            {hasFilters ? ' matching your filters' : ''}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg px-2 py-1 text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {filteredTracks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <h2 className="text-xl font-bold text-foreground">No CSS concepts match those filters</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Try a term like “flexbox”, “subgrid”, or “oklch”, or reset the difficulty and track filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Clear search and filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredTracks.map((track) => (
            <section key={track.id} aria-labelledby={`track-${track.id}`} data-track={track.id} className="space-y-4">
              <div className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold" style={{ backgroundColor: 'var(--track-accent)', color: 'var(--track-on)' }} aria-hidden="true">
                    {track.number}
                  </span>
                  <div>
                    <h2 id={`track-${track.id}`} className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                      {track.name}
                    </h2>
                    <p className="mt-0.5 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">{track.description}</p>
                  </div>
                </div>
                <span className="shrink-0 pl-[52px] font-mono text-[11px] text-muted-foreground sm:pl-0">
                  {track.items.length} {track.items.length === 1 ? 'concept' : 'concepts'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {track.items.map((item) => (
                  <Link
                    key={item.path}
                    href={`${BASE}/topics${item.path}`}
                    className="group flex flex-col rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <span className={clsx('rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider', difficultyBadgeClass(item.difficulty))}>
                        {item.difficulty}
                      </span>
                      <span className="flex items-center gap-1.5">
                        {mounted && isComplete(item.path) && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Done
                          </span>
                        )}
                        <span className="font-mono text-[10px] font-semibold text-muted-foreground">{item.minutes} min</span>
                      </span>
                    </div>
                    <h3 className="text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {item.label}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {item.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
