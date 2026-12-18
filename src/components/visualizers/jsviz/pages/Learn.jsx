'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Search, Sparkles, X } from 'lucide-react';
import clsx from 'clsx';
import { topics } from '../data/topics';
import { getJsvizBase, JSVIZ_TOPIC_SLUG } from '../constants';
import { useJsvizConceptProgress } from '../hooks/useJsvizConceptProgress';
import { setTopicCompleted } from '@/lib/local-learning';

const levelBadgeClass = (level = '') => {
  const value = level.toLowerCase();
  if (value.includes('beginner') || value.includes('level 1')) {
    return 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border-emerald-600/30';
  }
  if (value.includes('intermediate') || value.includes('level 2')) {
    return 'text-sky-800 dark:text-sky-300 bg-sky-500/10 border-sky-600/30';
  }
  if (value.includes('advanced') || value.includes('level 3')) {
    return 'text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-600/30';
  }
  if (value.includes('expert') || value.includes('level 4')) {
    return 'text-purple-800 dark:text-purple-300 bg-purple-500/10 border-purple-600/30';
  }
  return 'text-muted-foreground bg-muted border-border';
};

const levelLabel = (level = '') => {
  const value = level.toLowerCase();
  if (value.includes('beginner') || value.includes('level 1')) return 'Beginner';
  if (value.includes('intermediate') || value.includes('level 2')) return 'Intermediate';
  if (value.includes('advanced') || value.includes('level 3')) return 'Advanced';
  if (value.includes('expert') || value.includes('level 4')) return 'Expert';
  return level || 'Core';
};

export default function Learn() {
  const pathname = usePathname() || '';
  const base = getJsvizBase(pathname);
  const { mounted, isComplete, completedCount } = useJsvizConceptProgress();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModule, setActiveModule] = useState('all');

  const allItems = useMemo(() => topics.flatMap((module) => module.items), []);
  useEffect(() => {
    if (mounted && completedCount >= allItems.length) {
      setTopicCompleted(JSVIZ_TOPIC_SLUG, true);
    }
  }, [allItems.length, completedCount, mounted]);
  const completionPercent = Math.round((completedCount / allItems.length) * 100);
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    return topics
      .filter((module) => activeModule === 'all' || module.title === activeModule)
      .map((module) => ({
        ...module,
        items: module.items.filter((item) => {
          if (!normalizedSearch) return true;
          return [item.title, item.description, item.id, levelLabel(item.level), module.title]
            .join(' ')
            .toLowerCase()
            .includes(normalizedSearch);
        }),
      }))
      .filter((module) => module.items.length > 0);
  }, [activeModule, normalizedSearch]);

  const filteredCount = filteredModules.reduce((sum, module) => sum + module.items.length, 0);
  const hasFilters = activeModule !== 'all' || Boolean(normalizedSearch);

  const clearFilters = () => {
    setSearchQuery('');
    setActiveModule('all');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[64ch]">
          <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            JavaScript curriculum · ECMA-262
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            JavaScript curriculum
          </h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            {allItems.length} structured concepts across {topics.length} modules, from variables and scope to the event loop, V8 memory, and security.
          </p>
        </div>

        <div className="w-full shrink-0 space-y-2 rounded-2xl border border-border bg-card p-4 lg:w-72">
          <div className="flex items-center justify-between gap-2 text-xs font-mono">
            <span className="font-bold uppercase tracking-wider text-muted-foreground">Progress</span>
            <span className="font-bold text-foreground">{completedCount} / {allItems.length} ({completionPercent}%)</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${completionPercent}%` }} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <label htmlFor="jsviz-concept-search" className="sr-only">Search concepts</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id="jsviz-concept-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search concepts (closures, promises, hoisting...)"
            className="w-full rounded-xl border border-border bg-card py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear concept search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="jsviz-module-filter" className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Module
          </label>
          <select
            id="jsviz-module-filter"
            value={activeModule}
            onChange={(event) => setActiveModule(event.target.value)}
            className="w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary sm:w-80"
          >
            <option value="all">All modules ({topics.length})</option>
            {topics.map((module, index) => (
              <option key={module.title} value={module.title}>
                {String(index + 1).padStart(2, '0')}: {module.title.replace(/^Module \d+:\s*/, '')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-mono text-muted-foreground" role="status" aria-live="polite">
          Showing {filteredCount} of {allItems.length} concepts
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

      {filteredModules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <h2 className="text-xl font-bold text-foreground">No concepts match those filters</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Try a term like “closures”, “promises”, or “hoisting”, or choose a different module.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Clear search and module
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredModules.map((module) => (
            <section key={module.title} aria-labelledby={`jsviz-${module.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="space-y-4">
              <div className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 id={`jsviz-${module.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {module.title}
                  </h2>
                  <p className="mt-0.5 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">{module.description}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {module.items.length} {module.items.length === 1 ? 'concept' : 'concepts'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {module.items.map((topic) => {
                  const isCompleted = mounted && isComplete(topic.id);
                  return (
                    <Link
                      key={topic.id}
                      href={`${base}/topic/${topic.id}`}
                      className="group flex flex-col rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-muted-foreground">
                          #{String(topic.number).padStart(2, '0')}
                        </span>
                        <span className="flex items-center gap-1.5">
                          {isCompleted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Done
                            </span>
                          )}
                          <span className={clsx('rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider', levelBadgeClass(topic.level))}>
                            {levelLabel(topic.level)}
                          </span>
                        </span>
                      </div>
                      <h3 className="text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                        {topic.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{topic.description}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">
                        Open lesson <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
