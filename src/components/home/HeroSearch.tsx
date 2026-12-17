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
        className="group flex h-14 w-full min-w-0 items-center gap-3.5 rounded-2xl border border-[var(--csc-line-strong)] bg-[var(--csc-glass-bg)] px-4 text-left shadow-[var(--csc-glass-shadow)] backdrop-blur-xl transition-all duration-200 hover:border-[color-mix(in_srgb,var(--csc-accent-2)_55%,var(--csc-line))] hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--csc-accent-2)_30%,transparent),0_18px_44px_-24px_color-mix(in_srgb,var(--csc-accent-2)_50%,transparent)] focus-ring sm:px-5"
      >
        <Search
          className="h-5 w-5 shrink-0 text-[var(--csc-accent-2)] transition-transform duration-200 group-hover:scale-110"
          aria-hidden="true"
        />
        <span className="sr-only">
          {formattedTopics} topics and {formattedIndexedItems} lessons.{' '}
        </span>
        <span className="min-w-0 flex-1 truncate text-[15px] text-[var(--csc-muted)] transition-colors group-hover:text-[var(--csc-ink)]">
          Search topics, lessons, problems…
        </span>
        <kbd className="hidden shrink-0 items-center rounded-lg border border-[var(--csc-line-strong)] bg-[var(--csc-surface-2)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--csc-muted)] sm:inline-flex">
          {shortcutLabel}
        </kbd>
      </button>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-[var(--csc-muted)]">
        <span className="font-semibold">Try</span>
        {HERO_SEARCH_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => openGlobalSearch(suggestion)}
            aria-label={`Search for ${suggestion}`}
            className="rounded-sm font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-[var(--csc-accent-2)] hover:decoration-[var(--csc-accent-2)] focus-ring"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
