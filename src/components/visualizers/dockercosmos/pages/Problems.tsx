'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CircleCheck,
  Circle,
  ClipboardCheck,
  FlaskConical,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { DOCKER_PROBLEMS, type DockerProblem } from '../data/problems';
import { DOCKER_PHASES, getDockerTopic, type DockerPhaseId } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_practice_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [phaseFilter, setPhaseFilter] = useState<'all' | DockerPhaseId>('all');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(DOCKER_PROBLEMS[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return DOCKER_PROBLEMS.filter((problem) => {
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

  const active: DockerProblem | null =
    filtered.find((problem) => problem.id === activeId) ?? filtered[0] ?? null;
  const activeSolved = active ? Boolean(solved[active.id]) : false;
  const percent = Math.round((solvedCount / Math.max(DOCKER_PROBLEMS.length, 1)) * 100);
  const activeTopic = active ? getDockerTopic(active.conceptId) : undefined;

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
    <div className="dc-container dc-stack" style={{ gap: '1.15rem' }}>
      <section className="dc-card">
        <div className="dc-between" style={{ alignItems: 'flex-start' }}>
          <div className="dc-stack" style={{ gap: '0.6rem', maxWidth: '48rem' }}>
            <div className="dc-row">
              <span className="dc-badge dc-badge-primary">
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Container incident docket
              </span>
              <span className="dc-badge">{DOCKER_PROBLEMS.length} evidence scenarios</span>
            </div>
            <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.95rem)' }}>
              Read the container evidence first.
            </h1>
            <p className="dc-lede">
              Twelve production-style Docker incidents. Inspect the exit code, inspect output, logs,
              or config, then choose the repair that addresses the real layer — namespace, cgroup,
              runtime, filesystem, network, or signal. Progress stays in this browser.
            </p>
            <div className="dc-actions">
              <Link href="/dockercosmos/labs" className="dc-btn dc-btn-primary">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Open labs
              </Link>
              <Link href="/dockercosmos/concepts" className="dc-btn dc-btn-ghost">
                Review dossiers
              </Link>
            </div>
          </div>

          <div className="dc-progress" style={{ width: 'min(100%, 270px)', flex: '1 1 230px' }}>
            <div className="dc-progress-head">
              <span>Incident progress</span>
              <strong>{hydrated ? `${solvedCount}/${DOCKER_PROBLEMS.length}` : '—'}</strong>
            </div>
            <div className="dc-progress-track" aria-hidden="true">
              <div
                className="dc-progress-bar dc-progress-bar-teal"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <div className="dc-row dc-small dc-muted" style={{ justifyContent: 'space-between' }}>
              <span>{hydrated ? `${percent}% diagnosed` : 'Loading local docket…'}</span>
              {hydrated && solvedCount > 0 && (
                <button type="button" className="dc-btn dc-btn-ghost dc-btn-sm" onClick={resetProgress}>
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="dc-card dc-card-flat">
        <div className="dc-row" style={{ alignItems: 'flex-end' }}>
          <div className="dc-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="dockercosmos-problem-search" className="dc-visually-hidden">
              Search incident scenarios
            </label>
            <input
              id="dockercosmos-problem-search"
              type="search"
              className="dc-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search OOM, DNS, volumes, Compose, signal…"
            />
          </div>
          <div className="dc-filter-row" aria-label="Filter scenarios by phase">
            <button
              type="button"
              className="dc-pill"
              aria-pressed={phaseFilter === 'all'}
              onClick={() => setPhaseFilter('all')}
            >
              All phases
            </button>
            {DOCKER_PHASES.map((phase) => (
              <button
                key={phase.id}
                type="button"
                className="dc-pill"
                aria-pressed={phaseFilter === phase.id}
                onClick={() => setPhaseFilter(phase.id)}
              >
                {phase.name}
              </button>
            ))}
          </div>
        </div>
        <p className="dc-small dc-muted" style={{ margin: '0.6rem 0 0' }} role="status" aria-live="polite">
          Showing {filtered.length} of {DOCKER_PROBLEMS.length} scenarios
          {query.trim() ? ` matching “${query.trim()}”` : ''}.
        </p>
      </section>

      {!active ? (
        <div className="dc-empty">
          No scenario matches those filters.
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
        <div className="dc-problem-layout">
          <aside className="dc-card dc-card-flat" aria-label="Incident scenario list">
            <div className="dc-between" style={{ marginBottom: '0.6rem' }}>
              <p className="dc-mono-label">Docket entries</p>
              <span className="dc-badge">{filtered.length} shown</span>
            </div>
            <div className="dc-problem-list">
              {filtered.map((problem) => {
                const isActive = problem.id === active.id;
                const done = Boolean(solved[problem.id]);
                return (
                  <button
                    key={problem.id}
                    type="button"
                    className={`dc-problem-item${done ? ' is-solved' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => chooseProblem(problem.id)}
                  >
                    <span className="dc-problem-item-top">
                      <span>{String(problem.number).padStart(2, '0')} · {problem.difficulty}</span>
                      {done ? (
                        <span className="dc-badge dc-badge-teal">
                          <CircleCheck className="h-3 w-3" aria-hidden="true" />
                          Solved
                        </span>
                      ) : (
                        <span className="dc-badge">{problem.category}</span>
                      )}
                    </span>
                    <strong>{problem.title}</strong>
                  </button>
                );
              })}
            </div>
          </aside>

          <article className="dc-problem-stage" aria-label={`Scenario ${active.number}: ${active.title}`}>
            <div className="dc-between">
              <div className="dc-problem-meta">
                <span className="dc-badge dc-badge-primary">Case {String(active.number).padStart(2, '0')}</span>
                <span className="dc-badge">{active.difficulty}</span>
                <span className="dc-badge">{active.category}</span>
                <span className="dc-badge">{active.minutes} min</span>
                {activeSolved && (
                  <span className="dc-badge dc-badge-teal">
                    <CircleCheck className="h-3 w-3" aria-hidden="true" />
                    Solved locally
                  </span>
                )}
              </div>
              <Link href={`/dockercosmos/problems/${active.id}`} className="dc-btn dc-btn-ghost dc-btn-sm">
                Standalone
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <h2>{active.title}</h2>
            <p className="dc-problem-situation">{active.situation}</p>

            <div>
              <p className="dc-mono-label" style={{ marginBottom: '0.3rem' }}>
                Evidence · {active.evidenceLabel}
              </p>
              <pre className="dc-evidence">{active.evidence}</pre>
            </div>

            <p className="dc-small" style={{ margin: 0, color: 'var(--dc-ink)', fontWeight: 700 }}>
              {active.question}
            </p>

            <fieldset className="dc-option-list">
              <legend className="dc-visually-hidden">Choose the best response</legend>
              {active.options.map((option, index) => {
                const isSelected = selectedOption === index;
                const showCorrect = verdict === 'correct' && isSelected;
                const showWrong = verdict === 'wrong' && isSelected;
                return (
                  <label
                    key={option}
                    className={`dc-option${showCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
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

            <div className="dc-row">
              <button
                type="button"
                className="dc-btn dc-btn-primary"
                onClick={submitDiagnosis}
                disabled={selectedOption === null}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Check diagnosis
              </button>
              {verdict === 'wrong' && (
                <span className="dc-small" style={{ color: 'var(--dc-alert)' }}>
                  Not yet — push back to the layer the evidence actually proves.
                </span>
              )}
            </div>

            {verdict === 'correct' && (
              <div className="dc-feedback is-correct" role="status" aria-live="polite">
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Root cause confirmed</strong>
                  <p>{active.explanation}</p>
                  <p>
                    <strong style={{ display: 'inline', fontFamily: 'inherit' }}>Fix:</strong> {active.fix}
                  </p>
                  <div className="dc-row" style={{ marginTop: '0.6rem' }}>
                    <button type="button" className="dc-btn dc-btn-lime dc-btn-sm" onClick={nextUnsolved}>
                      Next unsolved case
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {activeTopic && (
                      <Link href={`/dockercosmos/concepts/${activeTopic.id}`} className="dc-btn dc-btn-sm">
                        Review dossier
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {verdict === 'wrong' && (
              <div className="dc-feedback is-wrong" role="status" aria-live="polite">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>Not the strongest repair</strong>
                  <p>
                    Check the evidence one more time: which layer produced the symptom (namespaces,
                    cgroups, runtime, storage, networking, or signals)? Choose the fix that matches it.
                  </p>
                </div>
              </div>
            )}

            {activeTopic && (
              <div className="dc-row" style={{ marginTop: 'auto', paddingTop: '0.3rem' }}>
                <Circle className="h-3.5 w-3.5 dc-muted" aria-hidden="true" />
                <span className="dc-small dc-muted">
                  Related dossier:{' '}
                  <Link href={`/dockercosmos/concepts/${activeTopic.id}`} className="dc-link">
                    {activeTopic.title}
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
