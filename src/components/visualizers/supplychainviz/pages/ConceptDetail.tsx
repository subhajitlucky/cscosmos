'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Code2,
  Copy,
  FlaskConical,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  getSupplyConcept,
  getSupplyPhase,
} from '../data/concepts';
import { ConceptWidget } from '../components/ConceptWidgets';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'supplychain_learn_progress';

export default function ConceptDetail({ conceptId }: { conceptId: string }) {
  const concept = getSupplyConcept(conceptId);
  const { solved, toggleSolved, markSolved } = usePracticeProgress(STORAGE_KEY);
  const [copied, setCopied] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [checkVerdict, setCheckVerdict] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    setCopied(false);
    setSelectedAnswer(null);
    setCheckVerdict(null);
  }, [conceptId]);

  if (!concept) {
    return (
      <div className="sc-container sc-container-narrow">
        <div className="sc-empty">
          <h1 className="sc-h2">Dossier not found</h1>
          <p>That concept is not in the supply chain curriculum.</p>
          <Link href="/supplychain/concepts" className="sc-btn sc-btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to concept dossiers
          </Link>
        </div>
      </div>
    );
  }

  const phase = getSupplyPhase(concept.phase);
  const activeConcept = concept;
  const currentIndex = SUPPLY_CONCEPTS.findIndex((item) => item.id === activeConcept.id);
  const previous = currentIndex > 0 ? SUPPLY_CONCEPTS[currentIndex - 1] : null;
  const next =
    currentIndex < SUPPLY_CONCEPTS.length - 1 ? SUPPLY_CONCEPTS[currentIndex + 1] : null;
  const reviewed = Boolean(solved[activeConcept.id]);
  const relatedConcepts = activeConcept.related
    .map((id) => getSupplyConcept(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  async function copyArtifact() {
    try {
      await navigator.clipboard.writeText(activeConcept.artifact.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be unavailable; the snippet remains selectable.
    }
  }

  function checkAnswer() {
    if (selectedAnswer === null) return;
    const correct = selectedAnswer === activeConcept.check.correctIndex;
    setCheckVerdict(correct ? 'correct' : 'wrong');
    if (correct) markSolved(activeConcept.id);
  }

  return (
    <div className="sc-container sc-stack" style={{ gap: '1.25rem' }}>
      <div className="sc-row" style={{ justifyContent: 'space-between' }}>
        <Link href="/supplychain/concepts" className="sc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All {SUPPLY_CONCEPTS.length} dossiers
        </Link>
        <div className="sc-row">
          <Link href={`/supplychain/learn#phase-${phase.id}`} className="sc-badge sc-badge-ochre" style={{ textDecoration: 'none' }}>
            {phase.number} · {phase.name}
          </Link>
          <span className="sc-badge">
            {String(concept.number).padStart(2, '0')} / {SUPPLY_CONCEPTS.length}
          </span>
        </div>
      </div>

      <div className="sc-detail-grid">
        <div className="sc-stack" style={{ gap: '1rem' }}>
          <header className="sc-detail-header">
            <div className="sc-detail-meta">
              <span className="sc-badge sc-badge-ochre">{concept.kicker}</span>
              <span className="sc-badge">{concept.difficulty}</span>
              <span className="sc-badge">{concept.minutes} min</span>
              {reviewed && (
                <span className="sc-badge sc-badge-mint">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Reviewed locally
                </span>
              )}
            </div>
            <h1 className="sc-h1" style={{ fontSize: 'clamp(1.9rem, 4.4vw, 3.1rem)' }}>
              {concept.title}
            </h1>
            <p className="sc-lede">{concept.summary}</p>
          </header>

          <section className="sc-callout sc-callout-ochre" aria-label="Mental model">
            <div className="sc-callout-title">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Mental model
            </div>
            <p>{concept.mentalModel}</p>
          </section>

          <section className="sc-card sc-card-flat sc-stack" style={{ gap: '0.65rem' }}>
            <h2 className="sc-h2" style={{ fontSize: '1.3rem' }}>What it means</h2>
            <p className="sc-prose">{concept.definition}</p>
            <p className="sc-prose">{concept.whyItMatters}</p>
          </section>

          <section className="sc-card sc-card-flat sc-stack" style={{ gap: '0.65rem' }}>
            <h2 className="sc-h2" style={{ fontSize: '1.3rem' }}>Custody checks</h2>
            <ul className="sc-stack" style={{ gap: '0.55rem', listStyle: 'none', padding: 0, margin: 0 }}>
              {concept.controls.map((control) => (
                <li key={control} className="sc-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--sc-mint)' }} aria-hidden="true" />
                  <span className="sc-small" style={{ color: 'var(--sc-ink-soft)' }}>{control}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="sc-stack" style={{ gap: '0.65rem' }}>
            <h2 className="sc-h2" style={{ fontSize: '1.3rem' }}>How the evidence works</h2>
            <div className="sc-stack" style={{ gap: '0.55rem' }}>
              {concept.steps.map((step, index) => (
                <div key={step.title} className="sc-card-docket">
                  <div className="sc-row" style={{ alignItems: 'baseline' }}>
                    <span className="sc-phase-number">0{index + 1}</span>
                    <h3 className="sc-h3">{step.title}</h3>
                  </div>
                  <p className="sc-small sc-muted" style={{ margin: '0.35rem 0 0' }}>{step.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <ConceptWidget visualizer={concept.visualizer} />

          <section className="sc-code">
            <div className="sc-code-head">
              <span className="sc-row" style={{ gap: '0.35rem' }}>
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                {concept.artifact.label} · {concept.artifact.language}
              </span>
              <button
                type="button"
                className="sc-code-copy"
                onClick={copyArtifact}
                aria-label={`Copy artifact snippet: ${concept.artifact.label}`}
              >
                {copied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre tabIndex={0} aria-label={`${concept.title} artifact example`}>
              <code>{concept.artifact.code}</code>
            </pre>
          </section>

          <div className="sc-grid-2">
            <section className="sc-callout sc-callout-alert">
              <div className="sc-callout-title">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Common failure
              </div>
              <p>{concept.pitfall.mistake}</p>
            </section>
            <section className="sc-callout sc-callout-mint">
              <div className="sc-callout-title">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Better control
              </div>
              <p>{concept.pitfall.fix}</p>
            </section>
          </div>

          <section className="sc-card sc-card-flat sc-stack" style={{ gap: '0.65rem' }}>
            <div className="sc-between">
              <h2 className="sc-h2" style={{ fontSize: '1.25rem' }}>Quick check</h2>
              <span className="sc-badge sc-badge-ochre">No account needed</span>
            </div>
            <p className="sc-small" style={{ margin: 0, color: 'var(--sc-ink-soft)', fontWeight: 600 }}>
              {concept.check.question}
            </p>
            <fieldset className="sc-option-list">
              <legend className="sc-visually-hidden">Choose an answer</legend>
              {concept.check.options.map((option, index) => {
                const isSelected = selectedAnswer === index;
                const showCorrect = checkVerdict !== null && isSelected && index === concept.check.correctIndex;
                const showWrong = checkVerdict === 'wrong' && isSelected;
                const revealCorrect = checkVerdict === 'wrong' && index === concept.check.correctIndex;
                return (
                  <label
                    key={option}
                    className={`sc-option${showCorrect || revealCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`concept-check-${concept.id}`}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedAnswer(index);
                        setCheckVerdict(null);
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
                className="sc-btn sc-btn-primary sc-btn-sm"
                onClick={checkAnswer}
                disabled={selectedAnswer === null}
              >
                Check answer
              </button>
              {checkVerdict === 'wrong' && (
                <button
                  type="button"
                  className="sc-btn sc-btn-ghost sc-btn-sm"
                  onClick={() => {
                    setSelectedAnswer(null);
                    setCheckVerdict(null);
                  }}
                >
                  Try again
                </button>
              )}
            </div>
            {checkVerdict && (
              <div
                className={`sc-feedback${checkVerdict === 'correct' ? ' is-correct' : ' is-wrong'}`}
                role="status"
                aria-live="polite"
              >
                {checkVerdict === 'correct' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <strong>{checkVerdict === 'correct' ? 'Correct — evidence aligns' : 'Not quite — check the highlighted answer'}</strong>
                  <p>{concept.check.explanation}</p>
                </div>
              </div>
            )}
          </section>

          <div className="sc-prev-next">
            {previous ? (
              <Link href={`/supplychain/concepts/${previous.id}`} className="sc-btn sc-btn-sm">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {String(previous.number).padStart(2, '0')} · {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/supplychain/concepts/${next.id}`} className="sc-btn sc-btn-primary sc-btn-sm">
                {String(next.number).padStart(2, '0')} · {next.title}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <Link href="/supplychain/problems" className="sc-btn sc-btn-primary sc-btn-sm">
                Practice the incident docket
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        <aside className="sc-detail-aside sc-stack" style={{ gap: '0.85rem' }}>
          <section className="sc-card">
            <div className="sc-between">
              <p className="sc-mono-label">Dossier status</p>
              <span className={reviewed ? 'sc-stamp' : 'sc-badge'}>
                {reviewed ? 'Reviewed' : 'Unmarked'}
              </span>
            </div>
            <p className="sc-small sc-muted" style={{ marginTop: '0.5rem' }}>
              Log this dossier in the local custody path when you finish the artifact, widget, and
              quick check.
            </p>
            <button
              type="button"
              className={reviewed ? 'sc-btn sc-btn-mint' : 'sc-btn sc-btn-primary'}
              onClick={() => toggleSolved(concept.id)}
              aria-pressed={reviewed}
              style={{ width: '100%', marginTop: '0.65rem' }}
            >
              {reviewed ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Reviewed — click to undo
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Mark dossier reviewed
                </>
              )}
            </button>
          </section>

          <section className="sc-card sc-card-flat">
            <p className="sc-mono-label">Related dossiers</p>
            <div className="sc-stack" style={{ gap: '0.45rem', marginTop: '0.55rem' }}>
              {relatedConcepts.map((related) => (
                <Link
                  key={related.id}
                  href={`/supplychain/concepts/${related.id}`}
                  className="sc-small sc-link"
                >
                  {String(related.number).padStart(2, '0')} · {related.title}
                </Link>
              ))}
            </div>
          </section>

          <section className="sc-card sc-card-flat">
            <p className="sc-mono-label">Keep going</p>
            <div className="sc-stack" style={{ gap: '0.5rem', marginTop: '0.55rem' }}>
              <Link href="/supplychain/learn" className="sc-btn sc-btn-sm">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Custody path
              </Link>
              <Link href="/supplychain/lab" className="sc-btn sc-btn-sm">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Test it in the forge
              </Link>
              <Link href="/supplychain/problems" className="sc-btn sc-btn-sm">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Incident docket
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
