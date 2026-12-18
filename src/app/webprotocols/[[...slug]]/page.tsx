import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Home from '@/components/visualizers/webprotocolsviz/pages/Home';
import LearningPath from '@/components/visualizers/webprotocolsviz/pages/LearningPath';
import Playground from '@/components/visualizers/webprotocolsviz/pages/Playground';
import Problems from '@/components/visualizers/webprotocolsviz/pages/Problems';
import TopicLesson from '@/components/visualizers/webprotocolsviz/pages/TopicLesson';
import Navbar from '@/components/visualizers/webprotocolsviz/components/Navbar';
import Footer from '@/components/visualizers/webprotocolsviz/components/Footer';
import '@/components/visualizers/webprotocolsviz/styles.css';
import { topics } from '@/components/visualizers/webprotocolsviz/data/topics';
import { WEB_PROTOCOL_PROBLEMS } from '@/components/visualizers/webprotocolsviz/data/problems';
import { MODULE_META } from '@/components/visualizers/webprotocolsviz/data/moduleMeta';
import { LESSON_ENHANCEMENTS } from '@/components/visualizers/webprotocolsviz/data/lessonEnhancements';
import { TOPIC_BASE_PATH } from '@/components/visualizers/webprotocolsviz/data/topic';
import { siteConfig } from '@/config/site';
import { engineRoutes } from '@/data/engine-routes';
import { topics as catalogTopics } from '@/data/topics';

const WEBPROTOCOLS_ROUTE = engineRoutes.find((route) => route.engineDir === 'webprotocolsviz');
const CANONICAL_BASE = WEBPROTOCOLS_ROUTE
    ? `/${WEBPROTOCOLS_ROUTE.domain}/${WEBPROTOCOLS_ROUTE.topicSlug}`
    : TOPIC_BASE_PATH;
const WEBPROTOCOLS_TOPIC = catalogTopics.find(
    (topic) => topic.slug === (WEBPROTOCOLS_ROUTE?.topicSlug ?? 'webprotocols'),
);
const TOPIC_NAME = WEBPROTOCOLS_TOPIC?.name ?? 'HTTP & Web Protocols (Headers, Caching)';
const TOPIC_DESCRIPTION =
    WEBPROTOCOLS_TOPIC?.shortDescription ??
    'Interactive visualizers for HTTP, DNS, TCP/IP, caching, cookies, and HTTP/3.';

function generateAllStaticParams() {
    return [
        { slug: [] },
        { slug: ['path'] },
        { slug: ['playground'] },
        { slug: ['problems'] },
        // Derived from the authored curriculum. The previous hand-written list
        // named 7 topic ids that do not exist (http-methods, headers-deep-dive,
        // validation-etags, cdns-edge, cookies-sessions, cors-security,
        // performance-http23) while omitting 10 real ones, so 7 routes
        // pre-rendered empty and 10 lessons were never generated (AGENTS.md §3).
        ...topics.map((topic) => ({ slug: ['topics', topic.id] })),
    ];
}

function pageMetadata(title: string, description: string, suffix: string): Metadata {
    const canonicalPath = `${CANONICAL_BASE}${suffix}`;
    return {
        title,
        description,
        alternates: { canonical: canonicalPath },
        openGraph: {
            title,
            description,
            url: canonicalPath,
            siteName: 'CSCosmos',
            type: 'website',
        },
        twitter: { card: 'summary' },
    };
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
        return pageMetadata(
            `${TOPIC_NAME} - CSCosmos`,
            `${TOPIC_DESCRIPTION} Interactive visualizers for HTTP, DNS, TCP/IP, caching, cookies and HTTP/3.`,
            '',
        );
    }

    if (first === 'topics') {
        const topic = segments.length === 2 && second ? topics.find((t) => t.id === second) : null;
        if (!topic) notFound();
        return pageMetadata(
            `${topic.name} | HTTP & Web Protocols - CSCosmos`,
            topic.content.definition,
            `/topics/${topic.id}`,
        );
    }

    if (first === 'playground' && segments.length === 1) {
        return pageMetadata(
            'HTTP Protocol Playground - CSCosmos',
            'Compose a real HTTP request — method, status, headers, cookies, latency and caching — and inspect the response, headers and traffic log.',
            '/playground',
        );
    }

    if (first === 'problems' && segments.length === 1) {
        return pageMetadata(
            `HTTP & Web Protocols Practice Arena (${WEB_PROTOCOL_PROBLEMS.length} Problems) - CSCosmos`,
            `Master HTTP methods, status codes, headers, caching, CORS, TLS 1.3, HTTP/2/3, and WebSockets with ${WEB_PROTOCOL_PROBLEMS.length} scenario questions and detailed RFC-backed explanations.`,
            '/problems',
        );
    }

    if (first === 'path' && segments.length === 1) {
        return pageMetadata(
            'HTTP Curriculum Path - CSCosmos',
            `All ${topics.length} modules of the HTTP and web protocols curriculum.`,
            '/path',
        );
    }

    notFound();
}


function buildJsonLd(first: string, second: string) {
    const provider = { '@type': 'Organization', name: 'CSCosmos', url: siteConfig.url };

    if (first === 'topics') {
        const topic = topics.find((item) => item.id === second);
        if (!topic) return null;
        const meta = MODULE_META[topic.id];
        return {
            '@context': 'https://schema.org',
            '@type': 'LearningResource',
            name: topic.name,
            description: topic.content.definition,
            url: `${siteConfig.url}${TOPIC_BASE_PATH}/topics/${topic.id}`,
            learningResourceType: 'Interactive Visualization',
            educationalLevel: meta?.difficulty ?? 'Beginner',
            timeRequired: meta ? `PT${meta.minutes}M` : undefined,
            teaches: LESSON_ENHANCEMENTS[topic.id]?.objectives,
            inLanguage: 'en',
            isAccessibleForFree: true,
            provider,
        };
    }

    if (first === 'path') {
        return {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'HTTP & Web Protocols learning path',
            numberOfItems: topics.length,
            itemListElement: topics.map((topic, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: topic.name,
                url: `${siteConfig.url}${TOPIC_BASE_PATH}${topic.path}`,
            })),
            provider,
        };
    }

    if (first === 'playground') {
        return {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: 'HTTP Protocol Playground',
            url: `${siteConfig.url}${TOPIC_BASE_PATH}/playground`,
            applicationCategory: 'EducationalApplication',
            isAccessibleForFree: true,
            provider,
        };
    }

    if (first === 'problems') {
        return {
            '@context': 'https://schema.org',
            '@type': 'Quiz',
            name: `HTTP & Web Protocols ${WEB_PROTOCOL_PROBLEMS.length} Scenario & Protocol Questions`,
            description: `${WEB_PROTOCOL_PROBLEMS.length} scenario questions covering HTTP semantics, headers, status codes, caching, HTTPS/TLS, CORS, cookies, HTTP/2/3, security headers, and WebSockets.`,
            url: `${siteConfig.url}${TOPIC_BASE_PATH}/problems`,
            isAccessibleForFree: true,
            provider,
        };
    }

    return {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: 'HTTP & Web Protocols',
        description: 'A visual, interactive guide to HTTP, DNS, TCP/IP, caching, cookies, and HTTP/3.',
        url: `${siteConfig.url}${TOPIC_BASE_PATH}`,
        isAccessibleForFree: true,
        provider,
    };
}

export default async function WebProtocolsPage({ params }: { params: Promise<{ slug?: string[] }> }) {
    const { slug } = await params;
    const segments = slug ?? [];
    const firstSegment = segments[0] ?? '';
    const secondSegment = segments[1] ?? '';
    const jsonLd = buildJsonLd(firstSegment, secondSegment);

    let content = <Home />;

    if (segments.length === 0) {
        content = <Home />;
    } else if (firstSegment === 'path' && segments.length === 1) {
        content = <LearningPath />;
    } else if (firstSegment === 'playground' && segments.length === 1) {
        content = <Playground />;
    } else if (firstSegment === 'problems' && segments.length === 1) {
        content = <Problems />;
    } else if (firstSegment === 'topics') {
        // Validate here so an unknown lesson 404s instead of rendering a shell
        // that only redirects once client JavaScript has loaded.
        if (segments.length !== 2 || !secondSegment || !topics.some((t) => t.id === secondSegment)) {
            notFound();
        }
        content = <TopicLesson topicId={secondSegment} />;
    } else {
        notFound();
    }

    return (
        <div className="webprotocols-shell min-h-screen flex flex-col bg-background text-foreground transition-colors">
            <Navbar />
            <main className="flex-1 px-4 sm:px-6 max-w-7xl mx-auto w-full pt-6">
                {jsonLd && (
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
                    />
                )}
                {content}
            </main>
            <Footer />
        </div>
    );
}

export function generateStaticParams() {
  return selectEngineStaticParams('webprotocols', generateAllStaticParams());
}
