'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  ClipboardList,
  RotateCcw,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import { K8S_PROBLEMS, getK8sProblem } from '../data/problems';
import { getK8sTopic } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_practice_progress';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = getK8sProblem(problemId);
  const { solved, markSolved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    setSelected(null);
    setVerdict('idle');
  }, [problemId]);

  if (!problem) {
    return (
      <div className="k8-container k8-page">
        <div className="k8-empty">
          <h1 className="k8-h2">Case not found</h1>
          <p>That incident is not in the K8sCosmos incident desk.</p>
          <Link href={`${BASE}/problems`} className="k8-btn k8-btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Incident desk
          </Link>
        </div>
      </div>
    );
  }

  const active = problem;
  const index = K8S_PROBLEMS.findIndex((item) => item.id === active.id);
  const previous = index > 0 ? K8S_PROBLEMS[index - 1] : null;
  const next = index < K8S_PROBLEMS.length - 1 ? K8S_PROBLEMS[index + 1] : null;
  const topic = getK8sTopic(active.conceptId);
  const done = Boolean(solved[active.id]);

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
    <div className="k8-container k8-page k8-case-standalone">
      <div className="k8-dossier-topline">
        <Link href={`${BASE}/problems`} className="k8-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Incident desk
        </Link>
        <span className="k8-dossier-crumb">Case {String(active.number).padStart(2, '0')} / {K8S_PROBLEMS.length}</span>
        <span className="k8-dossier-count">{active.category}</span>
      </div>

      <article className="k8-case-file k8-case-file-standalone">
        <header className="k8-case-head">
          <div>
            <div className="k8-case-meta">
              <span className="k8-status-pill tone-amber"><ClipboardList className="h-3 w-3" /> {active.category}</span>
              <span className="k8-status-pill">{active.difficulty}</span>
              <span className="k8-status-pill">{active.minutes} min</span>
              {done && <span className="k8-status-pill tone-mint"><CircleCheck className="h-3 w-3" /> Solved locally</span>}
            </div>
            <h1 className="k8-h1 k8-h1-dossier">{active.title}</h1>
            <p>{active.situation}</p>
          </div>
          <button type="button" className="k8-btn k8-btn-outline k8-btn-sm" onClick={() => toggleSolved(active.id)} aria-pressed={done}>
            {done ? 'Mark unsolved' : 'Mark solved'}
          </button>
        </header>

        <div className="k8-evidence-block">
          <span className="k8-micro"><Terminal className="h-3 w-3" /> Evidence · {active.evidenceLabel}</span>
          <pre tabIndex={0} aria-label={`Evidence for case ${active.number}`}>{active.evidence}</pre>
        </div>

        <p className="k8-case-question">{active.question}</p>
        <fieldset className="k8-options">
          <legend className="k8-visually-hidden">Choose the best response</legend>
          {active.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && optionIndex === active.answer);
            const wrong = verdict === 'wrong' && isSelected;
            return (
              <label key={option} className={`k8-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                <input
                  type="radio"
                  name={`k8-standalone-${active.id}`}
                  checked={isSelected}
                  onChange={() => { setSelected(optionIndex); setVerdict('idle'); }}
                />
                <span className="k8-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{option}</span>
              </label>
            );
          })}
        </fieldset>

        <div className="k8-gate-actions">
          <button type="button" className="k8-btn k8-btn-amber" onClick={submit} disabled={selected === null}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Check diagnosis
          </button>
          {verdict !== 'idle' && (
            <button type="button" className="k8-btn k8-btn-ghost" onClick={() => { setSelected(null); setVerdict('idle'); }}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
            </button>
          )}
        </div>

        {verdict === 'correct' && (
          <div className="k8-feedback is-correct" role="status" aria-live="polite">
            <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Root cause confirmed</strong>
              <p>{active.explanation}</p>
              <p className="k8-fix-line"><strong>Fix:</strong> {active.fix}</p>
            </div>
          </div>
        )}
        {verdict === 'wrong' && (
          <div className="k8-feedback is-wrong" role="status" aria-live="polite">
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Not the strongest repair</strong>
              <p>
                Re-read the evidence and name the layer that produced it. The highlighted option is the
                repair that actually closes that failure mode.
              </p>
            </div>
          </div>
        )}

        {topic && (
          <div className="k8-callout k8-callout-amber k8-case-related">
            <span className="k8-callout-label">Related dossier</span>
            <p>{topic.summary}</p>
            <Link href={`${BASE}/concepts/${topic.id}`} className="k8-btn k8-btn-outline k8-btn-sm">
              Open {topic.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        <nav className="k8-dossier-prevnext" aria-label="Case navigation">
          {previous ? (
            <Link href={`${BASE}/problems/${previous.id}`} className="k8-prevnext-card">
              <span><ArrowLeft className="h-3.5 w-3.5" /> Previous case</span>
              <strong>{String(previous.number).padStart(2, '0')} · {previous.title}</strong>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`${BASE}/problems/${next.id}`} className="k8-prevnext-card is-next">
              <span>Next case <ArrowRight className="h-3.5 w-3.5" /></span>
              <strong>{String(next.number).padStart(2, '0')} · {next.title}</strong>
            </Link>
          ) : (
            <Link href={`${BASE}/cheatsheet`} className="k8-prevnext-card is-next">
              <span>Finish the desk <ArrowRight className="h-3.5 w-3.5" /></span>
              <strong>Open the kubectl runbook</strong>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
