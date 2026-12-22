'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getMlaiProblem,
  getProblemNeighbors,
} from '../data/problems';
import { getChapter, getConcept, type MlConcept } from '../data/concepts';
import { MLAI_BASE } from '../lib/routes';
import { useProblemProgress } from '../lib/progress';

export default function ProblemDetailPage({ problemId }: { problemId: string }) {
  const problem = getMlaiProblem(problemId);
  const { progress, answerProblem } = useProblemProgress();
  const [choice, setChoice] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setChoice(null);
    setSubmitted(false);
  }, [problemId]);

  const saved = progress.answers[problemId];

  useEffect(() => {
    if (choice === null && saved !== undefined) {
      setChoice(saved);
      setSubmitted(true);
    }
  }, [choice, saved]);

  if (!problem) return null;

  const chapter = getChapter(problem.chapter);
  const { prev, next } = getProblemNeighbors(problem.id);
  const activeChoice = choice;
  const isSubmitted = submitted || (saved !== undefined && choice === saved);
  const isCorrect = activeChoice === problem.answer;
  const solved = progress.solved.includes(problem.id);
  const related = problem.related
    .map((id) => getConcept(id))
    .filter((item): item is MlConcept => Boolean(item));

  const submit = () => {
    if (activeChoice === null) return;
    answerProblem(problem.id, activeChoice, activeChoice === problem.answer);
    setSubmitted(true);
  };

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.6rem, 3.5vw, 2.8rem)', maxWidth: '960px' }}>
      <div className="ml-row ml-wrap ml-gap-sm" style={{ marginBottom: '1.1rem', fontSize: '0.78rem' }}>
        <Link href={`${MLAI_BASE}/problems`} className="ml-row ml-gap-xs ml-muted">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Incident desk
        </Link>
        <span className="ml-muted" aria-hidden="true">
          /
        </span>
        <span className="ml-mono-label" style={{ color: 'var(--ml-accent-text)' }}>
          {chapter.label} · {problem.category}
        </span>
      </div>

      <header>
        <div className="ml-row ml-wrap ml-gap-xs">
          <span className="ml-chip ml-chip-warn">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" /> {problem.category}
          </span>
          <span className="ml-chip">{problem.difficulty}</span>
          <span className="ml-chip">{problem.minutes} min</span>
          {solved && (
            <span className="ml-chip ml-chip-ok">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Solved
            </span>
          )}
        </div>
        <h1 className="ml-h1" style={{ marginTop: '0.7rem', fontSize: 'clamp(2rem, 4.3vw, 3.1rem)' }}>
          {problem.title}
        </h1>
        <p className="ml-lead" style={{ marginTop: '0.85rem' }}>
          {problem.situation}
        </p>
      </header>

      <div className="ml-stack ml-gap-md" style={{ marginTop: '1.4rem' }}>
        <section className="ml-prose-section">
          <h2 className="ml-section-title" style={{ fontSize: '1rem' }}>
            <span className="ml-section-icon">
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
            </span>
            Evidence
          </h2>
          <div className="ml-evidence" style={{ marginTop: '0.75rem' }}>
            {problem.evidence.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </section>

        <section className="ml-prose-section" aria-labelledby="mlai-incident-question">
          <h2 id="mlai-incident-question" className="ml-section-title" style={{ fontSize: '1rem' }}>
            <span className="ml-section-icon">
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
            Diagnosis
          </h2>
          <fieldset
            disabled={solved && isCorrect}
            style={{ border: 0, padding: 0, margin: '0.8rem 0 0' }}
          >
            <legend style={{ fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.45 }}>
              {problem.question}
            </legend>
            <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.7rem' }}>
              {problem.options.map((option, index) => {
                const selected = activeChoice === index;
                const showCorrect = isSubmitted && index === problem.answer;
                const showWrong = isSubmitted && selected && index !== problem.answer;
                return (
                  <label
                    key={option}
                    className={cn(
                      'ml-choice',
                      showCorrect
                        ? 'is-correct'
                        : showWrong
                          ? 'is-wrong'
                          : selected
                            ? 'is-selected'
                            : '',
                      isSubmitted && 'is-disabled',
                    )}
                  >
                    <input
                      type="radio"
                      name={`mlai-incident-${problem.id}`}
                      value={index}
                      checked={selected}
                      onChange={() => {
                        setChoice(index);
                        setSubmitted(false);
                      }}
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.8rem' }}>
            <button
              type="button"
              className="ml-btn ml-btn-primary"
              onClick={submit}
              disabled={activeChoice === null || (solved && isCorrect)}
            >
              {isSubmitted ? 'Submit again' : 'Submit diagnosis'}
            </button>
            {isSubmitted && (
              <span className={cn('ml-chip', isCorrect ? 'ml-chip-ok' : 'ml-chip-danger')}>
                {isCorrect ? 'Correct diagnosis' : 'Not quite — revise and retry'}
              </span>
            )}
          </div>

          {isSubmitted && (
            <div
              className={cn('ml-feedback', isCorrect ? 'is-ok' : 'is-bad')}
              style={{ marginTop: '0.85rem' }}
              role={isCorrect ? 'status' : 'alert'}
            >
              <strong>{isCorrect ? 'Correct. ' : 'Not yet. '}</strong>
              {problem.explanation}
            </div>
          )}
        </section>

        <section className="ml-prose-section">
          <h2 className="ml-section-title" style={{ fontSize: '1rem' }}>
            <span className="ml-section-icon">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            Fix playbook
          </h2>
          <ol
            className="ml-body"
            style={{
              margin: '0.75rem 0 0',
              paddingLeft: '1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              fontSize: '0.88rem',
            }}
          >
            {problem.fixes.map((fix) => (
              <li key={fix}>{fix}</li>
            ))}
          </ol>
          {problem.labHref && (
            <Link
              href={`${MLAI_BASE}${problem.labHref}`}
              className="ml-btn ml-btn-outline ml-btn-sm"
              style={{ marginTop: '0.85rem' }}
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Practice in {problem.labLabel ?? 'the lab'}
            </Link>
          )}
        </section>

        <section className="ml-prose-section">
          <h2 className="ml-section-title" style={{ fontSize: '1rem' }}>
            Related dossiers
          </h2>
          <div className="ml-grid-3" style={{ marginTop: '0.7rem', gap: '0.55rem' }}>
            {related.map((concept) => (
              <Link
                key={concept.id}
                href={`${MLAI_BASE}/concepts/${concept.id}`}
                className="ml-card-flat ml-row ml-between ml-gap-sm"
                style={{ padding: '0.65rem', fontSize: '0.82rem', fontWeight: 600 }}
              >
                {concept.title}
                <ArrowRight className="h-3.5 w-3.5 ml-muted" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <nav aria-label="Incident navigation" className="ml-nav-prevnext">
        <div>
          {prev && (
            <Link href={`${MLAI_BASE}/problems/${prev.id}`} className="ml-stack" style={{ gap: '0.2rem' }}>
              <span className="ml-mono-label">← Previous incident</span>
              <strong style={{ fontSize: '0.86rem' }}>{prev.title}</strong>
            </Link>
          )}
        </div>
        <Link href={`${MLAI_BASE}/problems`} className="ml-btn ml-btn-outline ml-btn-sm">
          All incidents
        </Link>
        <div style={{ textAlign: 'right' }}>
          {next && (
            <Link href={`${MLAI_BASE}/problems/${next.id}`} className="ml-stack" style={{ gap: '0.2rem', alignItems: 'flex-end' }}>
              <span className="ml-mono-label">Next incident →</span>
              <strong style={{ fontSize: '0.86rem' }}>{next.title}</strong>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
