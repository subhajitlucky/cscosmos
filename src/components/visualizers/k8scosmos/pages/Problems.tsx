'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  Circle,
  ClipboardList,
  RotateCcw,
  Search,
  ShieldCheck,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { K8S_PROBLEMS, type K8sProblem } from '../data/problems';
import { K8S_PHASES, getK8sTopic, type K8sPhaseId } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_practice_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<'all' | K8sPhaseId>('all');
  const [activeId, setActiveId] = useState(K8S_PROBLEMS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return K8S_PROBLEMS.filter((problem) => {
      const inPhase = phase === 'all' || problem.phase === phase;
      const inQuery =
        needle.length === 0 ||
        [problem.title, problem.situation, problem.evidence, problem.category].join(' ').toLowerCase().includes(needle);
      return inPhase && inQuery;
    });
  }, [phase, query]);

  const active: K8sProblem | null = filtered.find((problem) => problem.id === activeId) ?? filtered[0] ?? null;
  const activeSolved = active ? Boolean(solved[active.id]) : false;
  const activeTopic = active ? getK8sTopic(active.conceptId) : undefined;

  function pick(id: string) {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  }

  function submit() {
    if (!active || selected === null) return;
    if (selected === active.answer) {
      setVerdict('correct');
      markSolved(active.id);
    } else {
      setVerdict('wrong');
    }
  }

  function nextUnsolved() {
    if (!active) return;
    const index = filtered.findIndex((problem) => problem.id === active.id);
    const next =
      filtered.slice(index + 1).find((problem) => !solved[problem.id]) ??
      filtered.find((problem) => !solved[problem.id]) ??
      filtered[(index + 1) % Math.max(1, filtered.length)];
    if (next) pick(next.id);
  }

  return (
    <div className="k8-container k8-page">
      <header className="k8-page-head k8-problems-head">
        <div>
          <p className="k8-kicker">Incident desk · 12 production failure transcripts</p>
          <h1 className="k8-h1 k8-h1-sm">The cluster is telling you why.</h1>
          <p className="k8-lede">
            Read the scheduler events, node capacity, probes, and rollout evidence first. Then name
            the layer that failed and pick the smallest correct repair. Progress stays in this
            browser and syncs with the standalone case files.
          </p>
          <div className="k8-actions">
            <Link href={`${BASE}/lab`} className="k8-btn k8-btn-outline">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Test in scheduler lab
            </Link>
            <Link href={`${BASE}/cheatsheet`} className="k8-btn k8-btn-ghost">
              <Terminal className="h-4 w-4" aria-hidden="true" /> kubectl runbook
            </Link>
          </div>
        </div>
        <div className="k8-progress-panel k8-progress-panel-compact">
          <div className="k8-progress-ring k8-progress-ring-sm" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" className="k8-ring-track" />
              <circle
                cx="60"
                cy="60"
                r="50"
                className="k8-ring-value"
                strokeDasharray={`${(hydrated ? solvedCount / K8S_PROBLEMS.length : 0) * 314.16} 314.16`}
              />
            </svg>
            <span>{hydrated ? `${solvedCount}/${K8S_PROBLEMS.length}` : '—'}</span>
          </div>
          <div className="k8-progress-copy">
            <span className="k8-micro">Incident progress</span>
            <strong>{hydrated ? `${Math.round((solvedCount / K8S_PROBLEMS.length) * 100)}% diagnosed` : 'Loading…'}</strong>
            <p>Solved cases are marked locally.</p>
            {hydrated && solvedCount > 0 && (
              <button type="button" className="k8-btn k8-btn-ghost k8-btn-sm" onClick={resetProgress}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset progress
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="k8-problem-filters" aria-label="Incident filters">
        <div className="k8-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="k8-problem-search" className="k8-visually-hidden">Search incidents</label>
          <input
            id="k8-problem-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="taint, selector, OOM, rollout, autoscaler…"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear incident search">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="k8-filter-list k8-filter-list-row" role="group" aria-label="Filter incidents by sector">
          <button type="button" className={phase === 'all' ? 'is-active' : ''} aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>
            <span>All phases</span><em>{K8S_PROBLEMS.length}</em>
          </button>
          {K8S_PHASES.map((item) => (
            <button key={item.id} type="button" className={phase === item.id ? 'is-active' : ''} aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        <span className="k8-micro" role="status" aria-live="polite">
          {filtered.length} of {K8S_PROBLEMS.length} cases
        </span>
      </section>

      {!active ? (
        <div className="k8-empty">
          <ClipboardList className="h-5 w-5" aria-hidden="true" />
          <h2>No incident matches those filters.</h2>
          <button type="button" className="k8-btn k8-btn-outline" onClick={() => { setQuery(''); setPhase('all'); }}>
            Reset filters
          </button>
        </div>
      ) : (
        <div className="k8-problem-layout">
          <aside className="k8-case-queue" aria-label="Incident case queue">
            <div className="k8-case-queue-head">
              <span className="k8-micro">Case queue</span>
              <span className="k8-micro">{filtered.length} open</span>
            </div>
            <div className="k8-case-list">
              {filtered.map((problem) => {
                const done = Boolean(solved[problem.id]);
                const isActive = problem.id === active.id;
                return (
                  <button
                    key={problem.id}
                    type="button"
                    className={`k8-case-row${isActive ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => pick(problem.id)}
                  >
                    <span className="k8-case-num">{String(problem.number).padStart(2, '0')}</span>
                    <span className="k8-case-copy">
                      <strong>{problem.title}</strong>
                      <small>{problem.category} · {problem.difficulty}</small>
                    </span>
                    {done ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </aside>

          <article className="k8-case-file" aria-label={`Case ${active.number}: ${active.title}`}>
            <header className="k8-case-head">
              <div>
                <div className="k8-case-meta">
                  <span className="k8-status-pill tone-amber">Case {String(active.number).padStart(2, '0')}</span>
                  <span className="k8-status-pill">{active.difficulty}</span>
                  <span className="k8-status-pill">{active.category}</span>
                  <span className="k8-status-pill">{active.minutes} min</span>
                  {activeSolved && <span className="k8-status-pill tone-mint"><CircleCheck className="h-3 w-3" /> Solved locally</span>}
                </div>
                <h2>{active.title}</h2>
                <p>{active.situation}</p>
              </div>
              <div className="k8-case-head-actions">
                <Link href={`${BASE}/problems/${active.id}`} className="k8-btn k8-btn-outline k8-btn-sm">
                  Standalone case <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button type="button" className="k8-btn k8-btn-ghost k8-btn-sm" onClick={() => toggleSolved(active.id)} aria-pressed={activeSolved}>
                  {activeSolved ? 'Mark unsolved' : 'Mark solved'}
                </button>
              </div>
            </header>

            <div className="k8-evidence-block">
              <span className="k8-micro"><Terminal className="h-3 w-3" /> Evidence · {active.evidenceLabel}</span>
              <pre tabIndex={0} aria-label={`Evidence for case ${active.number}`}>{active.evidence}</pre>
            </div>

            <p className="k8-case-question">{active.question}</p>
            <fieldset className="k8-options">
              <legend className="k8-visually-hidden">Choose the best response</legend>
              {active.options.map((option, index) => {
                const isSelected = selected === index;
                const correct = verdict === 'correct' && isSelected;
                const wrong = verdict === 'wrong' && isSelected;
                const reveal = verdict === 'wrong' && index === active.answer;
                return (
                  <label key={option} className={`k8-option${correct || reveal ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                    <input
                      type="radio"
                      name={`k8-problem-${active.id}`}
                      checked={isSelected}
                      onChange={() => { setSelected(index); setVerdict('idle'); }}
                    />
                    <span className="k8-option-key">{String.fromCharCode(65 + index)}</span>
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="k8-gate-actions">
              <button type="button" className="k8-btn k8-btn-amber" onClick={submit} disabled={selected === null}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Check diagnosis
              </button>
              {verdict !== 'idle' && (
                <button type="button" className="k8-btn k8-btn-ghost" onClick={() => { setSelected(null); setVerdict('idle'); }}>
                  Try again
                </button>
              )}
            </div>

            {verdict === 'correct' && (
              <div className="k8-feedback is-correct" role="status" aria-live="polite">
                <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Root cause confirmed</strong>
                  <p>{active.explanation}</p>
                  <p className="k8-fix-line"><strong>Fix:</strong> {active.fix}</p>
                  <div className="k8-actions">
                    <button type="button" className="k8-btn k8-btn-amber k8-btn-sm" onClick={nextUnsolved}>
                      Next unsolved case <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {activeTopic && (
                      <Link href={`${BASE}/concepts/${activeTopic.id}`} className="k8-btn k8-btn-outline k8-btn-sm">
                        Review {activeTopic.title}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {verdict === 'wrong' && (
              <div className="k8-feedback is-wrong" role="status" aria-live="polite">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Not the strongest repair</strong>
                  <p>
                    Read the event again. Which layer produced the symptom — API admission, scheduler
                    filters, kubelet preparation, or the app? The highlighted option names the fix that
                    closes that layer.
                  </p>
                </div>
              </div>
            )}

            {activeTopic && (
              <div className="k8-case-related">
                <span className="k8-micro">Related dossier</span>
                <Link href={`${BASE}/concepts/${activeTopic.id}`}>
                  {activeTopic.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
