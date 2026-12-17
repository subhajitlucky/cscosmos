import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EngineMount from './EngineMount';
import { digitalChapters, getDigitalChapter } from '@/components/visualizers/digitalviz/data/curriculum';
import { digitalProblems, getDigitalProblem } from '@/components/visualizers/digitalviz/data/problems';

const CANONICAL_BASE = '/corecs/digital-logic';

function validateSlug(slug?: string[]): { first: string; second: string } {
  const segments = slug ?? [];
  if (segments.length > 2) notFound();

  const first = segments[0] ?? '';
  const second = segments[1] ?? '';

  if (first === '') {
    if (segments.length > 0) notFound();
    return { first, second };
  }

  if (first === 'learn') {
    if (second && !getDigitalChapter(second)) notFound();
    return { first, second };
  }

  if (first === 'lab') {
    if (second) notFound();
    return { first, second };
  }

  if (first === 'problems') {
    if (second && !getDigitalProblem(second)) notFound();
    return { first, second };
  }

  notFound();
}

export const dynamicParams = true;

function generateAllStaticParams() {
  return [
    { slug: [] },
    { slug: ['learn'] },
    ...digitalChapters.map((chapter) => ({ slug: ['learn', chapter.id] })),
    { slug: ['lab'] },
    { slug: ['problems'] },
    ...digitalProblems.map((problem) => ({ slug: ['problems', problem.id] })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { first, second } = validateSlug(slug);

  let title = 'Digital Logic (Gates, Adders, Flip-Flops, FSMs) - CSCosmos';
  let description =
    'A hands-on digital logic curriculum: truth tables, Boolean algebra, adders, Karnaugh maps, flip-flops, counters, finite state machines, and datapath basics.';
  let suffix = '';

  if (first === 'learn' && second) {
    const chapter = getDigitalChapter(second);
    if (chapter) {
      title = `${chapter.title} | Digital Logic - CSCosmos`;
      description = `${chapter.summary} Lesson ${chapter.number} of the Digital Logic curriculum.`;
      suffix = `/learn/${chapter.id}`;
    }
  } else if (first === 'learn') {
    title = `Digital Logic Curriculum (${digitalChapters.length} Lessons) - CSCosmos`;
    description = `All ${digitalChapters.length} lessons of the Digital Logic curriculum, from truth tables to datapaths, with worked examples, common traps, and quick checks.`;
    suffix = '/learn';
  } else if (first === 'lab') {
    title = 'Digital Logic Labs (Gates, Adders, K-Maps, Flip-Flops) - CSCosmos';
    description = 'Interactive workbench: gate playground, ripple-carry adder stepper, Karnaugh minimizer, and flip-flop/FSM simulators.';
    suffix = '/lab';
  } else if (first === 'problems' && second) {
    const problem = getDigitalProblem(second);
    if (problem) {
      title = `${problem.title} | Digital Logic Practice - CSCosmos`;
      description = problem.prompt;
      suffix = `/problems/${problem.id}`;
    }
  } else if (first === 'problems') {
    title = 'Digital Logic Practice Drills - CSCosmos';
    description = 'Gate outputs, carry chains, map groupings, clock edges, and FSM traces for the Digital Logic curriculum.';
    suffix = '/problems';
  }

  return {
    title,
    description,
    alternates: { canonical: `${CANONICAL_BASE}${suffix}` },
    openGraph: {
      title,
      description,
      url: `${CANONICAL_BASE}${suffix}`,
      siteName: 'CSCosmos',
      type: 'website',
    },
    twitter: { card: 'summary' },
  };
}

export default async function DigitalLogicPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  validateSlug(slug);
  return <EngineMount slug={slug || []} />;
}

export function generateStaticParams() {
  return selectEngineStaticParams('digital-logic', generateAllStaticParams());
}
