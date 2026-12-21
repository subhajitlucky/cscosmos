'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_PHASES,
  type SupplyPhaseId,
} from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'supplychain_learn_progress';

export default function Concepts() {
  const { solved } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'all' | SupplyPhaseId>('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SUPPLY_CONCEPTS.filter((concept) => {
      const matchesPhase = phaseFilter === 'all' || concept.phase === phaseFilter;
      const matchesQuery =
        needle.length === 0 ||
        [
          concept.title,
          concept.summary,
          concept.definition,
          concept.kicker,
          concept.mentalModel,
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return matchesPhase && matchesQuery;
    });
  }, [phaseFilter, query]);

  const doneCount = SUPPLY_CONCEPTS.filter((concept) => Boolean(solved[concept.id])).length;

  return (
    <div className="sc-container sc-stack" style={{ gap: '1.25rem' }}>
      <section className="sc-stack" style={{ gap: '0.65rem' }}>
        <div className="sc-row">
          <span className="sc-badge sc-badge-ochre">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Evidence catalog
          </span>
          <span className="sc-badge">
            {doneCount}/{SUPPLY_CONCEPTS.length} reviewed locally
          </span>
        </div>
        <h1 className="sc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)' }}>
          Concept dossiers
        </h1>
        <p className="sc-lede">
          Twelve working dossiers arranged from attack surface to recovery. Search by term, filter by
          custody phase, then open a dossier for its mental model, artifact example, and interactive
          evidence widget.
        </p>
      </section>

      <section className="sc-card sc-card-flat">
        <div className="sc-row" style={{ alignItems: 'flex-end' }}>
          <div className="sc-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="supplychain-concept-search" className="sc-visually-hidden">
              Search concept dossiers
            </label>
            <input
              id="supplychain-concept-search"
              type="search"
              className="sc-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search SBOM, Sigstore, Rekor, SLSA, fork, VEX…"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="sc-btn sc-btn-ghost sc-btn-sm"
                style={{ position: 'absolute', right: '0.25rem', top: '50%', transform: 'translateY(-50%)' }}
                aria-label="Clear concept search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="sc-row" style={{ gap: '0.4rem' }} aria-label="Filter by phase">
            <SlidersHorizontal className="h-4 w-4 sc-muted" aria-hidden="true" />
            <button
              type="button"
              className="sc-pill"
              aria-pressed={phaseFilter === 'all'}
              onClick={() => setPhaseFilter('all')}
            >
              All ({SUPPLY_CONCEPTS.length})
            </button>
            {SUPPLY_PHASES.map((phase) => {
              const count = SUPPLY_CONCEPTS.filter((concept) => concept.phase === phase.id).length;
              return (
                <button
                  key={phase.id}
                  type="button"
                  className="sc-pill"
                  aria-pressed={phaseFilter === phase.id}
                  onClick={() => setPhaseFilter(phase.id)}
                >
                  {phase.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
        <p className="sc-small sc-muted" style={{ margin: '0.65rem 0 0' }} role="status" aria-live="polite">
          Showing {filtered.length} of {SUPPLY_CONCEPTS.length} dossiers
          {phaseFilter !== 'all'
            ? ` in ${SUPPLY_PHASES.find((phase) => phase.id === phaseFilter)?.name}`
            : ''}
          {query.trim() ? ` matching “${query.trim()}”` : ''}.
        </p>
      </section>

      {filtered.length === 0 ? (
        <div className="sc-empty">
          No dossier matches those filters. Try “SBOM”, “rekor”, “policy”, or clear the search.
          <div style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="sc-btn sc-btn-sm"
              onClick={() => {
                setQuery('');
                setPhaseFilter('all');
              }}
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="sc-card-grid">
          {filtered.map((concept) => {
            const done = Boolean(solved[concept.id]);
            const phase = SUPPLY_PHASES.find((item) => item.id === concept.phase);
            return (
              <Link
                key={concept.id}
                href={`/supplychain/concepts/${concept.id}`}
                className={`sc-concept-card${done ? ' is-done' : ''}`}
              >
                <div className="sc-concept-card-top">
                  <span className="sc-concept-number">
                    {String(concept.number).padStart(2, '0')} / {phase?.name ?? concept.phase}
                  </span>
                  {done ? (
                    <span className="sc-badge sc-badge-mint">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Reviewed
                    </span>
                  ) : (
                    <span className="sc-badge">{concept.difficulty}</span>
                  )}
                </div>
                <h2>{concept.title}</h2>
                <p>{concept.summary}</p>
                <div className="sc-concept-foot">
                  <span>{concept.minutes} min · {concept.kicker}</span>
                  <span className="sc-row" style={{ gap: '0.25rem', color: 'var(--sc-ochre)' }}>
                    Open dossier <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
