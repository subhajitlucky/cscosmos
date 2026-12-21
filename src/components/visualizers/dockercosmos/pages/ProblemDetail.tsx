'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  ClipboardCheck,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { DOCKER_PROBLEMS, getDockerProblem } from '../data/problems';
import { getDockerTopic } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_practice_progress';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = getDockerProblem(problemId);
  const { solved, markSolved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    setSelectedOption(null);
    setVerdict('idle');
  }, [problemId]);

  if (!problem) {
    return (
      <div className="dc-container dc-container-narrow">
        <div className="dc-empty">
          <h1 className="dc-h2">Incident not found</h1>
          <p>That scenario is not in the container incident docket.</p>
          <Link href="/dockercosmos/problems" className="dc-btn dc-btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to docket
          </Link>
        </div>
      </div>
    );
  }

  const activeProblem = problem;
  const index = DOCKER_PROBLEMS.findIndex((item) => item.id === activeProblem.id);
  const previous = index > 0 ? DOCKER_PROBLEMS[index - 1] : null;
  const next = index < DOCKER_PROBLEMS.length - 1 ? DOCKER_PROBLEMS[index + 1] : null;
  const topic = getDockerTopic(activeProblem.conceptId);
  const done = Boolean(solved[activeProblem.id]);

  function checkAnswer() {
    if (selectedOption === null) return;
    if (selectedOption === activeProblem.answer) {
      setVerdict('correct');
      markSolved(activeProblem.id);
    } else {
      setVerdict('wrong');
    }
  }

  return (
    <div className="dc-container dc-container-narrow dc-stack" style={{ gap: '0.95rem' }}>
      <div className="dc-between">
        <Link href="/dockercosmos/problems" className="dc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Incident docket
        </Link>
        <span className="dc-badge">
          Case {String(activeProblem.number).padStart(2, '0')} / {DOCKER_PROBLEMS.length}
        </span>
      </div>

      <article className="dc-problem-stage" aria-label={`Scenario ${activeProblem.number}`}>
        <div className="dc-between">
          <div className="dc-problem-meta">
            <span className="dc-badge dc-badge-primary">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {activeProblem.category}
            </span>
            <span className="dc-badge">{activeProblem.difficulty}</span>
            <span className="dc-badge">{activeProblem.minutes} min</span>
            {done && (
              <span className="dc-badge dc-badge-teal">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Solved locally
              </span>
            )}
          </div>
          <button
            type="button"
            className="dc-btn dc-btn-ghost dc-btn-sm"
            onClick={() => toggleSolved(activeProblem.id)}
            aria-pressed={done}
          >
            {done ? 'Mark unsolved' : 'Mark solved'}
          </button>
        </div>

        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.6rem, 3.4vw, 2.35rem)' }}>
          {activeProblem.title}
        </h1>
        <p className="dc-problem-situation">{activeProblem.situation}</p>

        <div>
          <p className="dc-mono-label" style={{ marginBottom: '0.3rem' }}>
            Evidence · {activeProblem.evidenceLabel}
          </p>
          <pre className="dc-evidence">{activeProblem.evidence}</pre>
        </div>

        <p className="dc-small" style={{ margin: 0, color: 'var(--dc-ink)', fontWeight: 700 }}>
          {activeProblem.question}
        </p>

        <fieldset className="dc-option-list">
          <legend className="dc-visually-hidden">Choose the best response</legend>
          {activeProblem.options.map((option, optionIndex) => {
            const isSelected = selectedOption === optionIndex;
            const showCorrect = verdict === 'correct' && isSelected;
            const showWrong = verdict === 'wrong' && isSelected;
            const revealCorrect = verdict === 'wrong' && optionIndex === activeProblem.answer;
            return (
              <label
                key={option}
                className={`dc-option${showCorrect || revealCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
              >
                <input
                  type="radio"
                  name={`standalone-problem-${activeProblem.id}`}
                  checked={isSelected}
                  onChange={() => {
                    setSelectedOption(optionIndex);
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
            onClick={checkAnswer}
            disabled={selectedOption === null}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Check diagnosis
          </button>
          {verdict !== 'idle' && (
            <button
              type="button"
              className="dc-btn dc-btn-ghost dc-btn-sm"
              onClick={() => {
                setSelectedOption(null);
                setVerdict('idle');
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          )}
        </div>

        {verdict === 'correct' && (
          <div className="dc-feedback is-correct" role="status" aria-live="polite">
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Root cause confirmed</strong>
              <p>{activeProblem.explanation}</p>
              <p>
                <strong style={{ display: 'inline', fontFamily: 'inherit' }}>Fix:</strong> {activeProblem.fix}
              </p>
            </div>
          </div>
        )}

        {verdict === 'wrong' && (
          <div className="dc-feedback is-wrong" role="status" aria-live="polite">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Not the strongest repair</strong>
              <p>
                Re-read the evidence and map it to the layer that produced it. The highlighted answer
                is the one that closes the actual failure.
              </p>
            </div>
          </div>
        )}

        {topic && (
          <div className="dc-callout dc-callout-teal">
            <div className="dc-callout-title">Related dossier</div>
            <p>
              {topic.summary}{' '}
              <Link href={`/dockercosmos/concepts/${topic.id}`} className="dc-link">
                Open {topic.title}
              </Link>
            </p>
          </div>
        )}

        <div className="dc-prev-next">
          {previous ? (
            <Link href={`/dockercosmos/problems/${previous.id}`} className="dc-btn dc-btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Case {String(previous.number).padStart(2, '0')} · {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/dockercosmos/problems/${next.id}`} className="dc-btn dc-btn-primary dc-btn-sm">
              Case {String(next.number).padStart(2, '0')} · {next.title}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <Link href="/dockercosmos/cheatsheet" className="dc-btn dc-btn-primary dc-btn-sm">
              Grab ops recipes
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
