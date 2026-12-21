'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CircleCheck,
  ClipboardList,
  RotateCcw,
  Search,
  ShieldCheck,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { DOCKER_PROBLEMS, type DockerProblem } from '../data/problems';
import { DOCKER_PHASES, getDockerTopic, type DockerPhaseId } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_practice_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, toggleSolved, resetProgress, solvedCount } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<'all' | DockerPhaseId>('all');
  const [activeId, setActiveId] = useState(DOCKER_PROBLEMS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return DOCKER_PROBLEMS.filter((problem) => {
      const inPhase = phase === 'all' || problem.phase === phase;
      const inQuery = needle.length === 0 || [problem.title, problem.category, problem.situation, problem.evidence].join(' ').toLowerCase().includes(needle);
      return inPhase && inQuery;
    });
  }, [phase, query]);

  const active: DockerProblem | null = filtered.find((problem) => problem.id === activeId) ?? filtered[0] ?? null;
  const activeSolved = active ? Boolean(solved[active.id]) : false;
  const activeTopic = active ? getDockerTopic(active.conceptId) : undefined;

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
    const next = filtered.slice(index + 1).find((problem) => !solved[problem.id]) ?? filtered.find((problem) => !solved[problem.id]) ?? filtered[(index + 1) % Math.max(1, filtered.length)];
    if (next) pick(next.id);
  }

  return (
    <div className="dd-container dd-page">
      <header className="dd-page-head">
        <div>
          <p className="dd-kicker">Breakdown tickets · 12 maintenance reports</p>
          <h1 className="dd-h1 dd-h1-sm">Read the exit code first.</h1>
          <p className="dd-lede">
            Twelve production-style container failures. Inspect the inspect output, exit code, logs,
            or config, then pick the repair that fixes the layer that actually broke. Progress stays
            in this browser and syncs with standalone tickets.
          </p>
          <div className="dd-actions">
            <Link href={`${BASE}/labs`} className="dd-btn dd-btn-outline">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Test bays
            </Link>
            <Link href={`${BASE}/cheatsheet`} className="dd-btn dd-btn-ghost">
              <Terminal className="h-4 w-4" aria-hidden="true" /> Ops recipes
            </Link>
          </div>
        </div>
        <aside className="dd-workorder dd-workorder-compact">
          <div className="dd-workorder-top">
            <span className="dd-micro">Ticket progress</span>
            <strong>{hydrated ? `${solvedCount}/${DOCKER_PROBLEMS.length}` : '—'}</strong>
          </div>
          <div className="dd-segment-bar" aria-hidden="true">
            {DOCKER_PROBLEMS.map((problem) => <span key={problem.id} className={solved[problem.id] ? 'is-on' : ''} />)}
          </div>
          <div className="dd-workorder-meta">
            <span>{hydrated ? `${Math.round((solvedCount / DOCKER_PROBLEMS.length) * 100)}% diagnosed` : 'Loading…'}</span>
            {hydrated && solvedCount > 0 && (
              <button type="button" className="dd-text-btn" onClick={resetProgress}><RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset</button>
            )}
          </div>
        </aside>
      </header>

      <section className="dd-register-filter" aria-label="Ticket filters">
        <div className="dd-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="dd-ticket-search" className="dd-visually-hidden">Search breakdown tickets</label>
          <input id="dd-ticket-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="OOM, DNS, network, volume, signal…" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear ticket search"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </div>
        <div className="dd-filter-chips" role="group" aria-label="Filter tickets by chapter">
          <button type="button" className={phase === 'all' ? 'is-active' : ''} aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>All chapters</button>
          {DOCKER_PHASES.map((item) => (
            <button key={item.id} type="button" className={phase === item.id ? 'is-active' : ''} aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>{item.number} · {item.name}</button>
          ))}
        </div>
        <div className="dd-register-count" role="status" aria-live="polite">
          <span>{filtered.length} of {DOCKER_PROBLEMS.length} tickets open</span>
        </div>
      </section>

      {!active ? (
        <div className="dd-empty">
          <h2>No breakdown ticket matches.</h2>
          <button type="button" className="dd-btn dd-btn-outline" onClick={() => { setQuery(''); setPhase('all'); }}>Reset filters</button>
        </div>
      ) : (
        <div className="dd-ticket-layout">
          <aside className="dd-ticket-queue" aria-label="Breakdown ticket queue">
            <div className="dd-ticket-queue-head">
              <span className="dd-micro">Open queue</span>
              <span className="dd-micro">{filtered.length} shown</span>
            </div>
            <div className="dd-ticket-queue-list">
              {filtered.map((problem) => {
                const isActive = problem.id === active.id;
                const done = Boolean(solved[problem.id]);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    className={`dd-ticket-queue-row${isActive ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => pick(problem.id)}
                  >
                    <span className="dd-ticket-queue-id">#{String(problem.number).padStart(2, '0')}</span>
                    <span className="dd-ticket-queue-copy">
                      <strong>{problem.title}</strong>
                      <small>{problem.category} · {problem.difficulty}</small>
                    </span>
                    {done ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <ClipboardList className="h-4 w-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </aside>

          <article className="dd-ticket-sheet" aria-label={`Ticket ${active.number}: ${active.title}`}>
            <header className="dd-ticket-head">
              <div>
                <div className="dd-plate-tags">
                  <span>Ticket #{String(active.number).padStart(2, '0')}</span>
                  <span>{active.category}</span>
                  <span>{active.difficulty}</span>
                  <span>{active.minutes} min</span>
                  {activeSolved && <span className="dd-status-ok"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Fixed locally</span>}
                </div>
                <h2>{active.title}</h2>
                <p>{active.situation}</p>
              </div>
              <div className="dd-ticket-head-actions">
                <Link href={`${BASE}/problems/${active.id}`} className="dd-btn dd-btn-outline dd-btn-sm">Standalone <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
                <button type="button" className="dd-btn dd-btn-ghost dd-btn-sm" onClick={() => toggleSolved(active.id)} aria-pressed={activeSolved}>
                  {activeSolved ? 'Mark open' : 'Mark fixed'}
                </button>
              </div>
            </header>

            <div className="dd-evidence">
              <span className="dd-micro"><Terminal className="h-3 w-3" /> Evidence · {active.evidenceLabel}</span>
              <pre tabIndex={0} aria-label={`Evidence for ticket ${active.number}`}>{active.evidence}</pre>
            </div>

            <p className="dd-ticket-question">{active.question}</p>
            <fieldset className="dd-options">
              <legend className="dd-visually-hidden">Choose the best repair</legend>
              {active.options.map((option, index) => {
                const isSelected = selected === index;
                const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && index === active.answer);
                const wrong = verdict === 'wrong' && isSelected;
                return (
                  <label key={option} className={`dd-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                    <input type="radio" name={`dd-ticket-${active.id}`} checked={isSelected} onChange={() => { setSelected(index); setVerdict('idle'); }} />
                    <span className="dd-option-key">{String.fromCharCode(65 + index)}</span>
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="dd-qa-actions">
              <button type="button" className="dd-btn dd-btn-orange" onClick={submit} disabled={selected === null}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Check diagnosis
              </button>
              {verdict !== 'idle' && (
                <button type="button" className="dd-btn dd-btn-ghost" onClick={() => { setSelected(null); setVerdict('idle'); }}>Try again</button>
              )}
            </div>

            {verdict === 'correct' && (
              <div className="dd-feedback is-correct" role="status" aria-live="polite">
                <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Repair confirmed</strong>
                  <p>{active.explanation}</p>
                  <p className="dd-fix-line"><strong>Fix:</strong> {active.fix}</p>
                  <div className="dd-actions">
                    <button type="button" className="dd-btn dd-btn-orange dd-btn-sm" onClick={nextUnsolved}>Next open ticket <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
                    {activeTopic && <Link href={`${BASE}/concepts/${activeTopic.id}`} className="dd-btn dd-btn-outline dd-btn-sm">Plate {String(activeTopic.number).padStart(2, '0')}: {activeTopic.title}</Link>}
                  </div>
                </div>
              </div>
            )}
            {verdict === 'wrong' && (
              <div className="dd-feedback is-wrong" role="status" aria-live="polite">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Not the right repair</strong>
                  <p>Re-read the evidence: namespaces, cgroups, runtime, filesystem, networking, or signals — fix the layer that produced the symptom.</p>
                </div>
              </div>
            )}

            {activeTopic && (
              <div className="dd-ticket-related">
                <span className="dd-micro">Related plate</span>
                <Link href={`${BASE}/concepts/${activeTopic.id}`}>{String(activeTopic.number).padStart(2, '0')} · {activeTopic.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
