'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Beaker,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Code2,
  Copy,
  FileText,
  Gauge,
  ListChecks,
  MessageSquareQuote,
  Play,
  ShieldAlert,
  Sigma,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getChapter,
  getConcept,
  getConceptNeighbors,
  type MlConcept,
} from '../data/concepts';
import { MLAI_BASE } from '../lib/routes';
import { useMlaiProgress } from '../lib/progress';
import { WidgetRenderer } from '../components/WidgetRenderer';

export default function ConceptDetailPage({ conceptId }: { conceptId: string }) {
  const concept = getConcept(conceptId);
  const { progress, toggleReviewed, markQuizPassed } = useMlaiProgress();
  const [copied, setCopied] = useState(false);
  const [copiedExtra, setCopiedExtra] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [conceptId]);

  useEffect(() => {
    setCopied(false);
    setCopiedExtra(false);
    setSelected(null);
    setSubmitted(false);
  }, [conceptId]);

  if (!concept) return null;

  const chapter = getChapter(concept.chapter);
  const { prev, next } = getConceptNeighbors(concept.id);
  const reviewed = progress.reviewed.includes(concept.id);
  const quizPassed = progress.quizPassed.includes(concept.id);
  const correct = submitted && selected === concept.quiz.answer;
  const wrong = submitted && selected !== concept.quiz.answer;
  const answered = correct || quizPassed;
  const related = concept.related
    .map((id) => getConcept(id))
    .filter((item): item is MlConcept => Boolean(item));

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(concept.code.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const copyExtraCode = async () => {
    try {
      await navigator.clipboard.writeText(concept.extraCode.code);
      setCopiedExtra(true);
      window.setTimeout(() => setCopiedExtra(false), 1800);
    } catch {
      setCopiedExtra(false);
    }
  };

  const verifyQuiz = () => {
    if (selected === null) return;
    setSubmitted(true);
    if (selected === concept.quiz.answer) markQuizPassed(concept.id);
  };

  const widgetLabel = concept.widget.replace(/-/g, ' ');

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.6rem, 3.5vw, 2.8rem)' }}>
      <div className="ml-row ml-wrap ml-gap-sm" style={{ marginBottom: '1.25rem', fontSize: '0.86rem' }}>
        <Link href={`${MLAI_BASE}/concepts`} className="ml-row ml-gap-xs ml-muted">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Curriculum
        </Link>
        <span className="ml-muted" aria-hidden="true">
          /
        </span>
        <Link href={`${MLAI_BASE}/learn#${chapter.id}`} className="ml-row ml-gap-xs ml-muted">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {chapter.label} · {chapter.title}
        </Link>
      </div>

      <header style={{ marginBottom: '1.6rem' }}>
        <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ alignItems: 'flex-end' }}>
          <div style={{ minWidth: 0, flex: '1 1 320px' }}>
            <div className="ml-kicker">
              {chapter.label} · {chapter.tagline}
            </div>
            <h1
              className="ml-h1"
              style={{ marginTop: '0.55rem', fontSize: 'clamp(2.05rem, 4.4vw, 3.25rem)' }}
            >
              {concept.title}
            </h1>
            <p className="ml-lead" style={{ marginTop: '0.8rem', maxWidth: '46rem' }}>
              {concept.summary}
            </p>
            <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.9rem' }}>
              <span className="ml-chip">{concept.difficulty}</span>
              <span className="ml-chip">
                <Clock className="h-3 w-3" aria-hidden="true" /> {concept.minutes} min
              </span>
              {concept.tags.map((tag) => (
                <span key={tag} className="ml-chip ml-chip-teal">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
          <div className="ml-row ml-wrap ml-gap-xs">
            <button
              type="button"
              onClick={() => toggleReviewed(concept.id)}
              aria-pressed={reviewed}
              className="ml-btn ml-btn-outline"
              style={
                reviewed
                  ? {
                      borderColor: 'var(--ml-ok-line)',
                      background: 'var(--ml-ok-soft)',
                      color: 'var(--ml-ok)',
                    }
                  : undefined
              }
            >
              {reviewed ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4" aria-hidden="true" />
              )}
              {reviewed ? 'Reviewed' : 'Mark reviewed'}
            </button>
            <Link href={`${MLAI_BASE}${concept.labRef.href}`} className="ml-btn ml-btn-primary">
              <Play className="h-4 w-4" aria-hidden="true" /> Practice it
            </Link>
          </div>
        </div>
      </header>

      <nav className="ml-dossier-toc" aria-label="Dossier sections">
        <span className="ml-dossier-toc-label">In this dossier</span>
        <div className="ml-dossier-toc-links">
          {[
            ['mlai-mental-model', 'Mental model'],
            ['mlai-how-heading', 'How it works'],
            ['mlai-deep-dive', 'Technical deep dive'],
            ['mlai-worked-example', 'Worked example'],
            ['mlai-code', 'Code'],
            ['mlai-failure-modes', 'Failure modes'],
            ['mlai-terms', 'Key terms'],
            ['mlai-quick-check', 'Quick check'],
            ['mlai-interview', 'Interview'],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="ml-dossier-toc-link">
              {label}
            </a>
          ))}
        </div>
      </nav>

      <div className="ml-detail-grid">
        <article className="ml-stack ml-gap-md">
          <section className="ml-prose-section" aria-labelledby="mlai-mental-model">
            <h2 id="mlai-mental-model" className="ml-section-title">
              <span className="ml-section-icon">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              The mental model
            </h2>
            <p className="ml-body" style={{ marginTop: '0.85rem', fontSize: '1.02rem', lineHeight: 1.72 }}>
              {concept.mentalModel}
            </p>
            <div
              className="ml-feedback"
              style={{
                marginTop: '0.9rem',
                background: 'var(--ml-accent-soft)',
                borderColor: 'var(--ml-accent-line)',
              }}
            >
              <span className="ml-mono-label" style={{ color: 'var(--ml-accent-text)', display: 'block', marginBottom: '0.25rem' }}>
                Why it matters
              </span>
              {concept.whyItMatters}
            </div>
          </section>

          <section className="ml-prose-section" aria-labelledby="mlai-how-heading">
            <h2 id="mlai-how-heading" className="ml-section-title">
              <span className="ml-section-icon">
                <ListChecks className="h-4 w-4" aria-hidden="true" />
              </span>
              How it works
            </h2>
            <ol className="ml-step-list" style={{ marginTop: '0.85rem' }}>
              {concept.mechanism.map((step, index) => (
                <li key={step.title} className="ml-step">
                  <span className="ml-step-num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <h3 style={{ fontSize: '1rem', letterSpacing: '-0.02em' }}>
                      {step.title}
                    </h3>
                    <p className="ml-body" style={{ marginTop: '0.25rem', fontSize: '0.92rem' }}>
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="ml-prose-section" aria-labelledby="mlai-deep-dive">
            <h2 id="mlai-deep-dive" className="ml-section-title">
              <span className="ml-section-icon">
                <Sigma className="h-4 w-4" aria-hidden="true" />
              </span>
              Technical deep dive
            </h2>
            <p className="ml-deep-intro">
              The mechanics, math, and production trade-offs behind {concept.title.toLowerCase()}.
            </p>
            <div className="ml-deep-sections">
              {concept.technical.map((section, sectionIndex) => (
                <section key={section.title} className="ml-deep-block">
                  <h3 className="ml-deep-title">
                    <span className="ml-deep-index" aria-hidden="true">
                      {String(sectionIndex + 1).padStart(2, '0')}
                    </span>
                    {section.title}
                  </h3>
                  {section.paragraphs.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex} className="ml-body ml-deep-paragraph">
                      {paragraph}
                    </p>
                  ))}
                  {section.formula && (
                    <figure className="ml-formula">
                      <figcaption>{section.formula.label}</figcaption>
                      <pre>
                        <code>{section.formula.expression}</code>
                      </pre>
                      <p>{section.formula.note}</p>
                    </figure>
                  )}
                  {section.checklist && (
                    <ul className="ml-deep-checklist">
                      {section.checklist.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </section>

          <section className="ml-prose-section" aria-labelledby="mlai-worked-example">
            <h2 id="mlai-worked-example" className="ml-section-title">
              <span className="ml-section-icon">
                <Calculator className="h-4 w-4" aria-hidden="true" />
              </span>
              Worked example
            </h2>
            <div className="ml-worked-example">
              <h3>{concept.workedExample.title}</h3>
              <p className="ml-worked-problem">
                <strong>Problem.</strong> {concept.workedExample.problem}
              </p>
              <ol className="ml-worked-steps">
                {concept.workedExample.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="ml-worked-result">
                <strong>Result.</strong> {concept.workedExample.result}
              </p>
              <p className="ml-worked-takeaway">
                <strong>Takeaway.</strong> {concept.workedExample.takeaway}
              </p>
            </div>
          </section>

          <section className="ml-prose-section" aria-labelledby="mlai-code">
            <div className="ml-between ml-row ml-wrap ml-gap-sm">
              <h2 id="mlai-code" className="ml-section-title">
                <span className="ml-section-icon">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                Code artifact
              </h2>
              <button
                type="button"
                onClick={copyCode}
                className="ml-code-copy"
                style={{ background: 'var(--ml-surface-2)', color: 'var(--ml-ink)', borderColor: 'var(--ml-line-strong)' }}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 ml-ok" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="ml-code" style={{ marginTop: '0.75rem' }}>
              <div className="ml-code-header">
                <span>{concept.code.label}</span>
                <span>{concept.code.language}</span>
              </div>
              <pre tabIndex={0}>
                <code>{concept.code.code}</code>
              </pre>
            </div>
          </section>

          <section className="ml-prose-section" aria-labelledby="mlai-extra-code">
            <div className="ml-between ml-row ml-wrap ml-gap-sm">
              <h2 id="mlai-extra-code" className="ml-section-title">
                <span className="ml-section-icon">
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                </span>
                Second implementation pattern
              </h2>
              <button
                type="button"
                onClick={copyExtraCode}
                className="ml-code-copy"
                style={{ background: 'var(--ml-surface-2)', color: 'var(--ml-ink)', borderColor: 'var(--ml-line-strong)' }}
              >
                {copiedExtra ? (
                  <Check className="h-3.5 w-3.5 ml-ok" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedExtra ? 'Copied' : 'Copy example 2'}
              </button>
            </div>
            <p className="ml-body" style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>
              A second implementation route for the same mechanism, focused on operational
              guardrails and reuse.
            </p>
            <div className="ml-code" style={{ marginTop: '0.75rem' }}>
              <div className="ml-code-header">
                <span>{concept.extraCode.label}</span>
                <span>{concept.extraCode.language}</span>
              </div>
              <pre tabIndex={0}>
                <code>{concept.extraCode.code}</code>
              </pre>
            </div>
          </section>

          <div className="ml-grid-2">
            <section className="ml-prose-section" aria-labelledby="mlai-pitfalls">
              <h2 id="mlai-pitfalls" className="ml-section-title" style={{ fontSize: '0.95rem' }}>
                <span className="ml-section-icon">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
                Pitfalls to avoid
              </h2>
              <ul className="ml-stack ml-gap-sm" style={{ margin: '0.75rem 0 0', padding: 0, listStyle: 'none' }}>
                {concept.pitfalls.map((pitfall) => (
                  <li key={pitfall} className="ml-row ml-gap-sm" style={{ alignItems: 'flex-start' }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: '7px',
                        height: '7px',
                        marginTop: '0.42rem',
                        borderRadius: '999px',
                        background: 'var(--ml-accent-fill)',
                        flex: '0 0 auto',
                      }}
                    />
                    <span className="ml-body" style={{ fontSize: '0.92rem' }}>
                      {pitfall}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="ml-prose-section" aria-labelledby="mlai-failure-modes">
              <h2 id="mlai-failure-modes" className="ml-section-title" style={{ fontSize: '0.95rem' }}>
                <span className="ml-section-icon">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                </span>
                Failure modes &amp; fixes
              </h2>
              <div className="ml-stack ml-gap-sm" style={{ marginTop: '0.75rem' }}>
                {concept.failureModes.map((mode) => (
                  <div key={mode.symptom} className="ml-card-flat" style={{ padding: '0.7rem' }}>
                    <div className="ml-row ml-gap-sm" style={{ alignItems: 'flex-start' }}>
                      <ShieldAlert className="ml-danger h-3.5 w-3.5" style={{ marginTop: '2px', flex: '0 0 auto' }} aria-hidden="true" />
                      <strong style={{ fontSize: '0.9rem' }}>{mode.symptom}</strong>
                    </div>
                    <p className="ml-body" style={{ fontSize: '0.86rem', marginTop: '0.4rem' }}>
                      <strong style={{ color: 'var(--ml-ink)' }}>Cause:</strong> {mode.cause}
                    </p>
                    <p className="ml-body" style={{ fontSize: '0.86rem', marginTop: '0.25rem' }}>
                      <strong style={{ color: 'var(--ml-ok)' }}>Fix:</strong> {mode.fix}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="ml-prose-section" aria-labelledby="mlai-terms">
            <h2 id="mlai-terms" className="ml-section-title" style={{ fontSize: '0.95rem' }}>
              <span className="ml-section-icon">
                <Gauge className="h-4 w-4" aria-hidden="true" />
              </span>
              Key terms
            </h2>
            <dl className="ml-grid-3" style={{ margin: '0.75rem 0 0', gap: '0.6rem' }}>
              {concept.keyTerms.map((term) => (
                <div key={term.term} className="ml-card-flat" style={{ padding: '0.65rem' }}>
                  <dt className="ml-mono-label" style={{ color: 'var(--ml-accent-text)' }}>
                    {term.term}
                  </dt>
                  <dd className="ml-body" style={{ margin: '0.25rem 0 0', fontSize: '0.86rem' }}>
                    {term.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="ml-prose-section" aria-labelledby="mlai-quick-check">
            <div className="ml-between ml-row ml-wrap ml-gap-sm">
              <h2 id="mlai-quick-check" className="ml-section-title">
                <span className="ml-section-icon">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                Quick check
              </h2>
              {quizPassed && (
                <span className="ml-chip ml-chip-ok">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Passed
                </span>
              )}
            </div>
            <fieldset disabled={correct} style={{ border: 0, padding: 0, margin: '0.8rem 0 0' }}>
              <legend style={{ fontSize: '0.92rem', fontWeight: 600, lineHeight: 1.45 }}>
                {concept.quiz.question}
              </legend>
              <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.65rem' }}>
                {concept.quiz.options.map((option, index) => {
                  const active = selected === index;
                  const isAnswer = correct && index === concept.quiz.answer;
                  const isWrong = wrong && active;
                  return (
                    <label
                      key={option}
                      className={cn(
                        'ml-choice',
                        isAnswer
                          ? 'is-correct is-disabled'
                          : isWrong
                            ? 'is-wrong'
                            : active
                              ? 'is-selected'
                              : '',
                      )}
                    >
                      <input
                        type="radio"
                        name={`mlai-quiz-${concept.id}`}
                        value={index}
                        checked={active}
                        onChange={() => {
                          setSelected(index);
                          setSubmitted(false);
                        }}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {!correct && (
              <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.75rem' }}>
                <button
                  type="button"
                  className="ml-btn ml-btn-sm ml-btn-primary"
                  onClick={verifyQuiz}
                  disabled={selected === null}
                >
                  Check answer
                </button>
                {wrong && (
                  <p role="alert" className="ml-feedback is-bad" style={{ padding: '0.45rem 0.65rem' }}>
                    Not quite — re-read the mental model and try again.
                  </p>
                )}
              </div>
            )}

            {answered && (
              <p role="status" className="ml-feedback is-ok" style={{ marginTop: '0.75rem' }}>
                <strong>Correct. </strong>
                {concept.quiz.explanation}
              </p>
            )}
          </section>

          <details id="mlai-interview" className="ml-prose-section">
            <summary
              className="ml-between ml-row"
              style={{ cursor: 'pointer', listStyle: 'none', gap: '0.65rem' }}
            >
              <span className="ml-row ml-gap-sm" style={{ alignItems: 'flex-start' }}>
                <span className="ml-section-icon">
                  <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="ml-mono-label" style={{ display: 'block' }}>
                    Interview angle
                  </span>
                  <strong style={{ display: 'block', marginTop: '0.2rem', fontSize: '0.92rem' }}>
                    {concept.interview.question}
                  </strong>
                </span>
              </span>
              <ChevronDown className="h-4 w-4 ml-muted" aria-hidden="true" />
            </summary>
            <p className="ml-feedback" style={{ marginTop: '0.75rem' }}>
              {concept.interview.answer}
            </p>
          </details>
        </article>

        <aside className="ml-detail-sticky">
          <section className="ml-card" aria-label="Interactive model">
            <div className="ml-lab-head" style={{ padding: '0.7rem 0.85rem' }}>
              <span className="ml-row ml-gap-sm">
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '999px',
                    background: 'var(--ml-ok)',
                  }}
                  aria-hidden="true"
                />
                <span className="ml-mono-label" style={{ color: 'var(--ml-ink)' }}>
                  Interactive instrument
                </span>
              </span>
              <span className="ml-chip ml-chip-accent">{widgetLabel}</span>
            </div>
            <div style={{ padding: '0.85rem' }}>
              <WidgetRenderer kind={concept.widget} />
            </div>
          </section>

          <section className="ml-card" style={{ padding: '1rem' }}>
            <div className="ml-row ml-gap-sm" style={{ alignItems: 'flex-start' }}>
              <span className="ml-section-icon">
                <Beaker className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="ml-mono-label">Try it in practice</div>
                <strong style={{ display: 'block', marginTop: '0.2rem', fontSize: '0.95rem' }}>
                  {concept.labRef.label}
                </strong>
                <p className="ml-body" style={{ fontSize: '0.86rem', marginTop: '0.3rem' }}>
                  {concept.labRef.note}
                </p>
                <Link
                  href={`${MLAI_BASE}${concept.labRef.href}`}
                  className="ml-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.5rem', fontSize: '0.86rem' }}
                >
                  Open practice <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          <section className="ml-card" style={{ padding: '1rem' }}>
            <div className="ml-mono-label">Your progress</div>
            <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.55rem' }}>
              <div className="ml-row ml-between" style={{ fontSize: '0.86rem' }}>
                <span className="ml-row ml-gap-xs ml-muted">
                  {reviewed ? (
                    <CheckCircle2 className="ml-ok h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4" aria-hidden="true" />
                  )}
                  Dossier reviewed
                </span>
                <strong className={reviewed ? 'ml-ok' : 'ml-muted'}>
                  {reviewed ? 'Done' : 'Not yet'}
                </strong>
              </div>
              <div className="ml-row ml-between" style={{ fontSize: '0.86rem' }}>
                <span className="ml-row ml-gap-xs ml-muted">
                  {quizPassed ? (
                    <CheckCircle2 className="ml-ok h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4" aria-hidden="true" />
                  )}
                  Quick check passed
                </span>
                <strong className={quizPassed ? 'ml-ok' : 'ml-muted'}>
                  {quizPassed ? 'Done' : 'Not yet'}
                </strong>
              </div>
            </div>
            <button
              type="button"
              className="ml-btn ml-btn-sm ml-btn-outline"
              style={{ width: '100%', marginTop: '0.65rem' }}
              onClick={() => toggleReviewed(concept.id)}
              aria-pressed={reviewed}
            >
              {reviewed ? 'Reviewed ✓' : 'Mark dossier reviewed'}
            </button>
          </section>

          <section className="ml-card" style={{ padding: '1rem' }}>
            <div className="ml-mono-label">Related dossiers</div>
            <ul style={{ listStyle: 'none', margin: '0.55rem 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {related.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`${MLAI_BASE}/concepts/${item.id}`}
                    className="ml-between ml-row ml-gap-sm"
                    style={{
                      padding: '0.5rem 0.6rem',
                      borderRadius: '8px',
                      border: '1px solid var(--ml-line)',
                      background: 'var(--ml-bg)',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                    }}
                  >
                    {item.title}
                    <ArrowRight className="h-3.5 w-3.5 ml-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <nav aria-label="Dossier navigation" className="ml-nav-prevnext">
        <div style={{ width: '100%' }}>
          {prev && (
            <Link href={`${MLAI_BASE}/concepts/${prev.id}`} className="ml-stack" style={{ gap: '0.2rem' }}>
              <span className="ml-mono-label">← Previous dossier</span>
              <strong style={{ fontSize: '0.88rem' }}>{prev.title}</strong>
            </Link>
          )}
        </div>
        <Link href={`${MLAI_BASE}/learn`} className="ml-btn ml-btn-outline">
          <BookOpen className="h-4 w-4" aria-hidden="true" /> Guided path
        </Link>
        <div style={{ width: '100%', textAlign: 'right' }}>
          {next && (
            <Link href={`${MLAI_BASE}/concepts/${next.id}`} className="ml-stack" style={{ gap: '0.2rem', alignItems: 'flex-end' }}>
              <span className="ml-mono-label">Next dossier →</span>
              <strong style={{ fontSize: '0.88rem' }}>{next.title}</strong>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
