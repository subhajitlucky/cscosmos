'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  GraduationCap,
  Layers,
  Network,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { Link } from '@/components/visualizers/shared/RouterShim';
import {
  CONCEPT_CATEGORIES,
  CONCEPT_CHAPTERS,
  concepts,
  type ConceptCategory,
  type ConceptDifficulty,
} from '@/components/visualizers/cloudcosmos/data/concepts';
import { useCloudProgress } from '@/components/visualizers/cloudcosmos/lib/progress';
import { cn } from '@/lib/utils';

const categoryIcons: Record<string, React.ElementType> = {
  'Cloud Fundamentals': Cloud,
  'Compute & Scaling': Cpu,
  'Networking & Traffic': Network,
  'Storage & Databases': Database,
  'Reliability & Availability': ShieldCheck,
  'Performance & Cost': TrendingUp,
  'Failure & Recovery': Zap,
};

const DIFFICULTIES: Array<'All' | ConceptDifficulty> = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export function ConceptMapPage() {
  const [activeCategory, setActiveCategory] = useState<'All Concepts' | ConceptCategory>(
    'All Concepts',
  );
  const [difficulty, setDifficulty] = useState<'All' | ConceptDifficulty>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const { progress } = useCloudProgress();

  const filteredConcepts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return concepts.filter((concept) => {
      const matchesCategory =
        activeCategory === 'All Concepts' || concept.category === activeCategory;
      const matchesDifficulty =
        difficulty === 'All' || concept.difficulty === difficulty;
      const matchesSearch =
        !query ||
        concept.title.toLowerCase().includes(query) ||
        concept.shortDefinition.toLowerCase().includes(query) ||
        concept.tags.some((tag) => tag.toLowerCase().includes(query)) ||
        concept.awsService.toLowerCase().includes(query);
      return matchesCategory && matchesDifficulty && matchesSearch;
    });
  }, [activeCategory, difficulty, searchQuery]);

  const reviewedCount = concepts.filter((concept) =>
    progress.reviewed.includes(concept.id),
  ).length;
  const progressPct = Math.round((reviewedCount / concepts.length) * 100);
  const hasFilters =
    activeCategory !== 'All Concepts' || difficulty !== 'All' || searchQuery !== '';

  return (
    <div className="container mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-col gap-8 py-6 md:flex-row md:py-10">
        {/* Sidebar */}
        <aside className="w-full shrink-0 md:w-64">
          <div className="cc-sticky space-y-6">
            <div className="glass rounded-2xl border p-4">
              <h2 className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Categories
              </h2>
              <nav className="flex flex-col gap-1" aria-label="Concept categories">
                <button
                  type="button"
                  aria-pressed={activeCategory === 'All Concepts'}
                  onClick={() => setActiveCategory('All Concepts')}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition-all',
                    activeCategory === 'All Concepts'
                      ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Layers
                      className={cn(
                        'h-4 w-4',
                        activeCategory === 'All Concepts'
                          ? 'text-primary-foreground'
                          : 'text-primary',
                      )}
                      aria-hidden="true"
                    />
                    All Concepts
                  </span>
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold',
                      activeCategory === 'All Concepts'
                        ? 'bg-black/15 text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {concepts.length}
                  </span>
                </button>

                {CONCEPT_CATEGORIES.map((category) => {
                  const Icon = categoryIcons[category] ?? Box;
                  const count = concepts.filter(
                    (concept) => concept.category === category,
                  ).length;
                  const active = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveCategory(category)}
                      className={cn(
                        'flex items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-all',
                        active
                          ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            active ? 'text-primary-foreground' : 'text-primary',
                          )}
                          aria-hidden="true"
                        />
                        {category}
                      </span>
                      <span
                        className={cn(
                          'ml-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold',
                          active
                            ? 'bg-black/15 text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="glass rounded-2xl border p-4">
              <h2 className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <Activity className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Learning progress
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                You have reviewed{' '}
                <strong className="text-foreground">{reviewedCount}</strong> of{' '}
                {concepts.length} primitives.
              </p>
              <div
                role="progressbar"
                aria-label="Concepts reviewed"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPct}
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <Link
                to="/learn"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Open guided path
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1 space-y-6">
          <header className="space-y-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                  Architecture library · {concepts.length} primitives ·{' '}
                  {CONCEPT_CHAPTERS.length} chapters
                </div>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Cloud Architecture Library
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {hasFilters
                    ? `Showing ${filteredConcepts.length} matching concept${filteredConcepts.length === 1 ? '' : 's'}.`
                    : 'Every cloud primitive with a mental model, failure modes, AWS snippet, interactive model, and quick check.'}
                </p>
              </div>
              <Link
                to="/learn"
                className="hidden items-center gap-1.5 text-sm font-bold text-primary hover:underline sm:inline-flex"
              >
                Guided path <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search concepts, services, tags..."
                  aria-label="Search concepts"
                  className="glass w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filter by difficulty"
              >
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={difficulty === level}
                    onClick={() => setDifficulty(level)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors',
                      difficulty === level
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'glass border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </header>

          {filteredConcepts.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredConcepts.map((concept) => {
                const Icon = categoryIcons[concept.category] ?? Box;
                const isReviewed = progress.reviewed.includes(concept.id);
                return (
                  <Link
                    key={concept.id}
                    to={`/concepts/${concept.id}`}
                    className="glass cc-card-lift group relative flex h-full flex-col overflow-hidden rounded-2xl border p-5"
                  >
                    <div className="mb-4 flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 bg-primary/5 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="rounded-full border border-border bg-muted/30 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                          {concept.category.split(' ')[0]}
                        </span>
                        <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {concept.difficulty}
                        </span>
                      </div>
                    </div>

                    <h2 className="text-base font-bold leading-tight tracking-tight text-foreground transition-colors group-hover:text-primary">
                      {concept.title}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {concept.shortDefinition}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {concept.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-muted/60 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                      <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                        {concept.minutes} min read
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[11px] font-bold',
                          isReviewed
                            ? 'cc-status-ok'
                            : 'text-primary',
                        )}
                      >
                        {isReviewed ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Reviewed
                          </>
                        ) : (
                          <>
                            Learn mental model{' '}
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="glass flex flex-col items-center rounded-3xl border px-6 py-16 text-center">
              <Box className="mb-4 h-10 w-10 text-muted-foreground" aria-hidden="true" />
              <h2 className="text-lg font-bold text-foreground">
                No concepts match those filters
              </h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Try a broader search term, another category, or clear the
                difficulty filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All Concepts');
                  setDifficulty('All');
                  setSearchQuery('');
                }}
                className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ConceptMapPage;
