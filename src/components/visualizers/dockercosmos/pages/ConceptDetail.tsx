'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  ClipboardCheck,
  Code2,
  Copy,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import {
  DOCKER_PHASE_TOPICS,
  DOCKER_TOPICS,
  getDockerPhase,
  getDockerTopic,
} from '../data/topics';
import { DockerWidget } from '../components/ConceptWidgets';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_learn_progress';

export default function ConceptDetail({ topicId }: { topicId: string }) {
  const topic = getDockerTopic(topicId);
  const { solved, toggleSolved, markSolved } = usePracticeProgress(STORAGE_KEY);
  const [copied, setCopied] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    setCopied(false);
    setSelected(null);
    setVerdict(null);
  }, [topicId]);

  if (!topic) {
    return (
      <div className="dd-container dd-page">
        <div className="dd-empty">
          <h1 className="dd-h2">Plate not found</h1>
          <p>That plate is not in the Docker &amp; Containers manual.</p>
          <Link href={`${BASE}/concepts`} className="dd-btn dd-btn-blue">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Drawing register
          </Link>
        </div>
      </div>
    );
  }

  const active = topic;
  const phase = getDockerPhase(active.phase);
  const chapterPlates = DOCKER_PHASE_TOPICS.find((item) => item.phase.id === phase.id)?.topics ?? [];
  const index = DOCKER_TOPICS.findIndex((item) => item.id === active.id);
  const previous = index > 0 ? DOCKER_TOPICS[index - 1] : null;
  const next = index < DOCKER_TOPICS.length - 1 ? DOCKER_TOPICS[index + 1] : null;
  const reviewed = Boolean(solved[active.id]);
  const related = active.related.map((id) => getDockerTopic(id)).filter((item): item is NonNullable<typeof item> => Boolean(item));

  async function copyArtifact() {
    try {
      await navigator.clipboard.writeText(active.artifact.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable; snippet stays selectable.
    }
  }

  function checkAnswer() {
    if (selected === null) return;
    const correct = selected === active.check.correctIndex;
    setVerdict(correct ? 'correct' : 'wrong');
    if (correct) markSolved(active.id);
  }

  return (
    <div className="dd-container dd-page dd-plate-page">
      <div className="dd-topline">
        <Link href={`${BASE}/concepts`} className="dd-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Drawing register
        </Link>
        <span className="dd-topline-label">Chapter {phase.number} · {phase.name}</span>
        <span className="dd-topline-label">Plate {String(active.number).padStart(2, '0')} / {DOCKER_TOPICS.length}</span>
      </div>

      <header className="dd-plate-head">
        <div className="dd-plate-head-copy">
          <div className="dd-plate-head-meta">
            <span className="dd-fig-tag">FIG. {String(active.number).padStart(2, '0')}</span>
            <span>{active.kicker}</span>
            <span>{active.category}</span>
            <span>{active.difficulty} · {active.minutes} min</span>
            {reviewed && <span className="dd-status-ok"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Reviewed locally</span>}
          </div>
          <h1 className="dd-h1 dd-h1-plate">{active.title}</h1>
          <p className="dd-lede">{active.summary}</p>
        </div>
        <div className="dd-plate-head-actions">
          <button
            type="button"
            className={`dd-btn ${reviewed ? 'dd-btn-teal' : 'dd-btn-blue'}`}
            onClick={() => toggleSolved(active.id)}
            aria-pressed={reviewed}
          >
            {reviewed ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
            {reviewed ? 'Reviewed · click to undo' : 'Mark plate reviewed'}
          </button>
          <Link href={`${BASE}/labs`} className="dd-btn dd-btn-outline">
            <FlaskConical className="h-4 w-4" aria-hidden="true" /> Test bays
          </Link>
        </div>
      </header>

      <div className="dd-plate-layout">
        <aside className="dd-plate-rail">
          <div className="dd-plate-rail-sticky">
            <span className="dd-micro">Chapter {phase.number} · {phase.name}</span>
            <ol className="dd-plate-rail-list">
              {chapterPlates.map((plate) => {
                const current = plate.id === active.id;
                const done = Boolean(solved[plate.id]);
                return (
                  <li key={plate.id}>
                    <Link href={`${BASE}/concepts/${plate.id}`} className={current ? 'is-current' : ''} aria-current={current ? 'page' : undefined}>
                      <span>{String(plate.number).padStart(2, '0')}</span>
                      <strong>{plate.title}</strong>
                      {done && <Check className="h-3 w-3" aria-hidden="true" />}
                    </Link>
                  </li>
                );
              })}
            </ol>
            <div className="dd-rail-rule" />
            <span className="dd-micro">Related plates</span>
            <div className="dd-rail-related">
              {related.map((item) => (
                <Link key={item.id} href={`${BASE}/concepts/${item.id}`}>
                  {String(item.number).padStart(2, '0')} · {item.title}
                </Link>
              ))}
            </div>
            <div className="dd-rail-rule" />
            <div className="dd-rail-links">
              <Link href={`${BASE}/learn#chapter-${phase.id}`}>Manual chapter</Link>
              <Link href={`${BASE}/problems`}>Breakdown tickets</Link>
              <Link href={`${BASE}/cheatsheet`}>Ops recipes</Link>
            </div>
          </div>
        </aside>

        <article className="dd-sheet">
          <section className="dd-sheet-callout">
            <span className="dd-callout-label"><Sparkles className="h-4 w-4" aria-hidden="true" /> Working model</span>
            <p>{active.mentalModel}</p>
          </section>

          <section className="dd-sheet-section">
            <header><span>01</span><h2>Specification</h2></header>
            <p className="dd-prose">{active.definition}</p>
            <div className="dd-sheet-note">
              <span className="dd-micro">Why it matters on the floor</span>
              <p>{active.whyItMatters}</p>
            </div>
          </section>

          <section className="dd-sheet-section">
            <header><span>02</span><h2>Sequence of operations</h2></header>
            <ol className="dd-sequence">
              {active.steps.map((step, stepIndex) => (
                <li key={step.title}>
                  <span className="dd-sequence-no">{String(stepIndex + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="dd-sheet-section dd-sheet-bench">
            <header><span>03</span><h2>Bench model</h2></header>
            <DockerWidget widget={active.widget} />
          </section>

          <section className="dd-sheet-section">
            <header><span>04</span><h2>Artifact</h2></header>
            <div className="dd-code">
              <div className="dd-code-top">
                <span><Code2 className="h-3.5 w-3.5" aria-hidden="true" /> {active.artifact.label} · {active.artifact.language}</span>
                <button type="button" onClick={copyArtifact} aria-label={`Copy artifact: ${active.artifact.label}`}>
                  {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre tabIndex={0} aria-label={`${active.title} artifact example`}><code>{active.artifact.code}</code></pre>
            </div>
          </section>

          <section className="dd-sheet-section">
            <header><span>05</span><h2>Fault &amp; correction</h2></header>
            <div className="dd-fault-table">
              <div className="dd-fault-cell is-fault">
                <span className="dd-callout-label"><AlertTriangle className="h-4 w-4" aria-hidden="true" /> Common failure</span>
                <p>{active.pitfall.mistake}</p>
              </div>
              <div className="dd-fault-cell is-fix">
                <span className="dd-callout-label"><Wrench className="h-4 w-4" aria-hidden="true" /> Correction</span>
                <p>{active.pitfall.fix}</p>
              </div>
            </div>
            <ul className="dd-inspection-list">
              {active.controls.map((control) => (
                <li key={control}><ShieldCheck className="h-4 w-4" aria-hidden="true" /><span>{control}</span></li>
              ))}
            </ul>
          </section>

          <section className="dd-sheet-section dd-acceptance">
            <header>
              <span>06</span>
              <h2>Acceptance test</h2>
              <span className="dd-micro"><Target className="h-3 w-3" /> No account needed</span>
            </header>
            <p className="dd-acceptance-question">{active.check.question}</p>
            <fieldset className="dd-options">
              <legend className="dd-visually-hidden">Choose the best answer</legend>
              {active.check.options.map((option, optionIndex) => {
                const isSelected = selected === optionIndex;
                const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && optionIndex === active.check.correctIndex);
                const wrong = verdict === 'wrong' && isSelected;
                return (
                  <label key={option} className={`dd-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                    <input
                      type="radio"
                      name={`dd-check-${active.id}`}
                      checked={isSelected}
                      onChange={() => { setSelected(optionIndex); setVerdict(null); }}
                    />
                    <span className="dd-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>
            <div className="dd-acceptance-actions">
              <button type="button" className="dd-btn dd-btn-orange" onClick={checkAnswer} disabled={selected === null}>
                Run acceptance check
              </button>
              {verdict !== null && (
                <button type="button" className="dd-btn dd-btn-ghost" onClick={() => { setSelected(null); setVerdict(null); }}>
                  Try again
                </button>
              )}
            </div>
            {verdict && (
              <div className={`dd-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`} role="status" aria-live="polite">
                {verdict === 'correct' ? <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <div>
                  <strong>{verdict === 'correct' ? 'Accepted — evidence matches' : 'Rejected — revisit the highlighted line'}</strong>
                  <p>{active.check.explanation}</p>
                </div>
              </div>
            )}
          </section>

          <nav className="dd-plate-nav" aria-label="Plate navigation">
            {previous ? (
              <Link href={`${BASE}/concepts/${previous.id}`} className="dd-plate-nav-card">
                <span><ChevronLeft className="h-3.5 w-3.5" /> Previous plate</span>
                <strong>{String(previous.number).padStart(2, '0')} · {previous.title}</strong>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`${BASE}/concepts/${next.id}`} className="dd-plate-nav-card is-next">
                <span>Next plate <ChevronRight className="h-3.5 w-3.5" /></span>
                <strong>{String(next.number).padStart(2, '0')} · {next.title}</strong>
              </Link>
            ) : (
              <Link href={`${BASE}/problems`} className="dd-plate-nav-card is-next">
                <span>End of register <ChevronRight className="h-3.5 w-3.5" /></span>
                <strong>Open breakdown tickets</strong>
              </Link>
            )}
          </nav>
        </article>
      </div>
    </div>
  );
}
