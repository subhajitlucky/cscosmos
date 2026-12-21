'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CircleCheck,
  FileSearch,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { SUPPLY_PROBLEMS, type SupplyProblem } from '../data/problems';
import { SUPPLY_PHASES, getSupplyConcept, type SupplyPhaseId } from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/security/supplychain';
const STORAGE_KEY = 'supplychain_practice_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, toggleSolved, resetProgress, solvedCount } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<'all' | SupplyPhaseId>('all');
  const [activeId, setActiveId] = useState(SUPPLY_PROBLEMS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SUPPLY_PROBLEMS.filter((problem) => {
      const inPhase = phase === 'all' || problem.phase === phase;
      const inQuery = needle.length === 0 || [problem.title, problem.category, problem.situation, problem.evidence].join(' ').toLowerCase().includes(needle);
      return inPhase && inQuery;
    });
  }, [phase, query]);

  const active: SupplyProblem | null = filtered.find((problem) => problem.id === activeId) ?? filtered[0] ?? null;
  const activeSolved = active ? Boolean(solved[active.id]) : false;
  const activeConcept = active ? getSupplyConcept(active.conceptId) : undefined;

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

  function nextOpen() {
    if (!active) return;
    const index = filtered.findIndex((problem) => problem.id === active.id);
    const next = filtered.slice(index + 1).find((problem) => !solved[problem.id]) ?? filtered.find((problem) => !solved[problem.id]) ?? filtered[(index + 1) % Math.max(1, filtered.length)];
    if (next) pick(next.id);
  }

  return (
    <div className="ev-container ev-page">
      <header className="ev-page-head">
        <div>
          <span className="ev-mono-label">INCIDENT FILES · {SUPPLY_PROBLEMS.length} TRANSCRIPTS</span>
          <h1 className="ev-h1 ev-h1-sm">When the seal breaks, read the record.</h1>
          <p className="ev-deck">
            Twelve production-style supply-chain failures: fork tokens, dependency confusion, broken
            provenance, and policy gaps. Read the evidence like an investigator, name the failed
            handoff, and choose the control that closes it for good.
          </p>
          <div className="ev-actions">
            <Link href={`${BASE}/concepts`} className="ev-btn ev-btn-outline"><FileSearch className="h-4 w-4" aria-hidden="true" /> Dossier archive</Link>
            <Link href={`${BASE}/cheatsheet`} className="ev-btn ev-btn-outline"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> Verification recipes</Link>
          </div>
        </div>
        <aside className="ev-ledger-card ev-ledger-card-compact">
          <div className="ev-ledger-card-head">
            <span className="ev-mono-label">CASE PROGRESS</span>
            <span className="ev-ledger-stamp">{hydrated ? `${solvedCount}/${SUPPLY_PROBLEMS.length}` : '…'}</span>
          </div>
          <div className="ev-ledger-ticks" aria-hidden="true">
            {SUPPLY_PROBLEMS.map((problem) => <span key={problem.id} className={solved[problem.id] ? 'is-on' : ''} />)}
          </div>
          {hydrated && solvedCount > 0 && (
            <button type="button" className="ev-text-link" onClick={resetProgress}><RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear progress</button>
          )}
        </aside>
      </header>

      <section className="ev-archive-filter" aria-label="Incident file filters">
        <div className="ev-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="ev-file-search" className="ev-visually-hidden">Search incident files</label>
          <input id="ev-file-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="fork, SBOM, VEX, Rekor, identity, policy…" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear incident search"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </div>
        <div className="ev-filter-tabs" role="group" aria-label="Filter by chapter">
          <button type="button" className={phase === 'all' ? 'is-active' : ''} aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>All files</button>
          {SUPPLY_PHASES.map((item) => (
            <button key={item.id} type="button" className={phase === item.id ? 'is-active' : ''} aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>{item.number} · {item.name}</button>
          ))}
        </div>
        <p className="ev-archive-count" role="status" aria-live="polite">{filtered.length} of {SUPPLY_PROBLEMS.length} files shown</p>
      </section>

      {!active ? (
        <div className="ev-empty">
          <h2>No incident file matches.</h2>
          <button type="button" className="ev-btn ev-btn-outline" onClick={() => { setQuery(''); setPhase('all'); }}>Reset filters</button>
        </div>
      ) : (
        <div className="ev-cases-layout">
          <aside className="ev-cases-queue" aria-label="Incident file index">
            <div className="ev-cases-queue-head">
              <span className="ev-mono-label">OPEN FILES</span>
              <span className="ev-mono-label">{filtered.length}</span>
            </div>
            <div className="ev-cases-queue-list">
              {filtered.map((problem) => {
                const isActive = problem.id === active.id;
                const done = Boolean(solved[problem.id]);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    className={`ev-case-row${isActive ? ' is-active' : ''}${done ? ' is-closed' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => pick(problem.id)}
                  >
                    <span className="ev-mono-label">{String(problem.number).padStart(2, '0')}</span>
                    <span>
                      <strong>{problem.title}</strong>
                      <small>{problem.category} · {problem.difficulty}</small>
                    </span>
                    {done ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <FileSearch className="h-4 w-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </aside>

          <article className="ev-case-file" aria-label={`Incident file ${active.number}: ${active.title}`}>
            <header className="ev-case-head">
              <div>
                <div className="ev-file-tags">
                  <span className="ev-stamp-dark">FILE {String(active.number).padStart(2, '0')}</span>
                  <span>{active.category}</span>
                  <span>{active.difficulty}</span>
                  <span>{active.minutes} min</span>
                  {activeSolved && <span className="ev-verified"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Closed locally</span>}
                </div>
                <h2>{active.title}</h2>
                <p>{active.situation}</p>
              </div>
              <div className="ev-case-head-actions">
                <Link href={`${BASE}/problems/${active.id}`} className="ev-btn ev-btn-outline ev-btn-sm">Standalone <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
                <button type="button" className="ev-btn ev-btn-ghost ev-btn-sm" onClick={() => toggleSolved(active.id)} aria-pressed={activeSolved}>{activeSolved ? 'Reopen' : 'Mark closed'}</button>
              </div>
            </header>

            <div className="ev-evidence">
              <span className="ev-mono-label">{active.evidenceLabel}</span>
              <pre tabIndex={0} aria-label={`Evidence for file ${active.number}`}>{active.evidence}</pre>
            </div>

            <p className="ev-question">{active.question}</p>
            <fieldset className="ev-options">
              <legend className="ev-visually-hidden">Choose the best control</legend>
              {active.options.map((option, index) => {
                const isSelected = selected === index;
                const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && index === active.answer);
                const wrong = verdict === 'wrong' && isSelected;
                return (
                  <label key={option} className={`ev-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                    <input type="radio" name={`ev-case-${active.id}`} checked={isSelected} onChange={() => { setSelected(index); setVerdict('idle'); }} />
                    <span className="ev-option-key">{String.fromCharCode(65 + index)}</span>
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="ev-gate-actions">
              <button type="button" className="ev-btn ev-btn-red" onClick={submit} disabled={selected === null}>
                <Check className="h-4 w-4" aria-hidden="true" /> File diagnosis
              </button>
              {verdict !== 'idle' && <button type="button" className="ev-btn ev-btn-ghost" onClick={() => { setSelected(null); setVerdict('idle'); }}>Try again</button>}
            </div>

            {verdict === 'correct' && (
              <div className="ev-feedback is-correct" role="status" aria-live="polite">
                <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Diagnosis entered into the record</strong>
                  <p>{active.explanation}</p>
                  <p className="ev-fix-line"><strong>Control:</strong> {active.fix}</p>
                  <div className="ev-actions">
                    <button type="button" className="ev-btn ev-btn-red ev-btn-sm" onClick={nextOpen}>Next open file <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
                    {activeConcept && <Link href={`${BASE}/concepts/${activeConcept.id}`} className="ev-btn ev-btn-outline ev-btn-sm">Dossier {String(activeConcept.number).padStart(2, '0')}: {activeConcept.title}</Link>}
                  </div>
                </div>
              </div>
            )}
            {verdict === 'wrong' && (
              <div className="ev-feedback is-wrong" role="status" aria-live="polite">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>The record does not support that control</strong>
                  <p>Trace the evidence back to the broken handoff. The highlighted option must close that exact failure, not just add another check.</p>
                </div>
              </div>
            )}

            {activeConcept && (
              <div className="ev-case-related">
                <span className="ev-mono-label">RELATED DOSSIER</span>
                <Link href={`${BASE}/concepts/${activeConcept.id}`}>{String(activeConcept.number).padStart(2, '0')} · {activeConcept.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
