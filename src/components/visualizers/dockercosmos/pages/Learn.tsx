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
  Sparkles,
  Target,
} from 'lucide-react';
import {
  DOCKER_TOPICS,
  DOCKER_PHASES,
  DOCKER_PHASE_TOPICS,
  type DockerPhaseId,
} from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_learn_progress';

type GateVerdict = 'correct' | 'wrong' | null;

export default function Learn() {
  const { solved, hydrated, toggleSolved, markSolved, resetProgress } =
    usePracticeProgress(STORAGE_KEY);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number | null>>({});
  const [gateVerdicts, setGateVerdicts] = useState<Record<string, GateVerdict>>({});

  const topicDone = useMemo(
    () => DOCKER_TOPICS.filter((topic) => Boolean(solved[topic.id])).length,
    [solved],
  );
  const gateDone = useMemo(
    () => DOCKER_PHASES.filter((phase) => Boolean(solved[phase.gate.id])).length,
    [solved],
  );
  const totalUnits = DOCKER_TOPICS.length + DOCKER_PHASES.length;
  const completedUnits = topicDone + gateDone;
  const percent = Math.round((completedUnits / Math.max(totalUnits, 1)) * 100);

  const nextTopic = useMemo(
    () => DOCKER_TOPICS.find((topic) => !solved[topic.id]) ?? null,
    [solved],
  );

  function chooseAnswer(phaseId: DockerPhaseId, index: number) {
    setSelectedAnswers((previous) => ({ ...previous, [phaseId]: index }));
    setGateVerdicts((previous) => ({ ...previous, [phaseId]: null }));
  }

  function checkGate(phaseId: DockerPhaseId) {
    const phase = DOCKER_PHASES.find((item) => item.id === phaseId);
    if (!phase) return;
    const selected = selectedAnswers[phaseId];
    if (selected === undefined || selected === null) return;
    const correct = selected === phase.gate.correctIndex;
    setGateVerdicts((previous) => ({ ...previous, [phaseId]: correct ? 'correct' : 'wrong' }));
    if (correct) markSolved(phase.gate.id);
  }

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.35rem' }}>
      <section className="dc-card">
        <div className="dc-between" style={{ alignItems: 'flex-start' }}>
          <div className="dc-stack" style={{ gap: '0.65rem', maxWidth: '48rem' }}>
            <div className="dc-row">
              <span className="dc-badge dc-badge-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                4-phase engine path
              </span>
              <span className="dc-badge">Local-first operator log</span>
            </div>
            <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.95rem)' }}>
              Follow one container from CLI to kernel.
            </h1>
            <p className="dc-lede">
              Four engine phases cover isolation, layers, networks, and operations. Review the{' '}
              {DOCKER_TOPICS.length} dossiers, clear each phase gate, and build the complete Linux
              container model.
            </p>
            <div className="dc-actions">
              {nextTopic ? (
                <Link href={`/dockercosmos/concepts/${nextTopic.id}`} className="dc-btn dc-btn-primary">
                  {topicDone > 0 ? 'Resume next dossier' : 'Start first dossier'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link href="/dockercosmos/problems" className="dc-btn dc-btn-primary">
                  Path complete — work incidents
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <Link href="/dockercosmos/labs" className="dc-btn dc-btn-lime">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Open labs
              </Link>
              <Link href="/dockercosmos/concepts" className="dc-btn dc-btn-ghost">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                All dossiers
              </Link>
            </div>
          </div>

          <div className="dc-progress" style={{ width: 'min(100%, 270px)', flex: '1 1 230px' }}>
            <div className="dc-progress-head">
              <span>Engine progress</span>
              <strong>{hydrated ? `${completedUnits}/${totalUnits}` : '—'}</strong>
            </div>
            <div className="dc-progress-track" aria-hidden="true">
              <div className="dc-progress-bar" style={{ width: `${hydrated ? percent : 0}%` }} />
            </div>
            <div className="dc-row dc-small dc-muted" style={{ justifyContent: 'space-between' }}>
              <span>{hydrated ? `${percent}% complete` : 'Loading local log…'}</span>
              <span>{topicDone} dossiers · {gateDone} gates</span>
            </div>
            {hydrated && completedUnits > 0 && (
              <button type="button" onClick={resetProgress} className="dc-btn dc-btn-ghost dc-btn-sm">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset local log
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="dc-learn-layout">
        <div className="dc-stack" style={{ gap: '0.95rem' }}>
          {DOCKER_PHASE_TOPICS.map(({ phase, topics }) => {
            const phaseDone = topics.filter((topic) => Boolean(solved[topic.id])).length;
            const gateSolved = Boolean(solved[phase.gate.id]);
            const selected = selectedAnswers[phase.id];
            const verdict = gateVerdicts[phase.id] ?? null;
            const checked = selected !== undefined && selected !== null;

            return (
              <section
                key={phase.id}
                id={`phase-${phase.id}`}
                className="dc-card dc-phase-block"
                style={{ scrollMarginTop: '5.8rem' }}
              >
                <div className="dc-phase-top">
                  <div>
                    <p className="dc-kicker">{phase.number} / {phase.kicker}</p>
                    <h2 className="dc-h2" style={{ fontSize: 'clamp(1.25rem, 2.3vw, 1.65rem)', marginTop: '0.2rem' }}>
                      {phase.name}
                    </h2>
                    <p>{phase.summary}</p>
                  </div>
                  <div className="dc-row">
                    {gateSolved && (
                      <span className="dc-badge dc-badge-teal">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Gate passed
                      </span>
                    )}
                    <span className="dc-badge dc-badge-primary">{phaseDone}/{topics.length} reviewed</span>
                  </div>
                </div>

                <ol className="dc-lesson-list">
                  {topics.map((topic) => {
                    const done = Boolean(solved[topic.id]);
                    return (
                      <li key={topic.id} className={`dc-lesson-row${done ? ' is-done' : ''}`}>
                        <span className="dc-lesson-number">{String(topic.number).padStart(2, '0')}</span>
                        <div className="dc-lesson-copy">
                          <Link href={`/dockercosmos/concepts/${topic.id}`} className="dc-lesson-title">
                            {topic.title}
                          </Link>
                          <p className="dc-lesson-meta">
                            {topic.difficulty} · {topic.minutes} min · {topic.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="dc-check-btn"
                          onClick={() => toggleSolved(topic.id)}
                          aria-pressed={done}
                          aria-label={`${done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}: ${topic.title}`}
                          title={done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}
                        >
                          {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <div className="dc-gate">
                  <div className="dc-between">
                    <h3 className="dc-row" style={{ gap: '0.35rem' }}>
                      <Target className="h-4 w-4" aria-hidden="true" />
                      Phase gate
                    </h3>
                    {gateSolved && (
                      <span className="dc-badge dc-badge-teal">
                        <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Passed
                      </span>
                    )}
                  </div>
                  <p>{phase.gate.prompt}</p>
                  <fieldset className="dc-option-list">
                    <legend className="dc-visually-hidden">Choose the best answer</legend>
                    {phase.gate.options.map((option, index) => {
                      const isChecked = selected === index;
                      const showCorrect = verdict === 'correct' && isChecked;
                      const showWrong = verdict === 'wrong' && isChecked;
                      return (
                        <label
                          key={option}
                          className={`dc-option${showCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`gate-${phase.id}`}
                            checked={isChecked}
                            onChange={() => chooseAnswer(phase.id, index)}
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </fieldset>
                  <div className="dc-row">
                    <button
                      type="button"
                      className="dc-btn dc-btn-primary dc-btn-sm"
                      onClick={() => checkGate(phase.id)}
                      disabled={!checked}
                    >
                      Check phase gate
                    </button>
                    {verdict === 'wrong' && (
                      <span className="dc-small" style={{ color: 'var(--dc-alert)' }}>
                        Not yet — compare namespaces, cgroups, layers, and signals.
                      </span>
                    )}
                  </div>
                  {verdict && (
                    <div
                      className={`dc-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`}
                      role="status"
                      aria-live="polite"
                    >
                      {verdict === 'correct' ? (
                        <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <strong>{verdict === 'correct' ? 'Gate cleared' : 'Check the evidence again'}</strong>
                        <p>{phase.gate.explanation}</p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <aside className="dc-learn-aside dc-stack" style={{ gap: '0.8rem' }}>
          <section className="dc-card dc-card-flat">
            <p className="dc-mono-label">Jump to phase</p>
            <div className="dc-filter-row" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: '0.5rem' }}>
              {DOCKER_PHASES.map((phase) => (
                <a
                  key={phase.id}
                  href={`#phase-${phase.id}`}
                  className="dc-pill"
                  style={{ justifyContent: 'space-between' }}
                >
                  <span>{phase.number} · {phase.name}</span>
                  <span>
                    {DOCKER_TOPICS.filter((topic) => topic.phase === phase.id && solved[topic.id]).length}/
                    {DOCKER_TOPICS.filter((topic) => topic.phase === phase.id).length}
                  </span>
                </a>
              ))}
            </div>
          </section>

          <section className="dc-card dc-card-flat">
            <p className="dc-mono-label">Practice surfaces</p>
            <div className="dc-stack" style={{ gap: '0.45rem', marginTop: '0.5rem' }}>
              <Link href="/dockercosmos/concepts" className="dc-btn dc-btn-sm">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                All 12 dossiers
              </Link>
              <Link href="/dockercosmos/labs" className="dc-btn dc-btn-sm">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Container labs
              </Link>
              <Link href="/dockercosmos/problems" className="dc-btn dc-btn-sm">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Incident docket
              </Link>
              <Link href="/dockercosmos/cheatsheet" className="dc-btn dc-btn-sm">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Ops recipes
              </Link>
            </div>
          </section>

          <section className="dc-layer-card layer-teal">
            <p className="dc-mono-label">Local-first</p>
            <p className="dc-small dc-muted" style={{ marginTop: '0.3rem' }}>
              Reviewed dossiers and passed gates stay in this browser. No account needed.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
