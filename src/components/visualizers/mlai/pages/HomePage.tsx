import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  NotebookPen,
  Play,
  Terminal,
} from 'lucide-react';
import { HeroDescent } from '../components/HeroDescent';
import { LabPreview } from '../components/LabPreview';
import {
  CONCEPTS,
  MLAI_CHAPTERS,
  conceptsByChapter,
  getConcept,
} from '../data/concepts';
import { MLAI_PROBLEMS } from '../data/problems';
import { MLAI_LABS, MLAI_BASE } from '../lib/routes';

const GUIDE_STEPS = [
  'Frame the decision and metric before touching a model.',
  'Read the dossier, then play with its interactive instrument.',
  'Break a lab setting on purpose — divergence teaches faster.',
  'Diagnose an incident file and defend the fix.',
];

export default function HomePage() {
  const featuredIncidents = MLAI_PROBLEMS.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="ml-hero">
        <div className="ml-container ml-hero-grid">
          <div className="ml-hero-copy">
            <p className="ml-hero-eyebrow">
              <span className="ml-hero-eyebrow-item">
                <span className="ml-status-dot" aria-hidden="true" />
                <span>
                  <span className="ml-hide-mobile">Interactive </span>ML/AI engineering desk
                </span>
              </span>
              <span className="ml-hero-eyebrow-item">
                <span className="ml-eyebrow-sep" aria-hidden="true">·</span>
                {CONCEPTS.length} dossiers
              </span>
              <span className="ml-hero-eyebrow-item">
                <span className="ml-eyebrow-sep" aria-hidden="true">·</span>
                {MLAI_LABS.length} local labs
              </span>
            </p>
            <h1 className="ml-hero-title">
              From first gradient
              <br />
              to production AI.
            </h1>
            <p className="ml-hero-lead">
              A hands-on engineering desk for building ML systems that survive the real
              world: framing and data, models and metrics, deep learning, LLMs and RAG,
              and the MLOps discipline that keeps them useful after launch.
            </p>
            <div className="ml-hero-actions">
              <Link href={`${MLAI_BASE}/learn`} className="ml-btn ml-btn-primary">
                Start the learning path
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={`${MLAI_BASE}/labs/training`} className="ml-btn ml-btn-outline">
                <Play className="h-4 w-4" aria-hidden="true" />
                Open the training lab
              </Link>
              <Link href={`${MLAI_BASE}/concepts`} className="ml-btn ml-btn-ghost">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Browse dossiers
              </Link>
            </div>
            <dl className="ml-hero-ledger">
              <div>
                <dt>Engineering dossiers</dt>
                <dd>{CONCEPTS.length}</dd>
              </div>
              <div>
                <dt>Chapters</dt>
                <dd>{MLAI_CHAPTERS.length}</dd>
              </div>
              <div>
                <dt>Interactive labs</dt>
                <dd>{MLAI_LABS.length}</dd>
              </div>
              <div>
                <dt>Incident files</dt>
                <dd>{MLAI_PROBLEMS.length}</dd>
              </div>
            </dl>
          </div>

          <div className="ml-hero-stage">
            <HeroDescent />
            <p className="ml-hero-caption">
              This hero is a real linear regression training loop: 18 points, MSE loss,
              full-batch gradient descent. Change the learning rate to feel the
              stability/divergence boundary before you meet it on a larger model.
            </p>
          </div>
        </div>
      </section>

      {/* Five chapters */}
      <section className="ml-section" aria-labelledby="route-title">
        <div className="ml-container">
          <div className="ml-section-head">
            <div>
              <p className="ml-kicker">The route · five chapters</p>
              <h2 id="route-title" className="ml-h2">
                One connected engineering curriculum.
              </h2>
            </div>
            <Link href={`${MLAI_BASE}/learn`} className="ml-text-link">
              Guided path with checkpoints
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="ml-curriculum-layout">
            <ol className="ml-chapter-list">
              {MLAI_CHAPTERS.map((chapter) => {
                const items = conceptsByChapter(chapter.id);
                const first = items[0];
                const minutes = items.reduce((sum, item) => sum + item.minutes, 0);
                return (
                  <li key={chapter.id}>
                    <Link
                      href={`${MLAI_BASE}/concepts/${first.id}`}
                      className="ml-chapter-row"
                    >
                      <span className="ml-chapter-index" aria-hidden="true">
                        {String(chapter.number).padStart(2, '0')}
                      </span>
                      <span className="ml-chapter-main">
                        <span className="ml-chapter-kicker">
                          {chapter.label} · {items.length} dossiers · {minutes} min
                        </span>
                        <span className="ml-chapter-title">{chapter.title}</span>
                        <span className="ml-chapter-summary">{chapter.summary}</span>
                      </span>
                      <ArrowRight className="ml-chapter-arrow h-5 w-5" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ol>

            <aside className="ml-desk-guide" aria-labelledby="desk-guide-title">
              <p className="ml-kicker">How to use this desk</p>
              <h3 id="desk-guide-title" className="ml-desk-guide-title">
                Read, break, diagnose, defend.
              </h3>
              <ol className="ml-guide-steps">
                {GUIDE_STEPS.map((step, index) => (
                  <li key={step}>
                    <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
              <Link
                href={`${MLAI_BASE}/concepts/ml-problem-framing`}
                className="ml-btn ml-btn-outline ml-btn-sm"
              >
                Start at Chapter 01
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </aside>
          </div>
        </div>
      </section>

      {/* Labs */}
      <section className="ml-section ml-band-bench" aria-labelledby="bench-title">
        <div className="ml-container">
          <div className="ml-section-head">
            <div>
              <p className="ml-kicker ml-kicker-teal">Instrument bench · runs locally</p>
              <h2 id="bench-title" className="ml-h2">
                Real math, not toy loops.
              </h2>
            </div>
            <div className="ml-section-side">
              <span className="ml-section-note">No account · no network calls</span>
              <Link href={`${MLAI_BASE}/labs`} className="ml-text-link">
                All four labs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="ml-lab-grid">
            {MLAI_LABS.map((lab) => (
              <Link
                key={lab.id}
                href={`${MLAI_BASE}/labs/${lab.id}`}
                className="ml-lab-card"
              >
                <div className="ml-lab-card-media">
                  <LabPreview id={lab.id} />
                </div>
                <div className="ml-lab-card-body">
                  <p className="ml-lab-card-meta">
                    {lab.number}
                    <span>Interactive</span>
                  </p>
                  <h3 className="ml-lab-card-title">{lab.navTitle}</h3>
                  <p className="ml-lab-card-summary">{lab.summary}</p>
                  <p className="ml-lab-card-controls">
                    <strong>Controls</strong>
                    {lab.controls}
                  </p>
                  <span className="ml-lab-card-cta">
                    Open lab
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Incidents */}
      <section className="ml-band-ink" aria-labelledby="incidents-title">
        <div className="ml-container">
          <div className="ml-section-head ml-band-head">
            <div>
              <p className="ml-kicker ml-kicker-teal">Incident desk · 12 case files</p>
              <h2 id="incidents-title" className="ml-h2">
                Read the evidence. Name the failure.
              </h2>
            </div>
            <Link
              href={`${MLAI_BASE}/problems`}
              className="ml-text-link ml-text-link-light"
            >
              Open all 12 incident files
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="ml-case-grid">
            {featuredIncidents.map((problem, index) => (
              <Link
                key={problem.id}
                href={`${MLAI_BASE}/problems/${problem.id}`}
                className="ml-case-card"
              >
                <p className="ml-case-meta">
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  {problem.category}
                </p>
                <h3 className="ml-case-title">{problem.title}</h3>
                <p className="ml-case-summary">{problem.situation}</p>
                <span className="ml-case-cta">
                  Open case file
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Practice */}
      <section className="ml-section" aria-label="Practice and recipes">
        <div className="ml-container">
          <div className="ml-practice-grid">
            <Link href={`${MLAI_BASE}/flashcards`} className="ml-practice-card">
              <span className="ml-practice-icon">
                <NotebookPen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="ml-practice-meta">Recall deck · 18 cards</span>
              <span className="ml-practice-title">
                Flashcard drill for interviews and reviews
              </span>
              <span className="ml-practice-desc">
                Flip with click, Enter, or Space. Mark known cards and keep local progress.
              </span>
              <span className="ml-practice-cta">
                Open the recall deck
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            <Link href={`${MLAI_BASE}/cheatsheet`} className="ml-practice-card is-teal">
              <span className="ml-practice-icon">
                <Terminal className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="ml-practice-meta">Recipe book · 18 commands</span>
              <span className="ml-practice-title">
                Copy-ready snippets for training, evals, RAG, and serving
              </span>
              <span className="ml-practice-desc">
                Leakage-free splits, threshold tuning, calibration, LoRA, vLLM, PSI drift,
                canary rollouts, and more.
              </span>
              <span className="ml-practice-cta">
                Open the recipe book
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="ml-cta-band" aria-labelledby="cta-title">
        <div className="ml-container ml-cta-layout">
          <div>
            <p className="ml-kicker ml-kicker-on-accent">Ready at epoch zero</p>
            <h2 id="cta-title" className="ml-h2 ml-cta-title">
              Learn the craft, then ship something that survives production.
            </h2>
          </div>
          <div className="ml-cta-side">
            <p>
              Everything on this desk runs in your browser with no account. Progress stays
              on this device. Start with the problem frame, or jump straight into the lab
              and break a learning rate.
            </p>
            <div className="ml-row ml-wrap ml-gap-sm">
              <Link href={`${MLAI_BASE}/learn`} className="ml-btn ml-btn-invert">
                Start learning path
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={`${MLAI_BASE}/concepts/ml-problem-framing`}
                className="ml-btn ml-btn-outline-invert"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Frame your first model
              </Link>
            </div>
            {getConcept('ml-system-design') && (
              <Link
                href={`${MLAI_BASE}/concepts/ml-system-design`}
                className="ml-cta-quiet-link"
              >
                Or finish with the system design capstone
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
