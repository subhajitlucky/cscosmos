'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Library, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CONCEPTS,
  getChapter,
  type MlChapterId,
  type MlDifficulty,
} from '../data/concepts';
import { MLAI_BASE } from '../lib/routes';
import { useMlaiProgress } from '../lib/progress';

const DIFFICULTIES: Array<'All' | MlDifficulty> = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

const CHAPTER_FILTERS: Array<{ id: 'all' | MlChapterId; label: string }> = [
  { id: 'all', label: 'All chapters' },
  { id: 'framing', label: '01 Framing' },
  { id: 'classical', label: '02 Models' },
  { id: 'deep', label: '03 Deep' },
  { id: 'llm', label: '04 LLM' },
  { id: 'production', label: '05 Production' },
];

export default function ConceptsPage() {
  const [chapter, setChapter] = useState<'all' | MlChapterId>('all');
  const [difficulty, setDifficulty] = useState<'All' | MlDifficulty>('All');
  const [query, setQuery] = useState('');
  const { progress } = useMlaiProgress();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CONCEPTS.filter((concept) => {
      const chapterMeta = getChapter(concept.chapter);
      const matchesChapter = chapter === 'all' || concept.chapter === chapter;
      const matchesDifficulty =
        difficulty === 'All' || concept.difficulty === difficulty;
      const matchesQuery =
        !q ||
        concept.title.toLowerCase().includes(q) ||
        concept.summary.toLowerCase().includes(q) ||
        concept.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        chapterMeta.title.toLowerCase().includes(q);
      return matchesChapter && matchesDifficulty && matchesQuery;
    });
  }, [chapter, difficulty, query]);

  const reviewedCount = CONCEPTS.filter((concept) =>
    progress.reviewed.includes(concept.id),
  ).length;

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(2.2rem, 4.5vw, 3.6rem)' }}>
      <header>
        <div
          className="ml-between ml-row ml-wrap ml-gap-md"
          style={{ alignItems: 'flex-end' }}
        >
          <div style={{ flex: '1 1 560px', minWidth: 0 }}>
            <p className="ml-kicker">
              <Library className="h-3.5 w-3.5" aria-hidden="true" /> Curriculum library ·{' '}
              {CONCEPTS.length} dossiers
            </p>
            <h1
              className="ml-h1"
              style={{ marginTop: '0.6rem', fontSize: 'clamp(2.25rem, 4.8vw, 3.6rem)' }}
            >
              The ML/AI engineering index.
            </h1>
            <p className="ml-lead" style={{ marginTop: '0.9rem', maxWidth: '48rem' }}>
              Every dossier has a mental model, a four-step mechanism, runnable code, failure
              modes to recognize in the wild, key terms, a quick check, and its own
              interactive instrument.
            </p>
          </div>

          <div className="ml-index-progress">
            <span className="ml-kicker">Reviewed</span>
            <div className="ml-row ml-between" style={{ alignItems: 'baseline', gap: '1rem' }}>
              <strong className="ml-progress-number" style={{ fontSize: '1.8rem' }}>
                {reviewedCount}/{CONCEPTS.length}
              </strong>
              <Link href={`${MLAI_BASE}/learn`} className="ml-text-link">
                Guided path
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div
              className="ml-progress"
              role="progressbar"
              aria-label="Dossiers reviewed"
              aria-valuemin={0}
              aria-valuemax={CONCEPTS.length}
              aria-valuenow={reviewedCount}
              style={{ marginTop: '0.5rem' }}
            >
              <span style={{ width: `${(reviewedCount / CONCEPTS.length) * 100}%` }} />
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
              placeholder="Search 30 dossiers — try leakage, LoRA, drift, calibration…"
              aria-label="Search dossiers"
              className="ml-input"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="ml-index-clear"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="ml-filter-row">
            <span className="ml-filter-label">Chapter</span>
            <div className="ml-filter-group" role="group" aria-label="Filter by chapter">
              {CHAPTER_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn('ml-tab', chapter === item.id && 'is-active')}
                  aria-pressed={chapter === item.id}
                  onClick={() => setChapter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-filter-row">
            <span className="ml-filter-label">Level</span>
            <div className="ml-filter-group" role="group" aria-label="Filter by difficulty">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  className={cn('ml-tab', difficulty === level && 'is-active')}
                  aria-pressed={difficulty === level}
                  onClick={() => setDifficulty(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {filtered.length > 0 ? (
        <>
          <p className="ml-index-count">
            Showing {filtered.length} of {CONCEPTS.length} dossiers
          </p>
          <div className="ml-index-grid">
            {filtered.map((concept) => {
              const chapterMeta = getChapter(concept.chapter);
              const isReviewed = progress.reviewed.includes(concept.id);
              return (
                <Link
                  key={concept.id}
                  href={`${MLAI_BASE}/concepts/${concept.id}`}
                  className="ml-index-card"
                  data-testid="concept-card"
                >
                  <span className="ml-index-meta">
                    <span>
                      {String(chapterMeta.number).padStart(2, '0')} · {chapterMeta.title}
                    </span>
                    {isReviewed && (
                      <CheckCircle2 className="ml-ok h-4 w-4" aria-label="Reviewed" />
                    )}
                  </span>
                  <h2 className="ml-index-title">{concept.title}</h2>
                  <p className="ml-index-summary">{concept.summary}</p>
                  <span className="ml-index-foot">
                    <span>
                      {concept.difficulty} · {concept.minutes} min
                    </span>
                    <span className="ml-index-tags">
                      {concept.tags.slice(0, 2).map((tag) => `#${tag}`).join('  ')}
                    </span>
                    <ArrowRight className="ml-index-arrow h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <div className="ml-empty-state">
          <BookOpen className="h-7 w-7 ml-muted" aria-hidden="true" />
          <h2 className="ml-h3">No dossiers match those filters</h2>
          <p className="ml-body" style={{ maxWidth: '28rem' }}>
            Try another term, chapter, or clear all filters to see the full curriculum.
          </p>
          <button
            type="button"
            className="ml-btn ml-btn-primary ml-btn-sm"
            onClick={() => {
              setChapter('all');
              setDifficulty('All');
              setQuery('');
            }}
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
