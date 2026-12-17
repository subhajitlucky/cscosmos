import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EngineMount from './EngineMount';
import { memChapters, getMemChapter } from '@/components/visualizers/memviz/data/curriculum';
import { memProblems, getMemProblem } from '@/components/visualizers/memviz/data/problems';

const CANONICAL_BASE = '/corecs/memory-allocators';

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
    if (second && !getMemChapter(second)) notFound();
    return { first, second };
  }

  if (first === 'lab') {
    if (second) notFound();
    return { first, second };
  }

  if (first === 'problems') {
    if (second && !getMemProblem(second)) notFound();
    return { first, second };
  }

  notFound();
}

export const dynamicParams = true;

function generateAllStaticParams() {
  return [
    { slug: [] },
    { slug: ['learn'] },
    ...memChapters.map((chapter) => ({ slug: ['learn', chapter.id] })),
    { slug: ['lab'] },
    { slug: ['problems'] },
    ...memProblems.map((problem) => ({ slug: ['problems', problem.id] })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { first, second } = validateSlug(slug);

  let title = 'Memory Allocators & Heap Management (Malloc, Bins, Fragmentation) - CSCosmos';
  let description =
    'Inside malloc: heap anatomy, the tcache-to-mmap bin ladder, fragmentation, split and coalesce surgery, the mmap threshold, and thread arenas — simulated live.';
  let suffix = '';

  if (first === 'learn' && second) {
    const chapter = getMemChapter(second);
    if (chapter) {
      title = `${chapter.title} | MEM // COSMOS - CSCosmos`;
      description = `${chapter.summary} Lesson ${chapter.number} of the Memory Allocators curriculum.`;
      suffix = `/learn/${chapter.id}`;
    }
  } else if (first === 'learn') {
    title = `Memory Allocators Curriculum (${memChapters.length} Lessons) - CSCosmos`;
    description = `All ${memChapters.length} lessons of the Memory Allocators curriculum, with worked examples, common traps, and quick checks.`;
    suffix = '/learn';
  } else if (first === 'lab') {
    title = 'Memory Allocator Labs (Heap Map, Bin Routing, Threshold & Arenas) - CSCosmos';
    description = 'Interactive workbench: live heap grid with fragmentation chart, allocator routing ladder, and the mmap threshold with arena contention.';
    suffix = '/lab';
  } else if (first === 'problems' && second) {
    const problem = getMemProblem(second);
    if (problem) {
      title = `${problem.title} | MEM Practice - CSCosmos`;
      description = problem.prompt;
      suffix = `/problems/${problem.id}`;
    }
  } else if (first === 'problems') {
    title = 'Memory Allocator Practice Drills - CSCosmos';
    description = 'Bin routing, fragmentation arithmetic, split/coalesce surgery, mmap thresholds, and arena contention drills.';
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

export default async function MemoryAllocatorsPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  validateSlug(slug);
  return <EngineMount slug={slug || []} />;
}

export function generateStaticParams() {
  return selectEngineStaticParams('memory-allocators', generateAllStaticParams());
}
