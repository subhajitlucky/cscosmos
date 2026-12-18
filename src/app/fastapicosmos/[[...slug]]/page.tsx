import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import '@/components/visualizers/fastapicosmos/styles.css';
import { Navbar } from '@/components/visualizers/fastapicosmos/components/Navbar';
import { Footer } from '@/components/visualizers/fastapicosmos/components/Footer';
import { Home } from '@/components/visualizers/fastapicosmos/pages/Home';
import { Learn } from '@/components/visualizers/fastapicosmos/pages/Learn';
import { TopicDetail } from '@/components/visualizers/fastapicosmos/pages/TopicDetail';
import { DiGraph } from '@/components/visualizers/fastapicosmos/pages/DiGraph';
import { AsyncLab } from '@/components/visualizers/fastapicosmos/pages/AsyncLab';
import { About } from '@/components/visualizers/fastapicosmos/pages/About';
import { Problems } from '@/components/visualizers/fastapicosmos/pages/Problems';
import { CheatSheet } from '@/components/visualizers/fastapicosmos/pages/CheatSheet';
import { fastApiTopics } from '@/components/visualizers/fastapicosmos/data/topics';

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['learn'] },
    { slug: ['di-graph'] },
    { slug: ['async-lab'] },
    { slug: ['problems'] },
    { slug: ['cheatsheet'] },
    { slug: ['about'] },
  ];

  fastApiTopics.forEach((topic) => {
    params.push({ slug: ['learn', topic.id] });
  });

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('fastapicosmos', params);
}

export default async function FastApiCosmosPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const first = slug && slug.length > 0 ? slug[0] : '';
  const second = slug && slug.length > 1 ? slug[1] : '';

  let content = <Home />;

  if (slug && slug.length > 2) notFound();

  if (first === 'learn') {
    if (second) {
      if (!fastApiTopics.some((topic) => topic.id === second)) notFound();
      content = <TopicDetail topicId={second} />;
    } else {
      content = <Learn />;
    }
  } else if (first === 'di-graph') {
    if (second) notFound();
    content = <DiGraph />;
  } else if (first === 'async-lab') {
    if (second) notFound();
    content = <AsyncLab />;
  } else if (first === 'problems') {
    if (second) notFound();
    content = <Problems />;
  } else if (first === 'cheatsheet') {
    if (second) notFound();
    content = <CheatSheet />;
  } else if (first === 'about') {
    if (second) notFound();
    content = <About />;
  } else if (first !== '') {
    notFound();
  }

  return (
    <div className="fastapicosmos-root">
      <Navbar />
      <main>
        <Suspense fallback={<div className="p-12 text-center font-mono text-xs text-[var(--fastapi-muted)]">Loading FASTAPI::COSMOS...</div>}>
          {content}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('fastapicosmos', generateAllStaticParams());
}
