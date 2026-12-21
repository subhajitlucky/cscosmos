'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  RotateCcw,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import { DOCKER_PROBLEMS, getDockerProblem } from '../data/problems';
import { getDockerTopic } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_practice_progress';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = getDockerProblem(problemId);
  const { solved, markSolved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    setSelected(null);
    setVerdict('idle');
  }, [problemId]);

  if (!problem) {
    return (
      <div className="dd-container dd-page">
        <div className="dd-empty">
          <h1 className="dd-h2">Ticket not found</h1>
          <p>That breakdown ticket is not in the DockerCosmos queue.</p>
          <Link href={`${BASE}/problems`} className="dd-btn dd-btn-blue"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Breakdown tickets</Link>
        </div>
      </div>
    );
  }

  const active = problem;
  const index = DOCKER_PROBLEMS.findIndex((item) => item.id === active.id);
  const previous = index > 0 ? DOCKER_PROBLEMS[index - 1] : null;
  const next = index < DOCKER_PROBLEMS.length - 1 ? DOCKER_PROBLEMS[index + 1] : null;
  const topic = getDockerTopic(active.conceptId);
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
    <div className="dd-container dd-page">
      <div className="dd-topline">
        <Link href={`${BASE}/problems`} className="dd-back-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Breakdown tickets</Link>
        <span className="dd-topline-label">Ticket #{String(active.number).padStart(2, '0')} / {DOCKER_PROBLEMS.length}</span>
        <span className="dd-topline-label">{active.category}</span>
      </div>

      <article className="dd-ticket-sheet dd-ticket-sheet-standalone">
        <header className="dd-ticket-head">
          <div>
            <div className="dd-plate-tags">
              <span>Ticket #{String(active.number).padStart(2, '0')}</span>
              <span>{active.category}</span>
              <span>{active.difficulty}</span>
              <span>{active.minutes} min</span>
              {done && <span className="dd-status-ok"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Fixed locally</span>}
            </div>
            <h1 className="dd-h1 dd-h1-plate">{active.title}</h1>
            <p>{active.situation}</p>
          </div>
          <button type="button" className="dd-btn dd-btn-outline dd-btn-sm" onClick={() => toggleSolved(active.id)} aria-pressed={done}>
            {done ? 'Mark open' : 'Mark fixed'}
          </button>
        </header>

        <div className="dd-evidence">
          <span className="dd-micro"><Terminal className="h-3 w-3" /> Evidence · {active.evidenceLabel}</span>
          <pre tabIndex={0} aria-label={`Evidence for ticket ${active.number}`}>{active.evidence}</pre>
        </div>

        <p className="dd-ticket-question">{active.question}</p>
        <fieldset className="dd-options">
          <legend className="dd-visually-hidden">Choose the best repair</legend>
          {active.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && optionIndex === active.answer);
            const wrong = verdict === 'wrong' && isSelected;
            return (
              <label key={option} className={`dd-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                <input type="radio" name={`dd-standalone-${active.id}`} checked={isSelected} onChange={() => { setSelected(optionIndex); setVerdict('idle'); }} />
                <span className="dd-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{option}</span>
              </label>
            );
          })}
        </fieldset>

        <div className="dd-qa-actions">
          <button type="button" className="dd-btn dd-btn-orange" onClick={submit} disabled={selected === null}>
            <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Check diagnosis
          </button>
          {verdict !== 'idle' && (
            <button type="button" className="dd-btn dd-btn-ghost" onClick={() => { setSelected(null); setVerdict('idle'); }}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
            </button>
          )}
        </div>

        {verdict === 'correct' && (
          <div className="dd-feedback is-correct" role="status" aria-live="polite">
            <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Repair confirmed</strong>
              <p>{active.explanation}</p>
              <p className="dd-fix-line"><strong>Fix:</strong> {active.fix}</p>
            </div>
          </div>
        )}
        {verdict === 'wrong' && (
          <div className="dd-feedback is-wrong" role="status" aria-live="polite">
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Not the right repair</strong>
              <p>Re-read the evidence and identify the layer that produced it. The highlighted option closes the actual failure mode.</p>
            </div>
          </div>
        )}

        {topic && (
          <div className="dd-ticket-related dd-ticket-related-block">
            <span className="dd-micro">Related plate</span>
            <p>{topic.summary}</p>
            <Link href={`${BASE}/concepts/${topic.id}`} className="dd-btn dd-btn-outline dd-btn-sm">
              Open plate {String(topic.number).padStart(2, '0')} · {topic.title} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        <nav className="dd-plate-nav" aria-label="Ticket navigation">
          {previous ? (
            <Link href={`${BASE}/problems/${previous.id}`} className="dd-plate-nav-card">
              <span><ArrowLeft className="h-3.5 w-3.5" /> Previous ticket</span>
              <strong>#{String(previous.number).padStart(2, '0')} · {previous.title}</strong>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`${BASE}/problems/${next.id}`} className="dd-plate-nav-card is-next">
              <span>Next ticket <ArrowRight className="h-3.5 w-3.5" /></span>
              <strong>#{String(next.number).padStart(2, '0')} · {next.title}</strong>
            </Link>
          ) : (
            <Link href={`${BASE}/cheatsheet`} className="dd-plate-nav-card is-next">
              <span>End of queue <ArrowRight className="h-3.5 w-3.5" /></span>
              <strong>Open ops recipes</strong>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
