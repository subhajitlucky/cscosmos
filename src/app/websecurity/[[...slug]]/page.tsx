import { selectEngineStaticParams } from '@/lib/build-static-routes';
import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Home from '@/components/visualizers/websecureviz/pages/Home';
import Concepts from '@/components/visualizers/websecureviz/pages/Concepts';
import Lab from '@/components/visualizers/websecureviz/pages/Lab';
import Problems from '@/components/visualizers/websecureviz/pages/Problems';
import TopicLesson from '@/components/visualizers/websecureviz/pages/TopicLesson';
import About from '@/components/visualizers/websecureviz/pages/About';
import Navbar from '@/components/visualizers/websecureviz/components/Navbar';
import Footer from '@/components/visualizers/websecureviz/components/Footer';
import { securityTopics } from '@/components/visualizers/websecureviz/data/topics';
import { TOPIC_BASE_PATH } from '@/components/visualizers/websecureviz/data/topic';
import { siteConfig } from '@/config/site';
import { engineRoutes } from '@/data/engine-routes';
import { topics as catalogTopics } from '@/data/topics';

const WEBSECURITY_ROUTE = engineRoutes.find((route) => route.engineDir === 'websecureviz');
const CANONICAL_BASE = WEBSECURITY_ROUTE
  ? `/${WEBSECURITY_ROUTE.domain}/${WEBSECURITY_ROUTE.topicSlug}`
  : TOPIC_BASE_PATH;
const WEBSECURITY_TOPIC = catalogTopics.find(
  (topic) => topic.slug === (WEBSECURITY_ROUTE?.topicSlug ?? 'websecurity'),
);
const TOPIC_NAME = WEBSECURITY_TOPIC?.name ?? 'Web Security (XSS, CSRF, CSP, CORS)';
const TOPIC_DESCRIPTION =
  WEBSECURITY_TOPIC?.shortDescription ??
  'Interactive visualization and deep-dive learning module for browser security.';

const LEGACY_TOPIC_ROUTES = new Map<string, string>([
  ['browser-security', 'same-origin-policy'],
  ['cors', 'cors-architecture'],
  ['xss', 'xss-cross-site-scripting'],
  ['csrf', 'csrf-and-samesite'],
  ['csp', 'content-security-policy'],
]);

function generateAllStaticParams() {
  return [
    { slug: [] },
    { slug: ['concepts'] },
    { slug: ['lab'] },
    { slug: ['problems'] },
    { slug: ['about'] },
    // Legacy routes preserved for backward compatibility
    { slug: ['browser-security'] },
    { slug: ['cors'] },
    { slug: ['xss'] },
    { slug: ['csrf'] },
    { slug: ['csp'] },
    { slug: ['exercises'] },
    { slug: ['simulations'] },
    // Authored curriculum topics
    ...securityTopics.map((topic) => ({ slug: ['topics', topic.id] })),
  ];
}

function pageMetadata(title: string, description: string, suffix: string): Metadata {
  const canonicalUrl = `${CANONICAL_BASE}${suffix}`;
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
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
      `${TOPIC_DESCRIPTION} Explore Same-Origin Policy, CORS, XSS, CSRF, CSP, and browser isolation.`,
      ''
    );
  }

  if (first === 'concepts' && segments.length === 1) {
    return pageMetadata(
      'Web Security Concepts & Mental Models - CSCosmos',
      `All ${securityTopics.length} core architectural modules of modern browser security and defense.`,
      '/concepts'
    );
  }

  if (first === 'topics') {
    const topic = segments.length === 2 && second ? securityTopics.find((t) => t.id === second) : null;
    if (!topic) notFound();
    return pageMetadata(
      `${topic.name} | Web Security - CSCosmos`,
      topic.content.definition,
      `/topics/${topic.id}`
    );
  }

  if (first === 'lab' && segments.length === 1) {
    return pageMetadata(
      'Web Security Interactive Lab - CSCosmos',
      'Test live CSP policy rules, CORS preflights, XSS sanitizers, and SameSite cookie configurations in a safe sandbox.',
      '/lab'
    );
  }

  if (first === 'simulations' && segments.length === 1) {
    return pageMetadata(
      'Web Security Attack Simulations Lab - CSCosmos',
      'Simulate SOP violations, CORS preflights, XSS injection, CSRF attacks, and CSP enforcement in a safe sandbox.',
      '/simulations'
    );
  }

  if (first === 'problems' && segments.length === 1) {
    return pageMetadata(
      'Web Security Practice Arena (52 Problems) - CSCosmos',
      'Master Same-Origin Policy, CORS, XSS, CSRF, CSP Level 3, and browser isolation with 52 interactive questions and detailed explanations.',
      '/problems'
    );
  }

  if (first === 'exercises' && segments.length === 1) {
    return pageMetadata(
      'Web Security Practice Exercises (52 Problems) - CSCosmos',
      'Practice Same-Origin Policy, CORS, XSS, CSRF, CSP, and browser isolation with 52 interactive exercises and detailed explanations.',
      '/exercises'
    );
  }

  if (first === 'about' && segments.length === 1) {
    return pageMetadata(
      'About Web Security Engine - CSCosmos',
      'Visual learning engine for web browser security models, attack surfaces, and defense-in-depth mitigations.',
      '/about'
    );
  }

  const legacyTopicId = segments.length === 1 ? LEGACY_TOPIC_ROUTES.get(first) : undefined;
  if (legacyTopicId) {
    const topic = securityTopics.find((t) => t.id === legacyTopicId);
    if (!topic) notFound();
    return pageMetadata(
      `${topic.name} | Web Security Guide - CSCosmos`,
      topic.content.definition,
      `/${first}`
    );
  }

  notFound();
}

function buildJsonLd(first: string, second: string) {
  const provider = { '@type': 'Organization', name: 'CSCosmos', url: siteConfig.url };

  if (first === 'concepts') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Web Security Core Curriculum',
      numberOfItems: securityTopics.length,
      itemListElement: securityTopics.map((topic, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: topic.name,
        url: `${siteConfig.url}${TOPIC_BASE_PATH}/topics/${topic.id}`,
      })),
      provider,
    };
  }

  if (first === 'topics') {
    const topic = securityTopics.find((item) => item.id === second);
    if (!topic) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: topic.name,
      description: topic.content.definition,
      url: `${siteConfig.url}${TOPIC_BASE_PATH}/topics/${topic.id}`,
      learningResourceType: 'Interactive Security Visualization',
      educationalLevel: 'Intermediate',
      inLanguage: 'en',
      isAccessibleForFree: true,
      provider,
    };
  }

  if (first === 'lab' || first === 'simulations') {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Web Security Interactive Lab',
      url: `${siteConfig.url}${TOPIC_BASE_PATH}/lab`,
      applicationCategory: 'EducationalApplication',
      isAccessibleForFree: true,
      provider,
    };
  }

  if (first === 'problems' || first === 'exercises') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Quiz',
      name: 'Web Security 52 Practice Problems',
      description: '52 comprehensive practice questions covering SOP, CORS, XSS, CSRF, CSP, cookies, and defense-in-depth headers.',
      url: `${siteConfig.url}${TOPIC_BASE_PATH}/problems`,
      isAccessibleForFree: true,
      provider,
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: 'Web Security (XSS, CSRF, CSP, CORS)',
    description: 'A visual, interactive guide to browser security boundaries, attack vectors, and defense-in-depth engineering.',
    url: `${siteConfig.url}${TOPIC_BASE_PATH}`,
    isAccessibleForFree: true,
    provider,
  };
}

export default async function WebSecurityPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const segments = slug ?? [];
  const firstSegment = segments[0] ?? '';
  const secondSegment = segments[1] ?? '';
  const legacyTopicId = LEGACY_TOPIC_ROUTES.get(firstSegment);
  const jsonLd = buildJsonLd(firstSegment, secondSegment);

  let content = <Home />;

  if (segments.length === 0) {
    content = <Home />;
  } else if (firstSegment === 'concepts' && segments.length === 1) {
    content = <Concepts />;
  } else if ((firstSegment === 'lab' || firstSegment === 'simulations') && segments.length === 1) {
    content = <Lab />;
  } else if ((firstSegment === 'problems' || firstSegment === 'exercises') && segments.length === 1) {
    content = <Problems />;
  } else if (firstSegment === 'about' && segments.length === 1) {
    content = <About />;
  } else if (firstSegment === 'topics') {
    if (segments.length !== 2 || !secondSegment || !securityTopics.some((t) => t.id === secondSegment)) {
      notFound();
    }
    content = <TopicLesson topicId={secondSegment} />;
  } else if (segments.length === 1 && legacyTopicId) {
    content = <TopicLesson topicId={legacyTopicId} />;
  } else {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors">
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
  return selectEngineStaticParams('websecurity', generateAllStaticParams());
}
