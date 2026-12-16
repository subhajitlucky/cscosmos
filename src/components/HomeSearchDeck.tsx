'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Command, Search } from 'lucide-react';
import { topics, type Topic } from '@/data/topics';
import type { DomainKey } from '@/data/domains';
import { TopicCard } from '@/components/TopicCard';
import { openGlobalSearch } from '@/components/GlobalSearch';

const DOMAIN_FILTER_OPTIONS: { label: string; key: 'all' | DomainKey }[] = [
  { label: 'All Disciplines', key: 'all' },
  { label: 'Full Stack', key: 'fullstack' },
  { label: 'Algorithms', key: 'dsa' },
  { label: 'Web3', key: 'web3' },
  { label: 'Cybersecurity', key: 'security' },
  { label: 'AI & Machine Learning', key: 'ai' },
  { label: 'Core CS & Systems', key: 'corecs' },
  { label: 'DevOps & Cloud', key: 'devops' },
  { label: 'Advanced Engineering', key: 'advanced' },
];

interface HomeSearchDeckProps {
  totalTopics: number;
  children: ReactNode;
}

export function HomeSearchDeck({ totalTopics, children }: HomeSearchDeckProps) {
  const router = useRouter();
  const [selectedDomain, setSelectedDomain] = useState<'all' | DomainKey>('all');

  // Single-character shortcuts are only active when focus is on the page body
  // (WCAG 2.1.4): they never fire while a control or input has focus.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const active = document.activeElement;
      const isTyping =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable);

      if (isTyping) return;

      const isBodyFocused = !active || active === document.body;
      if (!isBodyFocused) return;

      if (e.key === '/') {
        e.preventDefault();
        openGlobalSearch();
      } else if (e.key === 't' || e.key === 'T') {
        router.push('/topics');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  const filteredTopics = useMemo(() => {
    return topics.filter((topic: Topic) => {
      return (
        selectedDomain === 'all' ||
        topic.domain === selectedDomain ||
        topic.crossListedDomains?.includes(selectedDomain)
      );
    });
  }, [selectedDomain]);

  const isFiltering = selectedDomain !== 'all';
  const activeDomainLabel =
    DOMAIN_FILTER_OPTIONS.find((option) => option.key === selectedDomain)?.label ??
    selectedDomain;

  return (
    <>
      <section className="page-container">
        <div className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <Command className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Quick Search &amp; Filter Matrix
              </h2>
              <p className="text-xs font-mono text-muted-foreground">
                Press <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] text-foreground font-semibold">/</kbd> or click search to open global search across topics, lessons, problems &amp; interview questions. Filter by discipline below.
              </p>
            </div>

            <div className="text-xs font-mono text-muted-foreground">
              Showing <strong className="text-foreground">{filteredTopics.length}</strong> of {totalTopics} modules
            </div>
          </div>

          <button
            type="button"
            onClick={openGlobalSearch}
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
            className="group relative flex h-[3.25rem] w-full items-center gap-3 rounded-xl border border-border/80 bg-secondary/20 px-4 pr-20 text-left text-sm font-sans text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/40 focus-ring focus:border-foreground/40 focus:bg-background"
          >
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">
              Search topics, lessons, problems, interview questions (e.g. &apos;CPU&apos;, &apos;EVM&apos;, &apos;Docker&apos;)…
            </span>
            <span className="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5 pointer-events-none">
              <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-border bg-secondary/80 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                /
              </kbd>
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40" role="group" aria-label="Filter by discipline">
            {DOMAIN_FILTER_OPTIONS.map((opt) => {
              const count =
                opt.key === 'all'
                  ? totalTopics
                  : topics.filter(
                      (t) =>
                        t.domain === opt.key ||
                        (t.crossListedDomains as readonly string[] | undefined)?.includes(opt.key)
                    ).length;

              const isSelected = selectedDomain === opt.key;

              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDomain(opt.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors focus-ring ${
                    isSelected
                      ? 'border-foreground bg-foreground text-background font-semibold shadow-sm'
                      : 'border-border/80 bg-secondary/20 text-muted-foreground hover:text-foreground hover:border-foreground/30'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`text-[10px] ${isSelected ? 'text-background' : 'text-muted-foreground'}`}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {isFiltering ? (
        <section className="page-container space-y-6">
          <div className="flex items-center justify-between border-b border-border/80 pb-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Matching Modules
              </h2>
              <p className="text-xs font-mono text-muted-foreground">
                {filteredTopics.length} topics found in {activeDomainLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDomain('all')}
              className="text-xs font-mono text-muted-foreground hover:text-foreground underline underline-offset-4 focus-ring"
            >
              Reset Filters
            </button>
          </div>

          {filteredTopics.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTopics.map((topic) => (
                <TopicCard key={topic.catalogId} topic={topic} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border/80 p-12 text-center space-y-4">
              <p className="text-sm font-mono text-muted-foreground">
                NO MODULES IN DOMAIN &ldquo;{selectedDomain.toUpperCase()}&rdquo; YET.
              </p>
              <button
                type="button"
                onClick={() => setSelectedDomain('all')}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-4 py-2 text-xs font-mono text-foreground hover:bg-secondary focus-ring"
              >
                Clear Filter
              </button>
            </div>
          )}
        </section>
      ) : (
        children
      )}
    </>
  );
}
