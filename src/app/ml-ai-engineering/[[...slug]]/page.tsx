import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import React from 'react';
import { notFound } from 'next/navigation';
import '@/components/visualizers/mlai/styles.css';
import { buildOgImageDescriptor } from '@/lib/og';
import { Navbar } from '@/components/visualizers/mlai/components/Navbar';
import { Footer } from '@/components/visualizers/mlai/components/Footer';
import HomePage from '@/components/visualizers/mlai/pages/HomePage';
import LearnPage from '@/components/visualizers/mlai/pages/LearnPage';
import ConceptsPage from '@/components/visualizers/mlai/pages/ConceptsPage';
import ConceptDetailPage from '@/components/visualizers/mlai/pages/ConceptDetailPage';
import LabsPage from '@/components/visualizers/mlai/pages/LabsPage';
import LabPage from '@/components/visualizers/mlai/pages/LabPage';
import ProblemsPage from '@/components/visualizers/mlai/pages/ProblemsPage';
import ProblemDetailPage from '@/components/visualizers/mlai/pages/ProblemDetailPage';
import FlashcardsPage from '@/components/visualizers/mlai/pages/FlashcardsPage';
import CheatSheetPage from '@/components/visualizers/mlai/pages/CheatSheetPage';
import { CONCEPTS, getConcept } from '@/components/visualizers/mlai/data/concepts';
import {
  MLAI_PROBLEMS,
  getMlaiProblem,
} from '@/components/visualizers/mlai/data/problems';
import { MLAI_LABS, getLabMeta } from '@/components/visualizers/mlai/lib/routes';

const CANONICAL_BASE = '/ai/ml-ai-engineering';

function pageMetadata(
  title: string,
  description: string,
  suffix: string,
): Metadata {
  const canonical = `${CANONICAL_BASE}${suffix}`;
  const ogImage = buildOgImageDescriptor(
    { title, subtitle: description, kind: suffix === '' ? 'topic' : 'lesson' },
    title,
  );
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'CSCosmos',
      type: 'website',
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

function generateAllStaticParams() {
  return [
    { slug: [] },
    { slug: ['learn'] },
    { slug: ['concepts'] },
    ...CONCEPTS.map((concept) => ({ slug: ['concepts', concept.id] })),
    { slug: ['labs'] },
    { slug: ['lab'] },
    ...MLAI_LABS.map((lab) => ({ slug: ['labs', lab.id] })),
    { slug: ['playground'] },
    { slug: ['problems'] },
    ...MLAI_PROBLEMS.map((problem) => ({ slug: ['problems', problem.id] })),
    { slug: ['flashcards'] },
    { slug: ['cheatsheet'] },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const segments = slug ?? [];
  const first = segments[0] ?? '';
  const second = segments[1] ?? '';
  if (segments.length > 2) notFound();

  if (segments.length === 0) {
    return pageMetadata(
      'ML/AI Engineering — From First Gradient to Production AI | CSCosmos',
      'A hands-on ML/AI engineering curriculum: 30 dossiers across framing/data, classical ML, deep learning, LLM/RAG/agents, and production MLOps, with four real interactive labs, 12 incident files, recall cards, and recipes.',
      '',
    );
  }
  if (first === 'learn' && segments.length === 1) {
    return pageMetadata(
      'Guided Path — ML/AI Engineering | CSCosmos',
      'Five chapters, 30 dossiers, local review progress, and chapter checkpoints from problem framing to ML system design.',
      '/learn',
    );
  }
  if (first === 'concepts' && segments.length === 1) {
    return pageMetadata(
      'Curriculum Library — ML/AI Engineering | CSCosmos',
      'Search 30 ML/AI engineering dossiers across data, models, deep learning, LLMs, and MLOps with local progress.',
      '/concepts',
    );
  }
  if (first === 'concepts' && segments.length === 2) {
    const concept = getConcept(second);
    if (!concept) notFound();
    return pageMetadata(
      `${concept.title} — ML/AI Engineering | CSCosmos`,
      concept.summary,
      `/concepts/${concept.id}`,
    );
  }
  if (first === 'labs' && segments.length === 1) {
    return pageMetadata(
      'Interactive Labs — ML/AI Engineering | CSCosmos',
      'Four real local labs: neural-network training, classification metrics and thresholds, RAG retrieval workbench, and serving/GPU cost planning.',
      '/labs',
    );
  }
  if (first === 'lab' && segments.length === 1) {
    return pageMetadata(
      'Training Run Lab — ML/AI Engineering | CSCosmos',
      'Train a real 2-layer neural network in your browser with backpropagation, learning-rate and regularization controls.',
      '/labs/training',
    );
  }
  if (first === 'labs' && segments.length === 2) {
    const lab = getLabMeta(second);
    if (!lab) notFound();
    return pageMetadata(
      `${lab.title} — ML/AI Engineering | CSCosmos`,
      lab.summary,
      `/labs/${lab.id}`,
    );
  }
  if (first === 'playground' && segments.length === 1) {
    return pageMetadata(
      'Labs — ML/AI Engineering | CSCosmos',
      'Open the interactive ML/AI engineering labs.',
      '/labs',
    );
  }
  if (first === 'problems' && segments.length === 1) {
    return pageMetadata(
      'Incident Desk — ML/AI Engineering | CSCosmos',
      'Diagnose 12 realistic ML/AI production incidents: leakage, skew, imbalance, training instability, broken RAG, runaway agents, drift, cost spikes, and prompt injection.',
      '/problems',
    );
  }
  if (first === 'problems' && segments.length === 2) {
    const problem = getMlaiProblem(second);
    if (!problem) notFound();
    return pageMetadata(
      `${problem.title} — ML/AI Engineering | CSCosmos`,
      `${problem.situation} Evidence, diagnosis, and fix playbook.`,
      `/problems/${problem.id}`,
    );
  }
  if (first === 'flashcards' && segments.length === 1) {
    return pageMetadata(
      'Recall Cards — ML/AI Engineering | CSCosmos',
      '18 keyboard-friendly recall cards spanning data, evaluation, deep learning, LLMs, and production ML.',
      '/flashcards',
    );
  }
  if (first === 'cheatsheet' && segments.length === 1) {
    return pageMetadata(
      'Recipe Book — ML/AI Engineering | CSCosmos',
      '18 copy-ready snippets for leakage-free training, evaluation, LLM/RAG/agents, serving, drift, and rollouts.',
      '/cheatsheet',
    );
  }
  notFound();
}

export default async function MlAiEngineeringPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const segments = slug ?? [];
  const first = segments[0] ?? '';
  const second = segments[1] ?? '';
  if (segments.length > 2) notFound();

  let content: React.ReactNode = <HomePage />;

  if (segments.length === 0) {
    content = <HomePage />;
  } else if (first === 'learn' && segments.length === 1) {
    content = <LearnPage />;
  } else if (first === 'concepts' && segments.length === 1) {
    content = <ConceptsPage />;
  } else if (first === 'concepts' && segments.length === 2) {
    if (!second || !getConcept(second)) notFound();
    content = <ConceptDetailPage conceptId={second} />;
  } else if (first === 'labs' && segments.length === 1) {
    content = <LabsPage />;
  } else if (first === 'lab' && segments.length === 1) {
    content = <LabPage labId="training" />;
  } else if (first === 'labs' && segments.length === 2) {
    const lab = getLabMeta(second);
    if (!lab) notFound();
    content = <LabPage labId={lab.id} />;
  } else if (first === 'playground' && segments.length === 1) {
    content = <LabsPage />;
  } else if (first === 'problems' && segments.length === 1) {
    content = <ProblemsPage />;
  } else if (first === 'problems' && segments.length === 2) {
    if (!second || !getMlaiProblem(second)) notFound();
    content = <ProblemDetailPage problemId={second} />;
  } else if (first === 'flashcards' && segments.length === 1) {
    content = <FlashcardsPage />;
  } else if (first === 'cheatsheet' && segments.length === 1) {
    content = <CheatSheetPage />;
  } else {
    notFound();
  }

  return (
    <div className="mlai-root">
      <div className="ml-shell">
        <Navbar />
        <main className="ml-main ml-graph-surface">{content}</main>
        <Footer />
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('ml-ai-engineering', generateAllStaticParams());
}
