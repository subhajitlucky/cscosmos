import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Navbar from '@/components/visualizers/jsviz/components/Navbar';
import Footer from '@/components/visualizers/jsviz/components/Footer';
import Home from '@/components/visualizers/jsviz/pages/Home';
import Learn from '@/components/visualizers/jsviz/pages/Learn';
import Topic from '@/components/visualizers/jsviz/pages/Topic';
import Practice from '@/components/visualizers/jsviz/pages/Practice';
import Problem from '@/components/visualizers/jsviz/pages/Problem';
import Playground from '@/components/visualizers/jsviz/pages/Playground';
import { topics, getTopicById } from '@/components/visualizers/jsviz/data/topics';
import { problems, getProblemById } from '@/components/visualizers/jsviz/data/problems';
import { engineRoutes } from '@/data/engine-routes';
import { topics as catalogTopics } from '@/data/topics';
import '@/components/visualizers/jsviz/styles.css';

const JSVIZ_ROUTE = engineRoutes.find((route) => route.engineDir === 'jsviz');
const CANONICAL_BASE = JSVIZ_ROUTE
    ? `/${JSVIZ_ROUTE.domain}/${JSVIZ_ROUTE.topicSlug}`
    : '/fullstack/jsviz';
const JSVIZ_TOPIC = catalogTopics.find(
    (topic) => topic.slug === (JSVIZ_ROUTE?.topicSlug ?? 'jsviz'),
);
const TOPIC_NAME = JSVIZ_TOPIC?.name ?? 'JavaScript Visualizer (Execution, Async, Memory)';
const TOPIC_DESCRIPTION =
    JSVIZ_TOPIC?.shortDescription ??
    'Interactive JavaScript visualizer covering execution, async, and memory.';
const ALL_TOPICS = topics.flatMap((category) => category.items);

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
    const allTopicItems = topics.flatMap(cat => cat.items);
    const topicParams = allTopicItems.map(item => ({ slug: ['topic', item.id] }));
    const problemParams = problems.map(p => ({ slug: ['problem', p.id] }));

    return [
        { slug: [] },
        { slug: ['learn'] },
        { slug: ['practice'] },
        { slug: ['playground'] },
        { slug: ['topic', 'data-types'] },
        ...topicParams,
        ...problemParams,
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
            `JavaScript Curriculum & Learning Path (${ALL_TOPICS.length} Topics) - CSCosmos`,
            `Explore all ${ALL_TOPICS.length} JavaScript concepts in a structured curriculum covering execution, async, memory, and engine internals.`,
            '/learn',
        );
    }

    if (first === 'practice' && segments.length === 1) {
        return pageMetadata(
            `JavaScript Practice Problems (${problems.length} Challenges) - CSCosmos`,
            `Solve ${problems.length} interactive JavaScript coding challenges across easy, intermediate, advanced, and expert difficulty levels.`,
            '/practice',
        );
    }

    if (first === 'playground' && segments.length === 1) {
        return pageMetadata(
            'JavaScript Playground & Code Runner - CSCosmos',
            'Write, run, and visualize JavaScript code directly in your browser with an interactive playground.',
            '/playground',
        );
    }

    if (first === 'topic') {
        const topic = segments.length === 2 && second ? getTopicById(second) : null;
        if (!topic) notFound();
        return pageMetadata(
            `${topic.title} | ${TOPIC_NAME} - CSCosmos`,
            `${topic.description} Part of the ${TOPIC_NAME} curriculum on CSCosmos.`,
            `/topic/${second}`,
        );
    }

    if (first === 'problem') {
        const problem = segments.length === 2 && second ? getProblemById(second) : null;
        if (!problem) notFound();
        return pageMetadata(
            `${problem.title} | JavaScript Practice - CSCosmos`,
            `${problem.description} Difficulty: ${problem.difficulty}.`,
            `/problem/${second}`,
        );
    }

    notFound();
}

export default async function JsVizPage({ params }: { params: Promise<{ slug?: string[] }> }) {
    const { slug } = await params;
    const segments = slug ?? [];
    const firstSegment = segments[0] ?? '';
    const secondSegment = segments[1] ?? '';

    let content = <Home />;

    if (segments.length === 0) {
        content = <Home />;
    } else if (firstSegment === 'learn' && segments.length === 1) {
        content = <Learn />;
    } else if (firstSegment === 'practice' && segments.length === 1) {
        content = <Practice />;
    } else if (firstSegment === 'playground' && segments.length === 1) {
        content = <Playground />;
    } else if (firstSegment === 'topic') {
        if (segments.length !== 2 || !secondSegment || !getTopicById(secondSegment)) {
            notFound();
        }
        content = <Topic topicId={secondSegment} />;
    } else if (firstSegment === 'problem') {
        if (segments.length !== 2 || !secondSegment || !getProblemById(secondSegment)) {
            notFound();
        }
        content = <Problem problemId={secondSegment} />;
    } else {
        notFound();
    }

    return (
        <div className="jsviz-shell min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-main)' }}>
            <Navbar />
            <main className="flex-grow">
                {content}
            </main>
            <Footer />
        </div>
    );
}

export function generateStaticParams() {
  return selectEngineStaticParams('jsviz', generateAllStaticParams());
}
