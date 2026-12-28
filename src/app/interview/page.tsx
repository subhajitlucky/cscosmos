import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BrainCircuit, Binary, Layers, Network, ShieldAlert } from 'lucide-react';
import { categories, getCategoryFacets } from '@/data/interview';

export const metadata: Metadata = {
  alternates: { canonical: "/interview" },
  title: 'Interview Preparation - CSCosmos',
  description:
    'Crack your next technical interview: questions explained from zero to 100% with step-by-step animations, filtered by topic, difficulty, frequency and interview round.',
};

const ICONS = { Layers, ShieldAlert, Binary, Network, BrainCircuit } as const;

export default function InterviewHubPage() {
  return (
    <main className="csc-page">
      <header className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:gap-16">
        <div className="min-w-0">
          <p className="csc-kicker">Interview preparation</p>
          <h1 className="csc-display mt-5 text-[clamp(2.1rem,4.1vw,3.3rem)] leading-[1.08]">
            Understand one question <span className="text-primary">completely.</span>
          </h1>
          <p className="csc-lede mt-7">
            Pick a track. Every question breaks into steps, with an animation for what happens
            behind the scenes.
          </p>
        </div>

        <div className="min-w-0 border-t border-[var(--csc-line)] pt-5 lg:pb-1">
          <p className="text-xs font-medium text-[var(--csc-muted)]">
            Timed mock rounds &amp; scorecards
          </p>
          <Link
            href="/mock-interview/studio"
            className="csc-btn csc-btn-primary mt-4 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
          >
            Open Mock Interview Studio
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-label="Interview categories" className="mt-14 sm:mt-20">
        <div className="grid gap-x-12 border-t border-[var(--csc-line)] md:grid-cols-2">
          {categories.map((category) => {
            const Icon = ICONS[category.icon];
            const facets = getCategoryFacets(category.key);
            return (
              <Link
                key={category.key}
                href={`/interview/${category.key}`}
                className="group flex min-w-0 flex-col border-b border-[var(--csc-line)] py-7 transition-colors hover:border-[var(--csc-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:odd:pr-6 md:even:pl-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                    {facets.count} questions
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </div>

                <h2 className="mt-4 text-[1.8rem] font-bold leading-none tracking-[-0.04em] text-foreground transition-colors group-hover:text-primary sm:text-[2.1rem]">
                  {category.shortTitle}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {category.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  {facets.topics.map((topic, topicIndex) => (
                    <span key={topic.value} className="inline-flex items-center gap-2">
                      {topicIndex > 0 ? (
                        <span aria-hidden="true" className="text-muted-foreground/50">
                          ·
                        </span>
                      ) : null}
                      {topic.value}
                    </span>
                  ))}
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  Browse questions
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
