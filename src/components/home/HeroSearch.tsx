'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { openGlobalSearch } from '@/components/GlobalSearch';

export const HERO_SEARCH_SUGGESTIONS = [
  'HTTP caching',
  'B-tree',
  'Event loop',
] as const;

interface HeroSearchProps {
  totalTopics: number;
  indexedItems: number;
}

export function HeroSearch({ totalTopics, indexedItems }: HeroSearchProps) {
  const [shortcutLabel, setShortcutLabel] = useState('⌘K');

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    if (!/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)) {
      setShortcutLabel('Ctrl K');
    }
  }, []);

  const formattedTopics = totalTopics.toLocaleString('en-US');
  const formattedIndexedItems = indexedItems.toLocaleString('en-US');

  return (
    <div className="w-full max-w-xl space-y-3">
      <button
        type="button"
        onClick={() => openGlobalSearch()}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className="group flex h-14 w-full min-w-0 items-center gap-3.5 rounded-2xl border-2 border-[var(--csc-edge)] bg-[var(--csc-surface)] px-4 text-left shadow-[0_5px_0_var(--csc-edge)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_7px_0_var(--csc-edge)] focus-ring sm:px-5"
      >
        <Search
          className="h-5 w-5 shrink-0 text-[var(--csc-muted)] transition-colors group-hover:text-[var(--csc-ink)]"
          aria-hidden="true"
        />
        <span className="sr-only">
          {formattedTopics} topics and {formattedIndexedItems} lessons.{' '}
        </span>
        <span className="min-w-0 flex-1 truncate text-[15px] text-[var(--csc-muted)] transition-colors group-hover:text-[var(--csc-ink)]">
          Search topics, lessons, problems…
        </span>
        <kbd className="hidden shrink-0 items-center rounded-lg border border-[var(--csc-line)] bg-[var(--csc-surface-2)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--csc-muted)] sm:inline-flex">
          {shortcutLabel}
        </kbd>
      </button>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-1 text-xs text-[var(--csc-muted)]">
        <span>Try</span>
        {HERO_SEARCH_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => openGlobalSearch(suggestion)}
            aria-label={`Search for ${suggestion}`}
            className="rounded-sm text-[var(--csc-muted)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-[var(--csc-accent)] hover:decoration-[var(--csc-accent)] focus-ring"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
