import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EngineMount from './EngineMount';
import { archChapters, getArchChapter } from '@/components/visualizers/archviz/data/curriculum';
import { archProblems, getArchProblem } from '@/components/visualizers/archviz/data/problems';

const CANONICAL_BASE = '/corecs/computer-architecture';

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
    if (second && !getArchChapter(second)) notFound();
    return { first, second };
  }

  if (first === 'lab') {
    if (second) notFound();
    return { first, second };
  }

  if (first === 'problems') {
    if (second && !getArchProblem(second)) notFound();
    return { first, second };
  }

  notFound();
}

export const dynamicParams = true;

function generateAllStaticParams() {
  return [
    { slug: [] },
    { slug: ['learn'] },
    ...archChapters.map((chapter) => ({ slug: ['learn', chapter.id] })),
    { slug: ['lab'] },
    { slug: ['problems'] },
    ...archProblems.map((problem) => ({ slug: ['problems', problem.id] })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { first, second } = validateSlug(slug);

  let title = 'Computer Architecture (CPU, Caches, RISC-V) - CSCosmos';
  let description =
    'A microarchitecture curriculum: instruction pipelining, hazards and forwarding, branch prediction, superscalar execution, caches, memory hierarchy, MESI coherence, and a RISC-V case study.';
  let suffix = '';

  if (first === 'learn' && second) {
    const chapter = getArchChapter(second);
    if (chapter) {
      title = `${chapter.title} | ARCH // COSMOS - CSCosmos`;
      description = `${chapter.summary} Lesson ${chapter.number} of the Computer Architecture curriculum.`;
      suffix = `/learn/${chapter.id}`;
    }
  } else if (first === 'learn') {
    title = `Computer Architecture Curriculum (${archChapters.length} Lessons) - CSCosmos`;
    description = `All ${archChapters.length} lessons of the Computer Architecture curriculum, with worked examples, common traps, and quick checks.`;
    suffix = '/learn';
  } else if (first === 'lab') {
    title = 'Computer Architecture Labs (Pipeline, Cache, Branch, MESI, RISC-V) - CSCosmos';
    description = 'Interactive workbench: pipeline stepper, cache simulator, branch predictor, MESI coherence explorer, and RISC-V codec.';
    suffix = '/lab';
  } else if (first === 'problems' && second) {
    const problem = getArchProblem(second);
    if (problem) {
      title = `${problem.title} | ARCH Practice - CSCosmos`;
      description = problem.prompt;
      suffix = `/problems/${problem.id}`;
    }
  } else if (first === 'problems') {
    title = 'Computer Architecture Practice Drills - CSCosmos';
    description = 'Pipeline cycles, cache splits, predictor traces, MESI sequences, and RISC-V encodings for the Computer Architecture curriculum.';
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

export default async function ComputerArchitecturePage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  validateSlug(slug);
  return <EngineMount slug={slug || []} />;
}

export function generateStaticParams() {
  return selectEngineStaticParams('computer-architecture', generateAllStaticParams());
}
