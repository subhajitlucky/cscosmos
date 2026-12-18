import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import '@/components/visualizers/sqlcosmos/styles.css';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Navbar } from '@/components/visualizers/sqlcosmos/components/Navbar';
import { Footer } from '@/components/visualizers/sqlcosmos/components/Footer';
import Home from '@/components/visualizers/sqlcosmos/pages/Home';
import Concepts from '@/components/visualizers/sqlcosmos/pages/Concepts';
import ConceptDetail from '@/components/visualizers/sqlcosmos/pages/ConceptDetail';
import IndexLab from '@/components/visualizers/sqlcosmos/pages/IndexLab';
import ExplainLab from '@/components/visualizers/sqlcosmos/pages/ExplainLab';
import JoinsLab from '@/components/visualizers/sqlcosmos/pages/JoinsLab';
import Playground from '@/components/visualizers/sqlcosmos/pages/Playground';
import Problems from '@/components/visualizers/sqlcosmos/pages/Problems';
import Flashcards from '@/components/visualizers/sqlcosmos/pages/Flashcards';
import CheatSheet from '@/components/visualizers/sqlcosmos/pages/CheatSheet';
import Learn from '@/components/visualizers/sqlcosmos/pages/Learn';
import ProblemDetail from '@/components/visualizers/sqlcosmos/pages/ProblemDetail';
import { SQL_PROBLEMS } from '@/components/visualizers/sqlcosmos/data/problems';
import { SQL_TOPICS } from '@/components/visualizers/sqlcosmos/data/topics';

const CANONICAL_BASE = 'https://cscosmos.vercel.app/fullstack/sqlcosmos';

function generateAllStaticParams() {
  const params: { slug: string[] }[] = [
    { slug: [] },
    { slug: ['learn'] },
    { slug: ['concepts'] },
    { slug: ['index-lab'] },
    { slug: ['explain-lab'] },
    { slug: ['joins-lab'] },
    { slug: ['playground'] },
    { slug: ['problems'] },
    { slug: ['flashcards'] },
    { slug: ['cheatsheet'] },
  ];

  SQL_TOPICS.forEach((topic) => {
    params.push({ slug: ['concepts', topic.id] });
  });

  SQL_PROBLEMS.forEach((problem) => {
    params.push({ slug: ['problems', problem.id] });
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
      const topic = SQL_TOPICS.find((t) => t.id === second);
      if (topic) {
        return {
          title: `${topic.title} | SQLCosmos - CSCosmos`,
          description: topic.summary,
          alternates: { canonical: `${CANONICAL_BASE}/concepts/${topic.id}` },
          openGraph: {
            title: `${topic.title} | SQLCosmos`,
            description: topic.summary,
            url: `${CANONICAL_BASE}/concepts/${topic.id}`,
          },
        };
      }
    }
    return {
      title: 'SQL & Database Architecture Concepts | SQLCosmos - CSCosmos',
      description: '50 comprehensive lessons from SQL DDL, constraints, and aggregations to B+ Tree page traversals, MVCC, and table partitioning.',
      alternates: { canonical: `${CANONICAL_BASE}/concepts` },
    };
  }

  if (first === 'learn' && !second) {
    return {
      title: 'SQL Relational Ledger Learning Path (50 Chapters) | SQLCosmos - CSCosmos',
      description:
        'Follow five archival chapters from relational foundations and B+ tree indexes to query optimization, transactions, and storage architecture.',
      alternates: { canonical: `${CANONICAL_BASE}/learn` },
      openGraph: {
        title: 'SQL Relational Ledger Learning Path | SQLCosmos',
        description: 'A five-chapter database engineering curriculum with labs and 100 practice challenges.',
        url: `${CANONICAL_BASE}/learn`,
      },
    };
  }

  if (first === 'problems' && second) {
    const problem = SQL_PROBLEMS.find((item) => item.id === second);
    if (problem) {
      return {
        title: `${problem.title} | SQL Practice | SQLCosmos - CSCosmos`,
        description: `${problem.description} Practice ${problem.difficulty.toLowerCase()} SQL with live in-memory evaluation.`,
        alternates: { canonical: `${CANONICAL_BASE}/problems/${problem.id}` },
        openGraph: {
          title: `${problem.title} | SQLCosmos Practice`,
          description: problem.description,
          url: `${CANONICAL_BASE}/problems/${problem.id}`,
        },
      };
    }
  }

  const routeMeta: Record<string, { title: string; desc: string }> = {
    'index-lab': {
      title: 'B+ Tree Index Lab | SQLCosmos - CSCosmos',
      desc: 'Interactive deep-dive into Root, Branch, Leaf page structures, and Heap tuple pointers.',
    },
    'explain-lab': {
      title: 'EXPLAIN ANALYZE Cost Optimizer Lab | SQLCosmos - CSCosmos',
      desc: 'Interactive evaluation of Seq Scan, Index Scan, Index-Only Scan, and Bitmap Index Scan execution plans.',
    },
    'joins-lab': {
      title: 'SQL Physical Joins Engine | SQLCosmos - CSCosmos',
      desc: 'Interactive evaluation of Nested Loop Join, Hash Join (Build & Probe phases), and Merge Join lockstep traversal.',
    },
    'playground': {
      title: 'Interactive SQL Playground | SQLCosmos - CSCosmos',
      desc: 'In-browser relational engine evaluating SQL queries against in-memory tables.',
    },
    'problems': {
      title: 'SQL Practice Problems & Challenges | SQLCosmos - CSCosmos',
      desc: 'Solve interactive SQL query challenges against in-memory schemas with automated unit verification.',
    },
    'flashcards': {
      title: 'Senior Database Engineering Flashcards | SQLCosmos - CSCosmos',
      desc: '50 high-yield database engineering questions covering B+ Trees, Leftmost Prefix, MVCC, and write skew.',
    },
    'cheatsheet': {
      title: 'SQL Performance & Analytics Cheat Sheet | SQLCosmos - CSCosmos',
      desc: 'Production recipes for covering indexes, window functions, recursive CTEs, and concurrent materialized views.',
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
    title: 'SQL Visualizer: Queries, Indexes & Storage Engine | CSCosmos',
    description: 'Master relational database architecture: B+ Tree page traversals, Leftmost Prefix rule, EXPLAIN plans, MVCC tuple headers, and 50 in-depth lessons.',
    alternates: { canonical: CANONICAL_BASE },
    openGraph: {
      title: 'SQL Visualizer: Queries, Indexes & Storage Engine | CSCosmos',
      description: 'Master relational database architecture: B+ Tree page traversals, Leftmost Prefix rule, EXPLAIN plans, MVCC tuple headers, and 50 in-depth lessons.',
      url: CANONICAL_BASE,
    },
  };
}

export default async function SqlCosmosPage({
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
      if (!SQL_TOPICS.some((topic) => topic.id === second)) notFound();
      content = <ConceptDetail topicId={second} />;
    } else {
      content = <Concepts />;
    }
  } else if (first === 'learn') {
    if (second) notFound();
    content = <Learn />;
  } else if (first === 'index-lab') {
    if (second) notFound();
    content = <IndexLab />;
  } else if (first === 'explain-lab') {
    if (second) notFound();
    content = <ExplainLab />;
  } else if (first === 'joins-lab') {
    if (second) notFound();
    content = <JoinsLab />;
  } else if (first === 'playground') {
    if (second) notFound();
    content = <Playground />;
  } else if (first === 'problems') {
    if (second) {
      if (!SQL_PROBLEMS.some((problem) => problem.id === second)) notFound();
      content = <ProblemDetail problemId={second} />;
    } else {
      content = <Problems />;
    }
  } else if (first === 'flashcards') {
    if (second) notFound();
    content = <Flashcards />;
  } else if (first === 'cheatsheet') {
    if (second) notFound();
    content = <CheatSheet />;
  } else if (first !== '') {
    notFound();
  }

  return (
    <div className="sqlcosmos-root min-h-screen flex flex-col bg-background text-foreground transition-colors">
      <Navbar />
      <main className="flex-1 w-full">{content}</main>
      <Footer />
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('sqlcosmos', generateAllStaticParams());
}
