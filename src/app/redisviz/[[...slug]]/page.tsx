import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Navbar } from '@/components/visualizers/redisviz/components/Navbar';
import { Footer } from '@/components/visualizers/redisviz/components/Footer';
import Home from '@/components/visualizers/redisviz/pages/Home';
import Concepts from '@/components/visualizers/redisviz/pages/Concepts';
import ConceptDetail from '@/components/visualizers/redisviz/pages/ConceptDetail';
import Playground from '@/components/visualizers/redisviz/pages/Playground';
import Problems from '@/components/visualizers/redisviz/pages/Problems';
import StructureLab from '@/components/visualizers/redisviz/pages/StructureLab';
import TtlLab from '@/components/visualizers/redisviz/pages/TtlLab';
import CacheLab from '@/components/visualizers/redisviz/pages/CacheLab';
import Flashcards from '@/components/visualizers/redisviz/pages/Flashcards';
import CheatSheet from '@/components/visualizers/redisviz/pages/CheatSheet';
import { REDIS_TOPICS } from '@/components/visualizers/redisviz/data/topics';

const CANONICAL_BASE = 'https://cscosmos.vercel.app/fullstack/redisviz';

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['concepts'] },
    { slug: ['playground'] },
    { slug: ['problems'] },
    { slug: ['structure-lab'] },
    { slug: ['ttl-lab'] },
    { slug: ['cache-lab'] },
    { slug: ['flashcards'] },
    { slug: ['cheatsheet'] },
  ];

  REDIS_TOPICS.forEach((topic) => {
    params.push({ slug: ['concepts', topic.id] });
  });

  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const first = slug && slug.length > 0 ? slug[0] : '';
  const second = slug && slug.length > 1 ? slug[1] : '';

  if (first === 'concepts') {
    if (second) {
      const topic = REDIS_TOPICS.find((t) => t.id === second);
      if (topic) {
        return {
          title: `${topic.title} | RedisCosmos - CSCosmos`,
          description: topic.summary,
          alternates: { canonical: `${CANONICAL_BASE}/concepts/${topic.id}` },
          openGraph: {
            title: `${topic.title} | RedisCosmos`,
            description: topic.summary,
            url: `${CANONICAL_BASE}/concepts/${topic.id}`,
          },
        };
      }
    }
    return {
      title: 'In-Memory Data Structure Concepts | RedisCosmos - CSCosmos',
      description:
        '15 comprehensive lessons covering the single-threaded event loop, TTL sampling, encodings, skiplist rankings, eviction sampling, and cache stampede patterns.',
      alternates: { canonical: `${CANONICAL_BASE}/concepts` },
      openGraph: {
        title: 'In-Memory Data Structure Concepts | RedisCosmos',
        description: '15 comprehensive lessons on Redis internals and cache engineering.',
        url: `${CANONICAL_BASE}/concepts`,
      },
    };
  }

  const routeMeta: Record<string, { title: string; desc: string }> = {
    playground: {
      title: 'Interactive Redis Command Playground | RedisCosmos - CSCosmos',
      desc: 'Run real Redis commands against an in-browser simulated store with a live keyspace and structure inspector.',
    },
    problems: {
      title: 'Redis Command Practice Problems | RedisCosmos - CSCosmos',
      desc: 'Solve 18 hands-on Redis challenges — TTLs, hashes, queues, sets, leaderboards — validated against live store state.',
    },
    'structure-lab': {
      title: 'Data Structure Anatomy Lab | RedisCosmos - CSCosmos',
      desc: 'Step through hash buckets, listpack nodes, intsets, and skiplist lanes command by command.',
    },
    'ttl-lab': {
      title: 'TTL & Eviction Lab | RedisCosmos - CSCosmos',
      desc: 'Simulate lazy and active expiry, maxmemory sampling, and LRU/LFU/TTL eviction policies tick by tick.',
    },
    'cache-lab': {
      title: 'Cache Patterns Lab | RedisCosmos - CSCosmos',
      desc: 'Cache-aside under traffic: hit ratios, negative caching, stampede collapse, rebuild locks, and TTL jitter.',
    },
    flashcards: {
      title: 'Senior Redis Interview Flashcards | RedisCosmos - CSCosmos',
      desc: '24 staff-level questions on expiry sampling, encodings, eviction approximations, and cache failure modes.',
    },
    cheatsheet: {
      title: 'Redis Command Cheatsheet | RedisCosmos - CSCosmos',
      desc: 'Production recipes for strings, hashes, lists, sets, sorted sets, and the patterns behind locks and limiters.',
    },
  };

  if (first && routeMeta[first]) {
    return {
      title: routeMeta[first].title,
      description: routeMeta[first].desc,
      alternates: { canonical: `${CANONICAL_BASE}/${first}` },
      openGraph: {
        title: routeMeta[first].title,
        description: routeMeta[first].desc,
        url: `${CANONICAL_BASE}/${first}`,
      },
    };
  }

  return {
    title: 'RedisCosmos: Redis Commands, Data Structures, TTL & Cache Architecture | CSCosmos',
    description:
      'Master in-memory data structures: the single-threaded event loop, expiring keys, encodings, skiplist rankings, eviction sampling, and cache-aside patterns — all runnable in your browser.',
    alternates: { canonical: CANONICAL_BASE },
    openGraph: {
      title: 'RedisCosmos: Redis Commands, Data Structures, TTL & Cache Architecture | CSCosmos',
      description:
        'Master in-memory data structures: the single-threaded event loop, expiring keys, encodings, skiplist rankings, eviction sampling, and cache-aside patterns.',
      url: CANONICAL_BASE,
    },
  };
}

export default async function RedisCosmosPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const first = slug && slug.length > 0 ? slug[0] : '';
  const second = slug && slug.length > 1 ? slug[1] : '';

  let content = <Home />;

  if (first === 'concepts') {
    if (second) {
      content = <ConceptDetail topicId={second} />;
    } else {
      content = <Concepts />;
    }
  } else if (first === 'playground') {
    content = <Playground />;
  } else if (first === 'problems') {
    content = <Problems />;
  } else if (first === 'structure-lab') {
    content = <StructureLab />;
  } else if (first === 'ttl-lab') {
    content = <TtlLab />;
  } else if (first === 'cache-lab') {
    content = <CacheLab />;
  } else if (first === 'flashcards') {
    content = <Flashcards />;
  } else if (first === 'cheatsheet') {
    content = <CheatSheet />;
  } else if (first !== '') {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors selection:bg-rose-600/20 selection:text-rose-700 dark:selection:text-rose-300">
      <Navbar />
      <main className="flex-1 w-full">{content}</main>
      <Footer />
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('redisviz', generateAllStaticParams());
}
