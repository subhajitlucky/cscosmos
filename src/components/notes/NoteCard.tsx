"use client";

import Link from "next/link";
import { ArrowUpRight, Hash, Link2 } from "lucide-react";
import { formatNoteSnippet, type TopicNoteEntry } from "@/lib/notes";

const TAG_CHIP_BASE =
  "inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function tagChipClass(active: boolean): string {
  return `${TAG_CHIP_BASE} ${
    active
      ? "border-transparent bg-[var(--csc-accent)] font-semibold text-[var(--csc-accent-ink)]"
      : "border-[var(--csc-line)] text-muted-foreground hover:border-[var(--csc-line-strong)] hover:text-foreground"
  }`;
}

export function NoteCard({
  entry,
  related = [],
  activeTag,
  onTagSelect,
}: {
  entry: TopicNoteEntry;
  related?: TopicNoteEntry[];
  activeTag: string | null;
  onTagSelect: (tag: string) => void;
}) {
  const snippet = formatNoteSnippet(entry.text, 220);

  return (
    <article className="flex h-full min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="min-w-0 break-words">{entry.domainName}</span>
        <span className="shrink-0 tabular-nums">
          {entry.wordCount} {entry.wordCount === 1 ? "word" : "words"}
        </span>
      </div>

      <div className="min-w-0">
        <h3 className="text-xl font-bold leading-snug tracking-[-0.03em] text-foreground">
          <Link
            href={entry.canonicalPath}
            className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {entry.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{snippet}</p>
      </div>

      {entry.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Note tags">
          {entry.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagSelect(tag)}
              aria-pressed={activeTag === tag}
              className={tagChipClass(activeTag === tag)}
            >
              <Hash className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="break-words">{tag}</span>
            </button>
          ))}
        </div>
      ) : null}

      {related.length > 0 ? (
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--csc-muted)]">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Related notes
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
            {related.map((item) => (
              <li key={item.slug} className="max-w-full">
                <Link
                  href={item.canonicalPath}
                  className="inline-flex max-w-full items-center gap-1 rounded-sm text-xs font-medium text-foreground underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span className="truncate">{item.title}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <Link
          href={entry.canonicalPath}
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {entry.knownTopic ? "Open topic" : "Browse topics"}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
