'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronRight,
  Layers,
  Play,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { Link } from '@/components/visualizers/shared/RouterShim';
import { Button } from '@/components/visualizers/cloudcosmos/components/ui/button';
import { CloudHeroScene } from '@/components/visualizers/cloudcosmos/components/CloudHeroScene';
import {
  CONCEPT_CHAPTERS,
  concepts,
  conceptsByChapter,
  getConcept,
} from '@/components/visualizers/cloudcosmos/data/concepts';

const FEATURED_IDS = [
  'regions-azs',
  'vpc-concepts',
  'asg-concept',
  'databases-rds',
  'caching-layers',
  'disaster-recovery',
];

const CHAPTER_ICONS: Record<string, typeof Layers> = {
  foundations: Sparkles,
  networking: Boxes,
  compute: Zap,
  data: Layers,
  reliability: CheckCircle2,
  performance: BookOpen,
};

export function HomePage() {
  const featured = FEATURED_IDS.map((id) => getConcept(id)).filter(
    (concept): concept is NonNullable<typeof concept> => Boolean(concept),
  );

  return (
    <div className="flex w-full flex-col items-center">
      {/* Hero */}
      <section className="w-full overflow-hidden py-8 sm:py-12 lg:py-16">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-center space-y-8 text-center">
            <motion.div
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.45 }}
              className="glass inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold text-primary shadow-sm sm:text-sm"
            >
              <Zap className="h-4 w-4 fill-primary" aria-hidden="true" />
              <span>Interactive Cloud Control Plane · v2.0</span>
            </motion.div>

            <motion.div
              initial={{ y: 16 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-4xl"
            >
              <h1 className="text-[2.65rem] font-extrabold leading-[1.04] tracking-tight text-foreground sm:text-6xl md:text-7xl">
                Visualize the{' '}
                <span className="italic text-primary">Invisible</span> Cloud
                Scale.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg md:text-xl">
                Master regions, VPCs, autoscaling, and resilience through a
                living cloud architecture you can steer, break, and heal.
              </p>
            </motion.div>

            <motion.div
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.25, duration: 0.5 }}
              className="flex w-full flex-col items-center justify-center gap-3 pt-1 sm:w-auto sm:flex-row sm:gap-4"
            >
              <Button
                asChild
                size="lg"
                className="h-14 w-full rounded-2xl px-7 text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-primary/30 active:scale-95 sm:w-auto sm:text-lg"
              >
                <Link to="/lab">
                  Enter Cloud Lab{' '}
                  <Play className="ml-2 h-5 w-5 fill-current" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="glass h-14 w-full rounded-2xl border px-7 text-base font-semibold transition-all hover:bg-accent/50 active:scale-95 sm:w-auto sm:text-lg"
              >
                <Link to="/learn">Start Learning Path</Link>
              </Button>
            </motion.div>

            <div className="grid w-full max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {[
                { label: 'Architecture dossiers', value: concepts.length },
                { label: 'Guided chapters', value: CONCEPT_CHAPTERS.length },
                { label: 'Interactive concepts', value: 29 },
                { label: 'Live lab scenarios', value: 4 },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="glass rounded-2xl border px-3 py-3 text-center"
                >
                  <div className="font-mono text-lg font-extrabold text-primary sm:text-xl">
                    {stat.value}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <motion.div
              initial={{ y: 24 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.35, duration: 0.7 }}
              className="flex w-full justify-center pt-2"
            >
              <CloudHeroScene />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Three ways to learn */}
      <section className="w-full py-12 md:py-16">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
              One control plane, three moves
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Learn the model. Break it. Heal it.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Every concept pairs a clear mental model with a live interaction
              and a place in the architecture — so ideas stick to systems, not
              flashcards.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <Link
              to="/learn"
              className="glass cc-card-lift group flex flex-col rounded-3xl border p-6 sm:p-7"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                Follow the guided path
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                Six chapters move from cloud economics and networking to
                resilience and cost. Review dossiers, clear checkpoints, and
                track progress locally.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                Open learning path{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/lab"
              className="glass cc-card-lift group flex flex-col rounded-3xl border p-6 sm:p-7"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Terminal className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                Break it in the Cloud Lab
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                Drive traffic, enable Auto Scaling, fail an AZ, toggle cache and
                replicas, and watch latency, errors, and cost respond live.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                Enter the control room{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/concepts"
              className="glass cc-card-lift group flex flex-col rounded-3xl border p-6 sm:p-7"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Layers className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                Trace every trade-off
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                Search 29 architectural primitives, inspect failure modes and
                AWS snippets, and test yourself with a quick check.
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                Browse the library{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Learning path preview */}
      <section className="w-full pb-12 md:pb-16">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <div className="glass rounded-[2rem] border p-6 sm:p-8 lg:p-10">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
                  Guided curriculum
                </p>
                <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  From first server to cloud architect.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Start with the operating model, then layer networking,
                  elasticity, data, resilience, and cost. Each chapter ends with
                  a checkpoint; progress is saved in your browser.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild className="rounded-xl font-bold">
                    <Link to="/learn">
                      Start Chapter 01{' '}
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="rounded-xl glass font-bold">
                    <Link to="/concepts">All 29 concepts</Link>
                  </Button>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {CONCEPT_CHAPTERS.map((chapter) => {
                  const Icon = CHAPTER_ICONS[chapter.id] ?? Layers;
                  const count = conceptsByChapter(chapter.id).length;
                  const first = conceptsByChapter(chapter.id)[0];
                  return (
                    <Link
                      key={chapter.id}
                      to={first ? `/concepts/${first.id}` : '/learn'}
                      className="group flex items-start gap-3 rounded-2xl border border-border bg-background/50 p-3.5 transition-colors hover:border-primary/40 hover:bg-primary/[0.04]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-mono text-[11px] font-bold text-primary">
                        {String(chapter.number).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold leading-snug text-foreground group-hover:text-primary">
                          {chapter.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          {count} concepts · {chapter.objective.split('.')[0]}
                        </span>
                      </span>
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured concepts */}
      <section className="w-full pb-12 md:pb-16">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
                Architecture library
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Start with the building blocks
              </h2>
            </div>
            <Link
              to="/concepts"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              Explore all {concepts.length} concepts{' '}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((concept) => (
              <Link
                key={concept.id}
                to={`/concepts/${concept.id}`}
                className="glass cc-card-lift group flex flex-col rounded-3xl border p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-primary/25 bg-primary/5 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary">
                    {concept.category}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-lg font-bold leading-snug tracking-tight text-foreground group-hover:text-primary">
                  {concept.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {concept.shortDefinition}
                </p>
                <div className="mt-4 flex items-center gap-3 text-[11px] font-semibold text-muted-foreground">
                  <span className="rounded-md bg-muted/60 px-2 py-0.5">
                    {concept.difficulty}
                  </span>
                  <span>{concept.minutes} min read</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Paradigm shift */}
      <section className="w-full border-y border-border py-14 md:py-20">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center gap-10 lg:flex-row lg:gap-16">
            <div className="flex-1 space-y-5 text-center lg:text-left">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
                The paradigm shift
              </p>
              <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                The Architecture
                <br />
                Revolution.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                Moving from static hardware to dynamic, elastic services
                requires a mental model shift. CloudCosmos makes that shift
                visible.
              </p>
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row lg:justify-start">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <span className="glass flex h-9 w-9 items-center justify-center rounded-full border font-mono text-[11px] font-bold text-primary">
                    01
                  </span>
                  Elastic Infrastructure
                </div>
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <span className="glass flex h-9 w-9 items-center justify-center rounded-full border font-mono text-[11px] font-bold text-primary">
                    02
                  </span>
                  High Availability
                </div>
              </div>
            </div>

            <div className="w-full max-w-md flex-1 space-y-3">
              <ComparisonItem
                label="Provisioning Time"
                left="Weeks"
                right="Seconds"
              />
              <ComparisonItem
                label="Failure Handling"
                left="Manual"
                right="Automated"
              />
              <ComparisonItem
                label="Scaling"
                left="Vertical (Cap)"
                right="Horizontal (Elastic)"
              />
              <ComparisonItem
                label="Cost Model"
                left="Capex (Fixed)"
                right="Opex (Usage)"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="w-full py-14 md:py-20">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6">
          <div className="glass rounded-[2rem] border px-6 py-10 text-center sm:px-10">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-primary">
              Ready when you are
            </p>
            <h2 className="mx-auto mt-3 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">
              Take the controls. Break something. Learn why it healed.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              The Cloud Lab runs entirely in your browser with no account and no
              setup. Your learning progress stays on this device.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-2xl px-7 font-bold">
                <Link to="/lab">
                  <Play className="mr-2 h-4 w-4 fill-current" aria-hidden="true" />
                  Open Cloud Lab
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="glass rounded-2xl px-7 font-bold"
              >
                <Link to="/learn">Review the learning path</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ComparisonItem({
  label,
  left,
  right,
}: {
  label: string;
  left: string;
  right: string;
}) {
  return (
    <div className="glass group flex flex-col gap-2 rounded-2xl border p-4 transition-colors hover:border-primary/40">
      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </div>
      <div className="flex items-center justify-between gap-2 text-sm font-semibold sm:text-base">
        <span className="text-muted-foreground">{left}</span>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
          aria-hidden="true"
        />
        <span className="font-bold text-primary">{right}</span>
      </div>
    </div>
  );
}

export default HomePage;
