"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Download,
  Hash,
  NotebookPen,
  Search,
  X,
} from "lucide-react";
import {
  NOTES_EVENT,
  NOTES_STORAGE_KEY,
  buildNotesExport,
  collectTags,
  deriveNoteEntries,
  filterNoteEntries,
  findRelatedEntries,
  getNotesStats,
  parseNotes,
  type TopicNoteEntry,
} from "@/lib/notes";
import { NoteCard, tagChipClass } from "@/components/notes/NoteCard";

function subscribeNotes(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(NOTES_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(NOTES_EVENT, callback);
  };
}

function getNotesSnapshot(): string {
  try {
    return window.localStorage.getItem(NOTES_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getNotesServerSnapshot(): string {
  return "";
}

const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getHydratedServerSnapshot = () => false;

export function NotesClient() {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getHydratedServerSnapshot,
  );
  const raw = useSyncExternalStore(subscribeNotes, getNotesSnapshot, getNotesServerSnapshot);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const notes = useMemo(() => parseNotes(raw), [raw]);
  const entries = useMemo(() => deriveNoteEntries(notes), [notes]);
  const tags = useMemo(() => collectTags(entries), [entries]);
  const stats = useMemo(() => getNotesStats(entries), [entries]);

  const selectedTag =
    activeTag && tags.some((item) => item.tag === activeTag) ? activeTag : null;
  const filtered = useMemo(
    () => filterNoteEntries(entries, { query, tag: selectedTag }),
    [entries, query, selectedTag],
  );

  const relatedBySlug = useMemo(() => {
    const map = new Map<string, TopicNoteEntry[]>();
    for (const entry of filtered) {
      map.set(entry.slug, findRelatedEntries(entry, entries));
    }
    return map;
  }, [entries, filtered]);

  const handleTagSelect = (tag: string) => {
    const normalized = tag.toLowerCase();
    setActiveTag((current) => (current === normalized ? null : normalized));
  };

  const clearFilters = () => {
    setQuery("");
    setActiveTag(null);
  };

  const handleExport = () => {
    try {
      const exportNotes: Record<string, string> = {};
      for (const entry of entries) exportNotes[entry.slug] = entry.text;
      const payload = buildNotesExport(exportNotes);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `cscosmos-notes-${payload.exportedAt.slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportMessage(
        `Exported ${entries.length} ${entries.length === 1 ? "note" : "notes"} as JSON.`,
      );
    } catch {
      setExportMessage("Could not export notes in this browser.");
    }
  };

  if (!hydrated) {
    return (
      <div className="border-t border-[var(--csc-line)] py-10 text-sm text-muted-foreground">
        Loading your notes…
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="border-t border-[var(--csc-line)] py-12 sm:py-16">
        <NotebookPen className="h-5 w-5 text-primary" aria-hidden="true" />
        <p className="mt-4 text-xl font-bold tracking-[-0.03em] text-foreground">No notes yet</p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Open any topic and write a summary, gotcha, or question in its Notes panel. Add #tags to
          organize your notes here.
        </p>
        <Link
          href="/topics"
          className="csc-btn csc-btn-primary mt-6 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
        >
          Browse topics
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const statItems = [
    { label: "Notes", value: stats.noteCount },
    { label: "Topics", value: stats.topicCount },
    { label: "Tags", value: stats.tagCount },
  ];

  return (
    <div className="space-y-8 sm:space-y-10">
      <dl className="grid grid-cols-3 gap-5 border-y border-[var(--csc-line)] py-6 sm:gap-10">
        {statItems.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-xs font-medium text-[var(--csc-muted)]">{item.label}</dt>
            <dd className="csc-display mt-1.5 text-4xl font-bold tabular-nums text-foreground sm:text-5xl">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <section aria-label="Search and filter notes" className="space-y-5">
        <div className="relative">
          <label htmlFor="notes-search" className="sr-only">
            Search notes
          </label>
          <Search
            className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="notes-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles, notes, and #tags…"
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full border-b border-[var(--csc-line-strong)] bg-transparent pl-7 pr-10 text-base text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-[var(--csc-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-[var(--csc-surface-2)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {tags.length > 0 ? (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter notes by tag"
          >
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              aria-pressed={selectedTag === null}
              className={tagChipClass(selectedTag === null)}
            >
              All
            </button>
            {tags.map(({ tag, count }) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleTagSelect(tag)}
                aria-pressed={selectedTag === tag}
                className={tagChipClass(selectedTag === tag)}
              >
                <Hash className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="break-words">{tag}</span>
                <span className="font-normal tabular-nums opacity-70">{count}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Add #tags inside your notes to filter them here.
          </p>
        )}

        <div className="flex flex-col gap-3 border-t border-[var(--csc-line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing <span className="font-semibold text-foreground">{filtered.length}</span> of{" "}
            {entries.length} {entries.length === 1 ? "note" : "notes"} · {stats.wordCount}{" "}
            {stats.wordCount === 1 ? "word" : "words"}
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:self-auto"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export notes JSON
          </button>
        </div>
        {exportMessage ? (
          <p role="status" className="text-xs text-muted-foreground">
            {exportMessage}
          </p>
        ) : null}
      </section>

      {filtered.length === 0 ? (
        <div className="border-t border-[var(--csc-line)] py-10">
          <p className="text-lg font-bold tracking-[-0.02em] text-foreground">
            No notes match your filters
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Try a different search term or clear the active tag.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          {filtered.map((entry) => (
            <li
              key={entry.slug}
              className="min-w-0 border-t border-[var(--csc-line)] pt-5 transition-colors hover:border-[var(--csc-line-strong)]"
            >
              <NoteCard
                entry={entry}
                related={relatedBySlug.get(entry.slug) ?? []}
                activeTag={selectedTag}
                onTagSelect={handleTagSelect}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
