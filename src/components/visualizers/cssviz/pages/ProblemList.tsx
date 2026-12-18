'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Search, Trophy, X } from 'lucide-react';
import clsx from 'clsx';
import { cssProblems, type CssProblem } from '../data/problems';
import { BASE } from '../constants';

function difficultyBadgeClass(diff: CssProblem['difficulty']) {
  switch (diff) {
    case 'Easy':
      return 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border-emerald-600/30';
    case 'Medium':
      return 'text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-600/30';
    case 'Hard':
      return 'text-red-800 dark:text-red-300 bg-red-500/10 border-red-600/30';
    default:
      return 'text-muted-foreground bg-muted border-border';
  }
}

export default function ProblemList() {
  const [filterDifficulty, setFilterDifficulty] = useState<string>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [solvedIds, setSolvedIds] = useState<number[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('cscosmos_solved_css_problems');
      if (stored) {
        const parsed = JSON.parse(stored) as unknown;
        if (Array.isArray(parsed)) {
          setSolvedIds(parsed.filter((id): id is number => typeof id === 'number'));
        }
      }
    } catch {
      // Ignore unavailable or malformed local progress.
    }
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    cssProblems.forEach((problem) => set.add(problem.category));
    return ['All', ...Array.from(set)];
  }, []);

  const difficultyCounts = useMemo(() => {
    const counts: Record<string, number> = { All: cssProblems.length, Easy: 0, Medium: 0, Hard: 0 };
    cssProblems.forEach((problem) => {
      counts[problem.difficulty] += 1;
    });
    return counts;
  }, []);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredProblems = useMemo(() => {
    return cssProblems.filter((problem) => {
      const matchDiff = filterDifficulty === 'All' || problem.difficulty === filterDifficulty;
      const matchCat = filterCategory === 'All' || problem.category === filterCategory;
      const matchQuery =
        !normalizedSearch ||
        problem.title.toLowerCase().includes(normalizedSearch) ||
        problem.description.toLowerCase().includes(normalizedSearch) ||
        problem.category.toLowerCase().includes(normalizedSearch) ||
        String(problem.id) === normalizedSearch;
      return matchDiff && matchCat && matchQuery;
    });
  }, [filterCategory, filterDifficulty, normalizedSearch]);

  const solvedCount = solvedIds.filter((id) => cssProblems.some((problem) => problem.id === id)).length;
  const progressPercent = Math.round((solvedCount / cssProblems.length) * 100);
  const hasFilters = filterDifficulty !== 'All' || filterCategory !== 'All' || Boolean(normalizedSearch);

  const clearFilters = () => {
    setFilterDifficulty('All');
    setFilterCategory('All');
    setSearchQuery('');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-4">
      <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[64ch]">
          <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-primary">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Practice arena · {cssProblems.length} CSS problems
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            CSS Code Challenges
          </h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Practise selectors, layout, colour, responsive design, and modern CSS with a live editor, preview, hints, and instant checks.
          </p>
        </div>

        <div className="w-full shrink-0 space-y-2 rounded-2xl border border-border bg-card p-4 lg:w-72">
          <div className="flex items-center justify-between gap-2 text-xs font-mono">
            <span className="font-bold uppercase tracking-wider text-muted-foreground">Progress</span>
            <span className="font-bold text-foreground">
              {solvedCount} / {cssProblems.length} Solved ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <label htmlFor="css-problem-search" className="sr-only">
              Search challenges
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="css-problem-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search challenges by name, number, or keyword..."
              className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear challenge search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <label htmlFor="css-problem-category" className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Topic
              </label>
              <select
                id="css-problem-category"
                value={filterCategory}
                onChange={(event) => setFilterCategory(event.target.value)}
                className="w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary sm:w-auto"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All topics' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-1" role="group" aria-label="Filter by difficulty">
              {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setFilterDifficulty(diff)}
                  aria-pressed={filterDifficulty === diff}
                  className={clsx(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    filterDifficulty === diff
                      ? 'bg-primary font-bold text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {diff} ({difficultyCounts[diff]})
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-mono text-muted-foreground" role="status" aria-live="polite">
            Showing {filteredProblems.length} of {cssProblems.length} challenges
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

      {filteredProblems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <h2 className="text-xl font-bold text-foreground">No challenges match those filters</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Try another difficulty, topic, or search term.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredProblems.map((problem) => {
            const isSolved = solvedIds.includes(problem.id);
            return (
              <li key={problem.id}>
                <Link
                  href={`${BASE}/problems/${problem.id}`}
                  className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span
                      className={clsx(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold',
                        isSolved
                          ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                          : 'border-border bg-muted text-muted-foreground group-hover:border-primary/40 group-hover:text-primary',
                      )}
                    >
                      {isSolved ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : `#${String(problem.id).padStart(2, '0')}`}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-foreground transition-colors group-hover:text-primary">
                          {problem.title}
                        </h2>
                        {isSolved && (
                          <span className="rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            Solved
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {problem.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5 pl-[54px] sm:pl-0">
                    <span className="hidden rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground md:inline">
                      {problem.category}
                    </span>
                    <span className={clsx('rounded-full border px-2.5 py-0.5 text-xs font-semibold', difficultyBadgeClass(problem.difficulty))}>
                      {problem.difficulty}
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
