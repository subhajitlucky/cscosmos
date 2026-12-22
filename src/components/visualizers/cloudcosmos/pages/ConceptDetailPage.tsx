'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Beaker,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Copy,
  Gauge,
  Info,
  ListChecks,
  Play,
  Scale,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link, Navigate, useParams } from '@/components/visualizers/shared/RouterShim';
import {
  concepts,
  getChapter,
  getConcept,
  getConceptNeighbors,
  type Concept,
  type ConceptQuiz,
  type ConceptVisualizerKey,
} from '@/components/visualizers/cloudcosmos/data/concepts';
import { useCloudProgress } from '@/components/visualizers/cloudcosmos/lib/progress';
import { Button } from '@/components/visualizers/cloudcosmos/components/ui/button';
import { cn } from '@/lib/utils';

import { CloudComputingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/CloudComputingVisualizer';
import { RegionsAZsVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/RegionsAZsVisualizer';
import { NetworkingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/NetworkingVisualizer';
import { LoadBalancerVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/LoadBalancerVisualizer';
import { HorizontalScalingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/HorizontalScalingVisualizer';
import { VerticalScalingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/VerticalScalingVisualizer';
import { AutoscalingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/AutoscalingVisualizer';
import { StatelessStatefulVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/StatelessStatefulVisualizer';
import { SessionVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/SessionVisualizer';
import { DatabaseStorageVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/DatabaseStorageVisualizer';
import { ReplicationVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/ReplicationVisualizer';
import { HealthCheckVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/HealthCheckVisualizer';
import { AvailabilityVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/AvailabilityVisualizer';
import { EventDrivenVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/EventDrivenVisualizer';
import { QueuesMessagingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/QueuesMessagingVisualizer';
import { CachingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/CachingVisualizer';
import { AsyncProcessingVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/AsyncProcessingVisualizer';
import { PerformanceCostVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/PerformanceCostVisualizer';
import { ArchitectureStyleVisualizer } from '@/components/visualizers/cloudcosmos/components/visualizers/ArchitectureStyleVisualizer';

function renderVisualizer(key: ConceptVisualizerKey): React.ReactNode {
  switch (key) {
    case 'cloud-computing':
      return <CloudComputingVisualizer />;
    case 'regions-azs':
      return <RegionsAZsVisualizer />;
    case 'vpc':
      return <NetworkingVisualizer mode="vpc" />;
    case 'subnets':
      return <NetworkingVisualizer mode="subnet" />;
    case 'gateways':
      return <NetworkingVisualizer mode="gateway" />;
    case 'load-balancer':
      return <LoadBalancerVisualizer />;
    case 'horizontal-scaling':
      return <HorizontalScalingVisualizer />;
    case 'vertical-scaling':
      return <VerticalScalingVisualizer />;
    case 'autoscaling':
      return <AutoscalingVisualizer />;
    case 'stateless-stateful':
      return <StatelessStatefulVisualizer />;
    case 'sessions':
      return <SessionVisualizer />;
    case 'rds':
      return <DatabaseStorageVisualizer mode="rds" />;
    case 'nosql':
      return <DatabaseStorageVisualizer mode="nosql" />;
    case 's3':
      return <DatabaseStorageVisualizer mode="s3" />;
    case 'read-replicas':
      return <ReplicationVisualizer mode="replicas" />;
    case 'sharding':
      return <ReplicationVisualizer mode="sharding" />;
    case 'health-checks':
      return <HealthCheckVisualizer />;
    case 'ha':
      return <AvailabilityVisualizer mode="ha" />;
    case 'fault-tolerance':
      return <AvailabilityVisualizer mode="fault-tolerance" />;
    case 'multi-az':
      return <AvailabilityVisualizer mode="multi-az" />;
    case 'multi-region':
      return <AvailabilityVisualizer mode="multi-region" />;
    case 'dr':
      return <AvailabilityVisualizer mode="dr" />;
    case 'event-driven':
      return <EventDrivenVisualizer />;
    case 'queues':
      return <QueuesMessagingVisualizer />;
    case 'caching':
      return <CachingVisualizer />;
    case 'async-processing':
      return <AsyncProcessingVisualizer />;
    case 'latency-consistency':
      return <PerformanceCostVisualizer mode="latency-consistency" />;
    case 'cost-performance':
      return <PerformanceCostVisualizer mode="cost-perf" />;
    case 'architecture-style':
      return <ArchitectureStyleVisualizer />;
  }
}

export function ConceptDetailPage() {
  const { id } = useParams<{ id?: string }>();
  const concept = concepts.find((item) => item.id === id);
  const { progress, toggleReviewed, markQuizPassed } = useCloudProgress();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    setCopied(false);
  }, [id]);

  if (!concept) {
    return <Navigate to="/concepts" replace />;
  }

  const chapter = getChapter(concept.chapter);
  const { prev, next } = getConceptNeighbors(concept.id);
  const reviewed = progress.reviewed.includes(concept.id);
  const quizPassed = progress.quizPassed.includes(concept.id);

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(concept.snippet.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const relatedConcepts = concept.related
    .map((relatedId) => getConcept(relatedId))
    .filter((item): item is Concept => Boolean(item));

  return (
    <div className="container mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-10">
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Link
          to="/concepts"
          className="inline-flex items-center font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" /> Architecture Library
        </Link>
        <span className="hidden text-muted-foreground sm:inline" aria-hidden="true">
          /
        </span>
        <Link
          to={`/learn#${chapter.id}`}
          className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {chapter.label} · {chapter.title}
        </Link>
      </div>

      {/* Header */}
      <header className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            <span>{concept.category}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">{chapter.label}</span>
          </div>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-foreground md:text-5xl">
            {concept.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground md:text-xl">
            {concept.shortDefinition}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
              <Gauge className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {concept.difficulty}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {concept.minutes} min read
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {concept.awsService}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggleReviewed(concept.id)}
            aria-pressed={reviewed}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-colors',
              reviewed
                ? 'cc-border-ok cc-status-ok cc-bg-ok'
                : 'glass border-border text-foreground hover:border-primary/40 hover:text-primary',
            )}
          >
            {reviewed ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Circle className="h-4 w-4" aria-hidden="true" />
            )}
            {reviewed ? 'Reviewed' : 'Mark reviewed'}
          </button>
          <Button asChild className="h-10 rounded-xl font-bold">
            <Link to="/lab">
              <Beaker className="mr-2 h-4 w-4" aria-hidden="true" /> Open Cloud Lab
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Main content */}
        <div className="min-w-0 space-y-6">
          <section className="glass rounded-3xl border p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Info className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                The mental model
              </h2>
            </div>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {concept.content}
            </p>
            <div className="mt-5 rounded-2xl border-l-2 border-primary bg-primary/5 px-4 py-3">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                Why it matters
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                {concept.whyItMatters}
              </p>
            </div>
          </section>

          <section aria-labelledby="how-it-works-title">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ListChecks className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 id="how-it-works-title" className="text-xl font-bold tracking-tight sm:text-2xl">
                How it works
              </h2>
            </div>
            <ol className="space-y-3">
              {concept.howItWorks.map((step, index) => (
                <li
                  key={step.title}
                  className="glass flex items-start gap-4 rounded-2xl border p-4"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-mono text-[11px] font-bold text-primary">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-foreground sm:text-[15px]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="glass rounded-3xl border p-5">
              <h2 className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <AlertCircle className="h-4 w-4 cc-status-warn" aria-hidden="true" />
                Misconceptions
              </h2>
              <ul className="mt-3 space-y-3">
                {concept.misconceptions.map((misconception) => (
                  <li
                    key={misconception}
                    className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    <span>{misconception}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="glass rounded-3xl border p-5">
              <h2 className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                Trade-offs
              </h2>
              <ul className="mt-3 space-y-3">
                {concept.tradeoffs.map((tradeoff) => (
                  <li
                    key={tradeoff}
                    className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    <span>{tradeoff}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="glass overflow-hidden rounded-3xl border">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  AWS anchor
                </div>
                <h2 className="mt-0.5 text-sm font-bold text-foreground">
                  {concept.snippet.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={copySnippet}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 cc-status-ok" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="cc-code-block cc-code-scroll max-w-full overflow-x-auto p-4 font-mono text-[11px] leading-relaxed sm:p-5 sm:text-xs">
              <code>{concept.snippet.code}</code>
            </pre>
            <div className="border-t border-border px-5 py-3 text-[11px] text-muted-foreground">
              {concept.awsService} · {concept.snippet.language}
            </div>
          </section>

          <section className="glass rounded-3xl border p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Wrench className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Failure modes &amp; fixes
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              {concept.failureModes.map((mode) => (
                <div
                  key={mode.symptom}
                  className="rounded-2xl border border-border bg-background/40 p-4"
                >
                  <div className="flex items-start gap-2 text-sm font-bold text-foreground">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 cc-status-danger" aria-hidden="true" />
                    {mode.symptom}
                  </div>
                  <dl className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <dt className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                        Root cause
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {mode.cause}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] cc-status-ok">
                        Fix
                      </dt>
                      <dd className="mt-1 text-xs leading-relaxed text-foreground">
                        {mode.fix}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </section>

          <section className="glass rounded-3xl border p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              Key terms
            </h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {concept.keyTerms.map((term) => (
                <div
                  key={term.term}
                  className="rounded-2xl border border-border bg-background/40 p-3"
                >
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                    {term.term}
                  </dt>
                  <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {term.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <QuickCheck
            concept={concept}
            quizPassed={quizPassed}
            onPass={() => markQuizPassed(concept.id)}
          />

          <details className="glass group rounded-3xl border p-5 sm:p-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  Interview angle
                </span>
                <span className="mt-1 block text-sm font-bold text-foreground sm:text-base">
                  {concept.interview.question}
                </span>
              </span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-3 rounded-2xl border border-border bg-background/40 p-3.5 text-sm leading-relaxed text-muted-foreground">
              {concept.interview.answer}
            </p>
          </details>
        </div>

        {/* Sidebar */}
        <aside className="cc-detail-sticky space-y-5">
          <section
            aria-label="Interactive simulation"
            className="glass flex flex-col overflow-hidden rounded-3xl border shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                Interactive Simulation
              </div>
              <Beaker className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>

            <div className="relative flex min-h-[360px] flex-1 flex-col items-center justify-center bg-muted/10 p-5">
              <div className="blueprint-grid absolute inset-0 opacity-25" aria-hidden="true" />
              <div className="relative z-10 flex w-full justify-center">
                {renderVisualizer(concept.visualizer)}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border bg-primary/5 px-4 py-3">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-primary">
                Architecture Primitives v2.0
              </span>
              <span className="font-mono text-[9px] text-muted-foreground">
                interactive
              </span>
            </div>
          </section>

          <section className="glass rounded-3xl border p-5">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Your progress
            </h2>
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  {reviewed ? (
                    <CheckCircle2 className="h-4 w-4 cc-status-ok" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  )}
                  Dossier reviewed
                </span>
                <span className={cn('text-xs font-bold', reviewed ? 'cc-status-ok' : 'text-muted-foreground')}>
                  {reviewed ? 'Done' : 'Not yet'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  {quizPassed ? (
                    <CheckCircle2 className="h-4 w-4 cc-status-ok" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  )}
                  Quick check passed
                </span>
                <span className={cn('text-xs font-bold', quizPassed ? 'cc-status-ok' : 'text-muted-foreground')}>
                  {quizPassed ? 'Done' : 'Not yet'}
                </span>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => toggleReviewed(concept.id)}
                aria-pressed={reviewed}
                className={cn(
                  'inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors',
                  reviewed
                    ? 'cc-border-ok cc-status-ok cc-bg-ok'
                    : 'border-border text-foreground hover:border-primary/40 hover:text-primary',
                )}
              >
                {reviewed ? 'Reviewed ✓' : 'Mark dossier reviewed'}
              </button>
              <Link
                to={`/learn#${chapter.id}`}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                Back to {chapter.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="glass rounded-3xl border p-5">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Try it in the Cloud Lab
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {concept.labHint}
            </p>
            <Link
              to="/lab"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              Open Cloud Lab <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>

          <section className="glass rounded-3xl border p-5">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Related modules
            </h2>
            <ul className="mt-3 space-y-1.5">
              {relatedConcepts.map((related) => (
                <li key={related.id}>
                  <Link
                    to={`/concepts/${related.id}`}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-transparent px-2.5 py-2 text-sm font-semibold text-foreground transition-colors hover:border-border hover:bg-background/50 hover:text-primary"
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{related.title}</span>
                      <span className="block text-[10px] font-medium text-muted-foreground">
                        {related.category}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {/* Prev / Next */}
      <nav
        aria-label="Concept navigation"
        className="mt-12 border-t border-border pt-8"
      >
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="w-full text-left sm:w-1/3">
            {prev && (
              <Link
                to={`/concepts/${prev.id}`}
                className="group inline-flex flex-col items-start gap-1"
              >
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground transition-colors group-hover:text-primary">
                  Previous module
                </span>
                <span className="text-sm font-bold leading-tight text-foreground group-hover:underline">
                  {prev.title}
                </span>
              </Link>
            )}
          </div>

          <Button
            asChild
            size="lg"
            className="w-full rounded-xl px-8 font-bold shadow-lg shadow-primary/10 sm:w-auto"
          >
            <Link to="/lab">
              Enter Interactive Lab{' '}
              <Beaker className="ml-2 h-5 w-5" aria-hidden="true" />
            </Link>
          </Button>

          <div className="w-full text-right sm:w-1/3">
            {next && (
              <Link
                to={`/concepts/${next.id}`}
                className="group inline-flex flex-col items-end gap-1"
              >
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground transition-colors group-hover:text-primary">
                  Next module
                </span>
                <span className="text-sm font-bold leading-tight text-foreground group-hover:underline">
                  {next.title}
                </span>
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
        <Link to="/learn" className="font-bold text-primary hover:underline">
          <Play className="mr-1 inline h-3 w-3" aria-hidden="true" />
          Guided learning path
        </Link>
        <span aria-hidden="true">·</span>
        <span>
          Concept {concepts.findIndex((item) => item.id === concept.id) + 1} of{' '}
          {concepts.length}
        </span>
      </div>
    </div>
  );
}

function QuickCheck({
  concept,
  quizPassed,
  onPass,
}: {
  concept: Concept;
  quizPassed: boolean;
  onPass: () => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const quiz: ConceptQuiz = concept.quiz;
  const correct = submitted && selected === quiz.answer;
  const wrong = submitted && selected !== quiz.answer;

  const check = () => {
    if (selected === null) return;
    setSubmitted(true);
    if (selected === quiz.answer) onPass();
  };

  return (
    <section className="glass rounded-3xl border p-5 sm:p-6" aria-labelledby="quick-check-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="quick-check-title" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
          Quick check
        </h2>
        {quizPassed && (
          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold cc-border-ok cc-status-ok cc-bg-ok">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Passed
          </span>
        )}
      </div>

      <fieldset className="mt-4" disabled={correct}>
        <legend className="text-sm font-semibold leading-relaxed text-foreground sm:text-base">
          {quiz.question}
        </legend>
        <div className="mt-3 space-y-2">
          {quiz.options.map((option, index) => {
            const active = selected === index;
            const isAnswer = correct && index === quiz.answer;
            const isWrongChoice = wrong && active;
            return (
              <label
                key={option}
                className={cn(
                  'flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs leading-relaxed transition-colors sm:text-sm',
                  isAnswer
                    ? 'cc-border-ok cc-bg-ok text-foreground'
                    : isWrongChoice
                      ? 'cc-border-danger cc-bg-danger text-foreground'
                      : active
                        ? 'border-primary/50 bg-primary/5 text-foreground'
                        : 'border-border bg-background/40 text-muted-foreground hover:border-primary/30',
                )}
              >
                <input
                  type="radio"
                  name={`quiz-${concept.id}`}
                  value={index}
                  checked={active}
                  onChange={() => {
                    setSelected(index);
                    setSubmitted(false);
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!correct && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={check}
            disabled={selected === null}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-transform active:scale-95 disabled:opacity-50"
          >
            Check answer
          </button>
          {wrong && (
            <p role="alert" className="text-xs font-semibold cc-status-danger">
              Not quite — check the mental model above and try again.
            </p>
          )}
        </div>
      )}

      {(correct || quizPassed) && (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-2xl border p-3.5 text-xs leading-relaxed text-foreground sm:text-sm cc-border-ok cc-bg-ok"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 cc-status-ok" aria-hidden="true" />
          <span>
            <strong className="font-bold">Correct. </strong>
            {quiz.explanation}
          </span>
        </p>
      )}
    </section>
  );
}

export default ConceptDetailPage;
