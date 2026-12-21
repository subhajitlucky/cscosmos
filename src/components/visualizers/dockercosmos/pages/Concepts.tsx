'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Circle, CircleCheck, Filter, Search, X } from 'lucide-react';
import {
  DOCKER_PHASES,
  DOCKER_TOPICS,
  type DockerDifficulty,
  type DockerPhaseId,
} from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_learn_progress';
const LEVELS: ('all' | DockerDifficulty)[] = ['all', 'starter', 'intermediate', 'advanced'];

export default function Concepts() {
  const { solved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<'all' | DockerPhaseId>('all');
  const [level, setLevel] = useState<'all' | DockerDifficulty>('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return DOCKER_TOPICS.filter((topic) => {
      const inPhase = phase === 'all' || topic.phase === phase;
      const inLevel = level === 'all' || topic.difficulty === level;
      const inQuery =
        needle.length === 0 ||
        [topic.title, topic.summary, topic.category, topic.kicker, topic.phase]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return inPhase && inLevel && inQuery;
    });
  }, [level, phase, query]);

  const reviewed = DOCKER_TOPICS.filter((topic) => Boolean(solved[topic.id])).length;

  return (
    <div className="dd-container dd-page">
      <header className="dd-page-head dd-concepts-head">
        <div>
          <p className="dd-kicker">Drawing register · 12 exploded plates</p>
          <h1 className="dd-h1 dd-h1-sm">The container parts index.</h1>
          <p className="dd-lede">
            Every plate is a numbered teardown: what the mechanism means, how the loop runs under the
            hood, a real artifact, a live bench model, a failure signature, and an acceptance test.
          </p>
        </div>
        <div className="dd-register-stamp">
          <span className="dd-micro">Register status</span>
          <strong>{reviewed}<small> / {DOCKER_TOPICS.length} reviewed</small></strong>
          <div className="dd-segment-bar" aria-hidden="true">
            {DOCKER_TOPICS.map((topic) => <span key={topic.id} className={solved[topic.id] ? 'is-on' : ''} />)}
          </div>
        </div>
      </header>

      <section className="dd-register-filter" aria-label="Drawing register filters">
        <div className="dd-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="dd-concept-search" className="dd-visually-hidden">Search plates</label>
          <input
            id="dd-concept-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search OOM, OverlayFS, veth, PID 1, signal, volume…"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear plate search">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="dd-filter-chips" role="group" aria-label="Filter by chapter">
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          <button type="button" className={phase === 'all' ? 'is-active' : ''} aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>All chapters</button>
          {DOCKER_PHASES.map((item) => (
            <button key={item.id} type="button" className={phase === item.id ? 'is-active' : ''} aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>
              {item.number} · {item.name}
            </button>
          ))}
        </div>
        <div className="dd-filter-chips" role="group" aria-label="Filter by difficulty">
          {LEVELS.map((item) => (
            <button key={item} type="button" className={level === item ? 'is-active' : ''} aria-pressed={level === item} onClick={() => setLevel(item)}>
              {item === 'all' ? 'All levels' : item}
            </button>
          ))}
        </div>
        <div className="dd-register-count" role="status" aria-live="polite">
          <span>{filtered.length} / {DOCKER_TOPICS.length} plates drawn</span>
          {(query || phase !== 'all' || level !== 'all') && (
            <button type="button" className="dd-text-btn" onClick={() => { setQuery(''); setPhase('all'); setLevel('all'); }}>Clear filters</button>
          )}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="dd-empty">
          <h2>No plate matches those filters.</h2>
          <p>Try a mechanism like “OOM”, “overlay”, “DNS” or clear the register filters.</p>
          <button type="button" className="dd-btn dd-btn-outline" onClick={() => { setQuery(''); setPhase('all'); setLevel('all'); }}>Reset register</button>
        </div>
      ) : (
        <div className="dd-plate-grid">
          {filtered.map((topic) => {
            const done = Boolean(solved[topic.id]);
            const chapter = DOCKER_PHASES.find((item) => item.id === topic.phase);
            return (
              <article key={topic.id} className={`dd-plate-card${done ? ' is-done' : ''}`}>
                <div className="dd-plate-card-band">
                  <span className="dd-plate-fig">FIG. {String(topic.number).padStart(2, '0')}</span>
                  <span>{chapter?.number} / {chapter?.name}</span>
                  {done && <span className="dd-plate-reviewed"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Reviewed</span>}
                </div>
                <div className="dd-plate-card-body">
                  <div className="dd-plate-tags">
                    <span>{topic.category}</span>
                    <span>{topic.difficulty}</span>
                    <span>{topic.minutes} min</span>
                  </div>
                  <h2><Link href={`${BASE}/concepts/${topic.id}`}>{topic.title}</Link></h2>
                  <p>{topic.summary}</p>
                  <div className="dd-plate-card-foot">
                    <div className="dd-plate-taglist">
                      {[topic.category, topic.phase, topic.difficulty].map((tag) => <code key={tag}>{tag}</code>)}
                    </div>
                    <div className="dd-plate-card-actions">
                      <button
                        type="button"
                        className="dd-check-square"
                        onClick={() => toggleSolved(topic.id)}
                        aria-pressed={done}
                        aria-label={`${done ? 'Mark plate unreviewed' : 'Mark plate reviewed'}: ${topic.title}`}
                      >
                        {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                      </button>
                      <Link href={`${BASE}/concepts/${topic.id}`} className="dd-plate-open" aria-label={`Open plate: ${topic.title}`}>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
