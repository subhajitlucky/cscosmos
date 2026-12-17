"use client";

import Link from "next/link";
import { ArrowUpRight, Hash, Link2 } from "lucide-react";
import { formatNoteSnippet, type TopicNoteEntry } from "@/lib/notes";

const TAG_CHIP_BASE =
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function tagChipClass(active: boolean): string {
  return `${TAG_CHIP_BASE} ${
    active
      ? "border-lime-500/50 bg-lime-500/15 text-lime-800 dark:border-lime-400/50 dark:bg-lime-400/15 dark:text-lime-200"
      : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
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
    <article className="glass-card flex h-full flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="pill-badge border border-border bg-secondary/60 px-2.5 py-0.5 text-[10px] tracking-[0.14em] text-muted-foreground">
          {entry.domainName}
        </span>
        <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
          {entry.wordCount} {entry.wordCount === 1 ? "word" : "words"}
        </span>
      </div>

      <div>
        <h3 className="text-base font-bold leading-snug tracking-tight text-foreground">
          <Link
            href={entry.canonicalPath}
            className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
              <Hash className="h-3 w-3" aria-hidden="true" />
              {tag}
            </button>
          ))}
        </div>
      ) : null}

      {related.length > 0 ? (
        <div className="border-t border-border/70 pt-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Related notes
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {related.map((item) => (
              <li key={item.slug} className="max-w-full">
                <Link
                  href={item.canonicalPath}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
          className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-foreground underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {entry.knownTopic ? "Open topic" : "Browse topics"}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
