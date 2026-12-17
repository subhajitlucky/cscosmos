import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Build-time route manifest directory.
 *
 * Pre-rendering every engine subpage (lessons, problems, flashcards, …) made
 * production builds slow (~5k static HTML/RSC payloads) without changing what
 * users can visit. Engine detail pages are now rendered on demand and cached by
 * the platform, while this manifest keeps the generated sitemap complete.
 */
export const ROUTE_MANIFEST_DIRNAME = '.cscosmos-route-manifest';

function recordRoutes(group: string, rawPaths: string[]) {
  try {
    const dir = path.join(process.cwd(), ROUTE_MANIFEST_DIRNAME);
    mkdirSync(dir, { recursive: true });
    const unique = Array.from(
      new Set(
        rawPaths.filter(
          (value): value is string => typeof value === 'string' && value.startsWith('/'),
        ),
      ),
    ).sort();
    const safeGroup = group.replace(/[^a-zA-Z0-9_-]/g, '_');
    writeFileSync(path.join(dir, `${safeGroup}.json`), JSON.stringify(unique), 'utf8');
  } catch {
    // Best-effort build metadata. A read-only filesystem must never break rendering.
  }
}

/**
 * Pre-render only the engine root. Section hubs and content pages are rendered
 * on demand (and cached by Next/Vercel) instead of being baked at build time.
 */
export function selectEngineStaticParams<T extends { slug?: string[] }>(
  enginePath: string,
  params: T[],
): T[] {
  recordRoutes(
    `engine-${enginePath}`,
    params.map(
      (params) =>
        `/${enginePath}${params.slug && params.slug.length > 0 ? `/${params.slug.join('/')}` : ''}`,
    ),
  );
  return params.filter((params) => !params.slug || params.slug.length === 0);
}

/**
 * Keep the catalog landing pages static (fast, lightweight SEO shells) while
 * module views, lessons, labs, and problem pages render on demand.
 */
export function selectTopicStaticParams<
  T extends { domain: string; topicSlug: string; segments?: string[] },
>(params: T[], keep: (param: T) => boolean = (param) => !param.segments || param.segments.length === 0): T[] {
  recordRoutes(
    'topics',
    params.map(
      (params) =>
        `/${params.domain}/${params.topicSlug}${
          params.segments && params.segments.length > 0
            ? `/${params.segments.join('/')}`
            : ''
        }`,
    ),
  );
  return params.filter(keep);
}
