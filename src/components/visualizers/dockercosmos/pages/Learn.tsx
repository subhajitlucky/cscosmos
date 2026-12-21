'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
  Compass,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import {
  DOCKER_PHASE_TOPICS,
  DOCKER_PHASES,
  DOCKER_TOPICS,
  type DockerPhaseId,
} from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_learn_progress';

export default function Learn() {
  const { solved, hydrated, toggleSolved, markSolved, resetProgress } = usePracticeProgress(STORAGE_KEY);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [verdicts, setVerdicts] = useState<Record<string, 'correct' | 'wrong' | null>>({});

  const reviewed = useMemo(() => DOCKER_TOPICS.filter((topic) => Boolean(solved[topic.id])).length, [solved]);
  const signedOff = useMemo(() => DOCKER_PHASES.filter((phase) => Boolean(solved[phase.gate.id])).length, [solved]);
  const total = DOCKER_TOPICS.length + DOCKER_PHASES.length;
  const done = reviewed + signedOff;
  const percent = Math.round((done / total) * 100);
  const next = DOCKER_TOPICS.find((topic) => !solved[topic.id]) ?? null;

  function checkGate(phaseId: DockerPhaseId) {
    const phase = DOCKER_PHASES.find((item) => item.id === phaseId);
    if (!phase) return;
    const selected = answers[phaseId];
    if (selected === undefined || selected === null) return;
    const correct = selected === phase.gate.correctIndex;
    setVerdicts((prev) => ({ ...prev, [phaseId]: correct ? 'correct' : 'wrong' }));
    if (correct) markSolved(phase.gate.id);
  }

  return (
    <div className="dd-container dd-page">
      <header className="dd-page-head dd-learn-head">
        <div>
          <p className="dd-kicker">Work order · 4 chapters · 12 plates</p>
          <h1 className="dd-h1 dd-h1-sm">Assemble the engine model in order.</h1>
          <p className="dd-lede">
            Each chapter opens a layer of the stack: isolation, storage, networking, and operations.
            Review each plate, mark it in your local log, then sign off the chapter QA gate. No
            account, no daemon, no cost.
          </p>
          <div className="dd-actions">
            {next ? (
              <Link href={`${BASE}/concepts/${next.id}`} className="dd-btn dd-btn-orange">
                {reviewed > 0 ? `Resume plate ${String(next.number).padStart(2, '0')} · ${next.title}` : 'Start plate 01'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link href={`${BASE}/problems`} className="dd-btn dd-btn-orange">
                Manual complete — open breakdown tickets <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link href={`${BASE}/labs`} className="dd-btn dd-btn-outline">
              <FlaskConical className="h-4 w-4" aria-hidden="true" /> Test bays
            </Link>
          </div>
        </div>

        <aside className="dd-workorder" aria-label="Manual progress">
          <div className="dd-workorder-top">
            <span className="dd-micro">Local work order</span>
            <strong>{hydrated ? `${percent}%` : '—'}</strong>
          </div>
          <div className="dd-segment-bar" aria-hidden="true">
            {DOCKER_TOPICS.map((topic) => (
              <span key={topic.id} className={solved[topic.id] ? 'is-on' : ''} />
            ))}
          </div>
          <div className="dd-workorder-meta">
            <span>{reviewed}/12 plates reviewed</span>
            <span>{signedOff}/4 QA gates signed</span>
          </div>
          {hydrated && done > 0 && (
            <button type="button" className="dd-text-btn" onClick={resetProgress}>
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset local log
            </button>
          )}
        </aside>
      </header>

      <div className="dd-learn-grid">
        <aside className="dd-learn-index" aria-label="Chapters">
          <span className="dd-micro">Chapters</span>
          {DOCKER_PHASES.map((phase) => {
            const count = DOCKER_TOPICS.filter((topic) => topic.phase === phase.id && solved[topic.id]).length;
            return (
              <a key={phase.id} href={`#chapter-${phase.id}`} className="dd-learn-index-row">
                <span className="dd-learn-index-num">{phase.number}</span>
                <span>
                  <strong>{phase.name}</strong>
                  <small>{count}/3 reviewed · {solved[phase.gate.id] ? 'signed off' : 'QA open'}</small>
                </span>
              </a>
            );
          })}
          <div className="dd-learn-note">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <p>QA gates are self-checks, not locks. Jump to any plate whenever you need it.</p>
          </div>
        </aside>

        <div className="dd-learn-chapters">
          {DOCKER_PHASE_TOPICS.map(({ phase, topics }) => {
            const signed = Boolean(solved[phase.gate.id]);
            const selected = answers[phase.id];
            const verdict = verdicts[phase.id] ?? null;
            const phaseReviewed = topics.filter((topic) => Boolean(solved[topic.id])).length;
            return (
              <section key={phase.id} id={`chapter-${phase.id}`} className="dd-chapter-block">
                <header className="dd-chapter-block-head">
                  <div className="dd-chapter-block-num">{phase.number}</div>
                  <div>
                    <span className="dd-micro">{phase.kicker}</span>
                    <h2>{phase.name}</h2>
                    <p>{phase.summary}</p>
                  </div>
                  <span className={`dd-stamp ${signed ? 'is-signed' : ''}`}>{signed ? 'QA SIGNED' : `${phaseReviewed}/3 REVIEWED`}</span>
                </header>

                <ol className="dd-plate-list">
                  {topics.map((topic) => {
                    const plateDone = Boolean(solved[topic.id]);
                    return (
                      <li key={topic.id} className={`dd-plate-row${plateDone ? ' is-done' : ''}`}>
                        <span className="dd-plate-no">{String(topic.number).padStart(2, '0')}</span>
                        <div className="dd-plate-copy">
                          <Link href={`${BASE}/concepts/${topic.id}`}>{topic.title}</Link>
                          <p>{topic.difficulty} · {topic.minutes} min · {topic.summary}</p>
                        </div>
                        <span className="dd-plate-cat">{topic.category}</span>
                        <button
                          type="button"
                          className="dd-check-square"
                          onClick={() => toggleSolved(topic.id)}
                          aria-pressed={plateDone}
                          aria-label={`${plateDone ? 'Mark plate unreviewed' : 'Mark plate reviewed'}: ${topic.title}`}
                        >
                          {plateDone ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div className={`dd-qa${signed ? ' is-signed' : ''}`}>
                  <div className="dd-qa-head">
                    <span className="dd-qa-seal"><ShieldCheck className="h-4 w-4" aria-hidden="true" /></span>
                    <div>
                      <span className="dd-micro">Chapter QA sign-off</span>
                      <h3>{phase.gate.prompt}</h3>
                    </div>
                  </div>
                  <fieldset className="dd-options">
                    <legend className="dd-visually-hidden">Choose the best answer</legend>
                    {phase.gate.options.map((option, index) => {
                      const checked = selected === index;
                      const correct = verdict === 'correct' && checked;
                      const wrong = verdict === 'wrong' && checked;
                      const reveal = verdict === 'wrong' && index === phase.gate.correctIndex;
                      return (
                        <label key={option} className={`dd-option${correct || reveal ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                          <input
                            type="radio"
                            name={`dd-gate-${phase.id}`}
                            checked={checked}
                            onChange={() => {
                              setAnswers((prev) => ({ ...prev, [phase.id]: index }));
                              setVerdicts((prev) => ({ ...prev, [phase.id]: null }));
                            }}
                          />
                          <span className="dd-option-key">{String.fromCharCode(65 + index)}</span>
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </fieldset>
                  <div className="dd-qa-actions">
                    <button
                      type="button"
                      className="dd-btn dd-btn-blue"
                      onClick={() => checkGate(phase.id)}
                      disabled={selected === undefined || selected === null}
                    >
                      Sign off QA gate
                    </button>
                    {verdict === 'wrong' && (
                      <span className="dd-inline-fail">Not yet — check what the kernel actually enforces.</span>
                    )}
                  </div>
                  {verdict && (
                    <div className={`dd-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`} role="status" aria-live="polite">
                      {verdict === 'correct' ? <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> : <X className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      <div>
                        <strong>{verdict === 'correct' ? 'QA signed' : 'Inspection failed'}</strong>
                        <p>{phase.gate.explanation}</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          <section className="dd-next-panel">
            <div>
              <p className="dd-kicker">Next on the bench</p>
              <h2 className="dd-h2">Run the plates you just read.</h2>
              <p>Break containers on purpose in the test bays, then work the breakdown tickets.</p>
            </div>
            <div className="dd-actions">
              <Link href={`${BASE}/labs`} className="dd-btn dd-btn-orange">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Open test bays
              </Link>
              <Link href={`${BASE}/problems`} className="dd-btn dd-btn-outline">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Breakdown tickets
              </Link>
              <Link href={`${BASE}/cheatsheet`} className="dd-btn dd-btn-ghost">
                <Terminal className="h-4 w-4" aria-hidden="true" /> Ops recipes
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
