'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Lightbulb,
  ListChecks,
  Target,
  XCircle,
} from 'lucide-react';
import { getAdjacentDigitalChapters, getDigitalChapter } from '../data/curriculum';
import { digitalLessons } from '../data/lessons';
import { digitalProblems } from '../data/problems';
import { useDigitalProgress } from '../lib/progress';
import { useDigitalBasePath } from '../components/DigitalShell';
import { CodeBlock } from '../components/CodeBlock';

const LAB_TEASERS: Record<string, { title: string; text: string }> = {
  gates: { title: 'Gate Playground', text: 'Flip inputs, watch truth tables light up, and build XOR from four NANDs.' },
  adder: { title: 'Ripple-Carry Lab', text: 'Step the carry chain bit by bit and watch overflow flags fire.' },
  karnaugh: { title: 'K-Map Minimizer', text: 'Click minterms and let Quine–McCluskey find the minimal SOP live.' },
  sequential: { title: 'Flip-Flop Explorer', text: 'Clock edges, SR/D/JK/T behaviour, and Q history waveforms.' },
  fsm: { title: 'FSM Stepper', text: 'Walk the traffic-light machine state by state, input by input.' },
};

export function Topic({ chapterId }: { chapterId: string }) {
  const basePath = useDigitalBasePath();
  const router = useRouter();
  const chapter = getDigitalChapter(chapterId);
  const lesson = digitalLessons[chapterId];
  const { previous, next } = getAdjacentDigitalChapters(chapterId);
  const { progress, markChapterComplete } = useDigitalProgress();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const practice = digitalProblems.find((problem) => problem.chapterId === chapterId);
  const completed = progress.completedChapters.includes(chapterId);

  if (!chapter || !lesson) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="font-mono text-sm font-bold" style={{ color: 'var(--dl-danger)' }}>
          LESSON_NOT_FOUND
        </p>
        <p className="text-sm" style={{ color: 'var(--dl-muted)' }}>
          The requested lesson does not exist in the digital logic curriculum.
        </p>
        <Link href={`${basePath}/learn`} className="digitalviz-link text-sm font-semibold">
          Back to the curriculum
        </Link>
      </div>
    );
  }

  const score = lesson.quiz.filter((q, i) => answers[i] === q.answer).length;
  const teaser = chapter.visualizerKey ? LAB_TEASERS[chapter.visualizerKey] : undefined;

  const completeAndContinue = () => {
    markChapterComplete(chapter.id);
    if (next) {
      router.push(`${basePath}/learn/${next.id}`);
    } else {
      router.push(`${basePath}/problems`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--dl-border)' }}>
        <Link
          href={`${basePath}/learn`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold"
          style={{ color: 'var(--dl-muted)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All lessons
        </Link>
        <div className="flex items-center gap-3 text-xs">
          {previous && (
            <Link href={`${basePath}/learn/${previous.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--dl-muted)' }}>
              <ChevronLeft className="h-3.5 w-3.5" /> Lesson {previous.number}
            </Link>
          )}
          {next && (
            <Link href={`${basePath}/learn/${next.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--dl-primary)' }}>
              Lesson {next.number} <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold" style={{ color: 'var(--dl-primary)' }}>
            LESSON {chapter.number.toString().padStart(2, '0')}
          </span>
          <span className="rounded px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: 'var(--dl-surface-2)', color: 'var(--dl-muted)' }}>
            {chapter.difficulty}
          </span>
          <span className="rounded px-2 py-0.5 font-mono text-[10px]" style={{ backgroundColor: 'var(--dl-surface-2)', color: 'var(--dl-muted)' }}>
            {chapter.category} · {chapter.estimatedMinutes} min
          </span>
          {completed && (
            <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: 'var(--dl-ok-soft)', color: 'var(--dl-ok)' }}>
              <CheckCircle2 className="h-3 w-3" /> Completed
            </span>
          )}
        </div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--dl-text)' }}>
          {chapter.title}
        </h1>
        <p className="text-base leading-relaxed" style={{ color: 'var(--dl-muted)' }}>{chapter.summary}</p>
        <p className="text-sm font-medium italic" style={{ color: 'var(--dl-text)' }}>{lesson.hook}</p>
      </div>

      <section className="mt-8 rounded-xl border p-5" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-primary-soft)' }}>
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dl-primary)' }}>
          <Lightbulb className="h-4 w-4" /> In plain English
        </h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--dl-text)' }}>{lesson.plainEnglish}</p>
        {lesson.objectives.length > 0 && (
          <ul className="mt-3 space-y-1">
            {lesson.objectives.map((obj) => (
              <li key={obj} className="flex gap-2 text-sm" style={{ color: 'var(--dl-text)' }}>
                <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--dl-primary)' }} />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 space-y-8">
        {lesson.sections.map((section, idx) => (
          <section key={idx} className="space-y-3">
            <h2 className="text-lg font-bold" style={{ color: 'var(--dl-text)' }}>
              <span className="mr-2 font-mono text-sm" style={{ color: 'var(--dl-primary)' }}>{idx + 1}.</span>
              {section.title}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--dl-muted)' }}>{section.body}</p>
            {section.code && <CodeBlock code={section.code} caption="Worked example" />}
          </section>
        ))}
      </div>

      {teaser && chapter.visualizerKey && (
        <Link
          href={`${basePath}/lab?lab=${chapter.visualizerKey}`}
          className="mt-8 flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-[var(--dl-primary-soft)]"
          style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border" style={{ borderColor: 'var(--dl-primary)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}>
            <FlaskConical className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold" style={{ color: 'var(--dl-text)' }}>{teaser.title}</span>
            <span className="block text-xs" style={{ color: 'var(--dl-muted)' }}>{teaser.text}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--dl-primary)' }} />
        </Link>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dl-ok)' }}>
            <ListChecks className="h-4 w-4" /> Key takeaways
          </h3>
          <ul className="mt-3 space-y-2">
            {lesson.keyTakeaways.map((t) => (
              <li key={t} className="flex gap-2 text-sm" style={{ color: 'var(--dl-text)' }}>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--dl-ok)' }} />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dl-danger)' }}>
            <AlertTriangle className="h-4 w-4" /> Pitfalls
          </h3>
          <ul className="mt-3 space-y-2">
            {lesson.pitfalls.map((p) => (
              <li key={p} className="flex gap-2 text-sm" style={{ color: 'var(--dl-text)' }}>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--dl-danger)' }} />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {lesson.focusPoints.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap gap-1.5">
            {lesson.focusPoints.map((fp) => (
              <span
                key={fp}
                className="rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold"
                style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-muted)', backgroundColor: 'var(--dl-surface)' }}
              >
                {fp}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 space-y-4 rounded-xl border p-5" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--dl-text)' }}>
          Quick check <span className="font-mono text-xs font-normal" style={{ color: 'var(--dl-muted)' }}>({lesson.quiz.length} questions)</span>
        </h2>
        {lesson.quiz.map((q, qi) => {
          const selected = answers[qi];
          return (
            <div key={qi} className="space-y-2 border-t pt-4 first:border-t-0 first:pt-0" style={{ borderColor: 'var(--dl-border)' }}>
              <p className="text-sm font-semibold" style={{ color: 'var(--dl-text)' }}>{q.question}</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {q.options.map((opt, oi) => {
                  const isChosen = selected === oi;
                  const isCorrect = submitted && oi === q.answer;
                  const isWrong = submitted && isChosen && oi !== q.answer;
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                      className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : isWrong
                            ? 'border-rose-500 bg-rose-500/10'
                            : isChosen
                              ? 'border-amber-500 bg-amber-500/10'
                              : 'border-border hover:bg-muted/40'
                      }`}
                      style={{ color: 'var(--dl-text)' }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <p className="flex items-start gap-1.5 text-xs leading-relaxed" style={{ color: 'var(--dl-muted)' }}>
                  {selected === q.answer ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                  )}
                  <span>{q.explanation}</span>
                </p>
              )}
            </div>
          );
        })}
        {!submitted ? (
          <button
            type="button"
            disabled={Object.keys(answers).length < lesson.quiz.length}
            onClick={() => setSubmitted(true)}
            className="rounded-lg px-4 py-2 text-xs font-bold text-white dark:text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ backgroundColor: 'var(--dl-primary)' }}
          >
            Check answers ({Object.keys(answers).length}/{lesson.quiz.length})
          </button>
        ) : (
          <p className="text-sm font-bold" style={{ color: score === lesson.quiz.length ? 'var(--dl-ok)' : 'var(--dl-text)' }}>
            Score: {score} / {lesson.quiz.length}
          </p>
        )}
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t pt-6" style={{ borderColor: 'var(--dl-border)' }}>
        {!completed ? (
          <button
            type="button"
            onClick={completeAndContinue}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white dark:text-slate-950 transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--dl-primary)' }}
          >
            <CheckCircle2 className="h-4 w-4" />
            {next ? 'Mark complete & continue' : 'Mark complete'}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--dl-ok)' }}>
            <CheckCircle2 className="h-4 w-4" /> Lesson completed
          </span>
        )}
        {practice && (
          <Link
            href={`${basePath}/problems/${practice.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--dl-primary-soft)]"
            style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-text)' }}
          >
            Practice this lesson <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        <span className="ml-auto flex items-center gap-3 text-xs">
          {previous && (
            <Link href={`${basePath}/learn/${previous.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--dl-muted)' }}>
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </Link>
          )}
          {next && (
            <Link href={`${basePath}/learn/${next.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--dl-primary)' }}>
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </span>
      </div>
    </div>
  );
}
