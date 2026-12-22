'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Library,
  Search,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CONCEPTS,
  MLAI_CHAPTERS,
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
  const hasFilters = chapter !== 'all' || difficulty !== 'All' || query.trim() !== '';

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.8rem, 4vw, 3rem)' }}>
      <header style={{ marginBottom: '1.5rem' }}>
        <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ alignItems: 'flex-end' }}>
          <div>
            <div className="ml-kicker">
              <Library className="h-3.5 w-3.5" aria-hidden="true" /> Curriculum library ·{' '}
              {CONCEPTS.length} dossiers
            </div>
            <h1 className="ml-h1" style={{ marginTop: '0.6rem', fontSize: 'clamp(2.1rem, 4.6vw, 3.4rem)' }}>
              The ML/AI engineering index.
            </h1>
            <p className="ml-lead" style={{ marginTop: '0.85rem', maxWidth: '44rem' }}>
              Every dossier has a mental model, a four-step mechanism, runnable code, failure
              modes to recognize in the wild, key terms, a quick check, and its own
              interactive instrument.
            </p>
          </div>
          <div className="ml-progress-panel" style={{ minWidth: 'min(100%, 230px)' }}>
            <div className="ml-mono-label">Reviewed</div>
            <div className="ml-row ml-between" style={{ alignItems: 'baseline', marginTop: '0.2rem' }}>
              <strong className="ml-font-mono" style={{ fontSize: '1.65rem', color: 'var(--ml-accent-text)' }}>
                {reviewedCount}/{CONCEPTS.length}
              </strong>
              <Link href={`${MLAI_BASE}/learn`} className="ml-link" style={{ fontSize: '0.74rem' }}>
                Guided path →
              </Link>
            </div>
            <div className="ml-progress" style={{ marginTop: '0.45rem' }}>
              <span style={{ width: `${(reviewedCount / CONCEPTS.length) * 100}%` }} />
            </div>
          </div>
        </div>

        <div
          className="ml-card-flat"
          style={{
            marginTop: '1.25rem',
            padding: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              className="h-4 w-4"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '0.7rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ml-muted)',
              }}
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search 30 dossiers — try leakage, LoRA, drift, calibration..."
              aria-label="Search dossiers"
              className="ml-input"
              style={{ paddingLeft: '2.15rem', paddingRight: '2.2rem' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: '0.55rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--ml-muted)',
                  cursor: 'pointer',
                  padding: '0.2rem',
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="ml-row ml-wrap ml-gap-sm" style={{ alignItems: 'center' }}>
            <span className="ml-mono-label">Chapter</span>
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
          <div className="ml-row ml-wrap ml-gap-sm" style={{ alignItems: 'center' }}>
            <span className="ml-mono-label">Level</span>
            <div className="ml-row ml-wrap ml-gap-xs" role="group" aria-label="Filter by difficulty">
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
            <span className="ml-mono-label" style={{ marginLeft: 'auto' }}>
              Showing {filtered.length} of {CONCEPTS.length}
            </span>
          </div>
        </div>
      </header>

      {filtered.length > 0 ? (
        <div className="ml-grid-3">
          {filtered.map((concept) => {
            const chapterMeta = getChapter(concept.chapter);
            const isReviewed = progress.reviewed.includes(concept.id);
            return (
              <Link
                key={concept.id}
                href={`${MLAI_BASE}/concepts/${concept.id}`}
                className="ml-concept-card"
                data-testid="concept-card"
              >
                <div className="ml-between ml-row ml-gap-sm">
                  <span className="ml-mono-label" style={{ color: 'var(--ml-accent-text)' }}>
                    {String(chapterMeta.number).padStart(2, '0')} · {chapterMeta.title}
                  </span>
                  {isReviewed && (
                    <CheckCircle2 className="ml-ok h-4 w-4" aria-label="Reviewed" />
                  )}
                </div>
                <h2 style={{ fontSize: '1.05rem', letterSpacing: '-0.025em' }}>
                  {concept.title}
                </h2>
                <p className="ml-body" style={{ fontSize: '0.82rem' }}>
                  {concept.summary}
                </p>
                <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: 'auto', paddingTop: '0.65rem' }}>
                  <span className="ml-chip">{concept.difficulty}</span>
                  <span className="ml-chip">{concept.minutes} min</span>
                  {concept.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="ml-chip ml-chip-teal">
                      #{tag}
                    </span>
                  ))}
                  <ArrowRight
                    className="h-4 w-4"
                    aria-hidden="true"
                    style={{ marginLeft: 'auto', color: 'var(--ml-muted)' }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div
          className="ml-card"
          style={{
            padding: '2.5rem 1.5rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.6rem',
          }}
        >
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

      {hasFilters && filtered.length > 0 && (
        <button
          type="button"
          className="ml-btn ml-btn-sm ml-btn-ghost"
          style={{ marginTop: '1rem' }}
          onClick={() => {
            setChapter('all');
            setDifficulty('All');
            setQuery('');
          }}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
