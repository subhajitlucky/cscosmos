"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookmarkX } from "lucide-react";
import { topics } from "@/data/topics";
import { TopicCard } from "@/components/TopicCard";
import {
  LEARNING_EVENT,
  readLearningState,
  toggleBookmark,
  writeLearningState,
} from "@/lib/local-learning";

export function BookmarksClient() {
  const [mounted, setMounted] = useState(false);
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setSlugs(readLearningState().bookmarks);
    sync();
    setMounted(true);
    window.addEventListener(LEARNING_EVENT, sync);
    return () => window.removeEventListener(LEARNING_EVENT, sync);
  }, []);

  const savedTopics = topics.filter((topic) => slugs.includes(topic.slug));

  if (!mounted) {
    return (
      <div role="status" className="csc-surface p-8 text-sm text-[var(--csc-muted)]">
        Loading bookmarks…
      </div>
    );
  }

  if (savedTopics.length === 0) {
    return (
      <div className="csc-surface flex flex-col items-center px-6 py-14 text-center">
        <p className="display text-2xl font-extrabold tracking-[-0.04em] text-foreground">
          No bookmarks yet
        </p>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--csc-muted)]">
          Open any topic and press <strong className="font-semibold text-foreground">Bookmark</strong>{" "}
          to save it here.
        </p>
        <Link
          href="/topics"
          className="csc-btn csc-btn-primary focus-ring mt-6 h-11 min-h-0 px-5 text-xs"
        >
          Browse topics
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--csc-muted)]">
          <span className="font-semibold text-foreground tabular-nums">{savedTopics.length}</span>{" "}
          saved {savedTopics.length === 1 ? "topic" : "topics"} · stored on this device
        </p>
        <button
          type="button"
          onClick={() => {
            const state = readLearningState();
            writeLearningState({ ...state, bookmarks: [] });
          }}
          className="focus-ring min-h-[40px] rounded-md text-xs font-semibold text-[var(--csc-muted)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-foreground hover:decoration-[var(--csc-accent)]"
        >
          Clear bookmarks
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {savedTopics.map((topic) => (
          <div key={topic.catalogId} className="space-y-2">
            <TopicCard topic={topic} />
            <button
              type="button"
              onClick={() => toggleBookmark(topic.slug)}
              className="focus-ring inline-flex min-h-[40px] items-center gap-1.5 rounded-md text-xs font-semibold text-[var(--csc-muted)] transition-colors hover:text-foreground"
            >
              <BookmarkX className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
