'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  Circle,
  CircleCheck,
  Compass,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  K8S_PHASE_TOPICS,
  K8S_PHASES,
  K8S_TOPICS,
  type K8sPhaseId,
} from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_learn_progress';

type GateVerdict = 'correct' | 'wrong' | null;

export default function Learn() {
  const { solved, hydrated, toggleSolved, markSolved, resetProgress } =
    usePracticeProgress(STORAGE_KEY);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [verdicts, setVerdicts] = useState<Record<string, GateVerdict>>({});

  const reviewedTopics = useMemo(
    () => K8S_TOPICS.filter((topic) => Boolean(solved[topic.id])).length,
    [solved],
  );
  const passedGates = useMemo(
    () => K8S_PHASES.filter((phase) => Boolean(solved[phase.gate.id])).length,
    [solved],
  );
  const totalUnits = K8S_TOPICS.length + K8S_PHASES.length;
  const completedUnits = reviewedTopics + passedGates;
  const percent = Math.round((completedUnits / totalUnits) * 100);
  const nextTopic = K8S_TOPICS.find((topic) => !solved[topic.id]) ?? null;

  function choose(phaseId: K8sPhaseId, index: number) {
    setAnswers((previous) => ({ ...previous, [phaseId]: index }));
    setVerdicts((previous) => ({ ...previous, [phaseId]: null }));
  }

  function clearGate(phaseId: K8sPhaseId) {
    const phase = K8S_PHASES.find((item) => item.id === phaseId);
    if (!phase) return;
    const selected = answers[phaseId];
    if (selected === undefined || selected === null) return;
    const correct = selected === phase.gate.correctIndex;
    setVerdicts((previous) => ({ ...previous, [phaseId]: correct ? 'correct' : 'wrong' }));
    if (correct) markSolved(phase.gate.id);
  }

  return (
    <div className="k8-container k8-page">
      <section className="k8-page-head k8-learn-head">
        <div>
          <p className="k8-kicker">Guided path · 4 sectors · 28 dossiers</p>
          <h1 className="k8-h1 k8-h1-sm">Fly the control loop in order.</h1>
          <p className="k8-lede">
            Work sector by sector: read each dossier, mark it reviewed in your local flight log,
            then clear the sector gate. Progress stays in this browser — no sign-in, no server.
          </p>
          <div className="k8-actions">
            {nextTopic ? (
              <Link href={`${BASE}/concepts/${nextTopic.id}`} className="k8-btn k8-btn-amber">
                {reviewedTopics > 0 ? `Continue: ${nextTopic.title}` : 'Start dossier 01'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link href={`${BASE}/problems`} className="k8-btn k8-btn-amber">
                Path complete — enter incident desk
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link href={`${BASE}/lab`} className="k8-btn k8-btn-outline">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Scheduler lab
            </Link>
          </div>
        </div>

        <aside className="k8-progress-panel" aria-label="Guided path progress">
          <div className="k8-progress-ring" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" className="k8-ring-track" />
              <circle
                cx="60"
                cy="60"
                r="50"
                className="k8-ring-value"
                strokeDasharray={`${(hydrated ? percent : 0) * 3.1416} 314.16`}
              />
            </svg>
            <span>{hydrated ? `${percent}%` : '—'}</span>
          </div>
          <div className="k8-progress-copy">
            <span className="k8-micro">Local flight log</span>
            <strong>{hydrated ? `${completedUnits} / ${totalUnits} units` : 'Loading…'}</strong>
            <p>{reviewedTopics} dossiers reviewed · {passedGates} sector gates cleared</p>
            {hydrated && completedUnits > 0 && (
              <button type="button" className="k8-btn k8-btn-ghost k8-btn-sm" onClick={resetProgress}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset log
              </button>
            )}
          </div>
        </aside>
      </section>

      <div className="k8-learn-layout">
        <nav className="k8-learn-rail" aria-label="Sectors">
          <span className="k8-micro">Sectors</span>
          {K8S_PHASES.map((phase) => {
            const count = K8S_TOPICS.filter((topic) => topic.phase === phase.id && solved[topic.id]).length;
            const gate = Boolean(solved[phase.gate.id]);
            return (
              <a key={phase.id} href={`#sector-${phase.id}`} className="k8-rail-item">
                <span className="k8-rail-num">{phase.number}</span>
                <span>
                  <strong>{phase.name}</strong>
                  <small>{count}/7 reviewed · {gate ? 'gate cleared' : 'gate open'}</small>
                </span>
              </a>
            );
          })}
          <div className="k8-rail-note">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Gates are checks, not locks. You can read any dossier at any time.
          </div>
        </nav>

        <div className="k8-learn-sectors">
          {K8S_PHASE_TOPICS.map(({ phase, topics }) => {
            const gateCleared = Boolean(solved[phase.gate.id]);
            const selected = answers[phase.id];
            const verdict = verdicts[phase.id] ?? null;
            const hasAnswer = selected !== undefined && selected !== null;
            const reviewed = topics.filter((topic) => Boolean(solved[topic.id])).length;

            return (
              <section key={phase.id} id={`sector-${phase.id}`} className="k8-sector-block">
                <header className="k8-sector-block-head">
                  <div className="k8-sector-badge">{phase.number}</div>
                  <div>
                    <span className="k8-micro">{phase.kicker}</span>
                    <h2>{phase.name}</h2>
                    <p>{phase.summary}</p>
                  </div>
                  <div className="k8-sector-block-meta">
                    <span className={`k8-status-pill ${gateCleared ? 'tone-mint' : 'tone-amber'}`}>
                      {gateCleared ? 'Gate cleared' : `${reviewed} / ${topics.length} reviewed`}
                    </span>
                  </div>
                </header>

                <ol className="k8-learn-list">
                  {topics.map((topic, index) => {
                    const done = Boolean(solved[topic.id]);
                    return (
                      <li key={topic.id} className={`k8-learn-row${done ? ' is-done' : ''}`}>
                        <span className="k8-learn-index">{phase.number}.{index + 1}</span>
                        <div className="k8-learn-copy">
                          <Link href={`${BASE}/concepts/${topic.id}`}>{topic.title}</Link>
                          <p>
                            {topic.difficulty} · {topic.minutes} min · {topic.summary}
                          </p>
                        </div>
                        <span className="k8-learn-tags">{topic.tags.slice(0, 2).join(' · ')}</span>
                        <button
                          type="button"
                          className="k8-review-toggle"
                          onClick={() => toggleSolved(topic.id)}
                          aria-pressed={done}
                          aria-label={`${done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}: ${topic.title}`}
                        >
                          {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div className={`k8-gate${gateCleared ? ' is-cleared' : ''}`}>
                  <div className="k8-gate-head">
                    <span className="k8-gate-icon"><ShieldCheck className="h-4 w-4" aria-hidden="true" /></span>
                    <div>
                      <span className="k8-micro">Sector clearance</span>
                      <h3>{phase.gate.prompt}</h3>
                    </div>
                    {gateCleared && <span className="k8-status-pill tone-mint">Passed</span>}
                  </div>
                  <fieldset className="k8-options">
                    <legend className="k8-visually-hidden">Select the best answer</legend>
                    {phase.gate.options.map((option, index) => {
                      const checked = selected === index;
                      const correct = verdict === 'correct' && checked;
                      const wrong = verdict === 'wrong' && checked;
                      const reveal = verdict === 'wrong' && index === phase.gate.correctIndex;
                      return (
                        <label
                          key={option}
                          className={`k8-option${correct || reveal ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`k8-gate-${phase.id}`}
                            checked={checked}
                            onChange={() => choose(phase.id, index)}
                          />
                          <span className="k8-option-key">{String.fromCharCode(65 + index)}</span>
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </fieldset>
                  <div className="k8-gate-actions">
                    <button
                      type="button"
                      className="k8-btn k8-btn-primary"
                      onClick={() => clearGate(phase.id)}
                      disabled={!hasAnswer}
                    >
                      Clear sector gate
                    </button>
                    {verdict === 'wrong' && (
                      <span className="k8-feedback-inline is-wrong">
                        Not yet — compare the contract each component actually guarantees.
                      </span>
                    )}
                  </div>
                  {verdict && (
                    <div className={`k8-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`} role="status" aria-live="polite">
                      {verdict === 'correct' ? <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      <div>
                        <strong>{verdict === 'correct' ? 'Gate cleared' : 'Try the evidence again'}</strong>
                        <p>{phase.gate.explanation}</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          <section className="k8-learn-finish">
            <div>
              <p className="k8-kicker">After the path</p>
              <h2 className="k8-h2">Put the loop under pressure.</h2>
              <p>Run the Scheduler Flight Deck, then work all twelve incident cases with shared local progress.</p>
            </div>
            <div className="k8-actions">
              <Link href={`${BASE}/lab`} className="k8-btn k8-btn-amber">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Scheduler lab
              </Link>
              <Link href={`${BASE}/problems`} className="k8-btn k8-btn-outline">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Incident desk
              </Link>
              <Link href={`${BASE}/cheatsheet`} className="k8-btn k8-btn-ghost">
                <Terminal className="h-4 w-4" aria-hidden="true" /> Runbook
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
