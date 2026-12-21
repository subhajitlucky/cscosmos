import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import React from 'react';
import { notFound } from 'next/navigation';
import '@/components/visualizers/k8scosmos/styles.css';
import { buildOgImageDescriptor } from '@/lib/og';
import { Navbar } from '@/components/visualizers/k8scosmos/components/Navbar';
import { Footer } from '@/components/visualizers/k8scosmos/components/Footer';
import Home from '@/components/visualizers/k8scosmos/pages/Home';
import Learn from '@/components/visualizers/k8scosmos/pages/Learn';
import Concepts from '@/components/visualizers/k8scosmos/pages/Concepts';
import ConceptDetail from '@/components/visualizers/k8scosmos/pages/ConceptDetail';
import Labs from '@/components/visualizers/k8scosmos/pages/Labs';
import Lab from '@/components/visualizers/k8scosmos/pages/Lab';
import Playground from '@/components/visualizers/k8scosmos/pages/Playground';
import Problems from '@/components/visualizers/k8scosmos/pages/Problems';
import ProblemDetail from '@/components/visualizers/k8scosmos/pages/ProblemDetail';
import Flashcards from '@/components/visualizers/k8scosmos/pages/Flashcards';
import CheatSheet from '@/components/visualizers/k8scosmos/pages/CheatSheet';
import {
  K8S_TOPICS,
  getK8sTopic,
} from '@/components/visualizers/k8scosmos/data/topics';
import {
  K8S_PROBLEMS,
  getK8sProblem,
} from '@/components/visualizers/k8scosmos/data/problems';

const CANONICAL_BASE = '/devops/k8scosmos';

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
    ...K8S_TOPICS.map((topic) => ({ slug: ['concepts', topic.id] })),
    { slug: ['labs'] },
    { slug: ['lab'] },
    { slug: ['playground'] },
    { slug: ['problems'] },
    ...K8S_PROBLEMS.map((problem) => ({ slug: ['problems', problem.id] })),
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
      'K8sCosmos — Kubernetes Control Tower, Scheduler & Operations | CSCosmos',
      'Trace Kubernetes from kubectl apply to etcd, scheduler filters and scores, placement rules, workloads, and evidence-first production debugging. 28 dossiers, live scheduler lab, incidents, and kubectl runbook.',
      '',
    );
  }

  if (first === 'learn' && segments.length === 1) {
    return pageMetadata(
      'Guided Path — K8sCosmos',
      'Four Kubernetes sectors, 28 dossiers, a local review log, and sector clearance gates. No account or cluster required.',
      '/learn',
    );
  }

  if (first === 'concepts' && segments.length === 1) {
    return pageMetadata(
      'Dossier Index — K8sCosmos',
      'Search 28 Kubernetes control-plane, scheduling, placement policy, and operations dossiers with local review progress.',
      '/concepts',
    );
  }

  if (first === 'concepts' && segments.length === 2) {
    const topic = getK8sTopic(second);
    if (!topic) notFound();
    return pageMetadata(`${topic.title} — K8sCosmos`, topic.summary, `/concepts/${topic.id}`);
  }

  if (first === 'labs' && segments.length === 1) {
    return pageMetadata(
      'Labs — K8sCosmos',
      'Scheduler Flight Deck, kubectl Field Terminal, and the Kubernetes networking bridge lab. Simulate without a cluster.',
      '/labs',
    );
  }

  if (first === 'lab' && segments.length === 1) {
    return pageMetadata(
      'Scheduler Flight Deck — K8sCosmos',
      'Run kube-scheduler filter and score plugins against live nodes, trigger preemption, and inspect every rejection reason.',
      '/lab',
    );
  }

  if (first === 'playground' && segments.length === 1) {
    return pageMetadata(
      'kubectl Field Terminal — K8sCosmos',
      'Practice guided kubectl commands against a realistic simulated cluster with explanations and copy-ready output.',
      '/playground',
    );
  }

  if (first === 'problems' && segments.length === 1) {
    return pageMetadata(
      'Incident Desk — K8sCosmos',
      'Diagnose 12 Kubernetes production failures from scheduler events, node capacity, probes, and evidence-first fixes.',
      '/problems',
    );
  }

  if (first === 'problems' && segments.length === 2) {
    const problem = getK8sProblem(second);
    if (!problem) notFound();
    return pageMetadata(
      `${problem.title} — K8sCosmos`,
      `${problem.situation} Evidence, diagnosis, and fix.`,
      `/problems/${problem.id}`,
    );
  }

  if (first === 'flashcards' && segments.length === 1) {
    return pageMetadata(
      'Flight Cards — K8sCosmos',
      '16 keyboard-driven Kubernetes recall cards covering control plane, scheduling, placement rules, workloads, and operations.',
      '/flashcards',
    );
  }

  if (first === 'cheatsheet' && segments.length === 1) {
    return pageMetadata(
      'kubectl Runbook — K8sCosmos',
      'Copy-ready kubectl recipes for cluster inspection, placement controls, scheduling triage, rollouts, drains, and autoscaling diagnosis.',
      '/cheatsheet',
    );
  }

  notFound();
}

export default async function K8sCosmosPage({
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
  } else if (first === 'learn' && segments.length === 1) {
    content = <Learn />;
  } else if (first === 'concepts' && segments.length === 1) {
    content = <Concepts />;
  } else if (first === 'concepts' && segments.length === 2) {
    if (!second || !getK8sTopic(second)) notFound();
    content = <ConceptDetail topicId={second} />;
  } else if (first === 'labs' && segments.length === 1) {
    content = <Labs />;
  } else if (first === 'lab' && segments.length === 1) {
    content = <Lab />;
  } else if (first === 'playground' && segments.length === 1) {
    content = <Playground />;
  } else if (first === 'problems' && segments.length === 1) {
    content = <Problems />;
  } else if (first === 'problems' && segments.length === 2) {
    if (!second || !getK8sProblem(second)) notFound();
    content = <ProblemDetail problemId={second} />;
  } else if (first === 'flashcards' && segments.length === 1) {
    content = <Flashcards />;
  } else if (first === 'cheatsheet' && segments.length === 1) {
    content = <CheatSheet />;
  } else {
    notFound();
  }

  return (
    <div className="k8scosmos-root">
      <div className="k8-shell">
        <Navbar />
        <main className="k8-main">{content}</main>
        <Footer />
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('k8scosmos', generateAllStaticParams());
}
