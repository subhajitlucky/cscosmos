'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  ExternalLink,
  FlaskConical,
  Lightbulb,
  MousePointerClick,
  Terminal,
} from 'lucide-react';
import { LessonCodeBlock } from '@/components/learning/LessonCodeBlock';
import { LessonToc } from '@/components/learning/LessonToc';
import { LessonStudyPanel } from '@/components/learning/LessonStudyPanel';
import { TopicActionBar } from '@/components/learning/TopicActionBar';
import { setTopicCompleted } from '@/lib/local-learning';
import { CSS_LESSONS } from '../../data/lessons';
import { CSS_CURRICULUM, getCssLessonNav } from '../../data/curriculum';
import { cssProblems } from '../../data/problems';
import type { Topic } from '../../data/topics';
import { BASE, TOPIC_DOMAIN, TOPIC_NAME, TOPIC_SLUG } from '../../constants';
import { CssSandbox } from '../../components/CssSandbox';
import { CssLessonChecks } from '../../components/CssLessonChecks';
import { useConceptProgress } from '../../hooks/useConceptProgress';

const TopicPage = ({ topic }: { topic: Topic }) => {
  const navItem = getCssLessonNav(topic.path);
  const lesson = CSS_LESSONS[topic.path];
  const { mounted, isComplete, toggle, completedCount } = useConceptProgress();
  const [checksPassed, setChecksPassed] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setChecksPassed(false);
  }, [topic.path]);

  useEffect(() => {
    if (mounted && completedCount >= CSS_CURRICULUM.length) {
      setTopicCompleted(TOPIC_SLUG, true);
    }
  }, [mounted, completedCount]);

  const handleChecksChange = useCallback((allCorrect: boolean) => {
    setChecksPassed(allCorrect);
  }, []);

  const tocItems = useMemo(() => {
    if (!navItem || !lesson) return [];
    return [
      { id: 'big-idea', label: 'The big idea' },
      { id: 'objectives', label: 'What you will learn' },
      { id: 'analogy', label: 'Simple analogy' },
      { id: 'lab', label: 'Try it yourself' },
      { id: 'example', label: 'Example code' },
      ...lesson.sections.map((section, index) => ({ id: `section-${index}`, label: section.title })),
      { id: 'check', label: 'Check your understanding' },
      { id: 'key-terms', label: 'Key terms' },
      { id: 'pitfalls', label: 'Common mistakes' },
      { id: 'references', label: 'Go deeper' },
    ];
  }, [lesson, navItem]);

  if (!navItem || !lesson) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <h1 className="text-3xl font-bold text-foreground">Concept not found</h1>
        <p className="mt-3 text-muted-foreground">That CSS concept does not exist. Pick another from the full list.</p>
        <Link
          href={`${BASE}/concepts`}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All concepts
        </Link>
      </div>
    );
  }

  const currentIndex = CSS_CURRICULUM.findIndex((item) => item.path === navItem.path);
  const prevItem = currentIndex > 0 ? CSS_CURRICULUM[currentIndex - 1] : null;
  const nextItem = currentIndex < CSS_CURRICULUM.length - 1 ? CSS_CURRICULUM[currentIndex + 1] : null;
  const isDone = isComplete(navItem.path);
  const locked = !isDone && !checksPassed;
  const progressPercent = Math.round(((currentIndex + 1) / CSS_CURRICULUM.length) * 100);

  const handleToggleConcept = () => {
    if (locked) return;
    const nextDone = toggle(navItem.path);
    const nextCount = completedCount + (nextDone ? 1 : -1);
    setTopicCompleted(TOPIC_SLUG, nextCount >= CSS_CURRICULUM.length);
  };

  return (
    <div className="csscosmos-reader mx-auto w-full max-w-[1180px] pb-16" data-track={navItem.trackId}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Link
          href={`${BASE}/concepts`}
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All concepts
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Concept {currentIndex + 1} of {CSS_CURRICULUM.length}
          </span>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:w-36" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <TopicActionBar
          slug={TOPIC_SLUG}
          name={TOPIC_NAME}
          domain={TOPIC_DOMAIN}
          showBreadcrumb={false}
          showCompletion={false}
          className="mb-0 border-b-0 pb-0"
        />
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_252px] lg:items-start">
        <article className="min-w-0 space-y-10">
          <header id="overview" className="scroll-mt-32 overflow-hidden rounded-[2rem] border border-border bg-card">
            <div className="h-2 w-full" style={{ backgroundColor: 'var(--track-accent)' }} aria-hidden="true" />
            <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_150px] lg:items-start">
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full border bg-background px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ borderColor: 'var(--track-accent)', color: 'var(--track-accent)' }}
                  >
                    {navItem.trackName}
                  </span>
                  <span className="rounded-full border border-border bg-card px-3 py-1 text-[11px] font-bold capitalize text-foreground">
                    {lesson.difficulty}
                  </span>
                  <span className="rounded-full border border-border bg-card px-3 py-1 text-[11px] font-bold text-muted-foreground">
                    {lesson.minutes} min read
                  </span>
                </div>

                <h1 className="csscosmos-display max-w-[22ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-extrabold leading-[0.96] tracking-tight text-foreground">
                  {navItem.label}
                </h1>
                <p className="max-w-[62ch] text-lg leading-[1.65] text-muted-foreground sm:text-xl">
                  {topic.summary}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {topic.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="hidden grid-cols-2 gap-2 self-start lg:grid" aria-hidden="true">
                <div
                  className="col-span-2 flex h-24 flex-col justify-between rounded-2xl p-3 font-mono text-[11px] font-bold"
                  style={{ backgroundColor: 'var(--track-accent)', color: 'var(--track-on)' }}
                >
                  <span>TRACK {navItem.trackNumber}</span>
                  <span className="csscosmos-display text-2xl font-extrabold leading-none">
                    {String(currentIndex + 1).padStart(2, '0')} / {CSS_CURRICULUM.length}
                  </span>
                </div>
                <span className="h-12 rounded-xl bg-[#0f766e]" />
                <span className="h-12 rounded-xl bg-amber-300" />
                <span className="h-12 rounded-xl bg-rose-600" />
                <span className="h-12 rounded-xl bg-indigo-900" />
              </div>
            </div>
          </header>

          {/* Big idea */}
          <section
            id="big-idea"
            aria-labelledby="big-idea-heading"
            className="scroll-mt-32 rounded-2xl border border-border border-l-4 bg-muted/20 p-5 sm:p-6"
            style={{ borderLeftColor: 'var(--track-accent)' }}
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--track-accent)' }}>In plain English</p>
            <h2 id="big-idea-heading" className="mt-2 text-xl font-bold tracking-tight text-foreground">
              The big idea
            </h2>
            <p className="mt-2 max-w-[66ch] text-base leading-[1.75] text-foreground sm:text-[17px]">{lesson.bigIdea}</p>
          </section>

          {/* Objectives */}
          <section id="objectives" aria-labelledby="objectives-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="objectives-heading" className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              By the end of this concept you can
            </h2>
            <ul className="mt-3 grid gap-2.5">
              {lesson.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-foreground">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Completion */}
          <section
            aria-labelledby="completion-heading"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/50 text-primary">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="completion-heading" className="text-sm font-bold text-foreground">
                  {isDone ? 'Concept completed' : 'Ready to mark this concept complete?'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {mounted
                    ? `${completedCount} of ${CSS_CURRICULUM.length} concepts complete`
                    : `${CSS_CURRICULUM.length} concepts in this track`}
                  {' · '}
                  {isDone ? 'great work' : 'answer both Quick check questions first'}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={handleToggleConcept}
                disabled={locked}
                aria-describedby={locked ? 'concept-complete-hint' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 ${
                  isDone
                    ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : locked
                      ? 'border-border bg-muted/40 text-muted-foreground'
                      : 'border-primary bg-primary text-primary-foreground hover:opacity-90'
                }`}
              >
                {isDone ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                {isDone ? 'Completed' : 'Mark concept complete'}
              </button>
              {locked && (
                <p id="concept-complete-hint" className="text-[11px] font-semibold text-muted-foreground">
                  Unlocks after both Quick check answers are correct
                </p>
              )}
            </div>
          </section>

          {/* Analogy */}
          <section id="analogy" aria-labelledby="analogy-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 id="analogy-heading" className="text-lg font-bold tracking-tight text-foreground">
                A simple analogy
              </h2>
            </div>
            <p className="mt-3 max-w-[68ch] text-[16px] leading-[1.75] text-foreground">{lesson.analogy}</p>
          </section>

          {/* Interactive lab */}
          <section id="lab" aria-labelledby="lab-heading" className="scroll-mt-32 rounded-3xl border border-border border-t-4 bg-card p-5 shadow-sm sm:p-7" style={{ borderTopColor: 'var(--track-accent)' }}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                  <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                  Hands-on
                </p>
                <h2 id="lab-heading" className="csscosmos-display mt-1.5 text-[1.8rem] font-extrabold tracking-tight text-foreground">
                  Try it yourself
                </h2>
                <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
                  Edit the CSS, press Run preview, and watch the preview update immediately. This is a safe sandbox — nothing leaves this page.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <BookOpenCheck className="h-3 w-3 text-primary" aria-hidden="true" />
                Interactive lab
              </span>
            </div>
            <div className="pt-5">
              <CssSandbox
                key={navItem.path}
                title={navItem.label}
                html={lesson.demo.html}
                css={lesson.demo.css}
                tryIt={lesson.tryIt}
              />
            </div>
          </section>

          {/* Example code */}
          <section id="example" aria-labelledby="example-heading" className="scroll-mt-32 space-y-4">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 id="example-heading" className="csscosmos-display text-[1.8rem] font-extrabold tracking-tight text-foreground">
                Example code
              </h2>
            </div>
            <p className="max-w-[64ch] text-sm leading-relaxed text-muted-foreground">
              The HTML fixture and starter CSS used in the lab above, ready to copy.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              <LessonCodeBlock label="HTML fixture" code={lesson.demo.html} tone="request" />
              <LessonCodeBlock label="Starter CSS" code={lesson.demo.css} tone="response" />
            </div>
          </section>

          {/* Detailed sections */}
          <div className="space-y-10">
            {lesson.sections.map((section, index) => (
              <section
                key={section.title}
                id={`section-${index}`}
                aria-labelledby={`section-heading-${index}`}
                className="scroll-mt-32 space-y-4"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] font-bold tracking-[0.14em]" style={{ color: 'var(--track-accent)' }}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2 id={`section-heading-${index}`} className="csscosmos-display text-[1.8rem] font-extrabold tracking-tight text-foreground">
                    {section.title}
                  </h2>
                </div>
                <p className="max-w-[70ch] text-[16px] leading-[1.8] text-foreground">{section.body}</p>
                {section.code && <LessonCodeBlock label={`${section.title} example`} code={section.code} />}
              </section>
            ))}
          </div>

          {/* Inline checks */}
          <div id="check" className="scroll-mt-32">
            <CssLessonChecks key={navItem.path} topicId={navItem.path} checks={lesson.checks} onCompleteChange={handleChecksChange} />
          </div>

          {/* Key terms */}
          <section id="key-terms" aria-labelledby="key-terms-heading" className="scroll-mt-32 space-y-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Vocabulary</p>
              <h2 id="key-terms-heading" className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                Key terms in plain words
              </h2>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              {lesson.keyTerms.map((item) => (
                <div key={item.term} className="rounded-2xl border border-border bg-card p-4">
                  <dt className="text-sm font-bold text-foreground">{item.term}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.plain}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Pitfalls + references */}
          <div className="grid gap-4 md:grid-cols-2">
            <section id="pitfalls" aria-labelledby="pitfalls-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <h2 id="pitfalls-heading" className="text-lg font-bold tracking-tight text-foreground">
                  Common mistakes
                </h2>
              </div>
              <ul className="mt-3 space-y-2.5">
                {lesson.pitfalls.map((pitfall) => (
                  <li key={pitfall} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                    <span>{pitfall}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section id="references" aria-labelledby="references-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 id="references-heading" className="text-lg font-bold tracking-tight text-foreground">
                  Go deeper
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Primary docs and specifications for this concept.
              </p>
              <ul className="mt-3 space-y-2.5">
                {lesson.docs.map((reference) => (
                  <li key={reference.href}>
                    <a
                      href={reference.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-start gap-1.5 text-sm font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
                    >
                      {reference.label}
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <LessonStudyPanel slug={TOPIC_SLUG} name={TOPIC_NAME} domain={TOPIC_DOMAIN} />

          {/* Prev / Next */}
          <nav aria-label="Concept navigation" className="grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
            {prevItem ? (
              <Link
                href={`${BASE}/topics${prevItem.path}`}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Previous concept</span>
                  <span className="mt-0.5 block truncate text-sm font-bold text-foreground">{prevItem.label}</span>
                </span>
              </Link>
            ) : (
              <div />
            )}
            {nextItem ? (
              <Link
                href={`${BASE}/topics${nextItem.path}`}
                className="group flex items-center justify-end gap-3 rounded-2xl border border-primary/50 bg-primary p-4 text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-right"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider opacity-80">Next concept</span>
                  <span className="mt-0.5 block truncate text-sm font-bold">{nextItem.label}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ) : (
              <div />
            )}
          </nav>
        </article>

        {/* Sticky sidebar */}
        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
          <LessonToc items={tocItems} />

          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Your progress</p>
              <span className="font-mono text-[10px] font-bold text-primary">
                {mounted ? `${completedCount}/${CSS_CURRICULUM.length}` : `0/${CSS_CURRICULUM.length}`}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.round((completedCount / CSS_CURRICULUM.length) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Complete concepts with Quick check to fill the track.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Practice &amp; tools</p>
            <div className="mt-3 space-y-1.5">
              <Link href={`${BASE}/lab`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                CSS Tinker Lab
                <FlaskConical className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href={`${BASE}/problems`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Practice Arena
                <span className="font-mono text-[10px] font-bold text-muted-foreground">{cssProblems.length} Qs</span>
              </Link>
              <Link href="/tutor?topic=css-cosmos" className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Ask Guided Tutor
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href="/revision" className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Revision sheet
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href={`${BASE}/concepts`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                All concepts
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default TopicPage;
