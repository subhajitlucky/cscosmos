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
  Crosshair,
  FlaskConical,
} from 'lucide-react';
import { getDockerTopic } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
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
    <div className="dd-container dd-page dd-bay-page">
      <div className="dd-topline">
        <Link href={`${BASE}/labs`} className="dd-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Test bay floor
        </Link>
        <span className="dd-topline-label">Test bay · {labId}</span>
        <span className={`dd-topline-label${done ? ' is-signed' : ''}`}>{done ? 'BAY COMPLETE' : 'BAY OPEN'}</span>
      </div>

      <header className="dd-plate-head dd-bay-head">
        <div className="dd-plate-head-copy">
          <div className="dd-plate-head-meta">
            <span className="dd-fig-tag"><FlaskConical className="h-3 w-3" aria-hidden="true" /> TEST BAY</span>
            <span>Interactive model</span>
            <span>{steps.length} steps</span>
          </div>
          <h1 className="dd-h1 dd-h1-plate">{title}</h1>
          <p className="dd-lede">{summary}</p>
        </div>
        <button
          type="button"
          className={`dd-btn ${done ? 'dd-btn-teal' : 'dd-btn-blue'}`}
          onClick={() => toggleSolved(labId)}
          aria-pressed={done}
        >
          {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
          {done ? 'Signed off — undo' : 'Sign off this bay'}
          <span className="dd-visually-hidden">: {title}</span>
        </button>
      </header>

      <div className="dd-bay-layout">
        <aside className="dd-bay-brief">
          <div className="dd-bay-brief-card">
            <span className="dd-micro"><Crosshair className="h-3 w-3" /> Objective</span>
            <p>{objective}</p>
          </div>
          <div className="dd-bay-brief-card dd-bay-steps">
            <span className="dd-micro">Run sequence</span>
            <ol>
              {steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
          <div className="dd-bay-brief-links">
            {concept && (
              <Link href={`${BASE}/concepts/${concept.id}`} className="dd-btn dd-btn-outline dd-btn-sm">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Plate {String(concept.number).padStart(2, '0')}: {concept.title}
              </Link>
            )}
            <Link href={`${BASE}/problems`} className="dd-btn dd-btn-orange dd-btn-sm">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" /> Breakdown tickets
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>
        <div className="dd-bay-stage">{children}</div>
      </div>
    </div>
  );
}

export default LabFrame;
