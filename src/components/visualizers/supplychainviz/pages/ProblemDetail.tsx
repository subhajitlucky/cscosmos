'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { SUPPLY_PROBLEMS, getSupplyProblem } from '../data/problems';
import { getSupplyConcept } from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/security/supplychain';
const STORAGE_KEY = 'supplychain_practice_progress';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = getSupplyProblem(problemId);
  const { solved, markSolved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    setSelected(null);
    setVerdict('idle');
  }, [problemId]);

  if (!problem) {
    return (
      <div className="ev-container ev-page">
        <div className="ev-empty">
          <h1 className="ev-h2">Incident file not found</h1>
          <p>That incident is not in the Supply Chain Security docket.</p>
          <Link href={`${BASE}/problems`} className="ev-btn ev-btn-red"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Incident files</Link>
        </div>
      </div>
    );
  }

  const active = problem;
  const index = SUPPLY_PROBLEMS.findIndex((item) => item.id === active.id);
  const previous = index > 0 ? SUPPLY_PROBLEMS[index - 1] : null;
  const next = index < SUPPLY_PROBLEMS.length - 1 ? SUPPLY_PROBLEMS[index + 1] : null;
  const concept = getSupplyConcept(active.conceptId);
  const closed = Boolean(solved[active.id]);

  function submit() {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('correct');
      markSolved(active.id);
    } else {
      setVerdict('wrong');
    }
  }

  return (
    <div className="ev-container ev-page">
      <div className="ev-file-topline">
        <Link href={`${BASE}/problems`} className="ev-text-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Incident files</Link>
        <span className="ev-mono-label">FILE {String(active.number).padStart(2, '0')} / {SUPPLY_PROBLEMS.length}</span>
        <span className="ev-mono-label">{active.category}</span>
      </div>

      <article className="ev-case-file ev-case-file-standalone">
        <header className="ev-case-head">
          <div>
            <div className="ev-file-tags">
              <span className="ev-stamp-dark">INCIDENT FILE {String(active.number).padStart(2, '0')}</span>
              <span>{active.category}</span>
              <span>{active.difficulty}</span>
              <span>{active.minutes} min</span>
              {closed && <span className="ev-verified"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Closed locally</span>}
            </div>
            <h1 className="ev-h1 ev-h1-dossier">{active.title}</h1>
            <p>{active.situation}</p>
          </div>
          <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => toggleSolved(active.id)} aria-pressed={closed}>
            {closed ? 'Reopen file' : 'Mark closed'}
          </button>
        </header>

        <div className="ev-evidence">
          <span className="ev-mono-label">{active.evidenceLabel}</span>
          <pre tabIndex={0} aria-label={`Evidence for incident file ${active.number}`}>{active.evidence}</pre>
        </div>

        <p className="ev-question">{active.question}</p>
        <fieldset className="ev-options">
          <legend className="ev-visually-hidden">Choose the best control</legend>
          {active.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && optionIndex === active.answer);
            const wrong = verdict === 'wrong' && isSelected;
            return (
              <label key={option} className={`ev-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                <input type="radio" name={`ev-standalone-${active.id}`} checked={isSelected} onChange={() => { setSelected(optionIndex); setVerdict('idle'); }} />
                <span className="ev-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{option}</span>
              </label>
            );
          })}
        </fieldset>

        <div className="ev-gate-actions">
          <button type="button" className="ev-btn ev-btn-red" onClick={submit} disabled={selected === null}>
            <Check className="h-4 w-4" aria-hidden="true" /> File diagnosis
          </button>
          {verdict !== 'idle' && (
            <button type="button" className="ev-btn ev-btn-ghost" onClick={() => { setSelected(null); setVerdict('idle'); }}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
            </button>
          )}
        </div>

        {verdict === 'correct' && (
          <div className="ev-feedback is-correct" role="status" aria-live="polite">
            <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Diagnosis entered into the record</strong>
              <p>{active.explanation}</p>
              <p className="ev-fix-line"><strong>Control:</strong> {active.fix}</p>
            </div>
          </div>
        )}
        {verdict === 'wrong' && (
          <div className="ev-feedback is-wrong" role="status" aria-live="polite">
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>The record does not support that control</strong>
              <p>Trace the evidence back to the exact handoff that failed. The highlighted option closes that handoff.</p>
            </div>
          </div>
        )}

        {concept && (
          <div className="ev-case-callout">
            <span className="ev-mono-label">RELATED DOSSIER</span>
            <p>{concept.summary}</p>
            <Link href={`${BASE}/concepts/${concept.id}`} className="ev-btn ev-btn-outline ev-btn-sm">
              Open dossier {String(concept.number).padStart(2, '0')} · {concept.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        <nav className="ev-dossier-nav" aria-label="Incident file navigation">
          {previous ? (
            <Link href={`${BASE}/problems/${previous.id}`} className="ev-dossier-nav-card">
              <span><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous file</span>
              <strong>{String(previous.number).padStart(2, '0')} · {previous.title}</strong>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`${BASE}/problems/${next.id}`} className="ev-dossier-nav-card is-next">
              <span>Next file <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
              <strong>{String(next.number).padStart(2, '0')} · {next.title}</strong>
            </Link>
          ) : (
            <Link href={`${BASE}/cheatsheet`} className="ev-dossier-nav-card is-next">
              <span>End of docket <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
              <strong>Open verification recipes</strong>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
