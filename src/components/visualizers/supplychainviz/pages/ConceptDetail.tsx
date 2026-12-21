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
  Copy,
  FileText,
  FlaskConical,
  BadgeCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_PHASES,
  SUPPLY_PHASE_CONCEPTS,
  getSupplyConcept,
  type SupplyConcept,
} from '../data/concepts';
import { ConceptWidget } from '../components/ConceptWidgets';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/security/supplychain';
const STORAGE_KEY = 'supplychain_learn_progress';

function findRelated(id: string): SupplyConcept | undefined {
  return SUPPLY_CONCEPTS.find((concept) => concept.id === id);
}

export default function ConceptDetail({ conceptId }: { conceptId: string }) {
  const concept = getSupplyConcept(conceptId);
  const { solved, toggleSolved, markSolved } = usePracticeProgress(STORAGE_KEY);
  const [copied, setCopied] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    setCopied(false);
    setSelected(null);
    setVerdict(null);
  }, [conceptId]);

  if (!concept) {
    return (
      <div className="ev-container ev-page">
        <div className="ev-empty">
          <h1 className="ev-h2">Exhibit not found</h1>
          <p>That dossier is not in the Supply Chain Security archive.</p>
          <Link href={`${BASE}/concepts`} className="ev-btn ev-btn-red"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Dossier archive</Link>
        </div>
      </div>
    );
  }

  const active = concept;
  const phase = SUPPLY_PHASES.find((item) => item.id === active.phase) ?? SUPPLY_PHASES[0];
  const chapterConcepts = SUPPLY_PHASE_CONCEPTS.find((group) => group.phase.id === phase.id)?.concepts ?? [];
  const index = SUPPLY_CONCEPTS.findIndex((item) => item.id === active.id);
  const previous = index > 0 ? SUPPLY_CONCEPTS[index - 1] : null;
  const next = index < SUPPLY_CONCEPTS.length - 1 ? SUPPLY_CONCEPTS[index + 1] : null;
  const reviewed = Boolean(solved[active.id]);
  const related = active.related.map(findRelated).filter((item): item is SupplyConcept => Boolean(item));

  async function copyArtifact() {
    try {
      await navigator.clipboard.writeText(active.artifact.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable; code remains selectable.
    }
  }

  function checkAnswer() {
    if (selected === null) return;
    const correct = selected === active.check.correctIndex;
    setVerdict(correct ? 'correct' : 'wrong');
    if (correct) markSolved(active.id);
  }

  return (
    <div className="ev-container ev-page ev-dossier-page">
      <div className="ev-file-topline">
        <Link href={`${BASE}/concepts`} className="ev-text-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Dossier archive</Link>
        <span className="ev-mono-label">EVIDENCE FILE {String(active.number).padStart(2, '0')} / {SUPPLY_CONCEPTS.length}</span>
        <span className="ev-mono-label">{phase.number} · {phase.name}</span>
      </div>

      <header className="ev-file-head">
        <div className="ev-file-head-copy">
          <div className="ev-file-tags">
            <span className="ev-stamp-dark">EXHIBIT {String(active.number).padStart(2, '0')}</span>
            <span>{active.kicker}</span>
            <span>{active.difficulty}</span>
            <span>{active.minutes} min read</span>
            {reviewed && <span className="ev-verified"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Reviewed locally</span>}
          </div>
          <h1 className="ev-h1 ev-h1-dossier">{active.title}</h1>
          <p className="ev-deck">{active.summary}</p>
        </div>
        <div className="ev-file-head-actions">
          <button
            type="button"
            className={`ev-btn ${reviewed ? 'ev-btn-teal' : 'ev-btn-dark'}`}
            onClick={() => toggleSolved(active.id)}
            aria-pressed={reviewed}
          >
            {reviewed ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
            {reviewed ? 'Stamped reviewed · undo' : 'Stamp dossier reviewed'}
          </button>
          <Link href={`${BASE}/lab`} className="ev-btn ev-btn-outline">
            <FlaskConical className="h-4 w-4" aria-hidden="true" /> Test in the forge
          </Link>
        </div>
      </header>

      <div className="ev-dossier-layout">
        <article className="ev-dossier-sheet">
          <section className="ev-dossier-opening">
            <span className="ev-drop-cap" aria-hidden="true">{active.title.charAt(0)}</span>
            <p>{active.definition}</p>
          </section>
          <section className="ev-dossier-callout">
            <span className="ev-mono-label"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> WORKING MODEL</span>
            <p>{active.mentalModel}</p>
          </section>

          <section className="ev-dossier-section">
            <header><span className="ev-mono-label">01</span><h2>Why the record cares</h2></header>
            <p>{active.whyItMatters}</p>
          </section>

          <section className="ev-dossier-section">
            <header><span className="ev-mono-label">02</span><h2>How the handoff runs</h2></header>
            <ol className="ev-steps">
              {active.steps.map((step, stepIndex) => (
                <li key={step.title}>
                  <span>{String(stepIndex + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="ev-dossier-section ev-dossier-exhibit">
            <header><span className="ev-mono-label">EXHIBIT A</span><h2>Interactive evidence model</h2></header>
            <ConceptWidget visualizer={active.visualizer} />
          </section>

          <section className="ev-dossier-section">
            <header><span className="ev-mono-label">03</span><h2>Artifact entered into evidence</h2></header>
            <div className="ev-code">
              <div className="ev-code-head">
                <span>{active.artifact.label} · {active.artifact.language}</span>
                <button type="button" onClick={copyArtifact} aria-label={`Copy artifact: ${active.artifact.label}`}>
                  {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre tabIndex={0} aria-label={`${active.title} artifact`}><code>{active.artifact.code}</code></pre>
            </div>
          </section>

          <section className="ev-dossier-section">
            <header><span className="ev-mono-label">04</span><h2>Failure &amp; control</h2></header>
            <div className="ev-two-up">
              <div className="ev-fault">
                <span className="ev-mono-label"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> FAILURE SIGNATURE</span>
                <p>{active.pitfall.mistake}</p>
              </div>
              <div className="ev-control">
                <span className="ev-mono-label"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> CONTROL</span>
                <p>{active.pitfall.fix}</p>
              </div>
            </div>
            <ul className="ev-checklist">
              {active.controls.map((control) => <li key={control}><CircleCheck className="h-4 w-4" aria-hidden="true" /><span>{control}</span></li>)}
            </ul>
          </section>

          <section className="ev-dossier-section ev-crosscheck">
            <header><span className="ev-mono-label">05</span><h2>Cross-check</h2><span className="ev-mono-label">NO ACCOUNT NEEDED</span></header>
            <p className="ev-question">{active.check.question}</p>
            <fieldset className="ev-options">
              <legend className="ev-visually-hidden">Choose the best answer</legend>
              {active.check.options.map((option, optionIndex) => {
                const isSelected = selected === optionIndex;
                const correct = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && optionIndex === active.check.correctIndex);
                const wrong = verdict === 'wrong' && isSelected;
                return (
                  <label key={option} className={`ev-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}>
                    <input
                      type="radio"
                      name={`ev-check-${active.id}`}
                      checked={isSelected}
                      onChange={() => { setSelected(optionIndex); setVerdict(null); }}
                    />
                    <span className="ev-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>
            <div className="ev-gate-actions">
              <button type="button" className="ev-btn ev-btn-red" onClick={checkAnswer} disabled={selected === null}>
                <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Check against the record
              </button>
              {verdict !== null && (
                <button type="button" className="ev-btn ev-btn-ghost" onClick={() => { setSelected(null); setVerdict(null); }}>Try again</button>
              )}
            </div>
            {verdict && (
              <div className={`ev-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`} role="status" aria-live="polite">
                {verdict === 'correct' ? <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <div>
                  <strong>{verdict === 'correct' ? 'Supported by the evidence' : 'The record does not support that'}</strong>
                  <p>{active.check.explanation}</p>
                </div>
              </div>
            )}
          </section>

          <nav className="ev-dossier-nav" aria-label="Dossier navigation">
            {previous ? (
              <Link href={`${BASE}/concepts/${previous.id}`} className="ev-dossier-nav-card">
                <span><ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous file</span>
                <strong>{String(previous.number).padStart(2, '0')} · {previous.title}</strong>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`${BASE}/concepts/${next.id}`} className="ev-dossier-nav-card is-next">
                <span>Next file <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
                <strong>{String(next.number).padStart(2, '0')} · {next.title}</strong>
              </Link>
            ) : (
              <Link href={`${BASE}/problems`} className="ev-dossier-nav-card is-next">
                <span>Chapter complete <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
                <strong>Open incident files</strong>
              </Link>
            )}
          </nav>
        </article>

        <aside className="ev-marginalia">
          <div className="ev-marginalia-sticky">
            <section>
              <span className="ev-mono-label">FILED UNDER</span>
              <dl className="ev-meta-list">
                <div><dt>Chapter</dt><dd>{phase.number} · {phase.name}</dd></div>
                <div><dt>Kicker</dt><dd>{active.kicker}</dd></div>
                <div><dt>Difficulty</dt><dd>{active.difficulty}</dd></div>
                <div><dt>Review</dt><dd>{reviewed ? 'Stamped locally' : 'Unmarked'}</dd></div>
              </dl>
            </section>

            <section>
              <span className="ev-mono-label">IN THIS CHAPTER</span>
              <ol className="ev-chapter-list">
                {chapterConcepts.map((item) => (
                  <li key={item.id}>
                    <Link href={`${BASE}/concepts/${item.id}`} className={item.id === active.id ? 'is-current' : ''} aria-current={item.id === active.id ? 'page' : undefined}>
                      <span>{String(item.number).padStart(2, '0')}</span>{item.title}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <span className="ev-mono-label">RELATED FILES</span>
              <div className="ev-related-list">
                {related.map((item) => (
                  <Link key={item.id} href={`${BASE}/concepts/${item.id}`}>
                    {String(item.number).padStart(2, '0')} · {item.title} <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="ev-marginalia-links">
              <span className="ev-mono-label">KEEP READING</span>
              <Link href={`${BASE}/learn#phase-${phase.id}`}><FileText className="h-3.5 w-3.5" aria-hidden="true" /> Custody path</Link>
              <Link href={`${BASE}/lab`}><FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Provenance Forge</Link>
              <Link href={`${BASE}/problems`}><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Incident files</Link>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
