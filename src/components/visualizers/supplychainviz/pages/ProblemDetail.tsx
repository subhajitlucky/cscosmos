'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SUPPLY_PROBLEMS, getSupplyProblem } from '../data/problems';
import { getSupplyConcept } from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'supplychain_practice_progress';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = getSupplyProblem(problemId);
  const { solved, markSolved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    setSelectedOption(null);
    setVerdict('idle');
  }, [problemId]);

  if (!problem) {
    return (
      <div className="sc-container sc-container-narrow">
        <div className="sc-empty">
          <h1 className="sc-h2">Incident not found</h1>
          <p>That case is not in the incident docket.</p>
          <Link href="/supplychain/problems" className="sc-btn sc-btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to incident docket
          </Link>
        </div>
      </div>
    );
  }

  const index = SUPPLY_PROBLEMS.findIndex((item) => item.id === problem.id);
  const previous = index > 0 ? SUPPLY_PROBLEMS[index - 1] : null;
  const next = index < SUPPLY_PROBLEMS.length - 1 ? SUPPLY_PROBLEMS[index + 1] : null;
  const activeProblem = problem;
  const concept = getSupplyConcept(activeProblem.conceptId);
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

  function resetAnswer() {
    setSelectedOption(null);
    setVerdict('idle');
  }

  return (
    <div className="sc-container sc-container-narrow sc-stack" style={{ gap: '1rem' }}>
      <div className="sc-row" style={{ justifyContent: 'space-between' }}>
        <Link href="/supplychain/problems" className="sc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Incident docket
        </Link>
        <span className="sc-badge">
          Case {String(problem.number).padStart(2, '0')} / {SUPPLY_PROBLEMS.length}
        </span>
      </div>

      <article className="sc-problem-stage" aria-label={`Scenario ${problem.number}`}>
        <div className="sc-between">
          <div className="sc-problem-meta">
            <span className="sc-badge sc-badge-ochre">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {problem.category}
            </span>
            <span className="sc-badge">{problem.difficulty}</span>
            <span className="sc-badge">{problem.minutes} min</span>
            {done && (
              <span className="sc-badge sc-badge-mint">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Solved locally
              </span>
            )}
          </div>
          <button
            type="button"
            className="sc-btn sc-btn-ghost sc-btn-sm"
            onClick={() => toggleSolved(problem.id)}
            aria-pressed={done}
          >
            {done ? 'Mark unsolved' : 'Mark solved'}
          </button>
        </div>

        <h1 className="sc-h1" style={{ fontSize: 'clamp(1.6rem, 3.4vw, 2.4rem)' }}>
          {problem.title}
        </h1>
        <p className="sc-problem-situation">{problem.situation}</p>

        <div>
          <p className="sc-mono-label" style={{ marginBottom: '0.35rem' }}>
            Evidence · {problem.evidenceLabel}
          </p>
          <pre className="sc-evidence">{problem.evidence}</pre>
        </div>

        <p className="sc-small" style={{ margin: 0, color: 'var(--sc-ink)', fontWeight: 700 }}>
          {problem.question}
        </p>

        <fieldset className="sc-option-list">
          <legend className="sc-visually-hidden">Choose the best response</legend>
          {problem.options.map((option, optionIndex) => {
            const isSelected = selectedOption === optionIndex;
            const showCorrect = verdict === 'correct' && isSelected;
            const showWrong = verdict === 'wrong' && isSelected;
            const revealCorrect = verdict === 'wrong' && optionIndex === problem.answer;
            return (
              <label
                key={option}
                className={`sc-option${showCorrect || revealCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
              >
                <input
                  type="radio"
                  name={`standalone-problem-${problem.id}`}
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

        <div className="sc-row">
          <button
            type="button"
            className="sc-btn sc-btn-primary"
            onClick={checkAnswer}
            disabled={selectedOption === null}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Check diagnosis
          </button>
          {verdict !== 'idle' && (
            <button type="button" className="sc-btn sc-btn-ghost sc-btn-sm" onClick={resetAnswer}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          )}
        </div>

        {verdict === 'correct' && (
          <div className="sc-feedback is-correct" role="status" aria-live="polite">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Root cause confirmed</strong>
              <p>{problem.explanation}</p>
              <p>
                <strong style={{ display: 'inline', fontFamily: 'inherit' }}>Fix:</strong> {problem.fix}
              </p>
            </div>
          </div>
        )}

        {verdict === 'wrong' && (
          <div className="sc-feedback is-wrong" role="status" aria-live="polite">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Not the strongest control</strong>
              <p>
                Re-read the evidence and ask what the control actually proves. The highlighted option
                is the one that makes the artifact or trust decision verifiable.
              </p>
            </div>
          </div>
        )}

        {concept && (
          <div className="sc-callout sc-callout-mint">
            <div className="sc-callout-title">Related dossier</div>
            <p>
              {concept.summary}{' '}
              <Link href={`/supplychain/concepts/${concept.id}`} className="sc-link">
                Open {concept.title}
              </Link>
            </p>
          </div>
        )}

        <div className="sc-prev-next">
          {previous ? (
            <Link href={`/supplychain/problems/${previous.id}`} className="sc-btn sc-btn-sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Case {String(previous.number).padStart(2, '0')} · {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/supplychain/problems/${next.id}`} className="sc-btn sc-btn-primary sc-btn-sm">
              Case {String(next.number).padStart(2, '0')} · {next.title}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <Link href="/supplychain/cheatsheet" className="sc-btn sc-btn-primary sc-btn-sm">
              Grab verification recipes
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
