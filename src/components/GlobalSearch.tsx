'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Compass,
  History,
  Layers,
  Lightbulb,
  ListChecks,
  MessageSquare,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  addRecentSearch,
  filterSearchItemsByScope,
  MAX_SEARCH_RESULTS,
  normalizeRecentSearches,
  searchItems,
  type SearchItem,
  type SearchItemKind,
  type SearchScope,
} from '../lib/search';
import { cn } from '../lib/utils';

export const GLOBAL_SEARCH_OPEN_EVENT = 'cscosmos:open-global-search';
const SEARCH_CACHE_KEY = 'cscosmos:search-index:v1';
const RECENT_SEARCHES_KEY = 'cscosmos:recent-searches:v1';

const FILTER_OPTIONS: { key: SearchScope; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'topics', label: 'Topics' },
  { key: 'lessons', label: 'Lessons & Concepts' },
  { key: 'problems', label: 'Problems' },
  { key: 'interview', label: 'Interview' },
];

const KIND_LABELS: Record<SearchItemKind, string> = {
  topic: 'Topic',
  module: 'Module',
  lesson: 'Lesson',
  concept: 'Concept',
  problem: 'Problem',
  interview: 'Interview',
};

const KIND_ICONS: Record<SearchItemKind, LucideIcon> = {
  topic: Compass,
  module: Layers,
  lesson: BookOpen,
  concept: Lightbulb,
  problem: ListChecks,
  interview: MessageSquare,
};

const SUGGESTED_QUERIES = [
  'React',
  'TCP handshake',
  'recursion',
  'SQL',
  'XSS',
  'OAuth',
  'Binary search',
  'Event loop',
];

const QUICK_CATEGORIES: {
  key: Exclude<SearchScope, 'all'>;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    key: 'topics',
    label: 'Topics',
    description: 'Curriculum modules & engines',
    icon: Compass,
  },
  {
    key: 'lessons',
    label: 'Lessons & concepts',
    description: 'Step-by-step explanations',
    icon: BookOpen,
  },
  {
    key: 'problems',
    label: 'Problems',
    description: 'Practice drills & exercises',
    icon: ListChecks,
  },
  {
    key: 'interview',
    label: 'Interview',
    description: 'Questions by role & topic',
    icon: MessageSquare,
  },
];

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

let cachedIndex: SearchItem[] | null = null;
let pendingIndexRequest: Promise<SearchItem[]> | null = null;

function isEmbedPathname(pathname: string | null): boolean {
  return pathname === '/embed' || (pathname?.startsWith('/embed/') ?? false);
}

function isEmbedEnvironment(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.embed === 'true';
}

export function openGlobalSearch(queryOrEvent?: unknown): void {
  if (typeof window === 'undefined' || isEmbedEnvironment()) return;
  const initialQuery =
    typeof queryOrEvent === 'string' ? queryOrEvent.trim() : '';
  window.dispatchEvent(
    new CustomEvent<string | undefined>(GLOBAL_SEARCH_OPEN_EVENT, {
      detail: initialQuery || undefined,
    }),
  );
}

function readRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? normalizeRecentSearches(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(searches: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (searches.length === 0) {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } else {
      window.localStorage.setItem(
        RECENT_SEARCHES_KEY,
        JSON.stringify(searches),
      );
    }
  } catch {
    // Local storage can be disabled or full; recents still work in memory.
  }
}

function isSearchItem(value: unknown): value is SearchItem {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.description === 'string' &&
    typeof candidate.url === 'string' &&
    typeof candidate.category === 'string' &&
    typeof candidate.kind === 'string' &&
    candidate.kind in KIND_LABELS &&
    (candidate.keywords === undefined ||
      (Array.isArray(candidate.keywords) &&
        candidate.keywords.every((keyword) => typeof keyword === 'string')))
  );
}

function readSessionIndex(): SearchItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SEARCH_CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const items = parsed.filter(isSearchItem);
    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}

function writeSessionIndex(items: SearchItem[]): void {
  try {
    window.sessionStorage.setItem(SEARCH_CACHE_KEY, JSON.stringify(items));
  } catch {
    // Session storage can be disabled or full; the module cache still works.
  }
}

async function loadSearchIndex(): Promise<SearchItem[]> {
  if (cachedIndex) return cachedIndex;
  if (pendingIndexRequest) return pendingIndexRequest;

  const sessionItems = readSessionIndex();
  if (sessionItems) {
    cachedIndex = sessionItems;
    return sessionItems;
  }

  pendingIndexRequest = fetch('/api/search-index', {
    headers: { Accept: 'application/json' },
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Search index request failed: ${response.status}`);
      }
      const data: unknown = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('Search index response was not an array');
      }
      const items = data.filter(isSearchItem);
      if (items.length === 0) {
        throw new Error('Search index was empty');
      }
      cachedIndex = items;
      writeSessionIndex(items);
      return items;
    })
    .finally(() => {
      pendingIndexRequest = null;
    });

  return pendingIndexRequest;
}

export function GlobalSearchTrigger({ onOpen }: { onOpen?: () => void }) {
  const pathname = usePathname();
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl K');

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    if (/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)) {
      setShortcutLabel('⌘K');
    }
  }, []);

  if (isEmbedPathname(pathname)) return null;

  const handleClick = () => {
    if (isEmbedEnvironment()) return;
    onOpen?.();
    openGlobalSearch();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_55%,transparent)] px-3 text-sm font-medium text-[var(--csc-muted)] transition-all duration-200 hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-surface)] hover:text-[var(--csc-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-4"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
    >
      <Search className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only sm:hidden">Search CSCosmos</span>
      <span className="hidden sm:inline">Search</span>
      <kbd className="hidden items-center rounded-full border border-[var(--csc-line)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--csc-muted)] xl:inline-flex">
        {shortcutLabel}
      </kbd>
    </button>
  );
}

export function GlobalSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const isEmbedPath = isEmbedPathname(pathname);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [items, setItems] = useState<SearchItem[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const recentSearchesRef = useRef<string[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const stored = readRecentSearches();
    recentSearchesRef.current = stored;
    setRecentSearches(stored);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const openSearch = useCallback((initialQuery?: string) => {
    if (isEmbedPath || isEmbedEnvironment()) return;
    if (open) {
      if (typeof initialQuery === 'string' && initialQuery.length > 0) {
        setQuery(initialQuery);
        setActiveIndex(0);
      }
      inputRef.current?.focus();
      inputRef.current?.select();
      return;
    }

    const activeElement =
      typeof document !== 'undefined' ? document.activeElement : null;
    returnFocusRef.current =
      activeElement instanceof HTMLElement ? activeElement : null;
    setQuery(typeof initialQuery === 'string' ? initialQuery : '');
    setActiveIndex(0);
    setSearchScope('all');
    setOpen(true);
  }, [isEmbedPath, open]);

  const closeSearch = useCallback(() => {
    setOpen(false);
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    window.setTimeout(() => {
      if (target && document.contains(target)) target.focus();
    }, 0);
  }, []);

  const rememberQuery = useCallback((rawQuery: string) => {
    const next = addRecentSearch(recentSearchesRef.current, rawQuery);
    if (
      next.length === recentSearchesRef.current.length &&
      next.every((entry, index) => entry === recentSearchesRef.current[index])
    ) {
      return;
    }
    recentSearchesRef.current = next;
    setRecentSearches(next);
    writeRecentSearches(next);
  }, []);

  const clearRecentSearches = useCallback(() => {
    recentSearchesRef.current = [];
    setRecentSearches([]);
    writeRecentSearches([]);
  }, []);

  useEffect(() => {
    if (isEmbedPath) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEmbedEnvironment()) return;
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        openSearch();
      }
    };
    const handleOpenEvent = (event: Event) => {
      const initialQuery =
        event instanceof CustomEvent && typeof event.detail === 'string'
          ? event.detail
          : undefined;
      openSearch(initialQuery);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(GLOBAL_SEARCH_OPEN_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(GLOBAL_SEARCH_OPEN_EVENT, handleOpenEvent);
    };
  }, [isEmbedPath, openSearch]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [open, closeSearch]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open || loadState !== 'idle') return;
    setLoadState('loading');
    loadSearchIndex()
      .then((data) => {
        if (!mountedRef.current) return;
        setItems(data);
        setLoadState('ready');
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setLoadState('error');
      });
  }, [open, loadState]);

  const scopedItems = useMemo(
    () => filterSearchItemsByScope(items, searchScope),
    [items, searchScope],
  );
  const scopeCounts = useMemo(() => {
    const counts: Record<SearchScope, number> = {
      all: items.length,
      topics: 0,
      lessons: 0,
      problems: 0,
      interview: 0,
    };
    for (const category of QUICK_CATEGORIES) {
      counts[category.key] = filterSearchItemsByScope(items, category.key).length;
    }
    return counts;
  }, [items]);
  const results = useMemo(
    () =>
      loadState === 'ready'
        ? searchItems(scopedItems, query, MAX_SEARCH_RESULTS)
        : [],
    [scopedItems, loadState, query],
  );
  const safeActiveIndex =
    results.length === 0 ? -1 : Math.min(activeIndex, results.length - 1);
  const isLoading = loadState === 'idle' || loadState === 'loading';
  const activeScopeLabel =
    FILTER_OPTIONS.find((option) => option.key === searchScope)?.label ?? 'All';

  useEffect(() => {
    if (!open || safeActiveIndex < 0) return;
    const option = document.getElementById(
      `global-search-option-${safeActiveIndex}`,
    );
    option?.scrollIntoView({ block: 'nearest' });
  }, [open, safeActiveIndex]);

  const navigateTo = useCallback(
    (item: SearchItem) => {
      rememberQuery(query);
      closeSearch();
      router.push(item.url);
    },
    [closeSearch, query, rememberQuery, router],
  );

  const handleInputKeyDown = (
    event: ReactKeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((safeActiveIndex + 1) % results.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex(
          (safeActiveIndex - 1 + results.length) % results.length,
        );
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const selected = results[safeActiveIndex];
      if (selected) navigateTo(selected);
    }
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getClientRects().length > 0);

    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey) {
      if (
        document.activeElement === first ||
        !dialog.contains(document.activeElement)
      ) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-black/60 px-4 pb-8 pt-[8vh] backdrop-blur-sm sm:pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeSearch();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="global-search-title"
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl focus:outline-none"
      >
        <h2 id="global-search-title" className="sr-only">
          Search CSCosmos
        </h2>

        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search
            className="h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search topics, lessons, problems, interview questions…"
            className="h-14 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="global-search-results"
            aria-autocomplete="list"
            aria-activedescendant={
              safeActiveIndex >= 0
                ? `global-search-option-${safeActiveIndex}`
                : undefined
            }
            aria-label="Search topics, lessons, problems, and interview questions"
            autoComplete="off"
            autoFocus
            spellCheck={false}
          />
          <button
            type="button"
            onClick={closeSearch}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Filter search results by type"
          className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/20 px-4 py-2.5"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = searchScope === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSearchScope(option.key);
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isSelected
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div
          aria-busy={isLoading}
          className="max-h-[min(60vh,28rem)] overflow-y-auto p-2"
        >
          {isLoading && (
            <div className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-muted-foreground">
              <span
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-border border-t-foreground"
                aria-hidden="true"
              />
              Loading search index…
            </div>
          )}

          {loadState === 'error' && (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 px-3 py-8 text-center"
            >
              <p className="text-sm text-muted-foreground">
                Couldn&apos;t load the search index. Check your connection and
                try again.
              </p>
              <button
                type="button"
                onClick={() => setLoadState('idle')}
                className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Retry
              </button>
            </div>
          )}

          {loadState === 'ready' && query.trim().length === 0 && (
            <div className="space-y-5 px-3 py-5">
              <p className="text-sm text-muted-foreground">
                {searchScope === 'all'
                  ? 'Search across topics, lessons, problems, and interview questions.'
                  : `Searching in ${activeScopeLabel}. Start typing to see matching results.`}
              </p>

              {recentSearches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      Recent searches
                    </p>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      aria-label="Clear recent searches"
                      className="rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((recent) => (
                      <button
                        key={recent}
                        type="button"
                        aria-label={`Search again for ${recent}`}
                        onClick={() => {
                          setQuery(recent);
                          setActiveIndex(0);
                          inputRef.current?.focus();
                        }}
                        className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {recent}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Browse by category
                </p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {QUICK_CATEGORIES.map((category) => {
                    const Icon = category.icon;
                    const isSelected = searchScope === category.key;
                    const count = scopeCounts[category.key];
                    return (
                      <button
                        key={category.key}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSearchScope(category.key);
                          setActiveIndex(0);
                          inputRef.current?.focus();
                        }}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isSelected
                            ? 'border-foreground/40 bg-secondary'
                            : 'border-border bg-background hover:bg-secondary/50',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                            isSelected
                              ? 'border-border bg-background text-foreground'
                              : 'border-border/70 bg-secondary/40 text-muted-foreground',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-foreground">
                            {category.label}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {category.description}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                          {count.toLocaleString('en-US')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Try searching for
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUERIES.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      aria-label={`Search for ${suggestion}`}
                      onClick={() => {
                        setQuery(suggestion);
                        setActiveIndex(0);
                        inputRef.current?.focus();
                      }}
                      className="rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loadState === 'ready' && query.trim().length > 0 && (
            <>
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-between gap-2 px-3 pb-1.5 pt-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"
              >
                <span>
                  {results.length}{' '}
                  {results.length === 1 ? 'result' : 'results'}
                  {results.length === MAX_SEARCH_RESULTS ? ' (top)' : ''} for{' '}
                  &ldquo;{query.trim()}&rdquo;
                </span>
                {searchScope !== 'all' && (
                  <span className="shrink-0 normal-case tracking-normal text-muted-foreground/80">
                    {activeScopeLabel}
                  </span>
                )}
              </div>

              {results.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No matches for{' '}
                  <span className="font-medium text-foreground">
                    &ldquo;{query.trim()}&rdquo;
                  </span>
                  {searchScope !== 'all'
                    ? ` in ${activeScopeLabel.toLowerCase()}`
                    : ''}
                  . Try a shorter or different term
                  {searchScope !== 'all'
                    ? ' or switch the filter to All'
                    : ''}
                  .
                </p>
              )}
            </>
          )}

          <div
            id="global-search-results"
            role={results.length > 0 ? 'listbox' : undefined}
            aria-label={results.length > 0 ? 'Search results' : undefined}
          >
            {results.map((item, index) => {
              const Icon = KIND_ICONS[item.kind] ?? Compass;
              const isActive = index === safeActiveIndex;
              return (
                <div
                  key={item.id}
                  id={`global-search-option-${index}`}
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => navigateTo(item)}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors',
                    isActive
                      ? 'border-border bg-secondary text-foreground'
                      : 'border-transparent text-foreground hover:bg-secondary/50',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                      isActive
                        ? 'border-border bg-background text-foreground'
                        : 'border-border/70 bg-background/60 text-muted-foreground',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {item.title}
                      </span>
                      <span className="shrink-0 rounded border border-border/70 bg-background/70 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                        {KIND_LABELS[item.kind] ?? item.kind}
                      </span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </span>
                    <span className="mt-1 block truncate font-mono text-[10px] text-muted-foreground/80">
                      {item.category} · {item.url}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/40 px-4 py-2.5 font-mono text-[10px] text-muted-foreground">
          <span className="hidden sm:inline">
            ↑↓ navigate · ↵ open · esc close
          </span>
          <span className="sm:hidden">Tap a result to open</span>
          <span>
            {loadState === 'ready'
              ? `${items.length.toLocaleString()} indexed`
              : 'Search CSCosmos'}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
