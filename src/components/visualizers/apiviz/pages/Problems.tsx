'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Gavel,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  API_REVIEW_CASES,
  API_REVIEW_CATEGORIES,
  type ApiReviewCategory,
} from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'apiviz_contract_review_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | ApiReviewCategory>('All');
  const [activeId, setActiveId] = useState(API_REVIEW_CASES[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'approved' | 'rejected'>('idle');

  const filtered = useMemo(
    () => API_REVIEW_CASES.filter((item) => category === 'All' || item.category === category),
    [category],
  );
  const active =
    API_REVIEW_CASES.find((item) => item.id === activeId) ?? API_REVIEW_CASES[0];
  const isSolved = Boolean(solved[active.id]);
  const percent = Math.round((solvedCount / API_REVIEW_CASES.length) * 100);

  const choose = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const rule = () => {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('approved');
      markSolved(active.id);
    } else {
      setVerdict('rejected');
    }
  };

  const nextCase = () => {
    const index = filtered.findIndex((item) => item.id === active.id);
    const next =
      filtered.slice(index + 1).find((item) => !solved[item.id]) ??
      filtered.find((item) => !solved[item.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)];
    if (next) choose(next.id);
  };

  return (
    <div className="space-y-8 pb-20">
      <header className="space-y-5 border-b-2 border-cyan-400/15 pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-cyan-400">
            <ClipboardCheck className="h-3.5 w-3.5" /> Contract review board
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400/60">
            {API_REVIEW_CASES.length} production rulings
          </span>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div className="space-y-3">
            <h1 className="text-4xl font-black uppercase italic leading-[0.95] tracking-tighter text-[#d6f5f5] sm:text-5xl">
              API Design <span className="text-cyan-400">Review Board</span>
            </h1>
            <p className="max-w-2xl text-sm font-medium leading-relaxed text-cyan-400/70 sm:text-base">
              Review real contract disputes — retries, pagination drift, caching leaks, GraphQL cost,
              webhook forgery, CORS, and token refresh races. Pick the ruling that holds up in
              production, then copy the guardrail into your design doc.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/apiviz/learn"
                className="inline-flex items-center gap-2 border border-cyan-400/30 px-4 py-2 text-xs font-black uppercase tracking-widest text-cyan-400 transition-colors hover:border-cyan-400 hover:bg-cyan-400/10"
              >
                Learning path
              </Link>
              <Link
                href="/apiviz/cheatsheet"
                className="inline-flex items-center gap-2 border border-cyan-400/30 px-4 py-2 text-xs font-black uppercase tracking-widest text-cyan-400 transition-colors hover:border-cyan-400 hover:bg-cyan-400/10"
              >
                Cheat sheet
              </Link>
              <Link
                href="/apiviz/playground"
                className="inline-flex items-center gap-2 border border-cyan-400/30 px-4 py-2 text-xs font-black uppercase tracking-widest text-cyan-400 transition-colors hover:border-cyan-400 hover:bg-cyan-400/10"
              >
                Playground
              </Link>
            </div>
          </div>

          <div className="border-2 border-cyan-400/20 bg-black/50 p-4">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400/70">
              <span>Board record</span>
              <span className="text-cyan-400">
                {hydrated ? `${solvedCount}/${API_REVIEW_CASES.length}` : '—'}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-cyan-400/10">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-cyan-400/50">
              <span>Saved in browser</span>
              {solvedCount > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1 text-cyan-400/70 hover:text-cyan-400"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {(['All', ...API_REVIEW_CATEGORIES] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => {
              setCategory(item);
              const first = API_REVIEW_CASES.find(
                (entry) => item === 'All' || entry.category === item,
              );
              if (first) choose(first.id);
            }}
            className={`border px-3 py-1.5 text-[11px] font-black uppercase tracking-widest transition-colors ${
              category === item
                ? 'border-cyan-400 bg-cyan-400 text-black'
                : 'border-cyan-400/20 bg-black/30 text-cyan-400/60 hover:border-cyan-400/60 hover:text-cyan-400'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-2">
          {filtered.map((item) => {
            const isActive = item.id === active.id;
            const done = Boolean(solved[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => choose(item.id)}
                className={`w-full border-2 p-3.5 text-left transition-colors ${
                  isActive
                    ? 'border-cyan-400 bg-cyan-400/10'
                    : 'border-cyan-400/10 bg-black/30 hover:border-cyan-400/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] font-black uppercase tracking-[0.2em] text-cyan-400/70">
                    {item.category}
                  </span>
                  {done && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                </div>
                <div className="mt-1.5 text-xs font-bold leading-snug text-[#d6f5f5]">
                  {item.title}
                </div>
                <div className="mt-1 font-mono text-[10px] text-cyan-400/50">
                  {item.difficulty}
                </div>
              </button>
            );
          })}
        </aside>

        <article className="min-w-0 space-y-5 border-2 border-cyan-400/20 bg-black/40 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-cyan-400">
              <Gavel className="h-3.5 w-3.5" /> {active.category}
            </span>
            <span className="border border-pink-500/30 bg-pink-500/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-pink-400">
              {active.difficulty}
            </span>
            {isSolved && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> Ruling recorded
              </span>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#d6f5f5] sm:text-3xl">
              {active.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-cyan-400/75">{active.problem}</p>
          </div>

          <div className="overflow-hidden border border-cyan-400/20 bg-black/60">
            <div className="flex items-center gap-2 border-b border-cyan-400/15 px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400/60">
              <Terminal className="h-3.5 w-3.5" /> Request under review
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-cyan-100">
              <code>{active.request}</code>
            </pre>
          </div>

          <fieldset className="space-y-2.5">
            <legend className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-cyan-400/70">
              Select the ruling that ships
            </legend>
            {active.options.map((option, index) => {
              const isSelected = selected === index;
              const approved = verdict === 'approved' && isSelected;
              const rejected = verdict === 'rejected' && isSelected;
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-3 border p-3.5 text-xs leading-relaxed transition-colors sm:text-sm ${
                    approved
                      ? 'border-emerald-400 bg-emerald-500/10 text-[#d6f5f5]'
                      : rejected
                        ? 'border-rose-400 bg-rose-500/10 text-[#d6f5f5]'
                        : isSelected
                          ? 'border-cyan-400 bg-cyan-400/10 text-[#d6f5f5]'
                          : 'border-cyan-400/15 bg-black/30 text-cyan-100/85 hover:border-cyan-400/50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`apiviz-review-${active.id}`}
                    value={index}
                    checked={isSelected}
                    onChange={() => {
                      setSelected(index);
                      setVerdict('idle');
                    }}
                    className="mt-1 h-4 w-4 accent-[#22d3ee]"
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={rule}
              disabled={selected === null}
              className="inline-flex items-center gap-2 bg-cyan-400 px-5 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-black transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Gavel className="h-4 w-4" /> Record ruling
            </button>
            {verdict === 'approved' && (
              <button
                type="button"
                onClick={nextCase}
                className="inline-flex items-center gap-2 border border-cyan-400/40 px-5 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-cyan-400 hover:bg-cyan-400/10"
              >
                Next review <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {verdict === 'rejected' && (
            <div
              role="status"
              className="flex items-start gap-2 border border-rose-400/50 bg-rose-500/10 p-4 text-sm text-rose-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>
                That ruling would not survive production traffic. Re-examine the failure mode and
                choose the contract that contains it.
              </span>
            </div>
          )}

          {verdict === 'approved' && (
            <div
              role="status"
              className="space-y-3 border border-emerald-400/50 bg-emerald-500/10 p-4"
            >
              <p className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Ruling approved
              </p>
              <p className="text-sm leading-relaxed text-[#d6f5f5]">{active.explanation}</p>
              <div className="flex items-start gap-2 border border-cyan-400/20 bg-black/40 p-3 text-xs leading-relaxed text-cyan-100/85">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>
                  <strong className="text-cyan-400">Guardrail:</strong> {active.guardrail}
                </span>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
