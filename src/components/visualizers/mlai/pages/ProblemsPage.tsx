'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardList, Search, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  MLAI_PROBLEMS,
  getProblemProgressLabel,
} from '../data/problems';
import { MLAI_CHAPTERS, getChapter, type MlChapterId } from '../data/concepts';
import { MLAI_BASE } from '../lib/routes';
import { useProblemProgress } from '../lib/progress';

export default function ProblemsPage() {
  const [chapter, setChapter] = useState<'all' | MlChapterId>('all');
  const [query, setQuery] = useState('');
  const { progress, resetProblems } = useProblemProgress();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MLAI_PROBLEMS.filter((problem) => {
      const matchesChapter = chapter === 'all' || problem.chapter === chapter;
      const matchesQuery =
        !q ||
        problem.title.toLowerCase().includes(q) ||
        problem.category.toLowerCase().includes(q) ||
        problem.situation.toLowerCase().includes(q);
      return matchesChapter && matchesQuery;
    });
  }, [chapter, query]);

  const solvedCount = MLAI_PROBLEMS.filter((problem) =>
    progress.solved.includes(problem.id),
  ).length;

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.8rem, 4vw, 3rem)' }}>
      <header style={{ marginBottom: '1.6rem' }}>
        <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ alignItems: 'flex-end' }}>
          <div style={{ maxWidth: '46rem' }}>
            <div className="ml-kicker">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Incident desk · 12 case files
            </div>
            <h1 className="ml-h1" style={{ marginTop: '0.6rem', fontSize: 'clamp(2.1rem, 4.6vw, 3.5rem)' }}>
              Read the evidence. Name the failure.
            </h1>
            <p className="ml-lead" style={{ marginTop: '0.85rem' }}>
              Each case is distilled from a classic ML/AI production failure: leaked features,
              skewed serving, unstable training, broken retrieval, runaway agents, silent
              drift, and experiments that lie. Diagnose from evidence, then review the fix
              playbook.
            </p>
          </div>
          <div className="ml-progress-panel" style={{ minWidth: 'min(100%, 230px)' }}>
            <div className="ml-mono-label">Case files solved</div>
            <div className="ml-row ml-between" style={{ alignItems: 'baseline', marginTop: '0.2rem' }}>
              <strong className="ml-font-mono" style={{ fontSize: '1.65rem', color: 'var(--ml-accent-text)' }}>
                {solvedCount}/{MLAI_PROBLEMS.length}
              </strong>
              {solvedCount > 0 && (
                <button
                  type="button"
                  className="ml-btn ml-btn-ghost ml-btn-sm"
                  onClick={resetProblems}
                >
                  Reset
                </button>
              )}
            </div>
            <div className="ml-progress" style={{ marginTop: '0.45rem' }}>
              <span style={{ width: `${(solvedCount / MLAI_PROBLEMS.length) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="ml-card-flat" style={{ padding: '0.85rem', marginTop: '1.2rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search className="h-4 w-4" aria-hidden="true" style={{ position: 'absolute', left: '0.7rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ml-muted)' }} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search incidents — leakage, RAG, drift, cost..."
              aria-label="Search incident files"
              className="ml-input"
              style={{ paddingLeft: '2.15rem' }}
            />
          </div>
          <div className="ml-row ml-wrap ml-gap-xs" role="group" aria-label="Filter by chapter">
            <button
              type="button"
              className={cn('ml-tab', chapter === 'all' && 'is-active')}
              aria-pressed={chapter === 'all'}
              onClick={() => setChapter('all')}
            >
              All
            </button>
            {MLAI_CHAPTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn('ml-tab', chapter === item.id && 'is-active')}
                aria-pressed={chapter === item.id}
                onClick={() => setChapter(item.id)}
              >
                {String(item.number).padStart(2, '0')} {item.title.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="ml-grid-2">
        {filtered.map((problem, index) => {
          const solved = progress.solved.includes(problem.id);
          const selected = progress.answers[problem.id];
          const stateLabel = getProblemProgressLabel(problem, solved, selected);
          return (
            <Link
              key={problem.id}
              href={`${MLAI_BASE}/problems/${problem.id}`}
              className="ml-card ml-card-tick ml-card-hover"
              style={{
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
                borderColor: solved ? 'var(--ml-ok-line)' : undefined,
              }}
            >
              <div className="ml-between ml-row ml-wrap ml-gap-sm">
                <span className="ml-mono-label" style={{ color: 'var(--ml-accent-text)' }}>
                  Case {String(index + 1).padStart(2, '0')} · {getChapter(problem.chapter).label}
                </span>
                <span className={cn('ml-chip', solved ? 'ml-chip-ok' : stateLabel !== 'Not started' ? 'ml-chip-warn' : '')}>
                  {solved && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                  {stateLabel}
                </span>
              </div>
              <h2 className="ml-h3" style={{ fontSize: '1.12rem' }}>
                {problem.title}
              </h2>
              <p className="ml-body" style={{ fontSize: '0.84rem' }}>
                {problem.situation}
              </p>
              <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: 'auto', paddingTop: '0.45rem' }}>
                <span className="ml-chip ml-chip-accent">{problem.category}</span>
                <span className="ml-chip">{problem.difficulty}</span>
                <span className="ml-chip">{problem.minutes} min</span>
                <ArrowRight className="h-4 w-4 ml-muted" aria-hidden="true" style={{ marginLeft: 'auto' }} />
              </div>
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="ml-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <ClipboardList className="h-7 w-7 ml-muted" aria-hidden="true" />
          <h2 className="ml-h3" style={{ marginTop: '0.6rem' }}>
            No incident files match
          </h2>
          <button
            type="button"
            className="ml-btn ml-btn-primary ml-btn-sm"
            style={{ marginTop: '0.8rem' }}
            onClick={() => {
              setChapter('all');
              setQuery('');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
