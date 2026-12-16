'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Code2, LayoutGrid, Search } from 'lucide-react';
import { openGlobalSearch } from './GlobalSearch';

/**
 * Slim site-level wayfinding strip shown above self-contained engine pages.
 * Keeps the engine's own navigation untouched while giving users a way back
 * to CSCosmos and access to global search (Cmd/Ctrl+K also works).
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
    <div className="relative z-40 w-full border-b border-border bg-background text-foreground">
      <div className="page-container flex h-9 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5 text-xs">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded px-1 py-0.5 font-semibold tracking-tight text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Code2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>CSCosmos</span>
          </Link>
          <span className="h-3.5 w-px shrink-0 bg-border" aria-hidden="true" />
          <Link
            href="/topics"
            className="inline-flex min-w-0 items-center gap-1.5 truncate rounded px-1 py-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">All topics</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={openGlobalSearch}
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Search</span>
          <span className="sr-only sm:hidden">Search CSCosmos</span>
          <kbd className="hidden items-center rounded border border-border bg-secondary/60 px-1 py-0.5 font-mono text-[9px] font-medium leading-none text-muted-foreground sm:inline-flex">
            {shortcutLabel}
          </kbd>
        </button>
      </div>
    </div>
  );
}
