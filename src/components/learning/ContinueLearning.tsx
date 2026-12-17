"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, History } from "lucide-react";
import { topics } from "@/data/topics";
import { readLearningState, LEARNING_EVENT } from "@/lib/local-learning";

export function ContinueLearning() {
  const [slug, setSlug] = useState<string | null>(null);
  const [timestamp, setTimestamp] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => {
      const state = readLearningState();
      const recent = Object.entries(state.visited).sort(([, a], [, b]) => b - a)[0];
      setSlug(recent?.[0] ?? null);
      setTimestamp(recent?.[1] ?? null);
    };
    sync();
    window.addEventListener(LEARNING_EVENT, sync);
    return () => window.removeEventListener(LEARNING_EVENT, sync);
  }, []);

  const topic = slug ? topics.find((item) => item.slug === slug) : undefined;
  if (!topic) return null;

  return (
    <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface)]">
          <History className="h-4 w-4 text-primary" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--csc-muted)]">Continue learning</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{topic.name}</p>
          <p className="mt-0.5 text-xs text-[var(--csc-muted)]">
            {topic.domain} · {timestamp ? new Date(timestamp).toLocaleDateString() : "recently viewed"}
          </p>
        </div>
      </div>
      <Link
        href={topic.canonicalPath}
        className="csc-btn csc-btn-ghost h-10 min-h-0 shrink-0 px-4 text-xs"
      >
        Resume topic
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
