import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import React from 'react';
import '@/components/visualizers/apiviz/styles.css';
import { notFound } from 'next/navigation';
import { Layout } from '@/components/visualizers/apiviz/components/Layout';
import { Home } from '@/components/visualizers/apiviz/pages/Home';
import { LearningPath } from '@/components/visualizers/apiviz/pages/LearningPath';
import { TopicDetail } from '@/components/visualizers/apiviz/pages/TopicDetail';
import Concepts from '@/components/visualizers/apiviz/pages/Concepts';
import ConceptDetail from '@/components/visualizers/apiviz/pages/ConceptDetail';
import { Playground } from '@/components/visualizers/apiviz/pages/Playground';
import { About } from '@/components/visualizers/apiviz/pages/About';
import DataLoaderLab from '@/components/visualizers/apiviz/pages/DataLoaderLab';
import GraphqlLab from '@/components/visualizers/apiviz/pages/GraphqlLab';
import IdempotencyLab from '@/components/visualizers/apiviz/pages/IdempotencyLab';
import ProtocolsLab from '@/components/visualizers/apiviz/pages/ProtocolsLab';
import Flashcards from '@/components/visualizers/apiviz/pages/Flashcards';
import CheatSheet from '@/components/visualizers/apiviz/pages/CheatSheet';
import Problems from '@/components/visualizers/apiviz/pages/Problems';
import { learningPath } from '@/components/visualizers/apiviz/data/learning-path';
import { API_TOPICS } from '@/components/visualizers/apiviz/data/topics';

const LAB_ROUTES = new Set([
  'protocols-lab',
  'graphql-lab',
  'dataloader-lab',
  'idempotency-lab',
]);

const TOOL_ROUTES = new Set(['flashcards', 'cheatsheet', 'playground', 'problems', 'about']);

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['learn'] },
    { slug: ['problems'] },
    { slug: ['concepts'] },
    { slug: ['playground'] },
    { slug: ['about'] },
    { slug: ['protocols-lab'] },
    { slug: ['graphql-lab'] },
    { slug: ['dataloader-lab'] },
    { slug: ['idempotency-lab'] },
    { slug: ['flashcards'] },
    { slug: ['cheatsheet'] },
  ];

  learningPath.flatMap((domain) => domain.topics).forEach((topic) => {
    params.push({ slug: ['learn', topic.id] });
  });

  API_TOPICS.forEach((topic) => {
    params.push({ slug: ['concepts', topic.id] });
  });

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('apiviz', params);
}

export default async function ApiVizPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const segments = slug ?? [];
  const first = segments[0] ?? '';
  const second = segments[1] ?? '';

  if (segments.length > 2) notFound();

  let content = <Home />;

  if (segments.length === 0) {
    content = <Home />;
  } else if (first === 'learn') {
    if (second) {
      const exists = learningPath.some((domain) =>
        domain.topics.some((topic) => topic.id === second),
      );
      if (!exists || segments.length > 2) notFound();
      content = <TopicDetail topicId={second} />;
    } else {
      content = <LearningPath />;
    }
  } else if (first === 'concepts') {
    if (second) {
      if (!API_TOPICS.some((topic) => topic.id === second)) notFound();
      content = <ConceptDetail topicId={second} />;
    } else {
      content = <Concepts />;
    }
  } else if (first === 'protocols-lab') {
    content = <ProtocolsLab />;
  } else if (first === 'graphql-lab') {
    content = <GraphqlLab />;
  } else if (first === 'dataloader-lab') {
    content = <DataLoaderLab />;
  } else if (first === 'idempotency-lab') {
    content = <IdempotencyLab />;
  } else if (first === 'flashcards') {
    content = <Flashcards />;
  } else if (first === 'cheatsheet') {
    content = <CheatSheet />;
  } else if (first === 'problems') {
    content = <Problems />;
  } else if (first === 'playground') {
    content = <Playground />;
  } else if (first === 'about') {
    content = <About />;
  } else {
    notFound();
  }

  if ((LAB_ROUTES.has(first) || TOOL_ROUTES.has(first)) && segments.length > 1) {
    notFound();
  }

  return <Layout>{content}</Layout>;
}

export function generateStaticParams() {
  return selectEngineStaticParams('apiviz', generateAllStaticParams());
}
