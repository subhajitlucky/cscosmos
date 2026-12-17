"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, History, Sparkles } from "lucide-react";
import { domains } from "@/data/domains";
import { topics } from "@/data/topics";
import { readLearningState, LEARNING_EVENT } from "@/lib/local-learning";

const STARTER_TOPIC =
  topics.find((topic) => topic.status === "active" && topic.slug === "arrayviz") ??
  topics.find((topic) => topic.status === "active");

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

  const recentTopic = slug ? topics.find((item) => item.slug === slug) : undefined;
  const topic = recentTopic ?? STARTER_TOPIC;
  if (!topic) return null;

  const isContinue = Boolean(recentTopic);
  const domainName = domains.find((domain) => domain.domainKey === topic.domain)?.name ?? topic.domain;
  const Icon = isContinue ? History : Sparkles;

  return (
    <article className="csc-surface flex h-full flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--csc-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--csc-accent)_14%,transparent)] text-[var(--csc-accent)] shadow-[0_10px_28px_-14px_var(--csc-accent)]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[var(--csc-muted)]">
            {isContinue ? "Continue learning" : "Start your first lesson"}
          </p>
          <p className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-foreground">
            {topic.name}
          </p>
          <p className="mt-1 text-xs text-[var(--csc-muted)]">
            {domainName} ·{" "}
            {isContinue && timestamp
              ? `last opened ${new Date(timestamp).toLocaleDateString()}`
              : "interactive lesson"}
          </p>
        </div>
      </div>
      <Link
        href={topic.canonicalPath}
        className="csc-btn csc-btn-ghost h-10 min-h-0 shrink-0 px-4 text-xs"
      >
        {isContinue ? "Resume lesson" : "Start now"}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </article>
  );
}
