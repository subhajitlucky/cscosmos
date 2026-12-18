import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MainLayout } from '@/components/visualizers/tsviz/layouts/MainLayout';
import { Home } from '@/components/visualizers/tsviz/pages/Home';
import { Concepts } from '@/components/visualizers/tsviz/pages/Concepts';
import { Learn } from '@/components/visualizers/tsviz/pages/Learn';
import { Topic } from '@/components/visualizers/tsviz/pages/Topic';
import { Problems } from '@/components/visualizers/tsviz/pages/Problems';
import { ProblemDetail } from '@/components/visualizers/tsviz/pages/ProblemDetail';
import { Playground } from '@/components/visualizers/tsviz/pages/Playground';
import { concepts } from '@/components/visualizers/tsviz/data/concepts';
import { problems } from '@/components/visualizers/tsviz/data/problems';
import { engineRoutes } from '@/data/engine-routes';
import { topics as catalogTopics } from '@/data/topics';

const TSVIZ_ROUTE = engineRoutes.find((route) => route.engineDir === 'tsviz');
const CANONICAL_BASE = TSVIZ_ROUTE
    ? `/${TSVIZ_ROUTE.domain}/${TSVIZ_ROUTE.topicSlug}`
    : '/fullstack/tsviz';
const TSVIZ_TOPIC = catalogTopics.find(
    (topic) => topic.slug === (TSVIZ_ROUTE?.topicSlug ?? 'tsviz'),
);
const TOPIC_NAME = TSVIZ_TOPIC?.name ?? 'TypeScript Visualizer (Types, Inference, Compiler)';
const TOPIC_DESCRIPTION =
    TSVIZ_TOPIC?.shortDescription ??
    'Interactive TypeScript visualizer covering types, inference, and the compiler.';

function pageMetadata(title: string, description: string, suffix: string): Metadata {
    const canonical = `${CANONICAL_BASE}${suffix}`;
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
        },
        twitter: { card: 'summary' },
    };
}

function generateAllStaticParams() {
    const conceptParams = concepts.map((c) => ({ slug: ['concepts', c.id] }));
    const problemParams = problems.map((p) => ({ slug: ['problems', p.id] }));

    return [
        { slug: [] },
        { slug: ['learn'] },
        { slug: ['concepts'] },
        ...conceptParams,
        { slug: ['problems'] },
        ...problemParams,
        { slug: ['playground'] },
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

    if (segments.length === 0) {
        return pageMetadata(TOPIC_NAME, TOPIC_DESCRIPTION, '');
    }

    if (first === 'learn' && segments.length === 1) {
        return pageMetadata(
            `TypeScript Blueprint Learning Path (${concepts.length} Annotated Lessons) - CSCosmos`,
            'Follow a three-phase TypeScript drafting curriculum with review progress and phase-gate checks.',
            '/learn',
        );
    }

    if (first === 'concepts' && segments.length === 1) {
        return pageMetadata(
            `TypeScript Learning Path & Concepts (${concepts.length} Topics) - CSCosmos`,
            `Explore all ${concepts.length} TypeScript concepts across basics, intermediate, and advanced phases.`,
            '/concepts',
        );
    }

    if (first === 'concepts') {
        const concept = segments.length === 2 && second ? concepts.find((c) => c.id === second) : null;
        if (!concept) notFound();
        return pageMetadata(
            `${concept.title} | TypeScript Visualizer - CSCosmos`,
            `${concept.description} Part of the ${TOPIC_NAME} learning path.`,
            `/concepts/${second}`,
        );
    }

    if (first === 'problems' && segments.length === 1) {
        return pageMetadata(
            `TypeScript Practice Problems (${problems.length} Challenges) - CSCosmos`,
            `Practice TypeScript types, generics, and compiler behavior with ${problems.length} interactive coding challenges.`,
            '/problems',
        );
    }

    if (first === 'problems') {
        const problem = segments.length === 2 && second ? problems.find((p) => p.id === second) : null;
        if (!problem) notFound();
        return pageMetadata(
            `${problem.title} | TypeScript Practice - CSCosmos`,
            `${problem.summary} Difficulty: ${problem.difficulty}.`,
            `/problems/${second}`,
        );
    }

    if (first === 'playground' && segments.length === 1) {
        return pageMetadata(
            'TypeScript Playground & Type Checker - CSCosmos',
            'Write TypeScript in an in-browser editor, check types, and inspect compiler diagnostics live.',
            '/playground',
        );
    }

    notFound();
}

export default async function TsVizAppPage({
    params,
}: {
    params: Promise<{ slug?: string[] }>;
}) {
    const { slug } = await params;
    const segments = slug ?? [];
    const first = segments[0] ?? '';
    const second = segments[1] ?? '';

    let content = <Home />;

    if (segments.length === 0) {
        content = <Home />;
    } else if (first === 'learn') {
        if (segments.length !== 1) notFound();
        content = <Learn />;
    } else if (first === 'concepts') {
        if (segments.length > 2) notFound();
        if (segments.length === 2) {
            if (!second || !concepts.some((c) => c.id === second)) notFound();
            content = <Topic topicId={second} />;
        } else {
            content = <Concepts />;
        }
    } else if (first === 'problems') {
        if (segments.length > 2) notFound();
        if (segments.length === 2) {
            if (!second || !problems.some((p) => p.id === second)) notFound();
            content = <ProblemDetail problemId={second} />;
        } else {
            content = <Problems />;
        }
    } else if (first === 'playground') {
        if (segments.length !== 1) notFound();
        content = <Playground />;
    } else {
        notFound();
    }

    return (
        <MainLayout>
            <Suspense fallback={<div className="container mx-auto py-10 text-center text-muted-foreground">Loading...</div>}>
                {content}
            </Suspense>
        </MainLayout>
    );
}

export function generateStaticParams() {
  return selectEngineStaticParams('tsviz', generateAllStaticParams());
}
