'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Circle,
  CircleCheck,
  Compass,
  FlaskConical,
  RotateCcw,
  ScrollText,
  BadgeCheck,
} from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_PHASES,
  SUPPLY_PHASE_CONCEPTS,
  type SupplyPhaseId,
} from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/security/supplychain';
const STORAGE_KEY = 'supplychain_learn_progress';

export default function Learn() {
  const { solved, hydrated, toggleSolved, markSolved, resetProgress } = usePracticeProgress(STORAGE_KEY);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [verdicts, setVerdicts] = useState<Record<string, 'correct' | 'wrong' | null>>({});

  const dossiersReviewed = useMemo(() => SUPPLY_CONCEPTS.filter((concept) => Boolean(solved[concept.id])).length, [solved]);
  const gatesCleared = useMemo(() => SUPPLY_PHASES.filter((phase) => Boolean(solved[phase.gate.id])).length, [solved]);
  const total = SUPPLY_CONCEPTS.length + SUPPLY_PHASES.length;
  const done = dossiersReviewed + gatesCleared;
  const percent = Math.round((done / total) * 100);
  const next = SUPPLY_CONCEPTS.find((concept) => !solved[concept.id]) ?? null;

  function clearGate(phaseId: SupplyPhaseId) {
    const phase = SUPPLY_PHASES.find((item) => item.id === phaseId);
    if (!phase) return;
    const selected = answers[phaseId];
    if (selected === undefined || selected === null) return;
    const correct = selected === phase.gate.correctIndex;
    setVerdicts((prev) => ({ ...prev, [phaseId]: correct ? 'correct' : 'wrong' }));
    if (correct) markSolved(phase.gate.id);
  }

  return (
    <div className="ev-container ev-page">
      <header className="ev-page-head ev-learn-head">
        <div>
          <span className="ev-mono-label">THE CUSTODY PATH · FOUR CHAPTERS · TWELVE DOSSIERS</span>
          <h1 className="ev-h1 ev-h1-sm">Read the evidence in order.</h1>
          <p className="ev-deck">
            From the first untrusted handoff to enforced admission. Read each dossier, mark it in
            your local ledger, then answer the chapter&apos;s cross-examination. Nothing leaves this
            browser.
          </p>
          <div className="ev-actions">
            {next ? (
              <Link href={`${BASE}/concepts/${next.id}`} className="ev-btn ev-btn-red">
                {dossiersReviewed > 0 ? `Continue with ${next.title}` : 'Open dossier 01'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link href={`${BASE}/problems`} className="ev-btn ev-btn-red">
                Docket complete — open incident files <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link href={`${BASE}/lab`} className="ev-btn ev-btn-outline">
              <FlaskConical className="h-4 w-4" aria-hidden="true" /> Provenance Forge
            </Link>
          </div>
        </div>

        <aside className="ev-ledger-card" aria-label="Local review ledger">
          <div className="ev-ledger-card-head">
            <span className="ev-mono-label">LOCAL REVIEW LEDGER</span>
            <span className="ev-ledger-stamp">{hydrated ? 'OPEN' : '…'}</span>
          </div>
          <div className="ev-ledger-figure">
            <strong>{hydrated ? `${percent}%` : '—'}</strong>
            <span>{dossiersReviewed} / {SUPPLY_CONCEPTS.length} dossiers · {gatesCleared} / {SUPPLY_PHASES.length} gates</span>
          </div>
          <div className="ev-ledger-ticks" aria-hidden="true">
            {SUPPLY_CONCEPTS.map((concept) => (
              <span key={concept.id} className={solved[concept.id] ? 'is-on' : ''} />
            ))}
          </div>
          {hydrated && done > 0 && (
            <button type="button" className="ev-text-link" onClick={resetProgress}>
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Clear local ledger
            </button>
          )}
        </aside>
      </header>

      <div className="ev-learn-layout">
        <aside className="ev-learn-rail" aria-label="Chapters">
          <span className="ev-mono-label">CONTENTS</span>
          {SUPPLY_PHASES.map((phase) => {
            const count = SUPPLY_CONCEPTS.filter((c) => c.phase === phase.id && solved[c.id]).length;
            return (
              <a key={phase.id} href={`#phase-${phase.id}`}>
                <span className="ev-mono-label">{phase.number}</span>
                <strong>{phase.name}</strong>
                <small>{count}/3 reviewed · {solved[phase.gate.id] ? 'gate cleared' : 'gate open'}</small>
              </a>
            );
          })}
          <div className="ev-learn-rail-note">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            <p>Gates ask you to apply the rule; they do not lock the dossier.</p>
          </div>
        </aside>

        <div className="ev-learn-main">
          {SUPPLY_PHASE_CONCEPTS.map(({ phase, concepts }) => {
            const selected = answers[phase.id];
            const verdict = verdicts[phase.id] ?? null;
            const cleared = Boolean(solved[phase.gate.id]);
            return (
              <section key={phase.id} id={`phase-${phase.id}`} className="ev-chapter-sheet">
                <header className="ev-chapter-sheet-head">
                  <span className="ev-big-num">{phase.number}</span>
                  <div>
                    <span className="ev-mono-label">{phase.kicker}</span>
                    <h2>{phase.name}</h2>
                    <p>{phase.summary}</p>
                  </div>
                  <span className={`ev-stamp${cleared ? ' is-cleared' : ''}`}>{cleared ? 'GATE CLEARED' : `${concepts.filter((c) => solved[c.id]).length}/3 REVIEWED`}</span>
                </header>

                <ol className="ev-docket">
                  {concepts.map((concept) => {
                    const checked = Boolean(solved[concept.id]);
                    return (
                      <li key={concept.id} className={checked ? 'is-checked' : ''}>
                        <span className="ev-docket-no">{String(concept.number).padStart(2, '0')}</span>
                        <div>
                          <Link href={`${BASE}/concepts/${concept.id}`}>{concept.title}</Link>
                          <p>{concept.difficulty} · {concept.minutes} min · {concept.summary}</p>
                        </div>
                        <button
                          type="button"
                          className="ev-stamp-check"
                          onClick={() => toggleSolved(concept.id)}
                          aria-pressed={checked}
                          aria-label={`${checked ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}: ${concept.title}`}
                        >
                          {checked ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div className={`ev-gate${cleared ? ' is-cleared' : ''}`}>
                  <div className="ev-gate-head">
                    <span className="ev-stamp-dark"><ScrollText className="h-4 w-4" aria-hidden="true" /> CROSS-EXAMINATION</span>
                    <h3>{phase.gate.prompt}</h3>
                  </div>
                  <fieldset className="ev-options">
                    <legend className="ev-visually-hidden">Choose the best answer</legend>
                    {phase.gate.options.map((option, index) => {
                      const isChecked = selected === index;
                      const correct = verdict === 'correct' && isChecked;
                      const wrong = verdict === 'wrong' && isChecked;
                      const reveal = verdict === 'wrong' && index === phase.gate.correctIndex;
                      return (
                        <label key={option} className={`ev-option${correct || reveal ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                          <input
                            type="radio"
                            name={`ev-gate-${phase.id}`}
                            checked={isChecked}
                            onChange={() => {
                              setAnswers((prev) => ({ ...prev, [phase.id]: index }));
                              setVerdicts((prev) => ({ ...prev, [phase.id]: null }));
                            }}
                          />
                          <span className="ev-option-key">{String.fromCharCode(65 + index)}</span>
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </fieldset>
                  <div className="ev-gate-actions">
                    <button
                      type="button"
                      className="ev-btn ev-btn-dark"
                      onClick={() => clearGate(phase.id)}
                      disabled={selected === undefined || selected === null}
                    >
                      Submit to the record
                    </button>
                    {verdict === 'wrong' && <span className="ev-inline-fail">The record disagrees — compare the evidence.</span>}
                  </div>
                  {verdict && (
                    <div className={`ev-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`} role="status" aria-live="polite">
                      {verdict === 'correct' ? <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      <div>
                        <strong>{verdict === 'correct' ? 'Entered into the record' : 'Objection sustained'}</strong>
                        <p>{phase.gate.explanation}</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          <section className="ev-next-spread">
            <div>
              <span className="ev-mono-label">NEXT IN THE LEDGER</span>
              <h2 className="ev-h2">Put the chain under your own hands.</h2>
              <p>Break a build pipeline in the Provenance Forge, then work the incident files.</p>
            </div>
            <div className="ev-actions">
              <Link href={`${BASE}/lab`} className="ev-btn ev-btn-cream">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Open Provenance Forge
              </Link>
              <Link href={`${BASE}/problems`} className="ev-btn ev-btn-outline-light">
                Incident files
              </Link>
              <Link href={`${BASE}/cheatsheet`} className="ev-btn ev-btn-outline-light">
                <Compass className="h-4 w-4" aria-hidden="true" /> Recipes
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
