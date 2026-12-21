import { selectEngineStaticParams } from '@/lib/build-static-routes';
import type { Metadata } from 'next';
import React from 'react';
import { notFound } from 'next/navigation';
import '@/components/visualizers/supplychainviz/styles.css';
import { buildOgImageDescriptor } from '@/lib/og';
import { Navbar } from '@/components/visualizers/supplychainviz/components/Navbar';
import { Footer } from '@/components/visualizers/supplychainviz/components/Footer';
import Home from '@/components/visualizers/supplychainviz/pages/Home';
import Learn from '@/components/visualizers/supplychainviz/pages/Learn';
import Concepts from '@/components/visualizers/supplychainviz/pages/Concepts';
import ConceptDetail from '@/components/visualizers/supplychainviz/pages/ConceptDetail';
import Lab from '@/components/visualizers/supplychainviz/pages/Lab';
import Problems from '@/components/visualizers/supplychainviz/pages/Problems';
import ProblemDetail from '@/components/visualizers/supplychainviz/pages/ProblemDetail';
import CheatSheet from '@/components/visualizers/supplychainviz/pages/CheatSheet';
import {
  SUPPLY_CONCEPTS,
  getSupplyConcept,
} from '@/components/visualizers/supplychainviz/data/concepts';
import {
  SUPPLY_PROBLEMS,
  getSupplyProblem,
} from '@/components/visualizers/supplychainviz/data/problems';

const CANONICAL_BASE = '/security/supplychain';
const TOPIC_NAME = 'Supply Chain Security';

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
    ...SUPPLY_CONCEPTS.map((concept) => ({ slug: ['concepts', concept.id] })),
    { slug: ['lab'] },
    { slug: ['problems'] },
    ...SUPPLY_PROBLEMS.map((problem) => ({ slug: ['problems', problem.id] })),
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
      'Supply Chain Security — SBOM, Sigstore & SLSA | CSCosmos',
      'Follow the evidence from commit to cluster: SBOMs, VEX, in-toto attestations, SLSA builds, Sigstore keyless signing, Rekor, and deploy verification.',
      '',
    );
  }

  if (first === 'learn' && segments.length === 1) {
    return pageMetadata(
      'Custody Path — Supply Chain Security | CSCosmos',
      'A four-phase, twelve-concept supply chain security path with a local review log and phase-gate checks.',
      '/learn',
    );
  }

  if (first === 'concepts' && segments.length === 1) {
    return pageMetadata(
      'Concept Dossiers — Supply Chain Security | CSCosmos',
      'Browse all 12 supply chain security dossiers with searchable filters, artifact examples, and interactive evidence models.',
      '/concepts',
    );
  }

  if (first === 'concepts' && segments.length === 2) {
    const concept = getSupplyConcept(second);
    if (!concept) notFound();
    return pageMetadata(
      `${concept.title} — Supply Chain Security | CSCosmos`,
      concept.summary,
      `/concepts/${concept.id}`,
    );
  }

  if (first === 'lab' && segments.length === 1) {
    return pageMetadata(
      'Provenance Forge — Supply Chain Security | CSCosmos',
      'Configure a build pipeline, measure its SLSA Build level, sign with a workload identity, tamper the artifact, and run admission verification.',
      '/lab',
    );
  }

  if (first === 'problems' && segments.length === 1) {
    return pageMetadata(
      'Incident Docket — Supply Chain Security | CSCosmos',
      'Practice 12 supply chain incident scenarios: dependency confusion, fork triggers, SBOM gaps, wrong signers, digest drift, and recovery.',
      '/problems',
    );
  }

  if (first === 'problems' && segments.length === 2) {
    const problem = getSupplyProblem(second);
    if (!problem) notFound();
    return pageMetadata(
      `${problem.title} — Supply Chain Security | CSCosmos`,
      `${problem.situation} Practice case with evidence, diagnosis, and fix.`,
      `/problems/${problem.id}`,
    );
  }

  if (first === 'cheatsheet' && segments.length === 1) {
    return pageMetadata(
      'Verification Recipes — Supply Chain Security | CSCosmos',
      'Copy-ready SBOM, VEX, Sigstore, SLSA, pinned install, transparency-log, and admission-policy recipes.',
      '/cheatsheet',
    );
  }

  notFound();
}

export default async function SupplyChainPage({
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
    if (!second || !getSupplyConcept(second)) notFound();
    content = <ConceptDetail conceptId={second} />;
  } else if (first === 'lab' && segments.length === 1) {
    content = <Lab />;
  } else if (first === 'problems' && segments.length === 1) {
    content = <Problems />;
  } else if (first === 'problems' && segments.length === 2) {
    if (!second || !getSupplyProblem(second)) notFound();
    content = <ProblemDetail problemId={second} />;
  } else if (first === 'cheatsheet' && segments.length === 1) {
    content = <CheatSheet />;
  } else {
    notFound();
  }

  return (
    <div className="supplychain-root">
      <div className="sc-shell">
        <Navbar />
        <main className="sc-main">{content}</main>
        <Footer />
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return selectEngineStaticParams('supplychain', generateAllStaticParams());
}
