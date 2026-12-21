'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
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
  Terminal,
} from 'lucide-react';
import {
  K8S_PHASE_TOPICS,
  K8S_PHASES,
  K8S_TOPICS,
  getK8sPhase,
  getK8sTopic,
} from '../data/topics';
import { K8sWidget } from '../components/Widgets';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_learn_progress';

export default function ConceptDetail({ topicId }: { topicId: string }) {
  const topic = getK8sTopic(topicId);
  const { solved, toggleSolved, markSolved } = usePracticeProgress(STORAGE_KEY);
  const [copied, setCopied] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    setCopied(false);
    setSelectedAnswer(null);
    setVerdict(null);
  }, [topicId]);

  if (!topic) {
    return (
      <div className="k8-container k8-page">
        <div className="k8-empty">
          <h1 className="k8-h2">Dossier not found</h1>
          <p>That concept is not in the K8sCosmos curriculum.</p>
          <Link href={`${BASE}/concepts`} className="k8-btn k8-btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All dossiers
          </Link>
        </div>
      </div>
    );
  }

  const active = topic;
  const phase = getK8sPhase(active.phase);
  const phaseGroup = K8S_PHASE_TOPICS.find((item) => item.phase.id === phase.id);
  const index = K8S_TOPICS.findIndex((item) => item.id === active.id);
  const previous = index > 0 ? K8S_TOPICS[index - 1] : null;
  const next = index < K8S_TOPICS.length - 1 ? K8S_TOPICS[index + 1] : null;
  const reviewed = Boolean(solved[active.id]);
  const related = active.related
    .map((id) => getK8sTopic(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const phaseIndex = phaseGroup?.topics.findIndex((item) => item.id === active.id) ?? 0;

  async function copyArtifact() {
    try {
      await navigator.clipboard.writeText(active.artifact.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable; the snippet stays selectable.
    }
  }

  function checkAnswer() {
    if (selectedAnswer === null) return;
    const correct = selectedAnswer === active.check.correctIndex;
    setVerdict(correct ? 'correct' : 'wrong');
    if (correct) markSolved(active.id);
  }

  return (
    <div className="k8-container k8-page k8-dossier-page">
      <header className="k8-dossier-head">
        <div className="k8-dossier-topline">
          <Link href={`${BASE}/concepts`} className="k8-back-link">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Dossier index
          </Link>
          <span className="k8-dossier-crumb">
            Sector {phase.number} / {phase.name}
          </span>
          <span className="k8-dossier-count">
            {String(active.number).padStart(2, '0')} / {K8S_TOPICS.length}
          </span>
        </div>
        <div className="k8-dossier-hero">
          <div className="k8-dossier-hero-copy">
            <div className="k8-dossier-tags">
              <span className="k8-status-pill tone-cobalt">{active.kicker}</span>
              <span className="k8-status-pill">{active.difficulty}</span>
              <span className="k8-status-pill">{active.minutes} min</span>
              {reviewed && <span className="k8-status-pill tone-mint"><CircleCheck className="h-3 w-3" /> Reviewed</span>}
            </div>
            <h1 className="k8-h1 k8-h1-dossier">{active.title}</h1>
            <p className="k8-lede">{active.summary}</p>
          </div>
          <div className="k8-dossier-cta">
            <button
              type="button"
              className={`k8-btn ${reviewed ? 'k8-btn-mint' : 'k8-btn-primary'}`}
              onClick={() => toggleSolved(active.id)}
              aria-pressed={reviewed}
            >
              {reviewed ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
              {reviewed ? 'Reviewed · click to undo' : 'Mark dossier reviewed'}
            </button>
            <Link href={`${BASE}/lab`} className="k8-btn k8-btn-outline">
              <FlaskConical className="h-4 w-4" aria-hidden="true" /> Flight deck
            </Link>
          </div>
        </div>
      </header>

      <div className="k8-dossier-grid">
        <aside className="k8-dossier-rail" aria-label="Sector dossiers">
          <span className="k8-micro">Sector {phase.number} · {phase.name}</span>
          <ol className="k8-dossier-rail-list">
            {phaseGroup?.topics.map((item) => {
              const isCurrent = item.id === active.id;
              const done = Boolean(solved[item.id]);
              return (
                <li key={item.id}>
                  <Link href={`${BASE}/concepts/${item.id}`} className={isCurrent ? 'is-current' : ''} aria-current={isCurrent ? 'page' : undefined}>
                    <span className="k8-mono">{String(item.number).padStart(2, '0')}</span>
                    <span>{item.title}</span>
                    {done && <Check className="h-3 w-3" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="k8-dossier-rail-progress">
            <span>{phaseIndex + 1} of {phaseGroup?.topics.length ?? 7} in this sector</span>
            <div className="k8-meter-track" aria-hidden="true">
              <span className="k8-meter-fill tone-cobalt" style={{ width: `${((phaseIndex + 1) / (phaseGroup?.topics.length ?? 7)) * 100}%` }} />
            </div>
          </div>
        </aside>

        <article className="k8-dossier-body">
          <section className="k8-callout k8-callout-amber">
            <span className="k8-callout-label"><Sparkles className="h-4 w-4" aria-hidden="true" /> Mental model</span>
            <p>{active.mentalModel}</p>
          </section>

          <section className="k8-dossier-section">
            <div className="k8-dossier-section-head">
              <span className="k8-section-no">01</span>
              <h2>What it means</h2>
            </div>
            <p className="k8-prose">{active.definition}</p>
            <div className="k8-why-box">
              <span className="k8-micro">Why it matters in production</span>
              <p>{active.whyItMatters}</p>
            </div>
          </section>

          <section className="k8-dossier-section">
            <div className="k8-dossier-section-head">
              <span className="k8-section-no">02</span>
              <h2>How the loop actually runs</h2>
            </div>
            <ol className="k8-step-grid">
              {active.steps.map((step, stepIndex) => (
                <li key={step.title}>
                  <span className="k8-step-num">{String(stepIndex + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="k8-dossier-section k8-dossier-model">
            <div className="k8-dossier-section-head">
              <span className="k8-section-no">03</span>
              <h2>Operate it live</h2>
            </div>
            <K8sWidget widget={active.widget} />
          </section>

          <section className="k8-dossier-section">
            <div className="k8-dossier-section-head">
              <span className="k8-section-no">04</span>
              <h2>Manifest &amp; commands</h2>
            </div>
            <div className="k8-code">
              <div className="k8-code-top">
                <span><Code2 className="h-3.5 w-3.5" aria-hidden="true" /> {active.artifact.label} · {active.artifact.language}</span>
                <button type="button" onClick={copyArtifact} aria-label={`Copy artifact: ${active.artifact.label}`}>
                  {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre tabIndex={0} aria-label={`${active.title} manifest or command example`}><code>{active.artifact.code}</code></pre>
            </div>
          </section>

          <section className="k8-dossier-section">
            <div className="k8-dossier-section-head">
              <span className="k8-section-no">05</span>
              <h2>Failure signature &amp; controls</h2>
            </div>
            <div className="k8-fault-grid">
              <div className="k8-fault-box k8-fault">
                <span className="k8-callout-label"><AlertTriangle className="h-4 w-4" aria-hidden="true" /> Common failure</span>
                <p>{active.pitfall.mistake}</p>
              </div>
              <div className="k8-fault-box k8-fix">
                <span className="k8-callout-label"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> Better control</span>
                <p>{active.pitfall.fix}</p>
              </div>
            </div>
            <ul className="k8-control-list">
              {active.controls.map((control) => (
                <li key={control}><CircleCheck className="h-4 w-4" aria-hidden="true" /><span>{control}</span></li>
              ))}
            </ul>
          </section>

          <section className="k8-dossier-section k8-check-section">
            <div className="k8-dossier-section-head">
              <span className="k8-section-no">06</span>
              <h2>Quick check</h2>
              <span className="k8-status-pill"><Target className="h-3 w-3" /> No account needed</span>
            </div>
            <p className="k8-check-question">{active.check.question}</p>
            <fieldset className="k8-options">
              <legend className="k8-visually-hidden">Choose the best answer</legend>
              {active.check.options.map((option, optionIndex) => {
                const isSelected = selectedAnswer === optionIndex;
                const showCorrect = (verdict === 'correct' && isSelected) || (verdict === 'wrong' && optionIndex === active.check.correctIndex);
                const showWrong = verdict === 'wrong' && isSelected;
                return (
                  <label key={option} className={`k8-option${showCorrect ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}`}>
                    <input
                      type="radio"
                      name={`k8-check-${active.id}`}
                      checked={isSelected}
                      onChange={() => { setSelectedAnswer(optionIndex); setVerdict(null); }}
                    />
                    <span className="k8-option-key">{String.fromCharCode(65 + optionIndex)}</span>
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>
            <div className="k8-gate-actions">
              <button type="button" className="k8-btn k8-btn-primary" onClick={checkAnswer} disabled={selectedAnswer === null}>
                Check answer
              </button>
              {verdict === 'wrong' && (
                <button type="button" className="k8-btn k8-btn-ghost" onClick={() => { setSelectedAnswer(null); setVerdict(null); }}>
                  Try again
                </button>
              )}
              {verdict === 'correct' && (
                <button type="button" className="k8-btn k8-btn-ghost" onClick={() => { setSelectedAnswer(null); setVerdict(null); }}>
                  Re-test
                </button>
              )}
            </div>
            {verdict && (
              <div className={`k8-feedback${verdict === 'correct' ? ' is-correct' : ' is-wrong'}`} role="status" aria-live="polite">
                {verdict === 'correct' ? <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <div>
                  <strong>{verdict === 'correct' ? 'Correct — contract matched' : 'Not yet — compare the evidence'}</strong>
                  <p>{active.check.explanation}</p>
                </div>
              </div>
            )}
          </section>

          <nav className="k8-dossier-prevnext" aria-label="Dossier navigation">
            {previous ? (
              <Link href={`${BASE}/concepts/${previous.id}`} className="k8-prevnext-card">
                <span><ChevronLeft className="h-3.5 w-3.5" /> Previous dossier</span>
                <strong>{String(previous.number).padStart(2, '0')} · {previous.title}</strong>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`${BASE}/concepts/${next.id}`} className="k8-prevnext-card is-next">
                <span>Next dossier <ChevronRight className="h-3.5 w-3.5" /></span>
                <strong>{String(next.number).padStart(2, '0')} · {next.title}</strong>
              </Link>
            ) : (
              <Link href={`${BASE}/problems`} className="k8-prevnext-card is-next">
                <span>Finish sector <ChevronRight className="h-3.5 w-3.5" /></span>
                <strong>Enter the incident desk</strong>
              </Link>
            )}
          </nav>
        </article>

        <aside className="k8-dossier-aside">
          <section className="k8-aside-box">
            <span className="k8-micro">Dossier telemetry</span>
            <dl className="k8-telemetry">
              <div><dt>Sector</dt><dd>{phase.number} · {phase.name}</dd></div>
              <div><dt>Difficulty</dt><dd>{active.difficulty}</dd></div>
              <div><dt>Read time</dt><dd>{active.minutes} min</dd></div>
              <div><dt>Model</dt><dd>Live interactive</dd></div>
              <div><dt>Status</dt><dd>{reviewed ? 'Reviewed locally' : 'Unmarked'}</dd></div>
            </dl>
            <div className="k8-tag-cloud">
              {active.tags.map((tag) => <code key={tag}>{tag}</code>)}
            </div>
          </section>

          <section className="k8-aside-box">
            <span className="k8-micro">Related dossiers</span>
            <div className="k8-related-list">
              {related.map((item) => (
                <Link key={item.id} href={`${BASE}/concepts/${item.id}`}>
                  <span className="k8-mono">{String(item.number).padStart(2, '0')}</span>
                  {item.title}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <section className="k8-aside-box k8-aside-links">
            <span className="k8-micro">Keep going</span>
            <Link href={`${BASE}/learn#sector-${phase.id}`}><BookOpen className="h-3.5 w-3.5" /> Sector path</Link>
            <Link href={`${BASE}/lab`}><FlaskConical className="h-3.5 w-3.5" /> Scheduler lab</Link>
            <Link href={`${BASE}/problems`}><Target className="h-3.5 w-3.5" /> Incident desk</Link>
            <Link href={`${BASE}/cheatsheet`}><Terminal className="h-3.5 w-3.5" /> kubectl runbook</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
