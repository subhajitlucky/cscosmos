'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  Lightbulb,
  MousePointerClick,
  Play,
  Terminal,
} from 'lucide-react';
import { topics } from '../data/topics';
import FlowVisualizer from '../components/visualizations/FlowVisualizer';
import { TOPIC_BASE_PATH, TOPIC_DOMAIN, TOPIC_NAME, TOPIC_SLUG } from '../data/topic';
import { TopicActionBar } from '@/components/learning/TopicActionBar';
import { LessonStudyPanel } from '@/components/learning/LessonStudyPanel';
import { LessonToc, type LessonTocItem as TocItem } from '@/components/learning/LessonToc';
import { LessonCodeBlock } from '@/components/learning/LessonCodeBlock';
import { useModuleProgress } from '../hooks/useModuleProgress';
import { MODULE_META } from '../data/moduleMeta';
import { setTopicCompleted } from '@/lib/local-learning';
import { LESSON_ENHANCEMENTS } from '../data/lessonEnhancements';
import { LESSON_PRIMERS } from '../data/lessonPrimers';
import { InlineLessonChecks } from '../components/InlineLessonChecks';
import { WEB_PROTOCOL_PROBLEMS } from '../data/problems';

export default function TopicLesson({ topicId }: { topicId: string }) {
  const topic = topics.find((t) => t.id === topicId);
  const { completed, isComplete, toggle, completedCount } = useModuleProgress();
  const [checksPassed, setChecksPassed] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setChecksPassed(false);
  }, [topicId]);

  const tocItems = useMemo<TocItem[]>(() => {
    if (!topic) return [];
    const items: TocItem[] = [];
    if (LESSON_PRIMERS[topic.id]) items.push({ id: 'big-idea', label: 'The big idea' });
    if (topic.content.analogy) items.push({ id: 'analogy', label: 'Simple analogy' });
    items.push({ id: 'lab', label: 'Try it yourself' });
    if (topic.content.syntax) items.push({ id: 'syntax', label: 'Syntax' });
    if (topic.content.example) items.push({ id: 'example', label: 'Worked example' });
    (topic.content.detailedSections ?? []).forEach((section, index) => {
      items.push({ id: `section-${index}`, label: section.title });
    });
    items.push({ id: 'check', label: 'Check your understanding' });
    if (LESSON_PRIMERS[topic.id]) items.push({ id: 'key-terms', label: 'Key terms' });
    if (LESSON_ENHANCEMENTS[topic.id]) {
      items.push({ id: 'pitfalls', label: 'Common mistakes' });
      items.push({ id: 'references', label: 'Go deeper' });
    }
    return items;
  }, [topic]);

  if (!topic) return null;

  const currentIndex = topics.findIndex((t) => t.id === topic.id);
  const prevTopic = currentIndex > 0 ? topics[currentIndex - 1] : null;
  const nextTopic = currentIndex < topics.length - 1 ? topics[currentIndex + 1] : null;
  const { analogy, syntax, example, detailedSections } = topic.content;
  const isDone = isComplete(topic.id);
  const moduleMeta = MODULE_META[topic.id];
  const enhancement = LESSON_ENHANCEMENTS[topic.id];
  const primer = LESSON_PRIMERS[topic.id];
  const locked = !isDone && !checksPassed;
  const moduleProgressPercent = Math.round(((currentIndex + 1) / topics.length) * 100);

  const handleToggleModule = () => {
    if (!isDone && !checksPassed) return;
    const nextDone = toggle(topic.id);
    const nextCount = Object.keys(completed).length + (nextDone ? 1 : 0);
    setTopicCompleted(TOPIC_SLUG, nextDone ? nextCount >= topics.length : false);
  };

  return (
    <div className="mx-auto w-full max-w-[1180px] pb-16">
      {/* Breadcrumb + module rail */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Link
          href={`${TOPIC_BASE_PATH}/path`}
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Learning Path
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Module {currentIndex + 1} of {topics.length}
          </span>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:w-36">
            <div className="h-full rounded-full bg-primary" style={{ width: `${moduleProgressPercent}%` }} />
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
          {/* Title block */}
          <header id="overview" className="scroll-mt-32 space-y-5">
            <div
              aria-hidden="true"
              className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-[11px] text-slate-200"
            >
              <span className="rounded bg-emerald-300 px-1.5 py-0.5 font-bold text-slate-950">GET</span>
              <span className="min-w-0 truncate text-slate-200">/protocols/{topic.id}</span>
              <span className="text-slate-400">→</span>
              <span className="rounded border border-emerald-400/50 px-1.5 py-0.5 font-bold text-emerald-300">200 OK</span>
              <span className="ml-auto text-slate-300">HTTP/1.1 · exchange log</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                Module {String(currentIndex + 1).padStart(2, '0')} / {topics.length}
              </span>
              {moduleMeta && (
                <>
                  <span className="font-mono text-[11px] font-bold capitalize text-foreground">
                    {moduleMeta.difficulty}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">· {moduleMeta.minutes} min read</span>
                </>
              )}
            </div>

            <h1 className="webprotocols-display max-w-[24ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold leading-[1.02] tracking-tight text-foreground">
              {topic.name}
            </h1>

            <p className="max-w-[66ch] border-l-2 border-primary/50 pl-4 text-lg leading-[1.65] text-muted-foreground sm:text-xl">
              {topic.content.definition}
            </p>
          </header>

          {/* Big idea */}
          {primer && (
            <section
              id="big-idea"
              aria-labelledby="big-idea-heading"
              className="scroll-mt-32 rounded-2xl border border-primary/30 border-l-4 border-l-primary bg-primary/[0.06] p-5 sm:p-6"
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">In plain English</p>
              <h2 id="big-idea-heading" className="mt-2 text-xl font-bold tracking-tight text-foreground">
                The big idea
              </h2>
              <p className="mt-2 max-w-[66ch] text-base leading-[1.75] text-foreground sm:text-[17px]">
                {primer.bigIdea}
              </p>
            </section>
          )}

          {/* Objectives */}
          {enhancement && (
            <section aria-labelledby="objectives-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h2 id="objectives-heading" className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                By the end of this module you can
              </h2>
              <ul className="mt-3 grid gap-2.5">
                {enhancement.objectives.map((objective) => (
                  <li key={objective} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-foreground">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{objective}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Completion status */}
          <section
            aria-label="Module completion"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/50 text-primary">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-foreground">
                  {isDone ? 'Module completed' : 'Ready to mark this module complete?'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {mountedCount(completedCount, topics.length)} · {isDone ? 'great work' : 'answer both Quick check questions first'}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={handleToggleModule}
                disabled={locked}
                aria-describedby={locked ? 'module-complete-hint' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                  isDone
                    ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : locked
                      ? 'border-border bg-muted/40 text-muted-foreground'
                      : 'border-primary bg-primary text-primary-foreground hover:opacity-90'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4" aria-hidden="true" />
                )}
                {isDone ? 'Completed' : 'Mark module complete'}
              </button>
              {locked && (
                <p id="module-complete-hint" className="text-[11px] font-semibold text-muted-foreground">
                  Unlocks after both Quick check answers are correct
                </p>
              )}
            </div>
          </section>

          {/* Analogy */}
          {analogy && (
            <section id="analogy" aria-labelledby="analogy-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 id="analogy-heading" className="text-lg font-bold tracking-tight text-foreground">
                  A simple analogy
                </h2>
              </div>
              <p className="mt-3 max-w-[68ch] text-[16px] leading-[1.75] text-foreground">{analogy}</p>
            </section>
          )}

          {/* Interactive lab */}
          <section id="lab" aria-labelledby="lab-heading" className="scroll-mt-32 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                  <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                  Hands-on
                </p>
                <h2 id="lab-heading" className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                  Try it yourself
                </h2>
                <p className="mt-1 max-w-[58ch] text-sm leading-relaxed text-muted-foreground">
                  Change the controls below and watch the protocol react. It is a safe simulation — nothing leaves this page.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Play className="h-3 w-3 text-primary" aria-hidden="true" />
                Interactive lab
              </span>
            </div>
            <div className="pt-5">
              <FlowVisualizer type={topic.content.visualizationType} topicId={topic.id} />
            </div>
          </section>

          {/* Syntax */}
          {syntax && (
            <section id="syntax" aria-labelledby="syntax-heading" className="scroll-mt-32 space-y-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 id="syntax-heading" className="text-2xl font-bold tracking-tight text-foreground">
                  Syntax at a glance
                </h2>
              </div>
              <p className="max-w-[64ch] text-sm leading-relaxed text-muted-foreground">
                The pattern you will recognize in real requests and responses.
              </p>
              <LessonCodeBlock label="Syntax" code={syntax} />
            </section>
          )}

          {/* Worked example */}
          {example && (
            <section id="example" aria-labelledby="example-heading" className="scroll-mt-32 space-y-4">
              <div>
                <h2 id="example-heading" className="text-2xl font-bold tracking-tight text-foreground">
                  Worked example
                </h2>
                <p className="mt-1 max-w-[64ch] text-sm leading-relaxed text-muted-foreground">
                  Read the request and response side by side, then check the walkthrough underneath.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {example.request && <LessonCodeBlock label="Request" code={example.request} tone="request" />}
                {example.response && <LessonCodeBlock label="Response" code={example.response} tone="response" />}
              </div>
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                {example.explanation && (
                  <p className="max-w-[70ch] text-[15px] leading-[1.75] text-foreground">{example.explanation}</p>
                )}
                {example.highlights && example.highlights.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-border pt-4">
                    {example.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {/* Detailed sections */}
          {detailedSections && detailedSections.length > 0 && (
            <div className="space-y-10">
              {detailedSections.map((sec, index) => (
                <section key={sec.title} id={`section-${index}`} aria-labelledby={`section-heading-${index}`} className="scroll-mt-32 space-y-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-primary">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h2 id={`section-heading-${index}`} className="text-2xl font-bold tracking-tight text-foreground">
                      {sec.title}
                    </h2>
                  </div>
                  {sec.content && (
                    <p className="max-w-[70ch] whitespace-pre-line text-[16px] leading-[1.8] text-foreground">{sec.content}</p>
                  )}
                  {sec.subItems && sec.subItems.length > 0 && (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {sec.subItems.map((item) => (
                        <li key={item.label} className="rounded-2xl border border-border bg-card p-4">
                          <p className="text-sm font-bold text-foreground">{item.label}</p>
                          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  {sec.code && <LessonCodeBlock label={`${sec.title} example`} code={sec.code} />}
                </section>
              ))}
            </div>
          )}

          {/* Inline checks */}
          <div id="check" className="scroll-mt-32">
            <InlineLessonChecks topicId={topic.id} onCompleteChange={setChecksPassed} />
          </div>

          {/* Key terms */}
          {primer && (
            <section id="key-terms" aria-labelledby="key-terms-heading" className="scroll-mt-32 space-y-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Vocabulary</p>
                <h2 id="key-terms-heading" className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                  Key terms in plain words
                </h2>
              </div>
              <dl className="grid gap-3 sm:grid-cols-3">
                {primer.keyTerms.map((item) => (
                  <div key={item.term} className="rounded-2xl border border-border bg-card p-4">
                    <dt className="text-sm font-bold text-foreground">{item.term}</dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.plain}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Pitfalls + references */}
          {enhancement && (
            <div className="grid gap-4 md:grid-cols-2">
              <section id="pitfalls" aria-labelledby="pitfalls-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <h2 id="pitfalls-heading" className="text-lg font-bold tracking-tight text-foreground">
                    Common mistakes
                  </h2>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {enhancement.pitfalls.map((pitfall) => (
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
                  Primary specs and reference docs for this module.
                </p>
                <ul className="mt-3 space-y-2.5">
                  {enhancement.references.map((reference) => (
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
          )}

          <LessonStudyPanel slug={TOPIC_SLUG} name={TOPIC_NAME} domain={TOPIC_DOMAIN} />

          {/* Prev / Next */}
          <nav aria-label="Module navigation" className="grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
            {prevTopic ? (
              <Link
                href={`${TOPIC_BASE_PATH}${prevTopic.path}`}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Previous module</span>
                  <span className="mt-0.5 block truncate text-sm font-bold text-foreground">{prevTopic.name}</span>
                </span>
              </Link>
            ) : <div />}
            {nextTopic ? (
              <Link
                href={`${TOPIC_BASE_PATH}${nextTopic.path}`}
                className="group flex items-center justify-end gap-3 rounded-2xl border border-primary/50 bg-primary p-4 text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-right"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider opacity-80">Next module</span>
                  <span className="mt-0.5 block truncate text-sm font-bold">{nextTopic.name}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ) : <div />}
          </nav>
        </article>

        {/* Sticky sidebar */}
        <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
          <LessonToc items={tocItems} />

          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Practice &amp; tools</p>
            <div className="mt-3 space-y-1.5">
              <Link href={`${TOPIC_BASE_PATH}/problems`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                Practice Arena
                <span className="font-mono text-[10px] font-bold text-muted-foreground">{WEB_PROTOCOL_PROBLEMS.length} Qs</span>
              </Link>
              <Link href="/tutor?topic=webprotocols" className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                Ask Guided Tutor <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href="/revision" className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                Revision sheet <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href={`${TOPIC_BASE_PATH}/path`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                All modules <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function mountedCount(completedCount: number, total: number): string {
  return `${completedCount} of ${total} modules complete`;
}
