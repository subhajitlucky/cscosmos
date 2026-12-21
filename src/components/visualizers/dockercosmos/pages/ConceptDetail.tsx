'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Circle,
  CircleCheck,
  ClipboardCheck,
  Code2,
  Copy,
  FlaskConical,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  DOCKER_TOPICS,
  getDockerPhase,
  getDockerTopic,
} from '../data/topics';
import { DockerWidget } from '../components/ConceptWidgets';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_learn_progress';

export default function ConceptDetail({ topicId }: { topicId: string }) {
  const topic = getDockerTopic(topicId);
  const { solved, toggleSolved, markSolved } = usePracticeProgress(STORAGE_KEY);
  const [copied, setCopied] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [checkVerdict, setCheckVerdict] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    setCopied(false);
    setSelectedAnswer(null);
    setCheckVerdict(null);
  }, [topicId]);

  if (!topic) {
    return (
      <div className="dc-container dc-container-narrow">
        <div className="dc-empty">
          <h1 className="dc-h2">Dossier not found</h1>
          <p>That concept is not in the Docker &amp; Containers curriculum.</p>
          <Link href="/dockercosmos/concepts" className="dc-btn dc-btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to dossiers
          </Link>
        </div>
      </div>
    );
  }

  const activeTopic = topic;
  const phase = getDockerPhase(activeTopic.phase);
  const currentIndex = DOCKER_TOPICS.findIndex((item) => item.id === activeTopic.id);
  const previous = currentIndex > 0 ? DOCKER_TOPICS[currentIndex - 1] : null;
  const next =
    currentIndex < DOCKER_TOPICS.length - 1 ? DOCKER_TOPICS[currentIndex + 1] : null;
  const reviewed = Boolean(solved[activeTopic.id]);
  const relatedTopics = activeTopic.related
    .map((id) => getDockerTopic(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  async function copyArtifact() {
    try {
      await navigator.clipboard.writeText(activeTopic.artifact.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable; snippet stays selectable.
    }
  }

  function checkAnswer() {
    if (selectedAnswer === null) return;
    const correct = selectedAnswer === activeTopic.check.correctIndex;
    setCheckVerdict(correct ? 'correct' : 'wrong');
    if (correct) markSolved(activeTopic.id);
  }

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.15rem' }}>
      <div className="dc-between">
        <Link href="/dockercosmos/concepts" className="dc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All {DOCKER_TOPICS.length} dossiers
        </Link>
        <div className="dc-row">
          <Link href={`/dockercosmos/learn#phase-${phase.id}`} className="dc-badge dc-badge-primary" style={{ textDecoration: 'none' }}>
            {phase.number} · {phase.name}
          </Link>
          <span className="dc-badge">
            {String(activeTopic.number).padStart(2, '0')} / {DOCKER_TOPICS.length}
          </span>
        </div>
      </div>

      <div className="dc-detail-grid">
        <div className="dc-stack" style={{ gap: '0.95rem' }}>
          <header className="dc-detail-header">
            <div className="dc-detail-meta">
              <span className="dc-badge dc-badge-primary">{activeTopic.kicker}</span>
              <span className="dc-badge">{activeTopic.difficulty}</span>
              <span className="dc-badge">{activeTopic.minutes} min</span>
              {reviewed && (
                <span className="dc-badge dc-badge-teal">
                  <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Reviewed locally
                </span>
              )}
            </div>
            <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4.4vw, 3rem)' }}>
              {activeTopic.title}
            </h1>
            <p className="dc-lede">{activeTopic.summary}</p>
          </header>

          <section className="dc-callout dc-callout-primary" aria-label="Mental model">
            <div className="dc-callout-title">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Mental model
            </div>
            <p>{activeTopic.mentalModel}</p>
          </section>

          <section className="dc-card dc-card-flat dc-stack" style={{ gap: '0.6rem' }}>
            <h2 className="dc-h2" style={{ fontSize: '1.28rem' }}>What it means</h2>
            <p className="dc-prose">{activeTopic.definition}</p>
            <p className="dc-prose">{activeTopic.whyItMatters}</p>
          </section>

          <section className="dc-card dc-card-flat dc-stack" style={{ gap: '0.55rem' }}>
            <h2 className="dc-h2" style={{ fontSize: '1.28rem' }}>Container checks</h2>
            <ul className="dc-stack" style={{ gap: '0.5rem', listStyle: 'none', margin: 0, padding: 0 }}>
              {activeTopic.controls.map((control) => (
                <li key={control} className="dc-row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                  <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--dc-teal)' }} aria-hidden="true" />
                  <span className="dc-small" style={{ color: 'var(--dc-ink-soft)' }}>{control}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="dc-stack" style={{ gap: '0.55rem' }}>
            <h2 className="dc-h2" style={{ fontSize: '1.28rem' }}>How it works under the hood</h2>
            {activeTopic.steps.map((step, index) => (
              <div key={step.title} className={`dc-layer-card${index % 2 === 0 ? '' : ' layer-teal'}`}>
                <div className="dc-row" style={{ alignItems: 'baseline' }}>
                  <span className="dc-phase-num">0{index + 1}</span>
                  <h3 className="dc-h3">{step.title}</h3>
                </div>
                <p className="dc-small dc-muted" style={{ margin: '0.3rem 0 0' }}>{step.detail}</p>
              </div>
            ))}
          </section>

          <DockerWidget widget={activeTopic.widget} />

          <section className="dc-code">
            <div className="dc-code-head">
              <span className="dc-row" style={{ gap: '0.35rem' }}>
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                {activeTopic.artifact.label} · {activeTopic.artifact.language}
              </span>
              <button
                type="button"
                className="dc-code-copy"
                onClick={copyArtifact}
                aria-label={`Copy artifact snippet: ${activeTopic.artifact.label}`}
              >
                {copied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre tabIndex={0} aria-label={`${activeTopic.title} artifact example`}>
              <code>{activeTopic.artifact.code}</code>
            </pre>
          </section>

          <div className="dc-grid-2">
            <section className="dc-callout dc-callout-alert">
              <div className="dc-callout-title">Common failure</div>
              <p>{activeTopic.pitfall.mistake}</p>
            </section>
            <section className="dc-callout dc-callout-teal">
              <div className="dc-callout-title">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Better control
              </div>
              <p>{activeTopic.pitfall.fix}</p>
            </section>
          </div>

          <section className="dc-card dc-card-flat dc-stack" style={{ gap: '0.6rem' }}>
            <div className="dc-between">
              <h2 className="dc-h2" style={{ fontSize: '1.22rem' }}>Quick check</h2>
              <span className="dc-badge">No account needed</span>
            </div>
            <p className="dc-small" style={{ margin: 0, color: 'var(--dc-ink)', fontWeight: 700 }}>
              {activeTopic.check.question}
            </p>
            <fieldset className="dc-option-list">
              <legend className="dc-visually-hidden">Choose an answer</legend>
              {activeTopic.check.options.map((option, index) => {
                const isSelected = selectedAnswer === index;
                const showCorrect = checkVerdict !== null && isSelected && index === activeTopic.check.correctIndex;
                const showWrong = checkVerdict === 'wrong' && isSelected;
                const revealCorrect = checkVerdict === 'wrong' && index === activeTopic.check.correctIndex;
                return (
                  <label
                    key={option}
                    className={`dc-option${showCorrect || revealCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`concept-check-${activeTopic.id}`}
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
            <div className="dc-row">
              <button
                type="button"
                className="dc-btn dc-btn-primary dc-btn-sm"
                onClick={checkAnswer}
                disabled={selectedAnswer === null}
              >
                Check answer
              </button>
              {checkVerdict === 'wrong' && (
                <button
                  type="button"
                  className="dc-btn dc-btn-ghost dc-btn-sm"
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
                className={`dc-feedback${checkVerdict === 'correct' ? ' is-correct' : ' is-wrong'}`}
                role="status"
                aria-live="polite"
              >
                {checkVerdict === 'correct' ? (
                  <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <strong>{checkVerdict === 'correct' ? 'Correct — evidence aligns' : 'Not quite — check the highlighted answer'}</strong>
                  <p>{activeTopic.check.explanation}</p>
                </div>
              </div>
            )}
          </section>

          <div className="dc-prev-next">
            {previous ? (
              <Link href={`/dockercosmos/concepts/${previous.id}`} className="dc-btn dc-btn-sm">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {String(previous.number).padStart(2, '0')} · {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/dockercosmos/concepts/${next.id}`} className="dc-btn dc-btn-primary dc-btn-sm">
                {String(next.number).padStart(2, '0')} · {next.title}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <Link href="/dockercosmos/problems" className="dc-btn dc-btn-primary dc-btn-sm">
                Practice the incident docket
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        <aside className="dc-detail-aside dc-stack" style={{ gap: '0.8rem' }}>
          <section className="dc-card">
            <div className="dc-between">
              <p className="dc-mono-label">Dossier status</p>
              <span className={reviewed ? 'dc-stamp' : 'dc-badge'}>{reviewed ? 'Reviewed' : 'Unmarked'}</span>
            </div>
            <p className="dc-small dc-muted" style={{ marginTop: '0.5rem' }}>
              Log this dossier in the local engine path after reviewing the model, artifact, and
              quick check.
            </p>
            <button
              type="button"
              className={reviewed ? 'dc-btn dc-btn-lime' : 'dc-btn dc-btn-primary'}
              onClick={() => toggleSolved(activeTopic.id)}
              aria-pressed={reviewed}
              style={{ width: '100%', marginTop: '0.6rem' }}
            >
              {reviewed ? (
                <>
                  <CircleCheck className="h-4 w-4" aria-hidden="true" />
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

          <section className="dc-card dc-card-flat">
            <p className="dc-mono-label">Related dossiers</p>
            <div className="dc-stack" style={{ gap: '0.4rem', marginTop: '0.5rem' }}>
              {relatedTopics.map((related) => (
                <Link key={related.id} href={`/dockercosmos/concepts/${related.id}`} className="dc-link dc-small">
                  {String(related.number).padStart(2, '0')} · {related.title}
                </Link>
              ))}
            </div>
          </section>

          <section className="dc-card dc-card-flat">
            <p className="dc-mono-label">Keep going</p>
            <div className="dc-stack" style={{ gap: '0.45rem', marginTop: '0.5rem' }}>
              <Link href="/dockercosmos/learn" className="dc-btn dc-btn-sm">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Engine path
              </Link>
              <Link href="/dockercosmos/labs" className="dc-btn dc-btn-sm">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Open labs
              </Link>
              <Link href="/dockercosmos/problems" className="dc-btn dc-btn-sm">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Incident docket
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
