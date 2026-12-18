import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import EngineMount from './EngineMount';
import { allConcepts } from '@/components/visualizers/golangviz/data/concepts-data';

function generateAllStaticParams() {
  const conceptRoutes = allConcepts.map((concept) => ({
    slug: ['concepts', concept.slug],
  }));

  return [
    { slug: [] },
    { slug: ['path'] },
    { slug: ['playground'] },
    { slug: ['cheatsheet'] },
    { slug: ['labs'] },
    { slug: ['problems'] },
    { slug: ['flashcards'] },
    { slug: ['pitfalls'] },
    ...conceptRoutes,
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('golangviz', params);
}

export default async function GolangVizPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug || [];

  return <EngineMount slug={slug} />;
}

export function generateStaticParams() {
  return selectEngineStaticParams('golangviz', generateAllStaticParams());
}
