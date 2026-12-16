import type { Metadata } from 'next';
import { engineRoutes } from '@/data/engine-routes';
import { topics, type Topic } from '@/data/topics';
import { buildOgImageDescriptor } from '@/lib/og';

const SITE_NAME = 'CSCosmos';

const topicBySlug = new Map(topics.map((topic) => [topic.slug, topic]));
const routeByTopicSlug = new Map(
  engineRoutes.map((route) => [route.topicSlug, route]),
);
const routeByEngineDir = new Map(
  engineRoutes.map((route) => [route.engineDir, route]),
);

/**
 * Resolve the catalog topic for an engine catch-all route.
 *
 * Accepts either the topic slug (the public route segment) or the engine
 * directory under `src/components/visualizers` (which can differ from the
 * topic slug, e.g. `programviz` -> `program-cosmos`).
 */
export function resolveEngineTopic(identifier: string): Topic | undefined {
  const route =
    routeByTopicSlug.get(identifier) ?? routeByEngineDir.get(identifier);
  if (route) return topicBySlug.get(route.topicSlug);
  return topicBySlug.get(identifier);
}

export function humanizeSlugSegment(segment: string): string {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    // Malformed percent-encoding: fall back to the raw segment.
  }

  return decoded
    .replace(/[-_]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function normalizeSlug(slug?: string[]): string[] {
  return (slug ?? []).filter((segment) => segment.length > 0);
}

function buildCanonicalPath(topic: Topic, segments: string[]): string {
  const base = `/${topic.domain}/${topic.slug}`;
  if (segments.length === 0) return base;
  return `${base}/${segments.map((segment) => encodeURIComponent(segment)).join('/')}`;
}

/**
 * Build page metadata for an engine route and optional catch-all subpath.
 *
 * Titles and descriptions are derived from the catalog topic plus the
 * humanized subpath so every prerendered subroute has a unique title, while
 * the canonical always points at the topic's canonical domain URL.
 */
export function buildTopicMetadata(
  identifier: string,
  slug?: string[],
): Metadata {
  const topic = resolveEngineTopic(identifier);

  if (!topic) {
    const fallbackTitle = 'CSCosmos - Computer Science Learning Hub';
    const fallbackDescription =
      'Curated hub of interactive computer science visualizers and learning modules.';
    const fallbackImage = buildOgImageDescriptor(
      {
        title: fallbackTitle,
        subtitle: fallbackDescription,
        kind: 'page',
      },
      fallbackTitle,
    );
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      openGraph: {
        title: fallbackTitle,
        description: fallbackDescription,
        siteName: SITE_NAME,
        type: 'website',
        images: [fallbackImage],
      },
      twitter: {
        card: 'summary_large_image',
        title: fallbackTitle,
        description: fallbackDescription,
        images: [fallbackImage],
      },
    };
  }

  const segments = normalizeSlug(slug);
  const humanized = segments.map(humanizeSlugSegment);
  const subpathLabel = humanized.join(' / ');

  const canonical = buildCanonicalPath(topic, segments);
  const title = subpathLabel
    ? `${topic.name} — ${subpathLabel} | ${SITE_NAME}`
    : `${topic.name} | ${SITE_NAME}`;

  const extendedTopic = topic as Topic & { description?: string };
  const baseDescription =
    extendedTopic.description ?? topic.shortDescription;
  const description = subpathLabel
    ? `${baseDescription} Explore ${subpathLabel} for ${topic.name}.`
    : baseDescription;

  const ogTitle = subpathLabel ? `${topic.name} — ${subpathLabel}` : topic.name;
  const ogImage = buildOgImageDescriptor(
    {
      title: ogTitle,
      subtitle: description,
      kind: subpathLabel ? 'lesson' : 'topic',
    },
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
      siteName: SITE_NAME,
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

export async function getEngineMetadata(
  identifier: string,
  params: Promise<{ slug?: string[] }> | { slug?: string[] },
): Promise<Metadata> {
  const resolved = await params;
  return buildTopicMetadata(identifier, resolved.slug ?? []);
}
