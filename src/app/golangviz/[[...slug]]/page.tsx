import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import EngineMount from './EngineMount';
import { allConcepts } from '@/components/visualizers/golangviz/data/concepts-data';

export function generateStaticParams() {
  const conceptRoutes = allConcepts.map((concept) => ({
    slug: ['concepts', concept.slug],
  }));

  return [
    { slug: [] },
    { slug: ['path'] },
    { slug: ['playground'] },
    { slug: ['cheatsheet'] },
    { slug: ['labs'] },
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
