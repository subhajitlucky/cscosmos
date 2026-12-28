'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { findTopic } from '../../data/topics';
import { VisualizerForSlug, visualizerMeta } from '../../visualizers/registry';
import type { TopicSlug } from '../../types/content';
import { usePracticeProgress } from '../../../shared/usePracticeProgress';
import { Check, Circle } from 'lucide-react';

export default function TopicDetailPage({ slug: propSlug }: { slug?: string }) {
  const params = useParams();
  const { solved, toggleSolved } = usePracticeProgress('browseruniverse_learn_progress');
  const slugParam = params?.slug;
  const slug = propSlug || (Array.isArray(slugParam) && slugParam.length > 1 ? slugParam[1] : undefined);
  const topic = slug ? findTopic(slug as TopicSlug) : undefined;

  if (!topic) {
    return (
      <div className="space-y-3">
        <h1 className="section-title">Topic not found</h1>
        <Link href="/fullstack/browseruniverse/topics" className="text-[var(--bu-accent-soft)] underline">
          Back to topics
        </Link>
      </div>
    );
  }

  const meta = visualizerMeta(topic.slug);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-[0.3rem] text-[var(--bu-accent-soft)]">Topic</p>
        <h1 className="section-title">{topic.title}</h1>
        <p className="text-sm text-slate-300">{topic.description}</p>
        <div className="flex flex-wrap items-center gap-2">
          {topic.tags?.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border bg-[var(--bu-base-70)] px-3 py-1 text-xs text-slate-300"
            >
              {tag}
            </span>
          ))}
          <button
            type="button"
            onClick={() => toggleSolved(topic.slug)}
            aria-pressed={Boolean(solved[topic.slug])}
            className="ml-auto inline-flex min-h-9 items-center gap-2 rounded-full border border-[var(--bu-border)] bg-[var(--bu-base-70)] px-3 py-1.5 text-xs font-semibold text-[var(--bu-text)] transition-colors hover:border-[var(--bu-accent-blue)]"
          >
            {solved[topic.slug] ? (
              <Check className="h-3.5 w-3.5 text-[var(--bu-accent-blue)]" />
            ) : (
              <Circle className="h-3.5 w-3.5 text-[var(--bu-text-muted)]" />
            )}
            {solved[topic.slug] ? 'Explored' : 'Mark explored'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <CodeCard title="HTML" code={topic.exampleHTML} />
        <CodeCard title="CSS" code={topic.exampleCSS} />
        <CodeCard title="JavaScript" code={topic.exampleJS} />
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.3rem] text-[var(--bu-accent-soft)]">Visualizer</p>
        <h2 className="section-title">{meta?.title ?? topic.title}</h2>
        <p className="text-sm text-slate-300">{meta?.description}</p>
      </div>

      <VisualizerForSlug slug={topic.slug} />

      <div className="rounded-2xl border border-border bg-card/70 p-4 text-sm text-slate-300">
        <p className="font-semibold text-white">Why this matters</p>
        <p>
          Connect the dots between specs (HTML, CSS, WebIDL) and engine behaviors (parser, layout, GPU).
          Use the sandbox to reproduce each step with your own snippets.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/fullstack/browseruniverse/learn" className="font-semibold text-[var(--bu-accent-soft)] underline-offset-4 hover:underline">
            Back to flight plan
          </Link>
          <Link href="/fullstack/browseruniverse/problems" className="font-semibold text-[var(--bu-accent-blue)] underline-offset-4 hover:underline">
            Diagnose a pipeline incident
          </Link>
        </div>
      </div>
    </div>
  );
}

function CodeCard({ title, code }: { title: string; code: string }) {
  return (
    <div className="glass flex flex-col gap-2 rounded-2xl border border-border p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-white">{title}</p>
        <span className="rounded-full border border-border px-2 py-1 text-[11px] uppercase tracking-[0.2rem] text-slate-400">
          sample
        </span>
      </div>
      <pre tabIndex={0} className="max-h-48 overflow-auto rounded-xl border border-border bg-[var(--bu-base-80)] p-3 text-xs text-slate-200">
        {code}
      </pre>
    </div>
  );
}
