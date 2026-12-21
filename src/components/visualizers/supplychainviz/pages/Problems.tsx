'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FlaskConical,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  SUPPLY_PROBLEMS,
  type SupplyProblem,
} from '../data/problems';
import { SUPPLY_PHASES, getSupplyConcept, type SupplyPhaseId } from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'supplychain_practice_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [phaseFilter, setPhaseFilter] = useState<'all' | SupplyPhaseId>('all');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(SUPPLY_PROBLEMS[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SUPPLY_PROBLEMS.filter((problem) => {
      const matchesPhase = phaseFilter === 'all' || problem.phase === phaseFilter;
      const matchesQuery =
        needle.length === 0 ||
        [problem.title, problem.category, problem.situation, problem.evidence]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return matchesPhase && matchesQuery;
    });
  }, [phaseFilter, query]);

  const active: SupplyProblem | null =
    filtered.find((problem) => problem.id === activeId) ?? filtered[0] ?? null;
  const activeSolved = active ? Boolean(solved[active.id]) : false;
  const percent = Math.round((solvedCount / Math.max(SUPPLY_PROBLEMS.length, 1)) * 100);
  const activeConcept = active ? getSupplyConcept(active.conceptId) : undefined;

  function chooseProblem(id: string) {
    setActiveId(id);
    setSelectedOption(null);
    setVerdict('idle');
  }

  function submitDiagnosis() {
    if (!active || selectedOption === null) return;
    if (selectedOption === active.answer) {
      setVerdict('correct');
      markSolved(active.id);
    } else {
      setVerdict('wrong');
    }
  }

  function nextUnsolved() {
    if (!active) return;
    const currentIndex = filtered.findIndex((problem) => problem.id === active.id);
    const next =
      filtered.slice(currentIndex + 1).find((problem) => !solved[problem.id]) ??
      filtered.find((problem) => !solved[problem.id]) ??
      filtered[(currentIndex + 1) % Math.max(filtered.length, 1)];
    if (next) chooseProblem(next.id);
  }

  return (
    <div className="sc-container sc-stack" style={{ gap: '1.25rem' }}>
      <section className="sc-card" style={{ padding: '1.25rem' }}>
        <div className="sc-between" style={{ alignItems: 'flex-start' }}>
          <div className="sc-stack" style={{ gap: '0.65rem', maxWidth: '48rem' }}>
            <div className="sc-row">
              <span className="sc-badge sc-badge-ochre">
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Incident docket
              </span>
              <span className="sc-badge">{SUPPLY_PROBLEMS.length} evidence scenarios</span>
            </div>
            <h1 className="sc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)' }}>
              Read the evidence. Name the control.
            </h1>
            <p className="sc-lede">
              Twelve production-style incidents across the custody chain. Inspect the artifact,
              identify the broken assumption, and choose the fix that closes the real gap. Progress
              stays in this browser.
            </p>
            <div className="sc-actions">
              <Link href="/supplychain/lab" className="sc-btn sc-btn-primary">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Open Provenance Forge
              </Link>
              <Link href="/supplychain/concepts" className="sc-btn sc-btn-ghost">
                Review concept dossiers
              </Link>
            </div>
          </div>

          <div className="sc-progress" style={{ width: 'min(100%, 270px)', flex: '1 1 230px' }}>
            <div className="sc-progress-head">
              <span>Incident progress</span>
              <strong>{hydrated ? `${solvedCount}/${SUPPLY_PROBLEMS.length}` : '—'}</strong>
            </div>
            <div className="sc-progress-track" aria-hidden="true">
              <div
                className="sc-progress-bar sc-progress-bar-mint"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <div className="sc-row sc-small sc-muted" style={{ justifyContent: 'space-between' }}>
              <span>{hydrated ? `${percent}% diagnosed` : 'Loading local docket…'}</span>
              {hydrated && solvedCount > 0 && (
                <button type="button" className="sc-btn sc-btn-ghost sc-btn-sm" onClick={resetProgress}>
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="sc-card sc-card-flat">
        <div className="sc-row" style={{ alignItems: 'flex-end' }}>
          <div className="sc-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="supplychain-problem-search" className="sc-visually-hidden">
              Search incident scenarios
            </label>
            <input
              id="supplychain-problem-search"
              type="search"
              className="sc-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search fork, SBOM, Rekor, digest, lockfile…"
            />
          </div>
          <div className="sc-row" style={{ gap: '0.4rem' }} aria-label="Filter scenarios by phase">
            <button
              type="button"
              className="sc-pill"
              aria-pressed={phaseFilter === 'all'}
              onClick={() => setPhaseFilter('all')}
            >
              All phases
            </button>
            {SUPPLY_PHASES.map((phase) => (
              <button
                key={phase.id}
                type="button"
                className="sc-pill"
                aria-pressed={phaseFilter === phase.id}
                onClick={() => setPhaseFilter(phase.id)}
              >
                {phase.name}
              </button>
            ))}
          </div>
        </div>
        <p className="sc-small sc-muted" style={{ margin: '0.65rem 0 0' }} role="status" aria-live="polite">
          Showing {filtered.length} of {SUPPLY_PROBLEMS.length} scenarios
          {query.trim() ? ` matching “${query.trim()}”` : ''}.
        </p>
      </section>

      {!active ? (
        <div className="sc-empty">
          No scenario matches those filters.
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
        <div className="sc-problem-layout">
          <aside className="sc-card sc-card-flat" aria-label="Incident scenario list">
            <div className="sc-between" style={{ marginBottom: '0.65rem' }}>
              <p className="sc-mono-label">Docket entries</p>
              <span className="sc-badge">{filtered.length} shown</span>
            </div>
            <div className="sc-problem-list">
              {filtered.map((problem) => {
                const isActive = problem.id === active.id;
                const done = Boolean(solved[problem.id]);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    className={`sc-problem-item${isActive ? '' : ''}${done ? ' is-solved' : ''}`}
                    aria-current={isActive ? 'true' : undefined}
                    aria-pressed={isActive}
                    onClick={() => chooseProblem(problem.id)}
                  >
                    <span className="sc-problem-item-top">
                      <span>
                        {String(problem.number).padStart(2, '0')} · {problem.difficulty}
                      </span>
                      {done ? (
                        <span className="sc-badge sc-badge-mint">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Solved
                        </span>
                      ) : (
                        <span className="sc-badge">{problem.category}</span>
                      )}
                    </span>
                    <strong>{problem.title}</strong>
                  </button>
                );
              })}
            </div>
          </aside>

          <article className="sc-problem-stage" aria-label={`Scenario ${active.number}: ${active.title}`}>
            <div className="sc-between">
              <div className="sc-problem-meta">
                <span className="sc-badge sc-badge-ochre">Case {String(active.number).padStart(2, '0')}</span>
                <span className="sc-badge">{active.difficulty}</span>
                <span className="sc-badge">{active.category}</span>
                <span className="sc-badge">{active.minutes} min</span>
                {activeSolved && (
                  <span className="sc-badge sc-badge-mint">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Solved locally
                  </span>
                )}
              </div>
              <Link href={`/supplychain/problems/${active.id}`} className="sc-btn sc-btn-ghost sc-btn-sm">
                Standalone
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <h2>{active.title}</h2>
            <p className="sc-problem-situation">{active.situation}</p>

            <div>
              <p className="sc-mono-label" style={{ marginBottom: '0.35rem' }}>
                Evidence · {active.evidenceLabel}
              </p>
              <pre className="sc-evidence">{active.evidence}</pre>
            </div>

            <p className="sc-small" style={{ margin: 0, color: 'var(--sc-ink)', fontWeight: 700 }}>
              {active.question}
            </p>

            <fieldset className="sc-option-list">
              <legend className="sc-visually-hidden">Choose the best response</legend>
              {active.options.map((option, index) => {
                const isSelected = selectedOption === index;
                const showCorrect = verdict === 'correct' && isSelected;
                const showWrong = verdict === 'wrong' && isSelected;
                return (
                  <label
                    key={option}
                    className={`sc-option${showCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`problem-${active.id}`}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedOption(index);
                        setVerdict('idle');
                      }}
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="sc-row">
              <button
                type="button"
                className="sc-btn sc-btn-primary"
                onClick={submitDiagnosis}
                disabled={selectedOption === null}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Check diagnosis
              </button>
              {verdict === 'wrong' && (
                <span className="sc-small" style={{ color: 'var(--sc-alert)' }}>
                  Not yet — compare the evidence with the control being claimed.
                </span>
              )}
            </div>

            {verdict === 'correct' && (
              <div className="sc-feedback is-correct" role="status" aria-live="polite">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Root cause confirmed</strong>
                  <p>{active.explanation}</p>
                  <p>
                    <strong style={{ display: 'inline', fontFamily: 'inherit' }}>Fix:</strong> {active.fix}
                  </p>
                  <div className="sc-row" style={{ marginTop: '0.65rem' }}>
                    <button type="button" className="sc-btn sc-btn-mint sc-btn-sm" onClick={nextUnsolved}>
                      Next unsolved case
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {activeConcept && (
                      <Link href={`/supplychain/concepts/${activeConcept.id}`} className="sc-btn sc-btn-sm">
                        Review “{activeConcept.title}”
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {verdict === 'wrong' && (
              <div className="sc-feedback is-wrong" role="status" aria-live="polite">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Not the strongest control</strong>
                  <p>
                    Re-check what the evidence actually proves. The answer should make the artifact,
                    identity, or deploy decision verifiable — not rely on a promise.
                  </p>
                </div>
              </div>
            )}

            {activeConcept && (
              <div className="sc-row" style={{ marginTop: 'auto', paddingTop: '0.35rem' }}>
                <Circle className="h-3.5 w-3.5 sc-muted" aria-hidden="true" />
                <span className="sc-small sc-muted">
                  Related dossier:{' '}
                  <Link href={`/supplychain/concepts/${activeConcept.id}`} className="sc-link">
                    {activeConcept.title}
                  </Link>
                </span>
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
