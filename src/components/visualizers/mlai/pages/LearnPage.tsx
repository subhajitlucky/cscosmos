'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Compass,
  Play,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CONCEPTS,
  MLAI_CHAPTERS,
  conceptsByChapter,
  type MlChapter,
} from '../data/concepts';
import { MLAI_BASE } from '../lib/routes';
import { useMlaiProgress } from '../lib/progress';

export default function LearnPage() {
  const { progress, toggleReviewed, clearChapter } = useMlaiProgress();
  const reviewedCount = CONCEPTS.filter((concept) =>
    progress.reviewed.includes(concept.id),
  ).length;
  const clearedCount = MLAI_CHAPTERS.filter((chapter) =>
    progress.clearedChapters.includes(chapter.id),
  ).length;
  const percent = Math.round((reviewedCount / CONCEPTS.length) * 100);
  const nextConcept =
    CONCEPTS.find((concept) => !progress.reviewed.includes(concept.id)) ?? CONCEPTS[0];
  const totalMinutes = CONCEPTS.reduce((sum, concept) => sum + concept.minutes, 0);

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.8rem, 4vw, 3rem)' }}>
      <div
        style={{
          display: 'grid',
          gap: '1.5rem',
          alignItems: 'center',
          marginBottom: '2rem',
        }}
        className="ml-learn-intro"
      >
        <div>
          <div className="ml-kicker">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Guided path · 5 chapters
          </div>
          <h1 className="ml-h1" style={{ marginTop: '0.7rem', fontSize: 'clamp(2.1rem, 4.6vw, 3.5rem)' }}>
            Train your instinct, chapter by chapter.
          </h1>
          <p className="ml-lead" style={{ marginTop: '1rem', maxWidth: '40rem' }}>
            Thirty dossiers in the order a working ML engineer needs them: frame the
            decision and data, build and evaluate models, train deep networks, engineer
            LLM/RAG/agent systems, then run them in production. Mark dossiers reviewed and
            clear each chapter checkpoint — progress is stored locally.
          </p>
          <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '1rem' }}>
            <span className="ml-chip">30 dossiers</span>
            <span className="ml-chip">5 checkpoints</span>
            <span className="ml-chip">{totalMinutes} min reading</span>
            <span className="ml-chip ml-chip-teal">local progress</span>
          </div>
        </div>

        <div className="ml-progress-panel">
          <div className="ml-mono-label">Your run log</div>
          <div className="ml-row ml-between" style={{ alignItems: 'flex-end', marginTop: '0.35rem' }}>
            <div className="ml-progress-number">{percent}%</div>
            <div style={{ textAlign: 'right', fontSize: '0.76rem', color: 'var(--ml-muted)' }}>
              <div>
                <strong style={{ color: 'var(--ml-ink)' }}>{reviewedCount}</strong> /{' '}
                {CONCEPTS.length} reviewed
              </div>
              <div>
                <strong style={{ color: 'var(--ml-ink)' }}>{clearedCount}</strong> /{' '}
                {MLAI_CHAPTERS.length} checkpoints
              </div>
            </div>
          </div>
          <div
            className="ml-progress"
            role="progressbar"
            aria-label="Curriculum progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            style={{ marginTop: '0.75rem' }}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.9rem' }}>
            <Link
              href={`${MLAI_BASE}/concepts/${nextConcept.id}`}
              className="ml-btn ml-btn-primary"
              style={{ flex: 1, minWidth: '200px' }}
            >
              <span style={{ minWidth: 0, whiteSpace: 'normal', lineHeight: 1.25 }}>
                {reviewedCount === CONCEPTS.length ? 'Review' : 'Continue'}: {nextConcept.title}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href={`${MLAI_BASE}/labs/training`} className="ml-btn ml-btn-outline">
              <Play className="h-4 w-4" aria-hidden="true" /> Lab
            </Link>
          </div>
        </div>
      </div>

      <div className="ml-stack ml-gap-lg">
        {MLAI_CHAPTERS.map((chapter) => {
          const items = conceptsByChapter(chapter.id);
          const reviewed = items.filter((item) => progress.reviewed.includes(item.id)).length;
          const cleared = progress.clearedChapters.includes(chapter.id);
          return (
            <section
              key={chapter.id}
              id={chapter.id}
              aria-labelledby={`mlai-chapter-${chapter.id}`}
              className="ml-chapter-block"
            >
              <div className="ml-chapter-head">
                <div className="ml-row ml-gap-md" style={{ alignItems: 'flex-start', minWidth: 0 }}>
                  <span className="ml-chapter-num" aria-hidden="true">
                    {String(chapter.number).padStart(2, '0')}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="ml-kicker">
                      {chapter.label} · 6 dossiers ·{' '}
                      {items.reduce((sum, item) => sum + item.minutes, 0)} min
                    </div>
                    <h2 id={`mlai-chapter-${chapter.id}`} className="ml-h2" style={{ marginTop: '0.35rem', fontSize: 'clamp(1.35rem, 2.4vw, 1.85rem)' }}>
                      {chapter.title}
                    </h2>
                    <p className="ml-body" style={{ marginTop: '0.45rem', maxWidth: '44rem' }}>
                      {chapter.summary}
                    </p>
                  </div>
                </div>
                <span className={cn('ml-chip', cleared ? 'ml-chip-ok' : 'ml-chip-accent')}>
                  {cleared ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Checkpoint cleared
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3 w-3" aria-hidden="true" /> {reviewed}/{items.length} reviewed
                    </>
                  )}
                </span>
              </div>

              <div className="ml-chapter-body">
                <div className="ml-chapter-primer">
                  <p className="ml-kicker">Chapter primer</p>
                  {chapter.primer.map((paragraph) => (
                    <p key={paragraph} className="ml-body ml-chapter-primer-text">
                      {paragraph}
                    </p>
                  ))}
                  <ul className="ml-chapter-ideas">
                    {chapter.keyIdeas.map((idea) => (
                      <li key={idea}>{idea}</li>
                    ))}
                  </ul>
                </div>

                <div className="ml-feedback" style={{ marginBottom: '0.85rem', background: 'var(--ml-accent-soft)', borderColor: 'var(--ml-accent-line)' }}>
                  <strong>Goal:</strong> {chapter.objective}
                </div>

                <div className="ml-stack ml-gap-sm">
                  {items.map((concept, index) => {
                    const isReviewed = progress.reviewed.includes(concept.id);
                    return (
                      <div
                        key={concept.id}
                        className={cn('ml-concept-row', isReviewed && 'is-reviewed')}
                      >
                        <Link
                          href={`${MLAI_BASE}/concepts/${concept.id}`}
                          className="ml-row ml-gap-sm"
                          style={{ alignItems: 'flex-start', minWidth: 0, flex: 1 }}
                        >
                          <span
                            className="ml-step-num"
                            aria-hidden="true"
                            style={{
                              background: isReviewed ? 'var(--ml-ok)' : 'var(--ml-ink)',
                            }}
                          >
                            {index + 1}
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.98rem' }}>
                              {concept.title}
                            </strong>
                            <span className="ml-body" style={{ display: 'block', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                              {concept.summary}
                            </span>
                            <span className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.4rem' }}>
                              <span className="ml-chip">{concept.difficulty}</span>
                              <span className="ml-chip">{concept.minutes} min</span>
                            </span>
                          </span>
                        </Link>
                        <div className="ml-row ml-gap-xs" style={{ flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => toggleReviewed(concept.id)}
                            aria-pressed={isReviewed}
                            aria-label={`${isReviewed ? 'Unmark' : 'Mark'} reviewed: ${concept.title}`}
                            className={cn('ml-btn ml-btn-sm', isReviewed ? 'ml-btn-outline' : 'ml-btn-outline')}
                            style={
                              isReviewed
                                ? {
                                    borderColor: 'var(--ml-ok-line)',
                                    color: 'var(--ml-ok)',
                                    background: 'var(--ml-ok-soft)',
                                  }
                                : undefined
                            }
                          >
                            {isReviewed ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {isReviewed ? 'Reviewed' : 'Mark reviewed'}
                          </button>
                          <Link
                            href={`${MLAI_BASE}/concepts/${concept.id}`}
                            aria-label={`Open dossier: ${concept.title}`}
                            className="ml-btn ml-btn-sm ml-btn-ghost"
                          >
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <ChapterGate
                  chapter={chapter}
                  cleared={cleared}
                  onClear={() => clearChapter(chapter.id)}
                />
              </div>
            </section>
          );
        })}
      </div>

      <section
        className="ml-card"
        style={{
          marginTop: '1.6rem',
          padding: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <div className="ml-kicker ml-kicker-teal">Put it under load</div>
          <h2 className="ml-h3" style={{ marginTop: '0.35rem' }}>
            Break a model in the lab, then diagnose 12 incidents.
          </h2>
          <p className="ml-body" style={{ marginTop: '0.35rem', fontSize: '0.84rem' }}>
            Labs are real local math: train a network, move a threshold, query RAG chunks,
            and plan GPU serving.
          </p>
        </div>
        <div className="ml-row ml-wrap ml-gap-sm">
          <Link href={`${MLAI_BASE}/labs`} className="ml-btn ml-btn-primary">
            <Play className="h-4 w-4" aria-hidden="true" /> Open labs
          </Link>
          <Link href={`${MLAI_BASE}/problems`} className="ml-btn ml-btn-outline">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Incident desk
          </Link>
        </div>
      </section>
    </div>
  );
}

function ChapterGate({
  chapter,
  cleared,
  onClear,
}: {
  chapter: MlChapter;
  cleared: boolean;
  onClear: () => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [wrong, setWrong] = useState(false);

  const verify = () => {
    if (selected === null) return;
    if (selected === chapter.gate.answer) {
      setWrong(false);
      onClear();
    } else {
      setWrong(true);
    }
  };

  return (
    <div className="ml-gate">
      <div className="ml-row ml-between ml-wrap ml-gap-sm">
        <div className="ml-kicker">
          <Target className="h-3.5 w-3.5" aria-hidden="true" /> Chapter checkpoint
        </div>
        {cleared && (
          <span className="ml-chip ml-chip-ok">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Cleared
          </span>
        )}
      </div>

      <fieldset disabled={cleared} style={{ border: 0, padding: 0, margin: '0.65rem 0 0' }}>
        <legend style={{ fontSize: '0.98rem', fontWeight: 600, lineHeight: 1.5 }}>
          {chapter.gate.question}
        </legend>
        <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.65rem' }}>
          {chapter.gate.options.map((option, index) => {
            const active = selected === index;
            const cls = cleared
              ? index === chapter.gate.answer
                ? 'ml-choice is-correct is-disabled'
                : 'ml-choice is-disabled'
              : active
                ? 'ml-choice is-selected'
                : 'ml-choice';
            return (
              <label key={option} className={cls}>
                <input
                  type="radio"
                  name={`mlai-gate-${chapter.id}`}
                  value={index}
                  checked={active}
                  onChange={() => {
                    setSelected(index);
                    setWrong(false);
                  }}
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {cleared ? (
        <p className="ml-feedback is-ok" style={{ marginTop: '0.75rem' }}>
          {chapter.gate.explanation}
        </p>
      ) : (
        <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="ml-btn ml-btn-sm ml-btn-primary"
            onClick={verify}
            disabled={selected === null}
          >
            Verify checkpoint
          </button>
          {wrong && (
            <p role="alert" className="ml-feedback is-bad" style={{ padding: '0.45rem 0.65rem' }}>
              Not quite — revisit the chapter and try again.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
