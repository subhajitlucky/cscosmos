'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from '@/components/visualizers/shared/RouterShim';
import { Button } from '@/components/visualizers/cloudcosmos/components/ui/button';
import {
  CONCEPT_CHAPTERS,
  concepts,
  conceptsByChapter,
  type ConceptChapter,
} from '@/components/visualizers/cloudcosmos/data/concepts';
import { useCloudProgress } from '@/components/visualizers/cloudcosmos/lib/progress';
import { cn } from '@/lib/utils';

const CHAPTER_ICONS: Record<string, typeof BookOpen> = {
  foundations: Sparkles,
  networking: ShieldCheck,
  compute: Target,
  data: BookOpen,
};

export function LearnPage() {
  const { progress, toggleReviewed, clearChapter } = useCloudProgress();
  const reviewedCount = concepts.filter((concept) =>
    progress.reviewed.includes(concept.id),
  ).length;
  const clearedCount = CONCEPT_CHAPTERS.filter((chapter) =>
    progress.clearedChapters.includes(chapter.id),
  ).length;
  const percent = Math.round((reviewedCount / concepts.length) * 100);

  const nextConcept = useMemo(() => {
    return (
      concepts.find((concept) => !progress.reviewed.includes(concept.id)) ??
      concepts[0]
    );
  }, [progress.reviewed]);

  return (
    <div className="container mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <section className="glass rounded-[2rem] border p-6 sm:p-8 lg:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Guided Learning Path
            </div>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              From one server to a resilient cloud architect.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Six chapters, 29 architecture dossiers, and a live lab. Mark a
              dossier reviewed when the mental model clicks, then clear the
              chapter checkpoint. Progress stays on this device.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold text-muted-foreground">
              <span className="rounded-full border border-border bg-background/60 px-3 py-1">
                29 concepts
              </span>
              <span className="rounded-full border border-border bg-background/60 px-3 py-1">
                6 chapters
              </span>
              <span className="rounded-full border border-border bg-background/60 px-3 py-1">
                ~3.5 hours
              </span>
              <span className="rounded-full border border-border bg-background/60 px-3 py-1">
                Local progress
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-primary/25 bg-primary/5 p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Your progress
                </div>
                <div className="mt-1 font-mono text-4xl font-extrabold text-primary">
                  {percent}%
                </div>
              </div>
              <div className="text-right text-[11px] font-semibold text-muted-foreground">
                <div>
                  <span className="text-foreground">{reviewedCount}</span> /{' '}
                  {concepts.length} reviewed
                </div>
                <div className="mt-0.5">
                  <span className="text-foreground">{clearedCount}</span> /{' '}
                  {CONCEPT_CHAPTERS.length} checkpoints
                </div>
              </div>
            </div>
            <div
              role="progressbar"
              aria-label="Course progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
              <Button
                asChild
                className="h-auto min-h-11 flex-1 whitespace-normal rounded-xl px-4 py-2 text-left text-xs font-bold leading-snug sm:text-sm"
              >
                <Link to={`/concepts/${nextConcept.id}`}>
                  {reviewedCount === concepts.length ? 'Review' : 'Continue with'}{' '}
                  {nextConcept.title}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="glass h-11 rounded-xl font-bold"
              >
                <Link to="/lab">
                  Lab <Play className="ml-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Chapters */}
      {CONCEPT_CHAPTERS.map((chapter) => {
        const chapterConcepts = conceptsByChapter(chapter.id);
        const reviewed = chapterConcepts.filter((concept) =>
          progress.reviewed.includes(concept.id),
        ).length;
        const cleared = progress.clearedChapters.includes(chapter.id);
        const Icon = CHAPTER_ICONS[chapter.id] ?? BookOpen;
        const minutes = chapterConcepts.reduce(
          (sum, concept) => sum + concept.minutes,
          0,
        );

        return (
          <section
            key={chapter.id}
            id={chapter.id}
            aria-labelledby={`chapter-${chapter.id}-title`}
            className="glass rounded-[2rem] border p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 font-mono text-sm font-bold text-primary">
                  {String(chapter.number).padStart(2, '0')}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                    <span>{chapter.label}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {chapterConcepts.length} concepts · ~{minutes} min
                    </span>
                  </div>
                  <h2
                    id={`chapter-${chapter.id}-title`}
                    className="mt-1.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                  >
                    {chapter.title}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {chapter.summary}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold',
                  cleared
                    ? 'cc-border-ok cc-status-ok cc-bg-ok'
                    : 'border-border text-muted-foreground',
                )}
              >
                {cleared ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {cleared ? 'Checkpoint cleared' : `${reviewed}/${chapterConcepts.length} reviewed`}
              </span>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-foreground">Goal: </strong>
                {chapter.objective}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {chapterConcepts.map((concept, index) => {
                const isReviewed = progress.reviewed.includes(concept.id);
                return (
                  <div
                    key={concept.id}
                    className={cn(
                      'flex flex-col gap-3 rounded-2xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between',
                      isReviewed
                        ? 'border-primary/30 bg-primary/[0.04]'
                        : 'border-border bg-background/45',
                    )}
                  >
                    <Link
                      to={`/concepts/${concept.id}`}
                      className="group flex min-w-0 flex-1 items-start gap-3"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-bold',
                          isReviewed
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-foreground group-hover:text-primary">
                          {concept.title}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          {concept.shortDefinition}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-muted-foreground">
                          <span className="rounded bg-muted/70 px-1.5 py-0.5">
                            {concept.difficulty}
                          </span>
                          <span className="font-mono">{concept.minutes} min</span>
                        </span>
                      </span>
                    </Link>

                    <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => toggleReviewed(concept.id)}
                        aria-pressed={isReviewed}
                        aria-label={`${isReviewed ? 'Unmark' : 'Mark'} reviewed: ${concept.title}`}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition-colors',
                          isReviewed
                            ? 'cc-border-ok cc-status-ok cc-bg-ok'
                            : 'border-border text-muted-foreground hover:border-primary/40 hover:text-primary',
                        )}
                      >
                        {isReviewed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {isReviewed ? 'Reviewed' : 'Mark reviewed'}
                      </button>
                      <Link
                        to={`/concepts/${concept.id}`}
                        aria-label={`Open dossier: ${concept.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
          </section>
        );
      })}

      <section className="glass flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border p-6">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
            Practice next
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
            Put the model under load in the Cloud Lab.
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Drive traffic, fail a zone, and watch the trade-offs respond in real
            time.
          </p>
        </div>
        <Button asChild size="lg" className="rounded-2xl font-bold">
          <Link to="/lab">
            <Play className="mr-2 h-4 w-4 fill-current" aria-hidden="true" />
            Open Cloud Lab
          </Link>
        </Button>
      </section>
    </div>
  );
}

function ChapterGate({
  chapter,
  cleared,
  onClear,
}: {
  chapter: ConceptChapter;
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

  const passed = cleared || false;

  return (
    <div className="mt-5 rounded-2xl border border-dashed border-border bg-muted/20 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          <ShieldCheck
            className={cn('h-4 w-4', passed ? 'cc-status-ok' : 'text-primary')}
            aria-hidden="true"
          />
          Chapter checkpoint
        </div>
        {passed && (
          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold cc-border-ok cc-status-ok cc-bg-ok">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Cleared
          </span>
        )}
      </div>

      <fieldset className="mt-3" disabled={passed}>
        <legend className="text-sm font-semibold leading-relaxed text-foreground">
          {chapter.gate.question}
        </legend>
        <div className="mt-3 space-y-2">
          {chapter.gate.options.map((option, index) => {
            const active = selected === index;
            return (
              <label
                key={option}
                className={cn(
                  'flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs leading-relaxed transition-colors sm:text-sm',
                  passed && index === chapter.gate.answer
                    ? 'cc-border-ok cc-bg-ok text-foreground'
                    : active
                      ? 'border-primary/50 bg-primary/5 text-foreground'
                      : 'border-border bg-background/40 text-muted-foreground hover:border-primary/30',
                  passed && 'cursor-default',
                )}
              >
                <input
                  type="radio"
                  name={`gate-${chapter.id}`}
                  value={index}
                  checked={active}
                  onChange={() => {
                    setSelected(index);
                    setWrong(false);
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {passed ? (
        <p className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {chapter.gate.explanation}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={verify}
            disabled={selected === null}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-transform active:scale-95 disabled:opacity-50"
          >
            Verify checkpoint
          </button>
          {wrong && (
            <p
              role="alert"
              className="text-xs font-semibold cc-status-danger"
            >
              Not quite — revisit the chapter and try again.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default LearnPage;
