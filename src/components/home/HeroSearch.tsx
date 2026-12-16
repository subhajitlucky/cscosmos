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
  const placeholder = `Search ${formattedTopics} topics, ${formattedIndexedItems} lessons, problems, interview questions…`;

  return (
    <div className="w-full max-w-2xl space-y-3.5">
      <button
        type="button"
        onClick={() => openGlobalSearch()}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className="group relative flex h-14 w-full min-w-0 items-center gap-3 rounded-2xl border border-border/80 bg-card/85 px-4 text-left shadow-lg shadow-black/5 transition-all hover:border-foreground/30 hover:bg-card hover:shadow-xl hover:shadow-black/10 focus-ring dark:shadow-black/40 dark:hover:shadow-black/50 sm:h-16 sm:gap-4 sm:px-5"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-secondary/60 text-foreground transition-colors group-hover:border-foreground/20 group-hover:bg-secondary sm:h-10 sm:w-10">
          <Search className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground sm:text-[15px]">
          {placeholder}
        </span>
        <kbd className="hidden shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/70 px-2 py-1 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
          {shortcutLabel}
        </kbd>
      </button>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Quick search
        </span>
        {HERO_SEARCH_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => openGlobalSearch(suggestion)}
            aria-label={`Search for ${suggestion}`}
            className="inline-flex items-center rounded-full border border-border/70 bg-secondary/30 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/25 hover:bg-secondary hover:text-foreground focus-ring"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
