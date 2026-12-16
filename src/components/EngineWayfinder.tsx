'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LayoutGrid, Search } from 'lucide-react';
import { LogoMark } from './Logo';
import { openGlobalSearch } from './GlobalSearch';

/**
 * Slim site-level wayfinding strip shown above self-contained engine pages.
 * Stays pinned above each engine's own chrome (which is offset below it via
 * the `main[data-engine-wayfinder]` rules in index.css) and gives users a way
 * back to CSCosmos plus access to global search (Cmd/Ctrl+K also works).
 */
export function EngineWayfinder() {
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl K');

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    if (/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)) {
      setShortcutLabel('⌘K');
    }
  }, []);

  return (
    <nav
      aria-label="CSCosmos global navigation"
      className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 text-foreground backdrop-blur-xl supports-[backdrop-filter]:bg-background/75"
    >
      <div className="page-container flex h-11 items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className="inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-2 text-xs font-semibold tracking-[-0.01em] text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <LogoMark className="h-5 w-5" />
            <span>CSCosmos</span>
          </Link>
          <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />
          <Link
            href="/topics"
            className="inline-flex h-8 min-w-0 items-center gap-1.5 truncate rounded-full px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">All topics</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => openGlobalSearch()}
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card/70 px-2.5 text-[11px] font-medium text-muted-foreground shadow-sm transition-colors hover:border-border hover:bg-secondary/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-3"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Search</span>
          <span className="sr-only sm:hidden">Search CSCosmos</span>
          <kbd className="hidden items-center rounded-md border border-border/70 bg-background/80 px-1.5 py-0.5 font-mono text-[9px] font-medium leading-none text-muted-foreground sm:inline-flex">
            {shortcutLabel}
          </kbd>
        </button>
      </div>
    </nav>
  );
}
