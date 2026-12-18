import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import { getEngineMetadata } from '@/lib/topic-metadata';
import React from 'react';
import '@/components/visualizers/nodecosmos/styles.css';
import { notFound } from 'next/navigation';
import { Navbar } from '@/components/visualizers/nodecosmos/components/Navbar';
import { Footer } from '@/components/visualizers/nodecosmos/components/Footer';
import Home from '@/components/visualizers/nodecosmos/pages/Home';
import Concepts from '@/components/visualizers/nodecosmos/pages/Concepts';
import ConceptDetail from '@/components/visualizers/nodecosmos/pages/ConceptDetail';
import EventLoopLab from '@/components/visualizers/nodecosmos/pages/EventLoopLab';
import StreamsLab from '@/components/visualizers/nodecosmos/pages/StreamsLab';
import ThreadPoolLab from '@/components/visualizers/nodecosmos/pages/ThreadPoolLab';
import Playground from '@/components/visualizers/nodecosmos/pages/Playground';
import Flashcards from '@/components/visualizers/nodecosmos/pages/Flashcards';
import CheatSheet from '@/components/visualizers/nodecosmos/pages/CheatSheet';
import MemoryLab from '@/components/visualizers/nodecosmos/pages/MemoryLab';
import Lab from '@/components/visualizers/nodecosmos/pages/Lab';
import Problems from '@/components/visualizers/nodecosmos/pages/Problems';
import ProblemDetail from '@/components/visualizers/nodecosmos/pages/ProblemDetail';
import Learn from '@/components/visualizers/nodecosmos/pages/Learn';
import { NODE_TOPICS } from '@/components/visualizers/nodecosmos/data/topics';
import { NODE_PROBLEMS } from '@/components/visualizers/nodecosmos/data/problems';

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['concepts'] },
    { slug: ['learn'] },
    { slug: ['lab'] },
    { slug: ['problems'] },
    { slug: ['event-loop'] },
    { slug: ['streams-lab'] },
    { slug: ['thread-pool'] },
    { slug: ['playground'] },
    { slug: ['flashcards'] },
    { slug: ['cheatsheet'] },
    { slug: ['memory-lab'] },
  ];

  NODE_TOPICS.forEach((topic) => {
    params.push({ slug: ['concepts', topic.id] });
  });

  NODE_PROBLEMS.forEach((problem) => {
    params.push({ slug: ['problems', String(problem.id)] });
  });

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  return getEngineMetadata('nodecosmos', params);
}

export default async function NodeCosmosPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const first = slug && slug.length > 0 ? slug[0] : '';
  const second = slug && slug.length > 1 ? slug[1] : '';
  if (slug && slug.length > 2) notFound();

  let content = <Home />;

  if (first === 'concepts') {
    if (second) {
      content = <ConceptDetail topicId={second} />;
    } else {
      content = <Concepts />;
    }
  } else if (first === 'learn') {
    if (second) notFound();
    content = <Learn />;
  } else if (first === 'lab') {
    if (second) notFound();
    content = <Lab />;
  } else if (first === 'problems') {
    if (second) {
      if (!NODE_PROBLEMS.some((problem) => String(problem.id) === second)) notFound();
      content = <ProblemDetail problemId={second} />;
    } else {
      content = <Problems />;
    }
  } else if (first === 'event-loop') {
    content = <EventLoopLab />;
  } else if (first === 'streams-lab') {
    content = <StreamsLab />;
  } else if (first === 'thread-pool') {
    content = <ThreadPoolLab />;
  } else if (first === 'playground') {
    content = <Playground />;
  } else if (first === 'flashcards') {
    content = <Flashcards />;
  } else if (first === 'cheatsheet') {
    content = <CheatSheet />;
  } else if (first === 'memory-lab') {
    content = <MemoryLab />;
  } else if (first !== '') {
    notFound();
  }

  if (
    first &&
    first !== 'concepts' &&
    first !== 'problems' &&
    ['lab', 'learn', 'event-loop', 'streams-lab', 'thread-pool', 'playground', 'flashcards', 'cheatsheet', 'memory-lab'].includes(first) &&
    second
  ) {
    notFound();
  }

  return (
    <div className="nodecosmos-root min-h-screen flex flex-col bg-background text-foreground transition-colors">
      <Navbar />
      <main className="flex-1 w-full">{content}</main>
      <Footer />
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('nodecosmos', generateAllStaticParams());
}
