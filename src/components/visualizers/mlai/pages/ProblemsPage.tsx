'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ClipboardList, Search, ShieldAlert } from 'lucide-react';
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
    <div className="ml-container" style={{ paddingBlock: 'clamp(2.2rem, 4.5vw, 3.6rem)' }}>
      <header>
        <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ alignItems: 'flex-end' }}>
          <div style={{ maxWidth: '48rem', flex: '1 1 560px', minWidth: 0 }}>
            <p className="ml-kicker">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Incident desk · 12
              case files
            </p>
            <h1
              className="ml-h1"
              style={{ marginTop: '0.6rem', fontSize: 'clamp(2.25rem, 4.8vw, 3.6rem)' }}
            >
              Read the evidence. Name the failure.
            </h1>
            <p className="ml-lead" style={{ marginTop: '0.9rem' }}>
              Each case is distilled from a classic ML/AI production failure: leaked features,
              skewed serving, unstable training, broken retrieval, runaway agents, silent
              drift, and experiments that lie. Diagnose from evidence, then review the fix
              playbook.
            </p>
          </div>

          <div className="ml-index-progress">
            <span className="ml-kicker">Case files solved</span>
            <div className="ml-row ml-between" style={{ alignItems: 'baseline', gap: '1rem' }}>
              <strong className="ml-progress-number" style={{ fontSize: '1.8rem' }}>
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
            <div
              className="ml-progress"
              role="progressbar"
              aria-label="Incident files solved"
              aria-valuemin={0}
              aria-valuemax={MLAI_PROBLEMS.length}
              aria-valuenow={solvedCount}
              style={{ marginTop: '0.5rem' }}
            >
              <span style={{ width: `${(solvedCount / MLAI_PROBLEMS.length) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="ml-index-controls">
          <div className="ml-index-search">
            <Search className="ml-index-search-icon h-4 w-4" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search incidents — leakage, RAG, drift, cost…"
              aria-label="Search incident files"
              className="ml-input"
            />
          </div>
          <div className="ml-filter-row">
            <span className="ml-filter-label">Chapter</span>
            <div className="ml-filter-group" role="group" aria-label="Filter by chapter">
              <button
                type="button"
                className={cn('ml-tab', chapter === 'all' && 'is-active')}
                aria-pressed={chapter === 'all'}
                onClick={() => setChapter('all')}
              >
                All chapters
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
        </div>
      </header>

      {filtered.length > 0 ? (
        <>
          <p className="ml-index-count">
            Showing {filtered.length} of {MLAI_PROBLEMS.length} incident files
          </p>
          <div className="ml-problem-grid">
            {filtered.map((problem, index) => {
              const solved = progress.solved.includes(problem.id);
              const selected = progress.answers[problem.id];
              const stateLabel = getProblemProgressLabel(problem, solved, selected);
              const chapterMeta = getChapter(problem.chapter);
              return (
                <Link
                  key={problem.id}
                  href={`${MLAI_BASE}/problems/${problem.id}`}
                  className={cn('ml-problem-card', solved && 'is-solved')}
                >
                  <span className="ml-problem-meta">
                    <span>
                      Case {String(index + 1).padStart(2, '0')} · {chapterMeta.label}
                    </span>
                    <span
                      className={cn(
                        'ml-problem-state',
                        solved
                          ? 'is-solved'
                          : stateLabel !== 'Not started'
                            ? 'is-attempted'
                            : '',
                      )}
                    >
                      {solved && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      {stateLabel}
                    </span>
                  </span>
                  <h2 className="ml-problem-title">{problem.title}</h2>
                  <p className="ml-problem-summary">{problem.situation}</p>
                  <span className="ml-problem-foot">
                    <span>{problem.category}</span>
                    <span>
                      {problem.difficulty} · {problem.minutes} min
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <div className="ml-empty-state">
          <ClipboardList className="h-7 w-7 ml-muted" aria-hidden="true" />
          <h2 className="ml-h3">No incident files match</h2>
          <button
            type="button"
            className="ml-btn ml-btn-primary ml-btn-sm"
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
