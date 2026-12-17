import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import React, { Suspense } from 'react';
import EngineMount from './EngineMount';

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['concepts'] },
    { slug: ['playground'] },
  ];

  const topicIds = [
    'what-is-blockchain',
    'distributed-ledger',
    'transactions',
    'blocks',
    'block-headers',
    'block-body',
    'hash-linking',
    'genesis-block',
    'merkle-trees',
    'immutability',
    'forks',
  ];

  topicIds.forEach((id: string) => {
    params.push({ slug: ['concepts', id] });
    params.push({ slug: [id] });
  });

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('blockchainviz', params);
}

export default async function BlockchainVizPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const resolved = await params;
  return (
    <Suspense fallback={null}>
      <EngineMount slug={resolved?.slug || []} />
    </Suspense>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('blockchainviz', generateAllStaticParams());
}
