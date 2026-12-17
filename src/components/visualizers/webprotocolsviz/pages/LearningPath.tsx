'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, PlayCircle } from 'lucide-react';
import { topics } from '../data/topics';
import { TOPIC_BASE_PATH } from '../data/topic';
import { useModuleProgress } from '../hooks/useModuleProgress';
import { MODULE_META } from '../data/moduleMeta';

const SECTIONS: { title: string; ids: string[] }[] = [
  { title: 'Foundations & semantics', ids: ['http-intro', 'request-response', 'methods', 'headers-intro', 'request-headers', 'response-headers', 'status-codes', 'http-semantics', 'dns-connection-lifecycle'] },
  { title: 'Caching & validation', ids: ['caching-basics', 'cache-control', 'etag-last-modified', 'browser-vs-cdn', 'advanced-caching'] },
  { title: 'Security & identity', ids: ['https', 'tls-certificates', 'cookies', 'cookie-security', 'cors-security', 'security-headers'] },
  { title: 'Modern transport & realtime', ids: ['http2-http3', 'websockets-sse'] },
  { title: 'Performance', ids: ['performance'] },
];

const LearningPath = () => {
  const { isComplete, completedCount, mounted } = useModuleProgress();
  const progressPercent = Math.round((completedCount / topics.length) * 100);
  const totalMinutes = Object.values(MODULE_META).reduce((total, meta) => total + meta.minutes, 0);
  const nextTopic = topics.find((topic) => !isComplete(topic.id)) ?? topics[0];
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  let runningIndex = 0;

  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="mb-10 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/topics" className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
            ← CSCosmos catalog
          </Link>
          <Link href={TOPIC_BASE_PATH} className="text-xs font-semibold text-primary hover:underline">
            Web Protocols home
          </Link>
        </div>
        <h1 className="text-4xl font-bold text-foreground">Your Learning Roadmap</h1>
        <p className="text-lg text-muted-foreground">
          {topics.length} modules · ~{totalMinutes} min · self-paced
        </p>
        <div className="mt-1 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-muted-foreground">
            {mounted ? `${completedCount} of ${topics.length} complete` : `${topics.length} modules`}
          </span>
          <Link
            href={`${TOPIC_BASE_PATH}${nextTopic.path}`}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <PlayCircle className="h-4 w-4" />
            {mounted && completedCount > 0 ? `Continue: ${nextTopic.name}` : `Start: ${nextTopic.name}`}
          </Link>
        </div>
      </div>

      <div className="space-y-10">
        {SECTIONS.map((section) => {
          const sectionTopics = section.ids.map((id) => topicById.get(id)).filter((topic): topic is NonNullable<typeof topic> => Boolean(topic));
          return (
            <section key={section.title} aria-labelledby={`section-${section.title.replace(/\W+/g, '-').toLowerCase()}`}>
              <h2 id={`section-${section.title.replace(/\W+/g, '-').toLowerCase()}`} className="mb-4 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                {section.title}
              </h2>
              <div className="space-y-3">
                {sectionTopics.map((topic) => {
                  runningIndex += 1;
                  const index = runningIndex - 1;
                  const done = mounted && isComplete(topic.id);
                  const meta = MODULE_META[topic.id];
                  return (
                    <Link
                      key={topic.id}
                      href={`${TOPIC_BASE_PATH}${topic.path}`}
                      className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:gap-5 sm:p-6"
                    >
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-background ${
                        done ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950' : index === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}>
                        {done ? <CheckCircle2 size={19} /> : index === 0 ? <BookOpen size={19} /> : <span className="text-sm font-bold">{index + 1}</span>}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="text-lg font-bold text-foreground sm:text-xl">{topic.name}</h3>
                        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{topic.content.definition}</p>
                        {meta && (
                          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                            {meta.difficulty} · {meta.minutes} min{done ? ' · completed' : ''}
                          </p>
                        )}
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                        <ArrowRight size={18} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-14 rounded-3xl border border-border bg-card p-8 text-center text-foreground shadow-sm">
        <h2 className="mb-3 text-2xl font-bold">Ready to reach the end?</h2>
        <p className="mb-6 text-muted-foreground">
          Complete all {topics.length} modules to build a working model of HTTP semantics, caching, security, and modern transport.
        </p>
        <Link
          href={`${TOPIC_BASE_PATH}${topics[0].path}`}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Start with “{topics[0].name}”
        </Link>
      </div>
    </div>
  );
};

export default LearningPath;
