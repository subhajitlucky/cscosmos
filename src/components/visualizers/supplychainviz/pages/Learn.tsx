'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_PHASES,
  SUPPLY_PHASE_CONCEPTS,
  type SupplyPhaseId,
} from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'supplychain_learn_progress';

type GateVerdict = 'correct' | 'wrong' | null;

export default function Learn() {
  const { solved, hydrated, toggleSolved, markSolved, resetProgress } =
    usePracticeProgress(STORAGE_KEY);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number | null>>({});
  const [gateVerdicts, setGateVerdicts] = useState<Record<string, GateVerdict>>({});

  const conceptDone = useMemo(
    () => SUPPLY_CONCEPTS.filter((concept) => Boolean(solved[concept.id])).length,
    [solved],
  );
  const gateDone = useMemo(
    () => SUPPLY_PHASES.filter((phase) => Boolean(solved[phase.gate.id])).length,
    [solved],
  );
  const totalUnits = SUPPLY_CONCEPTS.length + SUPPLY_PHASES.length;
  const completedUnits = conceptDone + gateDone;
  const percent = Math.round((completedUnits / Math.max(totalUnits, 1)) * 100);

  const nextConcept = useMemo(
    () => SUPPLY_CONCEPTS.find((concept) => !solved[concept.id]) ?? null,
    [solved],
  );

  function chooseAnswer(phaseId: SupplyPhaseId, index: number) {
    setSelectedAnswers((previous) => ({ ...previous, [phaseId]: index }));
    setGateVerdicts((previous) => ({ ...previous, [phaseId]: null }));
  }

  function checkGate(phaseId: SupplyPhaseId) {
    const phase = SUPPLY_PHASES.find((item) => item.id === phaseId);
    if (!phase) return;
    const selected = selectedAnswers[phaseId];
    if (selected === undefined || selected === null) return;
    const correct = selected === phase.gate.correctIndex;
    setGateVerdicts((previous) => ({ ...previous, [phaseId]: correct ? 'correct' : 'wrong' }));
    if (correct) markSolved(phase.gate.id);
  }

  return (
    <div className="sc-container sc-stack" style={{ gap: '1.5rem' }}>
      <section className="sc-card" style={{ padding: '1.25rem' }}>
        <div className="sc-between" style={{ alignItems: 'flex-start' }}>
          <div className="sc-stack" style={{ gap: '0.7rem', maxWidth: '48rem' }}>
            <div className="sc-row">
              <span className="sc-badge sc-badge-ochre">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                4-phase custody path
              </span>
              <span className="sc-badge">Local-first review log</span>
            </div>
            <h1 className="sc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)' }}>
              Follow every handoff.
            </h1>
            <p className="sc-lede">
              Four phases take you from the attack surface through inventory, provenance, and
              enforcement. Review the {SUPPLY_CONCEPTS.length} dossiers, pass the phase gate when you
              are ready, and see the evidence chain lock together.
            </p>
            <div className="sc-actions">
              {nextConcept ? (
                <Link href={`/supplychain/concepts/${nextConcept.id}`} className="sc-btn sc-btn-primary">
                  {conceptDone > 0 ? 'Resume with next dossier' : 'Start first dossier'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link href="/supplychain/problems" className="sc-btn sc-btn-primary">
                  Path complete — work incidents
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <Link href="/supplychain/lab" className="sc-btn">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Provenance Forge
              </Link>
              <Link href="/supplychain/problems" className="sc-btn sc-btn-ghost">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Incident docket
              </Link>
            </div>
          </div>

          <div className="sc-progress" style={{ width: 'min(100%, 270px)', flex: '1 1 230px' }}>
            <div className="sc-progress-head">
              <span>Custody progress</span>
              <strong>{hydrated ? `${completedUnits}/${totalUnits}` : '—'}</strong>
            </div>
            <div className="sc-progress-track" aria-hidden="true">
              <div className="sc-progress-bar" style={{ width: `${hydrated ? percent : 0}%` }} />
            </div>
            <div className="sc-row sc-small sc-muted" style={{ justifyContent: 'space-between' }}>
              <span>{hydrated ? `${percent}% complete` : 'Loading local log…'}</span>
              <span>
                {conceptDone} dossiers · {gateDone} gates
              </span>
            </div>
            {hydrated && completedUnits > 0 && (
              <button type="button" onClick={resetProgress} className="sc-btn sc-btn-ghost sc-btn-sm">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset local log
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="sc-learn-layout">
        <div className="sc-stack" style={{ gap: '1rem' }}>
          {SUPPLY_PHASE_CONCEPTS.map(({ phase, concepts }) => {
            const phaseDone = concepts.filter((concept) => Boolean(solved[concept.id])).length;
            const gateSolved = Boolean(solved[phase.gate.id]);
            const selected = selectedAnswers[phase.id];
            const verdict = gateVerdicts[phase.id] ?? null;
            const checked = selected !== undefined && selected !== null;

            return (
              <section key={phase.id} id={`phase-${phase.id}`} className="sc-card sc-phase-block" style={{ scrollMarginTop: '6rem' }}>
                <div className="sc-phase-top">
                  <div>
                    <p className="sc-kicker">
                      {phase.number} / {phase.kicker}
                    </p>
                    <h2 className="sc-h2" style={{ fontSize: 'clamp(1.3rem, 2.4vw, 1.7rem)', marginTop: '0.2rem' }}>
                      {phase.name}
                    </h2>
                    <p>{phase.summary}</p>
                  </div>
                  <div className="sc-row">
                    {gateSolved && (
                      <span className="sc-badge sc-badge-mint">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Gate passed
                      </span>
                    )}
                    <span className="sc-badge sc-badge-ochre">
                      {phaseDone}/{concepts.length} reviewed
                    </span>
                  </div>
                </div>

                <ol className="sc-lesson-list">
                  {concepts.map((concept) => {
                    const done = Boolean(solved[concept.id]);
                    return (
                      <li key={concept.id} className={`sc-lesson-row${done ? ' is-done' : ''}`}>
                        <span className="sc-lesson-number">{String(concept.number).padStart(2, '0')}</span>
                        <div className="sc-lesson-copy">
                          <Link href={`/supplychain/concepts/${concept.id}`} className="sc-lesson-title">
                            {concept.title}
                          </Link>
                          <p className="sc-lesson-meta">
                            {concept.difficulty} · {concept.minutes} min · {concept.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="sc-check-btn"
                          onClick={() => toggleSolved(concept.id)}
                          aria-pressed={done}
                          aria-label={`${done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}: ${concept.title}`}
                          title={done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}
                        >
                          {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div className="sc-gate">
                  <div className="sc-between">
                    <h3 className="sc-row" style={{ gap: '0.4rem' }}>
                      <Target className="h-4 w-4" aria-hidden="true" />
                      Phase gate
                    </h3>
                    {gateSolved && (
                      <span className="sc-badge sc-badge-mint">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Passed
                      </span>
                    )}
                  </div>
                  <p>{phase.gate.prompt}</p>
                  <fieldset className="sc-option-list">
                    <legend className="sc-visually-hidden">Choose the best answer</legend>
                    {phase.gate.options.map((option, index) => {
                      const isChecked = selected === index;
                      const showCorrect = verdict === 'correct' && isChecked;
                      const showWrong = verdict === 'wrong' && isChecked;
                      return (
                        <label
                          key={option}
                          className={`sc-option${showCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`gate-${phase.id}`}
                            value={index}
                            checked={isChecked}
                            onChange={() => chooseAnswer(phase.id, index)}
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </fieldset>
                  <div className="sc-row">
                    <button
                      type="button"
                      className="sc-btn sc-btn-primary sc-btn-sm"
                      onClick={() => checkGate(phase.id)}
                      disabled={!checked}
                    >
                      Check phase gate
                    </button>
                    {verdict === 'wrong' && (
                      <span className="sc-small" style={{ color: 'var(--sc-alert)' }}>
                        Not yet — re-read the dossiers and try another answer.
                      </span>
                    )}
                  </div>
                  {verdict && (
                    <div
                      className={`sc-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`}
                      role="status"
                      aria-live="polite"
                    >
                      {verdict === 'correct' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <strong>{verdict === 'correct' ? 'Gate cleared' : 'Evidence does not support that choice'}</strong>
                        <p>{phase.gate.explanation}</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <aside className="sc-learn-aside sc-stack" style={{ gap: '0.85rem' }}>
          <section className="sc-card sc-card-flat">
            <p className="sc-mono-label">Jump to phase</p>
            <ul className="sc-step-rail" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: '0.55rem' }}>
              {SUPPLY_PHASES.map((phase) => (
                <li key={phase.id}>
                  <a href={`#phase-${phase.id}`} className="sc-pill" style={{ width: '100%', justifyContent: 'space-between' }}>
                    <span>{phase.number} · {phase.name}</span>
                    <span>
                      {SUPPLY_CONCEPTS.filter((concept) => concept.phase === phase.id && solved[concept.id]).length}/
                      {SUPPLY_CONCEPTS.filter((concept) => concept.phase === phase.id).length}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="sc-card sc-card-flat">
            <p className="sc-mono-label">Practice surfaces</p>
            <div className="sc-stack" style={{ gap: '0.5rem', marginTop: '0.55rem' }}>
              <Link href="/supplychain/concepts" className="sc-btn sc-btn-sm">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                All 12 concepts
              </Link>
              <Link href="/supplychain/lab" className="sc-btn sc-btn-sm">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Open lab
              </Link>
              <Link href="/supplychain/problems" className="sc-btn sc-btn-sm">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Incident docket
              </Link>
              <Link href="/supplychain/cheatsheet" className="sc-btn sc-btn-sm">
                Command recipes
              </Link>
            </div>
          </section>

          <section className="sc-card-docket sc-card-verified">
            <p className="sc-mono-label">Local-first</p>
            <p className="sc-small sc-muted" style={{ marginTop: '0.35rem' }}>
              Review logs and gate passes are stored in this browser only. No account required.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
