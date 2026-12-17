import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import React from 'react';
import EngineMount from './EngineMount';

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['learn'] },
    { slug: ['concepts'] },
    { slug: ['playground'] },
    { slug: ['lab'] },
    
  ];

  const topicIds = ["why-p2p","nodes-peers","peer-discovery","gossip-basics","block-propagation","transaction-propagation","network-latency","duplicate-handling","network-partitions","dos-spam-mitigation","resilience-fault-tolerance","overlay-networks"];
  topicIds.forEach((id: string) => {
    params.push({ slug: ['learn', id] });
    params.push({ slug: ['concepts', id] });
    params.push({ slug: ['topic', id] });
    params.push({ slug: [id] });
  });

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('ptopblockchain', params);
}

export default async function PtopblockchainPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const resolved = await params;
  return <EngineMount slug={resolved?.slug || []} />;
}

export function generateStaticParams() {
  return selectEngineStaticParams('ptopblockchain', generateAllStaticParams());
}
