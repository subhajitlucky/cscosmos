import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import React from 'react';
import { notFound } from 'next/navigation';
import '@/components/visualizers/dockercosmos/styles.css';
import { buildOgImageDescriptor } from '@/lib/og';
import { Navbar } from '@/components/visualizers/dockercosmos/components/Navbar';
import { Footer } from '@/components/visualizers/dockercosmos/components/Footer';
import Home from '@/components/visualizers/dockercosmos/pages/Home';
import Learn from '@/components/visualizers/dockercosmos/pages/Learn';
import Concepts from '@/components/visualizers/dockercosmos/pages/Concepts';
import ConceptDetail from '@/components/visualizers/dockercosmos/pages/ConceptDetail';
import Labs from '@/components/visualizers/dockercosmos/pages/Labs';
import NamespacesLab from '@/components/visualizers/dockercosmos/pages/NamespacesLab';
import OverlayFsLab from '@/components/visualizers/dockercosmos/pages/OverlayFsLab';
import CgroupsLab from '@/components/visualizers/dockercosmos/pages/CgroupsLab';
import BuildCacheLab from '@/components/visualizers/dockercosmos/pages/BuildCacheLab';
import K8sLab from '@/components/visualizers/dockercosmos/pages/K8sLab';
import Playground from '@/components/visualizers/dockercosmos/pages/Playground';
import Problems from '@/components/visualizers/dockercosmos/pages/Problems';
import ProblemDetail from '@/components/visualizers/dockercosmos/pages/ProblemDetail';
import Flashcards from '@/components/visualizers/dockercosmos/pages/Flashcards';
import CheatSheet from '@/components/visualizers/dockercosmos/pages/CheatSheet';
import {
  DOCKER_TOPICS,
  getDockerTopic,
} from '@/components/visualizers/dockercosmos/data/topics';
import {
  DOCKER_PROBLEMS,
  getDockerProblem,
} from '@/components/visualizers/dockercosmos/data/problems';

const CANONICAL_BASE = '/devops/dockercosmos';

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
    ...DOCKER_TOPICS.map((topic) => ({ slug: ['concepts', topic.id] })),
    { slug: ['labs'] },
    { slug: ['namespaces-lab'] },
    { slug: ['overlayfs-lab'] },
    { slug: ['cgroups-lab'] },
    { slug: ['build-cache-lab'] },
    { slug: ['k8s-lab'] },
    { slug: ['playground'] },
    { slug: ['problems'] },
    ...DOCKER_PROBLEMS.map((problem) => ({ slug: ['problems', problem.id] })),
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
      'Docker & Containers — Namespaces, Images & Networking | CSCosmos',
      'Follow one docker run from CLI to kernel: namespaces, cgroups v2, OverlayFS, BuildKit, OCI runtime, networking, hardening, signals, Compose, and debugging.',
      '',
    );
  }

  if (first === 'learn' && segments.length === 1) {
    return pageMetadata(
      'Engine Path — DockerCosmos',
      'A four-phase Docker and Linux container path with local review progress and phase-gate checks.',
      '/learn',
    );
  }

  if (first === 'concepts' && segments.length === 1) {
    return pageMetadata(
      'Container Dossiers — DockerCosmos',
      'Browse 12 Docker and Linux container dossiers with live widgets, artifact examples, pitfalls, and quick checks.',
      '/concepts',
    );
  }

  if (first === 'concepts' && segments.length === 2) {
    const topic = getDockerTopic(second);
    if (!topic) notFound();
    return pageMetadata(`${topic.title} — DockerCosmos`, topic.summary, `/concepts/${topic.id}`);
  }

  if (first === 'labs' && segments.length === 1) {
    return pageMetadata(
      'Container Labs — DockerCosmos',
      'Hands-on Docker labs for namespaces, OverlayFS CoW, cgroups/OOM, BuildKit cache, and the Docker CLI sandbox.',
      '/labs',
    );
  }

  if (first === 'namespaces-lab' && segments.length === 1) {
    return pageMetadata(
      'Linux Namespaces Isolation Lab — DockerCosmos',
      'Compare host and container views across PID, NET, MNT, UTS, IPC, and USER namespaces.',
      '/namespaces-lab',
    );
  }

  if (first === 'overlayfs-lab' && segments.length === 1) {
    return pageMetadata(
      'OverlayFS CoW Lab — DockerCosmos',
      'Trigger Copy-on-Write and inspect image lowerdir vs container upperdir layers.',
      '/overlayfs-lab',
    );
  }

  if (first === 'cgroups-lab' && segments.length === 1) {
    return pageMetadata(
      'cgroups v2 & OOM Lab — DockerCosmos',
      'Simulate memory.max limits, the kernel OOM killer, and CFS CPU throttling.',
      '/cgroups-lab',
    );
  }

  if (first === 'build-cache-lab' && segments.length === 1) {
    return pageMetadata(
      'BuildKit Cache Lab — DockerCosmos',
      'Compare single-stage and multi-stage Dockerfiles and watch source vs manifest cache invalidation.',
      '/build-cache-lab',
    );
  }

  if (first === 'k8s-lab' && segments.length === 1) {
    return pageMetadata(
      'Kubernetes Networking Bridge — DockerCosmos',
      'Preserved Pod lifecycle, Service routing, Ingress, and CNI visualizers bridging to K8sCosmos.',
      '/k8s-lab',
    );
  }

  if (first === 'playground' && segments.length === 1) {
    return pageMetadata(
      'Docker CLI Sandbox — DockerCosmos',
      'Run simulated docker ps, inspect, logs, stats, network, and image commands safely in the browser.',
      '/playground',
    );
  }

  if (first === 'problems' && segments.length === 1) {
    return pageMetadata(
      'Container Incident Docket — DockerCosmos',
      'Practice 12 Docker incident scenarios with evidence-first diagnoses and local progress.',
      '/problems',
    );
  }

  if (first === 'problems' && segments.length === 2) {
    const problem = getDockerProblem(second);
    if (!problem) notFound();
    return pageMetadata(
      `${problem.title} — DockerCosmos`,
      `${problem.situation} Practice case with evidence, diagnosis, and fix.`,
      `/problems/${problem.id}`,
    );
  }

  if (first === 'flashcards' && segments.length === 1) {
    return pageMetadata(
      'Container Flashcards — DockerCosmos',
      'Twelve keyboard-accessible container interview flashcards across engine, storage, networking, security, and operations.',
      '/flashcards',
    );
  }

  if (first === 'cheatsheet' && segments.length === 1) {
    return pageMetadata(
      'Docker Ops Recipes — DockerCosmos',
      'Copy-ready Docker recipes for limits, inspect, layers, volumes, DNS, hardening, signals, and debugging.',
      '/cheatsheet',
    );
  }

  notFound();
}

export default async function DockerCosmosPage({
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
    if (!second || !getDockerTopic(second)) notFound();
    content = <ConceptDetail topicId={second} />;
  } else if (first === 'labs' && segments.length === 1) {
    content = <Labs />;
  } else if (first === 'namespaces-lab' && segments.length === 1) {
    content = <NamespacesLab />;
  } else if (first === 'overlayfs-lab' && segments.length === 1) {
    content = <OverlayFsLab />;
  } else if (first === 'cgroups-lab' && segments.length === 1) {
    content = <CgroupsLab />;
  } else if (first === 'build-cache-lab' && segments.length === 1) {
    content = <BuildCacheLab />;
  } else if (first === 'k8s-lab' && segments.length === 1) {
    content = <K8sLab />;
  } else if (first === 'playground' && segments.length === 1) {
    content = <Playground />;
  } else if (first === 'problems' && segments.length === 1) {
    content = <Problems />;
  } else if (first === 'problems' && segments.length === 2) {
    if (!second || !getDockerProblem(second)) notFound();
    content = <ProblemDetail problemId={second} />;
  } else if (first === 'flashcards' && segments.length === 1) {
    content = <Flashcards />;
  } else if (first === 'cheatsheet' && segments.length === 1) {
    content = <CheatSheet />;
  } else {
    notFound();
  }

  return (
    <div className="dockercosmos-root">
      <div className="dc-shell">
        <Navbar />
        <main className="dc-main">{content}</main>
        <Footer />
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('dockercosmos', generateAllStaticParams());
}
