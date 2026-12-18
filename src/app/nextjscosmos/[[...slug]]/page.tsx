import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import { allConceptsFlat } from '@/components/visualizers/nextjscosmos/lib/concepts-data';
import EngineMount from './EngineMount';

function generateAllStaticParams() {
  const routes = [
    { slug: [] },
    { slug: ['concepts'] },
    { slug: ['errors'] },
    { slug: ['problems'] },
    { slug: ['playground'] },
    ...allConceptsFlat.map(concept => ({
      slug: ['concepts', concept.slug],
    })),
  ];

  return routes;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('nextjscosmos', params);
}

export default async function NextJSCosmosPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const resolvedParams = await params;
  const slugArray = resolvedParams?.slug || [];

  return <EngineMount slug={slugArray} />;
}

export function generateStaticParams() {
  return selectEngineStaticParams('nextjscosmos', generateAllStaticParams());
}
