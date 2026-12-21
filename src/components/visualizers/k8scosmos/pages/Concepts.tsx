'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Circle,
  CircleCheck,
  Filter,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  K8S_PHASES,
  K8S_PHASE_TOPICS,
  K8S_TOPICS,
  type K8sDifficulty,
  type K8sPhaseId,
} from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_learn_progress';
const DIFFICULTIES: K8sDifficulty[] = ['starter', 'intermediate', 'advanced'];

export default function Concepts() {
  const { solved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<'all' | K8sPhaseId>('all');
  const [difficulty, setDifficulty] = useState<'all' | K8sDifficulty>('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return K8S_TOPICS.filter((topic) => {
      const inPhase = phase === 'all' || topic.phase === phase;
      const inDifficulty = difficulty === 'all' || topic.difficulty === difficulty;
      const inQuery =
        needle.length === 0 ||
        [topic.title, topic.summary, topic.kicker, topic.tags.join(' '), topic.id]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return inPhase && inDifficulty && inQuery;
    });
  }, [difficulty, phase, query]);

  const reviewed = K8S_TOPICS.filter((topic) => Boolean(solved[topic.id])).length;

  return (
    <div className="k8-container k8-page">
      <header className="k8-page-head k8-concepts-head">
        <div>
          <p className="k8-kicker">Dossier index · 28 operational briefings</p>
          <h1 className="k8-h1 k8-h1-sm">The cluster field manual.</h1>
          <p className="k8-lede">
            Every dossier is a self-contained briefing: the mechanism, the manifest, the failure
            signature, an interactive model, and a quick check. Filter by sector, difficulty, or
            search the mechanism you need right now.
          </p>
        </div>
        <div className="k8-concepts-stats">
          <div>
            <strong>{reviewed}<span>/{K8S_TOPICS.length}</span></strong>
            <small>dossiers reviewed</small>
          </div>
          <div>
            <strong>{K8S_PHASES.length}</strong>
            <small>control sectors</small>
          </div>
          <div>
            <strong>{K8S_TOPICS.filter((topic) => topic.difficulty === 'advanced').length}</strong>
            <small>advanced briefings</small>
          </div>
        </div>
      </header>

      <div className="k8-concepts-layout">
        <aside className="k8-filter-panel" aria-label="Dossier filters">
          <div className="k8-filter-group">
            <label htmlFor="k8-concept-search" className="k8-micro">Search dossiers</label>
            <div className="k8-search">
              <Search className="h-4 w-4" aria-hidden="true" />
              <input
                id="k8-concept-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="taint, preemption, requests…"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear dossier search">
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="k8-filter-group">
            <span className="k8-micro"><Filter className="h-3 w-3" /> Sector</span>
            <div className="k8-filter-list" role="group" aria-label="Filter by sector">
              <button type="button" className={phase === 'all' ? 'is-active' : ''} aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>
                <span>All sectors</span><em>{K8S_TOPICS.length}</em>
              </button>
              {K8S_PHASES.map((item) => (
                <button key={item.id} type="button" className={phase === item.id ? 'is-active' : ''} aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>
                  <span>{item.number} · {item.name}</span><em>{K8S_TOPICS.filter((topic) => topic.phase === item.id).length}</em>
                </button>
              ))}
            </div>
          </div>

          <div className="k8-filter-group">
            <span className="k8-micro">Difficulty</span>
            <div className="k8-chip-row" role="group" aria-label="Filter by difficulty">
              <button type="button" className={difficulty === 'all' ? 'is-active' : ''} aria-pressed={difficulty === 'all'} onClick={() => setDifficulty('all')}>All</button>
              {DIFFICULTIES.map((item) => (
                <button key={item} type="button" className={difficulty === item ? 'is-active' : ''} aria-pressed={difficulty === item} onClick={() => setDifficulty(item)}>{item}</button>
              ))}
            </div>
          </div>

          <div className="k8-filter-note">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <p>Review marks are saved locally in this browser and shared with the guided path.</p>
          </div>
        </aside>

        <div className="k8-dossier-board">
          <div className="k8-board-bar" role="status" aria-live="polite">
            <span>Showing {filtered.length} of {K8S_TOPICS.length} dossiers</span>
            {(query || phase !== 'all' || difficulty !== 'all') && (
              <button
                type="button"
                className="k8-link-btn"
                onClick={() => { setQuery(''); setPhase('all'); setDifficulty('all'); }}
              >
                Reset filters
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="k8-empty">
              <Search className="h-5 w-5" aria-hidden="true" />
              <h2>No dossier matches that query.</h2>
              <p>Try a mechanism like “taint”, “resource”, “rollout”, or clear the filters.</p>
              <button type="button" className="k8-btn k8-btn-outline" onClick={() => { setQuery(''); setPhase('all'); setDifficulty('all'); }}>
                Reset filters
              </button>
            </div>
          ) : (
            K8S_PHASE_TOPICS.map(({ phase: groupPhase, topics }) => {
              const groupTopics = topics.filter((topic) => filtered.some((item) => item.id === topic.id));
              if (groupTopics.length === 0) return null;
              return (
                <section key={groupPhase.id} className="k8-board-group" aria-labelledby={`group-${groupPhase.id}`}>
                  <div className="k8-board-group-head">
                    <span className="k8-board-num">{groupPhase.number}</span>
                    <div>
                      <span className="k8-micro">{groupPhase.kicker}</span>
                      <h2 id={`group-${groupPhase.id}`}>{groupPhase.name}</h2>
                    </div>
                    <span className="k8-micro">{groupTopics.length} shown</span>
                  </div>
                  <ul className="k8-dossier-list">
                    {groupTopics.map((topic) => {
                      const done = Boolean(solved[topic.id]);
                      return (
                        <li key={topic.id} className={`k8-dossier-row${done ? ' is-done' : ''}`}>
                          <span className="k8-dossier-num">{String(topic.number).padStart(2, '0')}</span>
                          <div className="k8-dossier-main">
                            <div className="k8-dossier-title-line">
                              <Link href={`${BASE}/concepts/${topic.id}`}>{topic.title}</Link>
                              {done && <span className="k8-status-pill tone-mint"><CircleCheck className="h-3 w-3" /> Reviewed</span>}
                            </div>
                            <p>{topic.summary}</p>
                            <div className="k8-dossier-meta">
                              <span className={`k8-diff k8-diff-${topic.difficulty}`}>{topic.difficulty}</span>
                              <span>{topic.minutes} min</span>
                              <span>{topic.kicker}</span>
                              {topic.tags.slice(0, 3).map((tag) => <code key={tag}>{tag}</code>)}
                            </div>
                          </div>
                          <div className="k8-dossier-actions">
                            <button
                              type="button"
                              className="k8-review-toggle"
                              onClick={() => toggleSolved(topic.id)}
                              aria-pressed={done}
                              aria-label={`${done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}: ${topic.title}`}
                            >
                              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                            </button>
                            <Link href={`${BASE}/concepts/${topic.id}`} className="k8-row-arrow" aria-label={`Open dossier: ${topic.title}`}>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
