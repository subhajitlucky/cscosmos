import { selectTopicStaticParams } from '@/lib/build-static-routes';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '@/components/visualizers/aicosmos/styles.css';
import { getModule, getAllModules } from '@/lib/module-registry';
import { topics } from '@/data/topics';
import { engineRoutes } from '@/data/engine-routes';
import type { DomainKey } from '@/data/domains';
import { buildOgImageDescriptor } from '@/lib/og';
import { TopicInDevelopment } from '@/components/TopicInDevelopment';
import { TopicActionBar } from '@/components/learning/TopicActionBar';
import { TopicNotes } from '@/components/learning/TopicNotes';
import { RelatedTopics } from '@/components/learning/RelatedTopics';
import { TopicComments } from '@/components/learning/TopicComments';

function generateAllStaticParams() {
  const modules = getAllModules();
  const engineTopicSlugs = new Set(engineRoutes.map((route) => route.topicSlug));
  const params: { domain: string; topicSlug: string; segments: string[] }[] = [];

  // 1. Pre-render all views and subtopics for registered curriculum modules.
  for (const registeredModule of modules) {
    params.push({ domain: registeredModule.domain, topicSlug: registeredModule.topicSlug, segments: [] });
    if (registeredModule.LearnPage) {
      params.push({ domain: registeredModule.domain, topicSlug: registeredModule.topicSlug, segments: ['learn'] });
    }
    params.push({ domain: registeredModule.domain, topicSlug: registeredModule.topicSlug, segments: ['lab'] });
    params.push({ domain: registeredModule.domain, topicSlug: registeredModule.topicSlug, segments: ['problems'] });

    for (const subtopic of registeredModule.subtopics) {
      params.push({
        domain: registeredModule.domain,
        topicSlug: registeredModule.topicSlug,
        segments: ['learn', subtopic.slug],
      });
    }
  }

  // 2. Pre-render landing pages for catalog topics that are in development.
  // Engine-backed topics are served by their top-level engine routes instead.
  for (const topic of topics) {
    const isRegistered = modules.some(
      (registeredModule) => registeredModule.topicSlug === topic.slug && registeredModule.domain === topic.domain,
    );
    const isEngineBacked = engineTopicSlugs.has(topic.slug);
    if (!isRegistered && !isEngineBacked) {
      params.push({ domain: topic.domain, topicSlug: topic.slug, segments: [] });
    }
  }

  return params;
}

function topicPageMetadata(
  canonical: string,
  title: string,
  description: string,
  kind: string,
): Metadata {
  const ogImage = buildOgImageDescriptor(
    { title, subtitle: description, kind },
    title,
  );
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      title,
      description,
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string; topicSlug: string; segments?: string[] }>;
}): Promise<Metadata> {
  const { domain, topicSlug, segments } = await params;
  const topicModule = getModule(topicSlug);

  if (topicModule && topicModule.domain === domain) {
    const canonical = ['', domain, topicSlug, ...(segments ?? []).map(encodeURIComponent)].join('/');
    const view = segments && segments.length > 0 ? segments[0] : '';
    const subtopicSlug = segments && segments.length > 1 ? segments[1] : '';

    if (view === 'learn') {
      if (subtopicSlug) {
        const subtopic = topicModule.subtopics.find((item) => item.slug === subtopicSlug);
        return topicPageMetadata(
          canonical,
          `${subtopic ? subtopic.title : subtopicSlug} | ${topicModule.title} - CSCosmos`,
          `Study ${subtopic?.title || subtopicSlug} in ${topicModule.title} with examples and practice.`,
          'lesson',
        );
      }
      if (topicModule.LearnPage) {
        return topicPageMetadata(
          canonical,
          `Curriculum & Topics Index | ${topicModule.title} - CSCosmos`,
          `Complete syllabus, topic directory, and interactive visualizers for ${topicModule.title}.`,
          'module',
        );
      }
    }

    if (view === 'lab') {
      return topicPageMetadata(
        canonical,
        `Interactive Lab Studio | ${topicModule.title} - CSCosmos`,
        `Hands-on simulation workbench and interactive execution studio for ${topicModule.title}.`,
        'lab',
      );
    }

    if (view === 'problems') {
      return topicPageMetadata(
        canonical,
        `Certification Arena | ${topicModule.title} - CSCosmos`,
        `Knowledge checks and certification scenario challenges for ${topicModule.title}.`,
        'problems',
      );
    }

    return topicPageMetadata(
      `/${domain}/${topicSlug}`,
      `${topicModule.title} - CSCosmos`,
      topics.find(topic => topic.slug === topicSlug)?.shortDescription ?? topicModule.title,
      'module',
    );
  }

  const catalogTopic = topics.find(
    (topic) =>
      topic.slug === topicSlug &&
      (topic.domain === domain || topic.crossListedDomains?.includes(domain as DomainKey)),
  );

  if (catalogTopic) {
    return topicPageMetadata(
      catalogTopic.canonicalPath,
      `${catalogTopic.name} - CSCosmos`,
      `${catalogTopic.shortDescription} Interactive visualizer workbench and comprehensive curriculum coming soon on CSCosmos.`,
      'topic',
    );
  }

  return { title: 'Topic Not Found - CSCosmos' };
}

export default async function UniversalTopicPage({
  params,
}: {
  params: Promise<{ domain: string; topicSlug: string; segments?: string[] }>;
}) {
  const { domain, topicSlug, segments } = await params;
  const topicModule = getModule(topicSlug);
  const basePath = `/${domain}/${topicSlug}`;

  const catalogTopic = topics.find(
    (topic) =>
      topic.slug === topicSlug &&
      (topic.domain === domain || topic.crossListedDomains?.includes(domain as DomainKey)),
  );
  const moduleTopic = topicModule ? topics.find((topic) => topic.slug === topicModule.topicSlug) : undefined;
  const learningTopic = catalogTopic ?? moduleTopic;
  const learningSlug = learningTopic?.slug ?? topicSlug;
  const learningName = learningTopic?.name ?? topicModule?.title ?? topicSlug;
  const learningDomain = learningTopic?.domain ?? (domain as DomainKey);

  if (topicModule && topicModule.domain === domain) {
    const view = segments && segments.length > 0 ? segments[0] : '';
    const subtopicSlug = segments && segments.length > 1 ? segments[1] : '';

    if ((segments?.length ?? 0) > (view === 'learn' ? 2 : 1)) notFound();
    if (subtopicSlug && !topicModule.subtopics.some(item => item.slug === subtopicSlug)) notFound();

    let pageContent = <topicModule.HomePage basePath={basePath} />;

    if (view === 'learn') {
      if (subtopicSlug) {
        pageContent = <topicModule.TopicPage subtopicSlug={subtopicSlug} basePath={basePath} />;
      } else {
        pageContent = topicModule.LearnPage ? (
          <topicModule.LearnPage basePath={basePath} />
        ) : (
          <topicModule.HomePage basePath={basePath} />
        );
      }
    } else if (view === 'lab') {
      pageContent = <topicModule.LabPage basePath={basePath} />;
    } else if (view === 'problems') {
      pageContent = <topicModule.ProblemsPage basePath={basePath} />;
    } else if (view !== '') {
      notFound();
    }

    return (
      <div className="aicosmos-root min-h-screen">
        <div className="page-container space-y-2 pt-6">
          <TopicActionBar slug={learningSlug} name={learningName} domain={learningDomain} />
          <TopicNotes slug={learningSlug} name={learningName} domain={learningDomain} />
          <RelatedTopics slug={learningSlug} domain={learningDomain} />
          <TopicComments slug={learningSlug} />
        </div>
        <Suspense
          fallback={
            <div className="p-12 text-center font-mono text-xs text-muted-foreground">
              Loading {topicModule.title}...
            </div>
          }
        >
          {pageContent}
        </Suspense>
      </div>
    );
  }

  if (catalogTopic) {
    const activeDomainTopics = topics.filter(
      (topic) =>
        (topic.domain === domain || topic.crossListedDomains?.includes(domain as DomainKey)) &&
        topic.status === 'active' &&
        topic.slug !== topicSlug,
    );

    const view = segments && segments.length > 0 ? segments[0] : undefined;

    return (
      <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-2">
          <TopicActionBar slug={learningSlug} name={learningName} domain={learningDomain} />
          <TopicNotes slug={learningSlug} name={learningName} domain={learningDomain} />
          <RelatedTopics slug={learningSlug} domain={learningDomain} />
          <TopicComments slug={learningSlug} />
        </div>
        <TopicInDevelopment
          topic={catalogTopic}
          viewName={view}
          activeTopics={activeDomainTopics}
        />
      </div>
    );
  }

  notFound();
}

export function generateStaticParams() {
  const allParams = generateAllStaticParams();
  // Only registered module landing pages are prerendered. Catalog landings and
  // every module view/lesson render on demand (and are cached by the platform).
  return selectTopicStaticParams(
    allParams,
    (param) => {
      const registeredModule = getModule(param.topicSlug);
      return (
        registeredModule?.domain === param.domain &&
        (!param.segments || param.segments.length === 0)
      );
    },
  );
}
