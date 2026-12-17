'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Gauge,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { DOMAIN_LABELS, type CatalogItem } from '@/lib/catalog';
import {
  PLACEMENT_LENGTH,
  buildPlacementResult,
  nextPlacementQuestion,
  readPlacementResult,
  writePlacementResult,
  type PlacementAnswer,
  type PlacementQuestion,
  type PlacementResult,
} from '@/lib/placement';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

function PathPreview({ result }: { result: PlacementResult }) {
  return (
    <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_45%,transparent)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[var(--csc-ink)]">{result.recommendedPath.prompt}</p>
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
          {result.recommendedPath.totalMinutes} min · {result.recommendedPath.steps.length} steps
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
        {result.recommendedPath.summary}
      </p>
      <div className="mt-4 space-y-2">
        {result.recommendedPath.steps.map((step, index) => (
          <Link
            key={`${result.completedAt}-${index}-${step.href}`}
            href={step.href}
            className="group flex items-center gap-3 rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_36%,transparent)] px-3 py-3 transition-colors hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))]"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--csc-accent-2)] text-[11px] font-extrabold text-[var(--csc-accent-ink)]">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-accent-2)]">
                {step.kicker} · {step.meta}
              </span>
              <span className="mt-0.5 block truncate text-sm font-extrabold text-[var(--csc-ink)]">
                {step.title}
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--csc-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function ResultSummary({ result }: { result: PlacementResult }) {
  const focusLabel = result.focusDomain ? DOMAIN_LABELS[result.focusDomain] : 'General CS';
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_45%,transparent)] p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            Calibrated level
          </p>
          <p className="display mt-2 text-[2rem] font-bold leading-none tracking-[-0.04em] text-[var(--csc-ink)]">
            {result.level}
          </p>
          <div className="mt-5 flex items-end gap-2">
            <span className="display text-[3.2rem] font-bold leading-none tracking-[-0.05em] text-[var(--csc-accent-2)]">
              {result.score}
            </span>
            <span className="pb-1 text-sm font-bold text-[var(--csc-muted)]">% weighted score</span>
          </div>
          <p className="mt-2 text-xs text-[var(--csc-muted)]">
            {result.correct} of {result.asked} correct · adaptive difficulty
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_45%,transparent)] p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            Domain signal
          </p>
          <div className="mt-4 space-y-3">
            {result.domains.map((entry) => (
              <div key={entry.domain}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 truncate font-semibold text-[var(--csc-ink)]">
                    {entry.label}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--csc-muted)]">
                    {entry.correct}/{entry.asked}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]">
                  <div
                    className="h-full rounded-full bg-[var(--csc-accent-2)]"
                    style={{ width: `${Math.max(entry.percent, 4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {result.strengths.map((domain) => (
          <span
            key={`strength-${domain}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--csc-accent-2)_40%,var(--csc-line))] px-3 py-1.5 font-bold text-[var(--csc-accent-2)]"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
            Strong: {DOMAIN_LABELS[domain]}
          </span>
        ))}
        {result.gaps.map((domain) => (
          <span
            key={`gap-${domain}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3 py-1.5 font-bold text-[var(--csc-muted)]"
          >
            <Target className="h-3 w-3" aria-hidden="true" />
            Next focus: {DOMAIN_LABELS[domain]}
          </span>
        ))}
        {result.strengths.length === 0 && result.gaps.length === 0 && (
          <span className="rounded-full border border-[var(--csc-line)] px-3 py-1.5 font-bold text-[var(--csc-muted)]">
            Balanced signal across {focusLabel}
          </span>
        )}
      </div>

      <PathPreview result={result} />
    </div>
  );
}

export function CalibrationExperience({ catalog }: { catalog: CatalogItem[] }) {
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'result'>('intro');
  const [saved, setSaved] = useState<PlacementResult | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const [current, setCurrent] = useState<PlacementQuestion | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setSaved(readPlacementResult());
  }, []);

  const progress = answers.length;
  const currentAnswer = revealed ? answers[answers.length - 1] : null;
  const answeredCorrectly = currentAnswer?.correct ?? false;

  const difficultyLabel = useMemo(() => {
    if (!current) return '';
    return current.difficulty === 'beginner'
      ? 'Warm-up'
      : current.difficulty === 'intermediate'
        ? 'Applied'
        : 'Deep systems';
  }, [current]);

  const start = () => {
    setAnswers([]);
    setResult(null);
    setSelected(null);
    setRevealed(false);
    setCurrent(nextPlacementQuestion([]));
    setPhase('quiz');
  };

  const choose = (index: number) => {
    if (!current || revealed) return;
    const correct = index === current.answer;
    setSelected(index);
    setRevealed(true);
    setAnswers((previous) => [
      ...previous,
      {
        questionId: current.id,
        domain: current.domain,
        difficulty: current.difficulty,
        selected: index,
        correct,
      },
    ]);
  };

  const next = () => {
    if (!current || !revealed) return;
    const nextAnswers = answers;
    if (nextAnswers.length >= PLACEMENT_LENGTH) {
      const computed = buildPlacementResult(nextAnswers, catalog);
      setResult(computed);
      setSaved(computed);
      writePlacementResult(computed);
      setPhase('result');
      return;
    }
    const nextQuestion = nextPlacementQuestion(nextAnswers);
    if (!nextQuestion) {
      const computed = buildPlacementResult(nextAnswers, catalog);
      setResult(computed);
      setSaved(computed);
      writePlacementResult(computed);
      setPhase('result');
      return;
    }
    setCurrent(nextQuestion);
    setSelected(null);
    setRevealed(false);
  };

  if (phase === 'quiz' && current) {
    return (
      <section aria-label="Placement calibration" className="csc-glass-strong rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-accent-2)]">
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            Adaptive scan · {difficultyLabel}
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--csc-muted)]">
            Question {progress + 1} / {PLACEMENT_LENGTH}
          </span>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]" role="presentation">
          <div
            className="h-full rounded-full bg-[var(--csc-accent-2)] transition-[width] duration-300"
            style={{ width: `${(progress / PLACEMENT_LENGTH) * 100}%` }}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[var(--csc-line-strong)] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
            {DOMAIN_LABELS[current.domain]}
          </span>
          <span className="rounded-full border border-[var(--csc-line)] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
            {current.difficulty}
          </span>
        </div>

        <h2 className="display mt-4 max-w-3xl text-[clamp(1.5rem,3vw,2.1rem)] font-bold leading-[1.08] tracking-[-0.035em] text-[var(--csc-ink)]">
          {current.prompt}
        </h2>

        {current.code && (
          <pre className="mt-4 overflow-x-auto rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_65%,transparent)] p-4 font-mono text-xs leading-relaxed text-[var(--csc-ink)]">
            <code>{current.code}</code>
          </pre>
        )}

        <div className="mt-5 grid gap-2.5" role="group" aria-label="Answer options">
          {current.options.map((option, index) => {
            const isSelected = selected === index;
            const isCorrectOption = index === current.answer;
            const showState = revealed && (isSelected || isCorrectOption);
            const tone = !showState
              ? 'border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_34%,transparent)] text-[var(--csc-ink)] hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-glass-hover)]'
              : isCorrectOption
                ? 'border-[color-mix(in_srgb,var(--csc-accent-2)_55%,var(--csc-line))] bg-[color-mix(in_srgb,var(--csc-accent-2)_12%,transparent)] text-[var(--csc-ink)]'
                : 'border-[color-mix(in_srgb,#ef4444_45%,var(--csc-line))] bg-[color-mix(in_srgb,#ef4444_10%,transparent)] text-[var(--csc-ink)]';
            return (
              <button
                key={option}
                type="button"
                onClick={() => choose(index)}
                disabled={revealed}
                aria-pressed={isSelected}
                className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold leading-relaxed transition-all duration-200 disabled:cursor-default ${tone}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-extrabold ${
                    showState && isCorrectOption
                      ? 'border-transparent bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)]'
                      : showState && isSelected
                        ? 'border-transparent bg-[#ef4444] text-white'
                        : 'border-[var(--csc-line-strong)] text-[var(--csc-muted)]'
                  }`}
                >
                  {showState ? (
                    isCorrectOption ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    )
                  ) : (
                    LETTERS[index]
                  )}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="mt-5">
          {revealed && currentAnswer && (
            <div
              className={`rounded-2xl border px-4 py-3.5 text-sm leading-relaxed ${
                answeredCorrectly
                  ? 'border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))] bg-[color-mix(in_srgb,var(--csc-accent-2)_8%,transparent)] text-[var(--csc-ink)]'
                  : 'border-[var(--csc-line-strong)] bg-[var(--csc-surface-2)] text-[var(--csc-ink)]'
              }`}
            >
              <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[var(--csc-accent-2)]">
                {answeredCorrectly ? 'Correct' : 'Not quite'}
              </p>
              <p className="mt-1.5 text-sm text-[var(--csc-muted)]">{current.explanation}</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPhase('intro')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)]"
          >
            Exit scan
          </button>
          {revealed && (
            <button type="button" onClick={next} className="csc-btn csc-btn-primary">
              {progress >= PLACEMENT_LENGTH ? 'See my calibration' : 'Next question'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div className="space-y-5">
        <section
          aria-label="Calibration result"
          className="csc-glass-strong rounded-[28px] p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="csc-kicker">Calibration complete</p>
              <h2 className="display mt-3 text-[clamp(1.9rem,3.6vw,2.7rem)] font-bold leading-[1] tracking-[-0.04em] text-[var(--csc-ink)]">
                Your starting line is set.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--csc-muted)]">
                Calibrated {new Date(result.completedAt).toLocaleDateString()} and saved on this
                device. Your path below adapts to the clearest growth area.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))] px-3.5 py-2 text-xs font-extrabold text-[var(--csc-accent-2)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {result.level}
            </span>
          </div>

          <div className="mt-6">
            <ResultSummary result={result} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={start} className="csc-btn csc-btn-primary">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retake scan
            </button>
            <Link href="/arena" className="csc-btn csc-btn-ghost">
              Open Adaptive Arena
            </Link>
            <Link
              href="/tutor"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-[var(--csc-accent-2)]"
            >
              Discuss results with Guided Tutor
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <section aria-label="Placement calibration" className="csc-glass-strong rounded-[28px] p-5 sm:p-7">
      <p className="csc-kicker">Adaptive calibration</p>
      <h2 className="display mt-3 text-[clamp(1.9rem,3.6vw,2.8rem)] font-bold leading-[1] tracking-[-0.04em] text-[var(--csc-ink)]">
        60 seconds. Eight questions. Your starting line.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)]">
        The scan adapts difficulty after every answer, maps your signal across all eight
        disciplines, and turns the result into a catalog-backed starting path. Runs locally in
        your browser — no account, no key.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: '01', title: 'Adaptive difficulty', copy: 'Correct answers raise the bar; misses step back to locate the edge.' },
          { label: '02', title: 'Domain signal', copy: 'Strengths and growth areas across 8 computer science disciplines.' },
          { label: '03', title: 'Live path', copy: 'A 3-step plan linking real modules, practice, and proof.' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4"
          >
            <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--csc-accent-2)]">
              {item.label}
            </span>
            <h3 className="display mt-2 text-base font-bold tracking-[-0.02em] text-[var(--csc-ink)]">
              {item.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">{item.copy}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={start} className="csc-btn csc-btn-primary">
          {saved ? 'Retake the scan' : 'Start calibration'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <Link href="/topics" className="csc-btn csc-btn-ghost">
          Browse the catalog
        </Link>
      </div>

      {saved && (
        <div className="mt-8 border-t border-[var(--csc-line)] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
              Latest calibration · {new Date(saved.completedAt).toLocaleDateString()}
            </p>
            <span className="text-xs font-bold text-[var(--csc-accent-2)]">
              {saved.level} · {saved.score}%
            </span>
          </div>
          <div className="mt-4">
            <ResultSummary result={saved} />
          </div>
        </div>
      )}
    </section>
  );
}
