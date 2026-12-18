'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Circle,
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
import { topics, getTopicById } from '../data/topics';
import { getTopicContent } from '../data/topiccontent';
import { problems } from '../data/problems';
import { getJsvizBase, JSVIZ_TOPIC_DOMAIN, JSVIZ_TOPIC_NAME, JSVIZ_TOPIC_SLUG } from '../constants';
import { useJsvizConceptProgress } from '../hooks/useJsvizConceptProgress';
import { JsvizMarkdown } from '../components/JsvizMarkdown';
import { JsvizLessonSandbox } from '../components/lessons/JsvizLessonSandbox';
import { JsvizLessonChecks } from '../components/lessons/JsvizLessonChecks';

function exampleTitle(example, index, topicTitle) {
  if (example?.title && String(example.title).trim()) return String(example.title).trim();
  const firstLine = String(example?.code || '').trim().split('\n')[0] || '';
  const comment = firstLine.match(/^\/\/\s*(?:\d+[.:-]\s*)?(.+)$/);
  if (comment && comment[1]) return comment[1].trim();
  return `${topicTitle} example ${index + 1}`;
}

function levelLabel(level = '') {
  const cleaned = level.replace(/^Level\s*\d+\s*[—:-]\s*/i, '').trim();
  return cleaned || 'Core JavaScript';
}

export default function Topic({ topicId: propTopicId }) {
  const params = useParams();
  const pathname = usePathname() || '';
  const base = getJsvizBase(pathname);
  const segment = Array.isArray(params?.slug) ? params.slug[params.slug.length - 1] : '';
  const id = propTopicId || segment;
  const topic = getTopicById(id);
  const content = getTopicContent(id);
  const { mounted, isComplete, toggle, completedCount } = useJsvizConceptProgress();
  const [checksPassed, setChecksPassed] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setChecksPassed(false);
  }, [id]);

  useEffect(() => {
    if (mounted && completedCount >= allTopicItems.length) {
      setTopicCompleted(JSVIZ_TOPIC_SLUG, true);
    }
  }, [mounted, completedCount]);

  const handleChecksChange = useCallback((allCorrect) => {
    setChecksPassed(allCorrect);
  }, []);

  const tocItems = useMemo(() => {
    if (!topic || !content) return [];
    const items = [
      { id: 'big-idea', label: 'The big idea' },
      { id: 'use-cases', label: 'What you will learn' },
      { id: 'syntax', label: 'Syntax at a glance' },
      { id: 'examples', label: 'Worked examples' },
      { id: 'lab', label: 'Try it yourself' },
    ];
    if (content.explanation) items.push({ id: 'explanation', label: 'How it works' });
    items.push(
      { id: 'under-the-hood', label: 'Under the hood' },
      { id: 'check', label: 'Check your understanding' },
    );
    return items;
  }, [content, topic]);

  if (!topic || !content) {
    return (
      <div className="mx-auto max-w-xl px-4 pb-16 pt-28 text-center">
        <h1 className="text-3xl font-bold text-foreground">Concept not found</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          The requested concept does not exist. Pick another from the JavaScript curriculum.
        </p>
        <Link
          href={`${base}/learn`}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All concepts
        </Link>
      </div>
    );
  }

  const currentIndex = allTopicItems.findIndex((item) => item.id === topic.id);
  const prevTopic = currentIndex > 0 ? allTopicItems[currentIndex - 1] : null;
  const nextTopic = currentIndex < allTopicItems.length - 1 ? allTopicItems[currentIndex + 1] : null;
  const isDone = isComplete(topic.id);
  const locked = !isDone && !checksPassed;
  const progressPercent = Math.round(((currentIndex + 1) / allTopicItems.length) * 100);
  const examples = Array.isArray(content.examples) ? content.examples : [];
  const useCases = Array.isArray(content.useCases) ? content.useCases : [];
  const quiz = Array.isArray(content.quiz) ? content.quiz : [];
  const starterCode = examples[0]?.code || content.syntax || '// Write JavaScript here\nconsole.log("Hello, JSViz!");';
  const rawText = [
    content.definition,
    content.syntax,
    content.memoryModel,
    content.explanation || '',
    ...examples.map((example) => `${example.explanation || ''} ${example.code || ''}`),
    ...useCases,
  ].join(' ');
  const estimatedMinutes = Math.max(6, Math.min(22, Math.round(rawText.split(/\s+/).filter(Boolean).length / 150)));

  const handleToggleConcept = () => {
    if (locked) return;
    const nextDone = toggle(topic.id);
    const nextCount = completedCount + (nextDone ? 1 : -1);
    setTopicCompleted(JSVIZ_TOPIC_SLUG, nextCount >= allTopicItems.length);
  };

  return (
    <div className="jsviz-reader mx-auto w-full max-w-[1180px] px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Link
          href={`${base}/learn`}
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All concepts
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Concept {currentIndex + 1} of {allTopicItems.length}
          </span>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:w-36" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <TopicActionBar
          slug={JSVIZ_TOPIC_SLUG}
          name={JSVIZ_TOPIC_NAME}
          domain={JSVIZ_TOPIC_DOMAIN}
          showBreadcrumb={false}
          showCompletion={false}
          className="mb-0 border-b-0 pb-0"
        />
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_252px] lg:items-start">
        <article className="min-w-0 space-y-10">
          <header id="overview" className="scroll-mt-32 overflow-hidden rounded-xl border border-slate-700 bg-slate-950 text-slate-100">
            <div className="jsviz-mono flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-5 py-2.5 text-[11px] text-slate-300">
              <span className="truncate">
                <span className="text-lime-300">~/jsviz/topic/</span>
                {topic.id}
              </span>
              <span>concept {String(currentIndex + 1).padStart(2, '0')} · {levelLabel(topic.level)}</span>
            </div>
            <div className="space-y-4 p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="jsviz-mono rounded-md border border-lime-300/40 bg-lime-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-lime-300">
                  {topic.category || 'Core JavaScript'}
                </span>
                <span className="jsviz-mono text-[11px] text-slate-300">{estimatedMinutes} min read</span>
              </div>
              <h1 className="jsviz-display max-w-[26ch] text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.04] tracking-tight text-white">
                {topic.title}
              </h1>
              <p className="max-w-[62ch] text-lg leading-[1.65] text-slate-200 sm:text-xl">
                {topic.description}
              </p>
            </div>
          </header>

          {/* Big idea */}
          <section
            id="big-idea"
            aria-labelledby="big-idea-heading"
            className="scroll-mt-32 rounded-2xl border border-primary/30 border-l-4 border-l-primary bg-primary/[0.06] p-5 sm:p-6"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">In plain English</p>
            <h2 id="big-idea-heading" className="jsviz-display mt-2 text-xl font-bold tracking-tight text-foreground">
              The big idea
            </h2>
            <div className="mt-2 max-w-[68ch]">
              <JsvizMarkdown>{content.definition}</JsvizMarkdown>
            </div>
          </section>

          {/* What you'll learn */}
          {useCases.length > 0 && (
            <section id="use-cases" aria-labelledby="use-cases-heading" className="scroll-mt-32 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h2 id="use-cases-heading" className="jsviz-display font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                By the end of this concept you can
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                These are the practical rules and habits to take away from {topic.title}.
              </p>
              <div className="mt-2 max-w-[68ch]">
                <JsvizMarkdown>{useCases.map((item) => `- ${item}`).join('\n')}</JsvizMarkdown>
              </div>
            </section>
          )}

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
                    ? `${completedCount} of ${allTopicItems.length} concepts complete`
                    : `${allTopicItems.length} concepts in this curriculum`}
                  {' · '}
                  {isDone ? 'great work' : `answer all ${quiz.length} knowledge-check questions first`}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={handleToggleConcept}
                disabled={locked}
                aria-describedby={locked ? 'jsviz-complete-hint' : undefined}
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
                <p id="jsviz-complete-hint" className="text-[11px] font-semibold text-muted-foreground">
                  Unlocks after all {quiz.length} knowledge-check answers are correct
                </p>
              )}
            </div>
          </section>

          {/* Syntax */}
          <section id="syntax" aria-labelledby="syntax-heading" className="scroll-mt-32 space-y-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 id="syntax-heading" className="jsviz-display text-2xl font-bold tracking-tight text-foreground">
                Syntax at a glance
              </h2>
            </div>
            <p className="max-w-[64ch] text-sm leading-relaxed text-muted-foreground">
              The core pattern to recognize before working through the examples.
            </p>
            <LessonCodeBlock label={`${topic.title} syntax`} code={content.syntax} />
          </section>

          {/* Worked examples */}
          {examples.length > 0 && (
            <section id="examples" aria-labelledby="examples-heading" className="scroll-mt-32 space-y-4">
              <div>
                <h2 id="examples-heading" className="jsviz-display text-2xl font-bold tracking-tight text-foreground">
                  Worked examples
                </h2>
                <p className="mt-1 max-w-[66ch] text-sm leading-relaxed text-muted-foreground">
                  Read each snippet, predict the output, then run a variation in the sandbox below.
                </p>
              </div>
              <div className="space-y-4">
                {examples.map((example, index) => (
                  <article key={`${topic.id}-example-${index}`} className="space-y-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
                    <h3 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                      {index + 1}. {exampleTitle(example, index, topic.title)}
                    </h3>
                    {example.explanation && <JsvizMarkdown>{example.explanation}</JsvizMarkdown>}
                    <LessonCodeBlock label={`Example ${index + 1}`} code={example.code || '// No code sample'} />
                  </article>
                ))}
              </div>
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
                <h2 id="lab-heading" className="jsviz-display mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                  Try it yourself
                </h2>
                <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
                  Edit JavaScript, press Run code, and watch the console output. This is a safe in-browser sandbox — nothing leaves this page.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <BookOpenCheck className="h-3 w-3 text-primary" aria-hidden="true" />
                Interactive lab
              </span>
            </div>
            <div className="pt-5">
              <JsvizLessonSandbox
                key={topic.id}
                title={topic.title}
                initialCode={starterCode}
                tryIt="Run the starter example and check the console output. Then change one value or line and press Run code again — predict the new output before running it."
              />
            </div>
          </section>

          {/* Optional explanation section */}
          {content.explanation && (
            <section id="explanation" aria-labelledby="explanation-heading" className="scroll-mt-32 space-y-4">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-primary">01</span>
                <h2 id="explanation-heading" className="jsviz-display text-2xl font-bold tracking-tight text-foreground">
                  How it works
                </h2>
              </div>
              <div className="max-w-[70ch]">
                <JsvizMarkdown>{content.explanation}</JsvizMarkdown>
              </div>
            </section>
          )}

          {/* Under the hood */}
          {content.memoryModel && (
            <section id="under-the-hood" aria-labelledby="under-the-hood-heading" className="scroll-mt-32 space-y-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 id="under-the-hood-heading" className="jsviz-display text-2xl font-bold tracking-tight text-foreground">
                  Under the hood
                </h2>
              </div>
              <div className="max-w-[70ch] rounded-2xl border border-border bg-card p-5 sm:p-6">
                <JsvizMarkdown>{content.memoryModel}</JsvizMarkdown>
              </div>
            </section>
          )}

          {/* Knowledge check */}
          <div id="check" className="scroll-mt-32">
            <JsvizLessonChecks
              key={topic.id}
              topicId={topic.id}
              questions={quiz}
              onCompleteChange={handleChecksChange}
            />
          </div>

          <LessonStudyPanel slug={JSVIZ_TOPIC_SLUG} name={JSVIZ_TOPIC_NAME} domain={JSVIZ_TOPIC_DOMAIN} />

          {/* Prev / Next */}
          <nav aria-label="Concept navigation" className="grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
            {prevTopic ? (
              <Link
                href={`${base}/topic/${prevTopic.id}`}
                className="group flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Previous concept</span>
                  <span className="mt-0.5 block truncate text-sm font-bold text-foreground">{prevTopic.title}</span>
                </span>
              </Link>
            ) : (
              <div />
            )}
            {nextTopic ? (
              <Link
                href={`${base}/topic/${nextTopic.id}`}
                className="group flex min-w-0 items-center justify-end gap-3 overflow-hidden rounded-2xl border border-primary/50 bg-primary p-4 text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-right"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider opacity-80">Next concept</span>
                  <span className="mt-0.5 block truncate text-sm font-bold">{nextTopic.title}</span>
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
                {mounted ? `${completedCount}/${allTopicItems.length}` : `0/${allTopicItems.length}`}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.round((completedCount / allTopicItems.length) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Complete concepts with the knowledge check to fill the track.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Practice &amp; tools</p>
            <div className="mt-3 space-y-1.5">
              <Link href={`${base}/playground`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                JS Playground
                <FlaskConical className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href={`${base}/practice`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Practice Arena
                <span className="font-mono text-[10px] font-bold text-muted-foreground">{problems.length} Qs</span>
              </Link>
              <Link href="/tutor?topic=jsviz" className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Ask Guided Tutor
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href="/revision" className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Revision sheet
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Link href={`${base}/learn`} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                All concepts
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

const allTopicItems = topics.flatMap((category) => category.items);
