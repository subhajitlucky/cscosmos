import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  Gauge,
  NotebookPen,
  Play,
  Server,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { HeroDescent } from '../components/HeroDescent';
import {
  CONCEPTS,
  MLAI_CHAPTERS,
  conceptsByChapter,
  getConcept,
} from '../data/concepts';
import { MLAI_PROBLEMS } from '../data/problems';
import { MLAI_LABS, MLAI_BASE } from '../lib/routes';

const CHAPTER_ACCENTS = ['accent', 'teal', 'violet', 'accent', 'teal'] as const;
const LAB_ICONS = [BrainCircuit, Gauge, FileSearch, Server] as const;

export default function HomePage() {
  const featuredIncidents = MLAI_PROBLEMS.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="ml-hero">
        <div className="ml-container ml-hero-grid">
          <div>
            <div className="ml-run-strip">
              <span className="ml-dot" aria-hidden="true" />
              <span>
                run_id <strong>mlai-2026</strong>
              </span>
              <span>30 dossiers</span>
              <span>4 real labs</span>
              <span>local-first</span>
            </div>
            <div className="ml-kicker" style={{ marginTop: '1.15rem' }}>
              ML / AI Engineering · from first gradient to production
            </div>
            <h1 className="ml-hero-title" style={{ marginTop: '0.85rem' }}>
              From first <span className="ml-outline-word">gradient</span>
              <br />
              to production <em>AI.</em>
            </h1>
            <p className="ml-lead" style={{ marginTop: '1.2rem', maxWidth: '34rem' }}>
              A hands-on engineering desk for building ML systems that survive the real
              world: framing and data, models and metrics, deep learning, LLMs and RAG,
              and the MLOps discipline that keeps them useful after launch.
            </p>
            <div className="ml-hero-actions" style={{ marginTop: '1.5rem' }}>
              <Link href={`${MLAI_BASE}/learn`} className="ml-btn ml-btn-primary">
                Start the learning path{' '}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={`${MLAI_BASE}/labs/training`} className="ml-btn ml-btn-outline">
                <Play className="h-4 w-4" aria-hidden="true" /> Open the training lab
              </Link>
              <Link href={`${MLAI_BASE}/concepts`} className="ml-btn ml-btn-ghost">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> 30 dossiers
              </Link>
            </div>
            <div className="ml-hero-stats">
              <div className="ml-stat">
                <strong>{CONCEPTS.length}</strong>
                <span>Engineering dossiers</span>
              </div>
              <div className="ml-stat">
                <strong>{MLAI_CHAPTERS.length}</strong>
                <span>Chapters</span>
              </div>
              <div className="ml-stat">
                <strong>{MLAI_LABS.length}</strong>
                <span>Interactive labs</span>
              </div>
              <div className="ml-stat">
                <strong>{MLAI_PROBLEMS.length}</strong>
                <span>Incident files</span>
              </div>
            </div>
          </div>

          <div>
            <HeroDescent />
            <p
              className="ml-body"
              style={{
                fontSize: '0.76rem',
                marginTop: '0.7rem',
                maxWidth: '32rem',
              }}
            >
              The hero is a real linear regression training loop: 18 points, MSE loss,
              full-batch gradient descent. Change the learning rate to feel the
              stability/divergence boundary before you meet it on a larger model.
            </p>
          </div>
        </div>
      </section>

      {/* Five chapters */}
      <section className="ml-section">
        <div className="ml-container">
          <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ marginBottom: '1.4rem' }}>
            <div>
              <div className="ml-kicker">The route · five chapters</div>
              <h2 className="ml-h2" style={{ marginTop: '0.45rem' }}>
                One connected engineering curriculum.
              </h2>
            </div>
            <Link href={`${MLAI_BASE}/learn`} className="ml-link" style={{ fontSize: '0.82rem' }}>
              Guided path with checkpoints →
            </Link>
          </div>

          <div className="ml-grid-3">
            {MLAI_CHAPTERS.map((chapter, index) => {
              const items = conceptsByChapter(chapter.id);
              const first = items[0];
              const accent = CHAPTER_ACCENTS[index % CHAPTER_ACCENTS.length];
              return (
                <Link
                  key={chapter.id}
                  href={`${MLAI_BASE}/concepts/${first.id}`}
                  className={`ml-card ml-card-tick ${accent === 'teal' ? 'is-teal' : accent === 'violet' ? 'is-violet' : ''} ml-card-hover`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    padding: '1.15rem',
                  }}
                >
                  <div className="ml-row ml-between">
                    <span className="ml-chapter-num">
                      {String(chapter.number).padStart(2, '0')}
                    </span>
                    <span className="ml-chip">
                      {items.length} dossiers ·{' '}
                      {items.reduce((sum, item) => sum + item.minutes, 0)} min
                    </span>
                  </div>
                  <h3 className="ml-h3">{chapter.title}</h3>
                  <p className="ml-body" style={{ fontSize: '0.84rem' }}>
                    {chapter.summary}
                  </p>
                  <span
                    className="ml-mono-label"
                    style={{
                      marginTop: 'auto',
                      paddingTop: '0.5rem',
                      color: 'var(--ml-accent-text)',
                    }}
                  >
                    Open {first.title} →
                  </span>
                </Link>
              );
            })}

            <div
              className="ml-card"
              style={{
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                background:
                  'color-mix(in srgb, var(--ml-accent-fill) 7%, var(--ml-surface))',
              }}
            >
              <div className="ml-kicker">How to use this desk</div>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  fontSize: '0.84rem',
                  lineHeight: 1.55,
                  color: 'var(--ml-ink-2)',
                }}
              >
                <li>Frame the problem and metrics before touching a model.</li>
                <li>Read the dossier, then play with its interactive instrument.</li>
                <li>Run the lab with bad settings on purpose — divergence teaches faster.</li>
                <li>Diagnose incident files and defend the fix.</li>
                <li>Finish with the system design board and recipes you will reuse.</li>
              </ol>
              <Link
                href={`${MLAI_BASE}/concepts/ml-problem-framing`}
                className="ml-btn ml-btn-primary ml-btn-sm"
                style={{ alignSelf: 'flex-start', marginTop: 'auto' }}
              >
                Start at Chapter 01 <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Labs */}
      <section
        className="ml-section ml-graph-surface"
        style={{ borderTop: '1px solid var(--ml-line)', borderBottom: '1px solid var(--ml-line)' }}
      >
        <div className="ml-container">
          <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ marginBottom: '1.4rem' }}>
            <div>
              <div className="ml-kicker ml-kicker-teal">Instrument bench · run locally</div>
              <h2 className="ml-h2" style={{ marginTop: '0.45rem' }}>
                Real math, not toy loops.
              </h2>
            </div>
            <Link href={`${MLAI_BASE}/labs`} className="ml-link" style={{ fontSize: '0.82rem' }}>
              All four labs →
            </Link>
          </div>

          <div className="ml-grid-2">
            {MLAI_LABS.map((lab, index) => {
              const Icon = LAB_ICONS[index] ?? FlaskConical;
              return (
                <Link
                  key={lab.id}
                  href={`${MLAI_BASE}/labs/${lab.id}`}
                  className="ml-card ml-card-hover"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    padding: '1.2rem',
                  }}
                >
                  <div className="ml-row ml-between">
                    <span className="ml-row ml-gap-sm">
                      <span className="ml-section-icon">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="ml-mono-label">{lab.number}</span>
                    </span>
                    <span className="ml-chip ml-chip-accent">Interactive</span>
                  </div>
                  <h3 className="ml-h3">{lab.navTitle}</h3>
                  <p className="ml-body" style={{ fontSize: '0.85rem' }}>
                    {lab.summary}
                  </p>
                  <p className="ml-mono-label" style={{ textTransform: 'none', letterSpacing: '0.02em' }}>
                    Controls: {lab.controls}
                  </p>
                  <span
                    className="ml-link"
                    style={{ marginTop: 'auto', paddingTop: '0.4rem', fontSize: '0.8rem' }}
                  >
                    Open {lab.navTitle} →
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Incidents preview */}
      <section className="ml-section">
        <div className="ml-container">
          <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ marginBottom: '1.4rem' }}>
            <div>
              <div className="ml-kicker">Incident desk · 12 real failure modes</div>
              <h2 className="ml-h2" style={{ marginTop: '0.45rem' }}>
                Read the evidence. Name the failure.
              </h2>
            </div>
            <Link href={`${MLAI_BASE}/problems`} className="ml-link" style={{ fontSize: '0.82rem' }}>
              Open all 12 incident files →
            </Link>
          </div>

          <div className="ml-grid-3">
            {featuredIncidents.map((problem) => (
              <Link
                key={problem.id}
                href={`${MLAI_BASE}/problems/${problem.id}`}
                className="ml-card ml-card-hover"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                  padding: '1.05rem',
                }}
              >
                <div className="ml-row ml-between ml-gap-sm">
                  <span className="ml-chip ml-chip-warn">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    {problem.category}
                  </span>
                  <span className="ml-mono-label">{problem.minutes} min</span>
                </div>
                <h3 style={{ fontSize: '1rem', letterSpacing: '-0.025em' }}>
                  {problem.title}
                </h3>
                <p className="ml-body" style={{ fontSize: '0.82rem' }}>
                  {problem.situation}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Practice & recipes */}
      <section className="ml-section-tight" style={{ paddingBottom: 'clamp(2.6rem, 5vw, 4.6rem)' }}>
        <div className="ml-container">
          <div className="ml-grid-2">
            <Link
              href={`${MLAI_BASE}/flashcards`}
              className="ml-card ml-card-hover"
              style={{ padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}
            >
              <span className="ml-section-icon">
                <NotebookPen className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="ml-kicker">Recall deck · 18 cards</span>
                <strong style={{ display: 'block', marginTop: '0.35rem', fontSize: '1.1rem' }}>
                  Flashcard drill for interviews and reviews
                </strong>
                <span className="ml-body" style={{ display: 'block', marginTop: '0.4rem', fontSize: '0.83rem' }}>
                  Flip with click, Enter, or Space. Mark known cards and keep local progress.
                </span>
              </span>
            </Link>
            <Link
              href={`${MLAI_BASE}/cheatsheet`}
              className="ml-card ml-card-hover"
              style={{ padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}
            >
              <span className="ml-section-icon">
                <Terminal className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="ml-kicker ml-kicker-teal">Recipe book · 18 commands</span>
                <strong style={{ display: 'block', marginTop: '0.35rem', fontSize: '1.1rem' }}>
                  Copy-ready snippets for training, evals, RAG, and serving
                </strong>
                <span className="ml-body" style={{ display: 'block', marginTop: '0.4rem', fontSize: '0.83rem' }}>
                  Leakage-free splits, threshold tuning, calibration, LoRA, vLLM, PSI drift,
                  canary rollouts, and more.
                </span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section
        style={{
          borderTop: '1px solid var(--ml-line)',
          background: 'var(--ml-bg-2)',
          paddingBlock: 'clamp(2.4rem, 5vw, 4rem)',
        }}
      >
        <div className="ml-container" style={{ maxWidth: '860px', textAlign: 'center' }}>
          <div className="ml-kicker">Ready at epoch zero</div>
          <h2 className="ml-h2" style={{ marginTop: '0.6rem' }}>
            Learn the craft, then ship something that survives production.
          </h2>
          <p className="ml-lead" style={{ marginTop: '0.85rem' }}>
            Everything on this desk runs in your browser with no account. Progress stays on
            this device. Start with the problem frame, or jump straight into the lab and
            break a learning rate.
          </p>
          <div
            className="ml-row ml-wrap ml-gap-sm"
            style={{ justifyContent: 'center', marginTop: '1.5rem' }}
          >
            <Link href={`${MLAI_BASE}/learn`} className="ml-btn ml-btn-primary">
              Start learning path <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href={`${MLAI_BASE}/concepts/ml-problem-framing`} className="ml-btn ml-btn-outline">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Frame your first model
            </Link>
            {getConcept('ml-system-design') && (
              <Link href={`${MLAI_BASE}/concepts/ml-system-design`} className="ml-btn ml-btn-ghost">
                System design capstone
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
