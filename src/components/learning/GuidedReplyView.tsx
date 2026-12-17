'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Check,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { GuidedReply, GuidedResource } from '@/lib/guided-tutor';

export const GUIDED_RESOURCE_ICONS: Record<GuidedResource['kind'], typeof BookOpen> = {
  topic: BookOpen,
  blueprint: BookOpen,
  interview: Sparkles,
  practice: Sparkles,
  revision: BookOpen,
  tutor: Bot,
};

export function GuidedQuizCard({ quiz }: { quiz: NonNullable<GuidedReply['quiz']> }) {
  const [selected, setSelected] = useState<number | null>(null);
  const revealed = selected !== null;
  const correct = selected === quiz.answerIndex;

  return (
    <div className="mt-4 rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-accent-2)]">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Mini check
        </p>
        {revealed && (
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
      <p className="mt-2 text-sm font-bold leading-snug text-[var(--csc-ink)]">{quiz.prompt}</p>
      {quiz.code && (
        <pre className="mt-3 overflow-x-auto rounded-xl border border-[var(--csc-line)] bg-[var(--csc-surface-2)] p-3 font-mono text-[11px] leading-relaxed text-[var(--csc-ink)]">
          <code>{quiz.code}</code>
        </pre>
      )}
      <div className="mt-3 grid gap-2" role="group" aria-label="Quiz options">
        {quiz.options.map((option, index) => {
          const isCorrect = index === quiz.answerIndex;
          const isPicked = selected === index;
          const show = revealed && (isCorrect || isPicked);
          return (
            <button
              key={option}
              type="button"
              disabled={revealed}
              onClick={() => setSelected(index)}
              className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold leading-relaxed transition-colors disabled:cursor-default ${
                !show
                  ? 'border-[var(--csc-line)] text-[var(--csc-ink)] hover:border-[var(--csc-line-strong)] disabled:opacity-60'
                  : isCorrect
                    ? 'border-[color-mix(in_srgb,var(--csc-accent-2)_55%,var(--csc-line))] bg-[color-mix(in_srgb,var(--csc-accent-2)_10%,transparent)] text-[var(--csc-ink)]'
                    : 'border-[color-mix(in_srgb,#ef4444_45%,var(--csc-line))] bg-[color-mix(in_srgb,#ef4444_10%,transparent)] text-[var(--csc-ink)]'
              }`}
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                {show ? (
                  isCorrect ? (
                    <Check className="h-3.5 w-3.5 text-[var(--csc-accent-2)]" aria-hidden="true" />
                  ) : (
                    <X className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                  )
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--csc-line-strong)]" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {revealed && (
          <p className="mt-3 rounded-xl border border-[var(--csc-line)] bg-[var(--csc-surface-2)] px-3 py-2.5 text-xs leading-relaxed text-[var(--csc-muted)]">
            <strong className="font-bold text-[var(--csc-ink)]">
              {correct ? 'Correct. ' : 'Not quite. '}
            </strong>
            {quiz.explanation}
          </p>
        )}
      </div>
    </div>
  );
}

export function GuidedReplyView({
  reply,
  onFollowUp,
  disabled,
  compact = false,
}: {
  reply: GuidedReply;
  onFollowUp: (prompt: string) => void;
  disabled: boolean;
  compact?: boolean;
}) {
  const paragraphs = reply.answer.split(/\n{2,}/).filter(Boolean);
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-accent-2)]">
        {reply.heading}
      </p>
      <div className={`mt-2 space-y-2 text-sm leading-relaxed text-[var(--csc-ink)] ${compact ? 'text-[13px]' : ''}`}>
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      {reply.keyPoints.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {reply.keyPoints.map((point) => (
            <li key={point} className="flex items-start gap-2 text-xs leading-relaxed text-[var(--csc-muted)]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--csc-accent-2)]" aria-hidden="true" />
              <span className="min-w-0">{point}</span>
            </li>
          ))}
        </ul>
      )}
      {reply.quiz && <GuidedQuizCard quiz={reply.quiz} />}
      {reply.resources.length > 0 && (
        <div className="mt-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
            Grounded in
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {reply.resources.map((resource) => {
              const Icon = GUIDED_RESOURCE_ICONS[resource.kind] ?? BookOpen;
              return (
                <Link
                  key={resource.href}
                  href={resource.href}
                  className="group inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_36%,transparent)] px-3 py-1.5 text-xs font-bold text-[var(--csc-ink)] transition-colors hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))]"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--csc-accent-2)]" aria-hidden="true" />
                  <span className="truncate">{resource.title}</span>
                  {!compact && (
                    <span className="hidden shrink-0 font-mono text-[9px] font-medium text-[var(--csc-muted)] sm:inline">
                      {resource.meta}
                    </span>
                  )}
                  <ArrowUpRight className="h-3 w-3 shrink-0 text-[var(--csc-muted)]" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
      {reply.followUps.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {reply.followUps.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={disabled}
              onClick={() => onFollowUp(prompt)}
              className="rounded-full border border-[var(--csc-line)] px-2.5 py-1 text-[11px] font-semibold text-[var(--csc-muted)] transition-colors hover:border-[var(--csc-line-strong)] hover:text-[var(--csc-ink)] disabled:opacity-40"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
