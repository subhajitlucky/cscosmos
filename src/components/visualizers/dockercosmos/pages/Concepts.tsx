'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CircleCheck,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  DOCKER_TOPICS,
  DOCKER_PHASES,
  type DockerPhaseId,
} from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_learn_progress';

export default function Concepts() {
  const { solved } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'all' | DockerPhaseId>('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return DOCKER_TOPICS.filter((topic) => {
      const matchesPhase = phaseFilter === 'all' || topic.phase === phaseFilter;
      const matchesQuery =
        needle.length === 0 ||
        [topic.title, topic.summary, topic.definition, topic.mentalModel, topic.category]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return matchesPhase && matchesQuery;
    });
  }, [phaseFilter, query]);

  const doneCount = DOCKER_TOPICS.filter((topic) => Boolean(solved[topic.id])).length;

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.15rem' }}>
      <section className="dc-stack" style={{ gap: '0.6rem' }}>
        <div className="dc-row">
          <span className="dc-badge dc-badge-primary">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Container yard catalog
          </span>
          <span className="dc-badge">{doneCount}/{DOCKER_TOPICS.length} reviewed locally</span>
        </div>
        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.95rem)' }}>
          Container dossiers
        </h1>
        <p className="dc-lede">
          Twelve working dossiers from Linux isolation and cgroups to OverlayFS, BuildKit, Docker
          networking, hardening, signals, Compose, and evidence-first debugging. Search by term or
          filter by engine phase.
        </p>
      </section>

      <section className="dc-card dc-card-flat">
        <div className="dc-row" style={{ alignItems: 'flex-end' }}>
          <div className="dc-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="dockercosmos-concept-search" className="dc-visually-hidden">
              Search container dossiers
            </label>
            <input
              id="dockercosmos-concept-search"
              type="search"
              className="dc-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search OOM, OverlayFS, veth, DNS, PID 1, Compose…"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="dc-btn dc-btn-ghost dc-btn-sm"
                style={{ position: 'absolute', right: '0.25rem', top: '50%', transform: 'translateY(-50%)' }}
                aria-label="Clear concept search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="dc-filter-row" aria-label="Filter dossiers by phase">
            <SlidersHorizontal className="h-4 w-4 dc-muted" aria-hidden="true" />
            <button
              type="button"
              className="dc-pill"
              aria-pressed={phaseFilter === 'all'}
              onClick={() => setPhaseFilter('all')}
            >
              All ({DOCKER_TOPICS.length})
            </button>
            {DOCKER_PHASES.map((phase) => (
              <button
                key={phase.id}
                type="button"
                className="dc-pill"
                aria-pressed={phaseFilter === phase.id}
                onClick={() => setPhaseFilter(phase.id)}
              >
                {phase.name} ({DOCKER_TOPICS.filter((topic) => topic.phase === phase.id).length})
              </button>
            ))}
          </div>
        </div>
        <p className="dc-small dc-muted" style={{ margin: '0.6rem 0 0' }} role="status" aria-live="polite">
          Showing {filtered.length} of {DOCKER_TOPICS.length} dossiers
          {phaseFilter !== 'all'
            ? ` in ${DOCKER_PHASES.find((phase) => phase.id === phaseFilter)?.name}`
            : ''}
          {query.trim() ? ` matching “${query.trim()}”` : ''}.
        </p>
      </section>

      {filtered.length === 0 ? (
        <div className="dc-empty">
          No dossier matches those filters. Try “OOM”, “overlay”, “DNS”, or clear the search.
          <div style={{ marginTop: '0.7rem' }}>
            <button
              type="button"
              className="dc-btn dc-btn-sm"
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
        <div className="dc-card-grid">
          {filtered.map((topic) => {
            const done = Boolean(solved[topic.id]);
            const phase = DOCKER_PHASES.find((item) => item.id === topic.phase);
            return (
              <Link
                key={topic.id}
                href={`/dockercosmos/concepts/${topic.id}`}
                className={`dc-concept-card${done ? ' is-done' : ''}`}
              >
                <div className="dc-concept-card-top">
                  <span className="dc-concept-number">
                    {String(topic.number).padStart(2, '0')} / {phase?.name ?? topic.phase}
                  </span>
                  {done ? (
                    <span className="dc-badge dc-badge-teal">
                      <CircleCheck className="h-3 w-3" aria-hidden="true" />
                      Reviewed
                    </span>
                  ) : (
                    <span className="dc-badge">{topic.difficulty}</span>
                  )}
                </div>
                <h2>{topic.title}</h2>
                <p>{topic.summary}</p>
                <div className="dc-concept-foot">
                  <span>{topic.minutes} min · {topic.kicker}</span>
                  <span className="dc-row" style={{ gap: '0.25rem', color: 'var(--dc-primary)' }}>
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
