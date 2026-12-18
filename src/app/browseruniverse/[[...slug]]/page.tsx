import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import AppShell from '@/components/visualizers/browseruniverse/components/layout/AppShell';
import HomePage from '@/components/visualizers/browseruniverse/pages/HomePage';
import LearnPage from '@/components/visualizers/browseruniverse/pages/learn/LearnPage';
import ProblemsPage from '@/components/visualizers/browseruniverse/pages/problems/ProblemsPage';
import TopicsPage from '@/components/visualizers/browseruniverse/pages/topics/TopicsPage';
import TopicDetailPage from '@/components/visualizers/browseruniverse/pages/topics/TopicDetailPage';
import TourPage from '@/components/visualizers/browseruniverse/pages/tour/TourPage';
import SandboxPage from '@/components/visualizers/browseruniverse/pages/sandbox/SandboxPage';
import AboutPage from '@/components/visualizers/browseruniverse/pages/about/AboutPage';
import { topics } from '@/components/visualizers/browseruniverse/data/topics';

function generateAllStaticParams() {
  const topicParams = topics.map((t) => ({ slug: ['topics', t.slug] }));

  return [
    { slug: [] },
    { slug: ['learn'] },
    { slug: ['topics'] },
    ...topicParams,
    { slug: ['problems'] },
    { slug: ['tour'] },
    { slug: ['sandbox'] },
    { slug: ['about'] },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('browseruniverse', params);
}

export default async function BrowserUniverseAppPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const segments = slug ?? [];
  const first = segments[0] ?? '';
  const second = segments[1] ?? '';

  let content = <HomePage />;

  if (segments.length === 0) {
    content = <HomePage />;
  } else if (first === 'topics') {
    if (segments.length === 1) {
      content = <TopicsPage />;
    } else if (segments.length === 2) {
      if (!topics.some((topic) => topic.slug === second)) notFound();
      content = <TopicDetailPage slug={second} />;
    } else {
      notFound();
    }
  } else if (first === 'learn') {
    if (segments.length !== 1) notFound();
    content = <LearnPage />;
  } else if (first === 'problems') {
    if (segments.length !== 1) notFound();
    content = <ProblemsPage />;
  } else if (first === 'tour') {
    if (segments.length !== 1) notFound();
    content = <TourPage />;
  } else if (first === 'sandbox') {
    if (segments.length !== 1) notFound();
    content = <SandboxPage />;
  } else if (first === 'about') {
    if (segments.length !== 1) notFound();
    content = <AboutPage />;
  } else {
    notFound();
  }

  return (
    <AppShell>
      <Suspense fallback={<div className="p-12 text-center text-sm text-slate-400">Loading BrowserUniverse...</div>}>
        {content}
      </Suspense>
    </AppShell>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('browseruniverse', generateAllStaticParams());
}
