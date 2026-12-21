'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Circle,
  ClipboardCheck,
  Target,
} from 'lucide-react';
import { getDockerTopic } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_lab_progress';

export interface LabFrameProps {
  labId: string;
  title: string;
  summary: string;
  objective: string;
  steps: string[];
  conceptId?: string;
  children: React.ReactNode;
}

export function LabFrame({ labId, title, summary, objective, steps, conceptId, children }: LabFrameProps) {
  const { solved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const done = Boolean(solved[labId]);
  const concept = conceptId ? getDockerTopic(conceptId) : undefined;

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.15rem' }}>
      <div className="dc-between">
        <Link href="/dockercosmos/labs" className="dc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All labs
        </Link>
        <span className="dc-badge">Lab {labId}</span>
      </div>

      <header className="dc-lab-frame-head">
        <div className="dc-row">
          <span className="dc-badge dc-badge-primary">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            Hands-on lab
          </span>
          {done && (
            <span className="dc-badge dc-badge-teal">
              <Check className="h-3 w-3" aria-hidden="true" />
              Completed locally
            </span>
          )}
        </div>
        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.9rem)' }}>
          {title}
        </h1>
        <p className="dc-lede">{summary}</p>
      </header>

      <div className="dc-grid-2">
        <section className="dc-layer-card">
          <div className="dc-mono-label">Lab objective</div>
          <p className="dc-small" style={{ margin: '0.35rem 0 0', color: 'var(--dc-ink-soft)' }}>
            {objective}
          </p>
        </section>
        <section className="dc-layer-card layer-teal">
          <div className="dc-mono-label">Try this sequence</div>
          <ol className="dc-small" style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem', color: 'var(--dc-ink-soft)' }}>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </div>

      <div>{children}</div>

      <section className="dc-card dc-card-flat dc-between">
        <div className="dc-row">
          <button
            type="button"
            className={done ? 'dc-btn dc-btn-lime dc-btn-sm' : 'dc-btn dc-btn-primary dc-btn-sm'}
            onClick={() => toggleSolved(labId)}
            aria-pressed={done}
            aria-label={`${done ? 'Mark lab incomplete' : 'Mark lab complete'}: ${title}`}
          >
            {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Circle className="h-3.5 w-3.5" aria-hidden="true" />}
            {done ? 'Lab completed — click to undo' : 'Mark lab complete'}
          </button>
          {concept && (
            <Link href={`/dockercosmos/concepts/${concept.id}`} className="dc-btn dc-btn-sm">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Concept: {concept.title}
            </Link>
          )}
        </div>
        <Link href="/dockercosmos/problems" className="dc-btn dc-btn-primary dc-btn-sm">
          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Practice incidents
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

export default LabFrame;
