#!/usr/bin/env node

/* global process, console, URL */

import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_BASE_URL = 'https://cscosmos.vercel.app';
const ROUTE_MANIFEST_DIRNAME = '.cscosmos-route-manifest';

/**
 * Routes that were intentionally not prerendered during the build (engine
 * section/content pages and module views) are recorded here by
 * `src/lib/build-static-routes.ts` so the sitemap stays complete.
 */
async function collectRecordedRoutes(projectRoot) {
  const dir = path.join(projectRoot, ROUTE_MANIFEST_DIRNAME);
  const routes = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return routes;
  }
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    try {
      const parsed = JSON.parse(await readFile(path.join(dir, entry.name), 'utf8'));
      if (!Array.isArray(parsed)) continue;
      for (const value of parsed) {
        if (typeof value === 'string' && value.startsWith('/')) routes.push(value);
      }
    } catch {
      // Ignore malformed manifest files; prerendered HTML remains authoritative.
    }
  }
  return routes;
}

/**
 * Routes that should never appear in the public sitemap: framework error
 * pages, API endpoints, local-first/account surfaces, and utility aliases.
 * These are excluded both before and after redirect canonicalisation.
 */
const EXCLUDED_EXACT = new Set([
  '/_not-found',
  '/_global-error',
  '/404',
  '/500',
  '/login',
  '/progress',
  '/bookmarks',
  '/review',
  '/exercises',
  '/leaderboard',
  '/mock-interview',
  '/mock-interview/studio/report',
  '/offline',
  '/tutor',
  // Legacy ML/AI aliases whose <link rel="canonical"> points to /labs and /labs/training.
  '/ai/ml-ai-engineering/lab',
  '/ai/ml-ai-engineering/playground',
]);

const EXCLUDED_PREFIXES = ['/api', '/certificate', '/embed', '/learn'];

const DOMAIN_HUBS = new Set([
  'fullstack',
  'dsa',
  'web3',
  'ai',
  'corecs',
  'devops',
  'security',
  'advanced',
]);

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hasUnsafePathChars(value) {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (character === '?' || character === '#' || character === '\\') return true;
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function normalizeRoutePath(routePath) {
  if (!routePath) return '/';
  let normalized = routePath.replace(/\/{2,}/g, '/');
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized || '/';
}

export function isExcludedRoute(routePath) {
  const normalized = normalizeRoutePath(routePath);
  if (EXCLUDED_EXACT.has(normalized)) return true;
  return EXCLUDED_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

/**
 * Turn an HTML file path emitted under `.next/server/app` into a validated,
 * freshly URL-encoded route path. Returns null for framework/private paths
 * and anything that is not a safe absolute URL path.
 */
export function htmlFileToRoutePath(appDir, filePath) {
  const relativePath = path.relative(appDir, filePath).split(path.sep).join('/');
  if (!relativePath.endsWith('.html')) return null;

  let withoutExtension = relativePath.slice(0, -'.html'.length);
  if (withoutExtension === 'index') {
    return '/';
  }
  if (withoutExtension.endsWith('/index')) {
    withoutExtension = withoutExtension.slice(0, -'/index'.length);
  }

  const rawSegments = withoutExtension.split('/').filter((segment) => segment.length > 0);
  if (rawSegments.length === 0) return '/';
  if (rawSegments[0] === '_next') return null;

  const encodedSegments = [];
  for (const rawSegment of rawSegments) {
    if (rawSegment === '.' || rawSegment === '..') return null;
    if (hasUnsafePathChars(rawSegment)) return null;
    if (/%5B|%5D/i.test(rawSegment)) return null;

    let decoded;
    try {
      decoded = decodeURIComponent(rawSegment);
    } catch {
      return null;
    }

    if (!decoded || decoded === '.' || decoded === '..') return null;
    // Dynamic route placeholders (e.g. [[...slug]]) are implementation
    // details, not actual prerendered URLs.
    if (/[[\]]/.test(decoded)) return null;
    if (hasUnsafePathChars(decoded)) return null;

    encodedSegments.push(encodeURIComponent(decoded));
  }

  return normalizeRoutePath(`/${encodedSegments.join('/')}`);
}

async function collectHtmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectHtmlFiles(entryPath)));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      files.push(entryPath);
    }
  }
  return files;
}

function compileManifestRedirects(routesManifest) {
  const redirects = Array.isArray(routesManifest?.redirects)
    ? routesManifest.redirects
    : [];
  const compiled = [];
  for (const rule of redirects) {
    if (rule.internal || typeof rule.regex !== 'string' || !rule.destination) continue;
    let regex;
    try {
      regex = new RegExp(rule.regex);
    } catch {
      continue;
    }
    compiled.push({
      match(routePath) {
        const match = regex.exec(routePath);
        if (!match) return null;
        return match[1] ?? '';
      },
      destination: rule.destination,
    });
  }
  return compiled;
}

async function loadEngineSourceRedirects(projectRoot) {
  const source = await readFile(
    path.join(projectRoot, 'src', 'data', 'engine-routes.ts'),
    'utf8',
  );
  const rules = [];
  const pattern = /domain:\s*['"]([^'"]+)['"],\s*topicSlug:\s*['"]([^'"]+)['"]/g;
  for (const match of source.matchAll(pattern)) {
    const [, domain, topicSlug] = match;
    const sourcePrefix = `/${topicSlug}`;
    rules.push({
      match(routePath) {
        if (routePath === sourcePrefix) return '';
        if (routePath.startsWith(`${sourcePrefix}/`)) {
          return routePath.slice(sourcePrefix.length + 1);
        }
        return null;
      },
      destination: `/${domain}/${topicSlug}/:path*`,
    });
  }
  return rules;
}

async function loadRedirects(projectRoot) {
  try {
    const manifest = JSON.parse(
      await readFile(path.join(projectRoot, '.next', 'routes-manifest.json'), 'utf8'),
    );
    return compileManifestRedirects(manifest);
  } catch {
    // Fall back to the authoritative engine route map if the manifest is not
    // present (for example when invoked against a trimmed build directory).
    try {
      return await loadEngineSourceRedirects(projectRoot);
    } catch {
      return [];
    }
  }
}

function applyRedirect(routePath, redirects) {
  for (const redirect of redirects) {
    const rest = redirect.match(routePath);
    if (rest === null) continue;

    const destination = redirect.destination.includes(':path*')
      ? redirect.destination.replace(/:path\*/g, rest)
      : redirect.destination;
    return normalizeRoutePath(destination);
  }
  return routePath;
}

export function canonicalizeRoutePath(routePath, redirects, maxHops = 5) {
  let current = normalizeRoutePath(routePath);
  const seen = new Set([current]);
  for (let hop = 0; hop < maxHops; hop += 1) {
    const next = applyRedirect(current, redirects);
    if (next === current) break;
    if (seen.has(next)) break;
    seen.add(next);
    current = next;
  }
  return current;
}

function classifyRoute(routePath) {
  if (routePath === '/') {
    return { changefreq: 'weekly', priority: '1.0' };
  }

  const segments = routePath.split('/').filter(Boolean);
  if (segments.length === 1) {
    if (DOMAIN_HUBS.has(segments[0])) {
      return { changefreq: 'weekly', priority: '0.9' };
    }
    if (segments[0] === 'topics' || segments[0] === 'interview') {
      return { changefreq: 'weekly', priority: '0.8' };
    }
    return { changefreq: 'monthly', priority: '0.5' };
  }

  if (segments[0] === 'interview') {
    if (segments.length === 2) {
      return { changefreq: 'weekly', priority: '0.8' };
    }
    return { changefreq: 'monthly', priority: '0.7' };
  }

  if (DOMAIN_HUBS.has(segments[0])) {
    if (segments.length === 2) {
      return { changefreq: 'weekly', priority: '0.8' };
    }
    if (segments.length === 3) {
      return { changefreq: 'monthly', priority: '0.6' };
    }
    return { changefreq: 'monthly', priority: '0.5' };
  }

  return { changefreq: 'monthly', priority: '0.5' };
}

function normalizeBaseUrl(baseUrl) {
  return (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function normalizeLastmod(value) {
  const trimmed = (value ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}(?:T[\d:.+-Z]+)?$/.test(trimmed) ? trimmed : '';
}

export async function buildSitemapEntries({ appDir, baseUrl, redirects, recordedRoutes = [], existingPaths = [] }) {
  const files = appDir ? await collectHtmlFiles(appDir) : [];
  const routeSet = new Set();

  for (const rawPath of existingPaths) {
    const normalized = normalizeRoutePath(rawPath);
    if (isExcludedRoute(normalized)) continue;
    const canonical = canonicalizeRoutePath(normalized, redirects);
    if (isExcludedRoute(canonical)) continue;
    routeSet.add(canonical);
  }

  for (const file of files) {
    const rawRoute = htmlFileToRoutePath(appDir, file);
    if (!rawRoute) continue;
    if (isExcludedRoute(rawRoute)) continue;

    const canonical = canonicalizeRoutePath(rawRoute, redirects);
    if (isExcludedRoute(canonical)) continue;
    routeSet.add(canonical);
  }

  for (const rawRoute of recordedRoutes) {
    const normalized = normalizeRoutePath(rawRoute);
    if (isExcludedRoute(normalized)) continue;
    const canonical = canonicalizeRoutePath(normalized, redirects);
    if (isExcludedRoute(canonical)) continue;
    routeSet.add(canonical);
  }

  const siteUrl = normalizeBaseUrl(baseUrl);
  return Array.from(routeSet)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((routePath) => {
      const { changefreq, priority } = classifyRoute(routePath);
      return {
        loc: `${siteUrl}${routePath === '/' ? '/' : routePath}`,
        changefreq,
        priority,
      };
    });
}

export function renderSitemapXml(entries, lastmod = '') {
  const validLastmod = normalizeLastmod(lastmod);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const entry of entries) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    if (validLastmod) {
      lines.push(`    <lastmod>${escapeXml(validLastmod)}</lastmod>`);
    }
    lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
    lines.push(`    <priority>${entry.priority}</priority>`);
    lines.push('  </url>');
  }

  lines.push('</urlset>');
  lines.push('');
  return lines.join('\n');
}

async function findBuildAppDir(projectRoot) {
  const candidates = [
    path.join(projectRoot, '.next', 'server', 'app'),
    path.join(projectRoot, '.vercel', 'output', 'static'),
    path.join(projectRoot, '.vercel', 'output', 'static', 'app'),
    path.join(projectRoot, '.vercel', 'output', 'server', 'app'),
  ];

  for (const candidate of candidates) {
    try {
      const info = await stat(candidate);
      if (!info.isDirectory()) continue;
      const files = await collectHtmlFiles(candidate);
      if (files.length > 0) return candidate;
    } catch {
      // Try the next candidate build layout.
    }
  }

  return null;
}

async function countExistingSitemap(outputPath) {
  try {
    const existing = await readFile(outputPath, 'utf8');
    return (existing.match(/<loc>/g) ?? []).length;
  } catch {
    return 0;
  }
}

async function readExistingSitemapPaths(outputPath) {
  try {
    const existing = await readFile(outputPath, 'utf8');
    const paths = [];
    for (const match of existing.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      try {
        paths.push(new URL(match[1]).pathname);
      } catch {
        // Ignore malformed loc entries; the rewrite below replaces them.
      }
    }
    return paths;
  } catch {
    return [];
  }
}

export async function generateSitemap(options = {}) {
  const projectRoot = options.projectRoot ?? process.cwd();
  const outputPath =
    options.outputPath ?? path.join(projectRoot, 'public', 'sitemap.xml');
  const baseUrl =
    options.baseUrl ??
    process.env.SITEMAP_BASE_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    DEFAULT_BASE_URL;

  // Vercel's build pipeline can move/trim prerendered HTML out of
  // `.next/server/app` into its Build Output API directory before npm's
  // postbuild hook runs. Search known layouts and fall back to preserving the
  // committed sitemap rather than failing an otherwise successful deployment.
  const appDir =
    options.appDir ?? (await findBuildAppDir(projectRoot));

  const redirects = options.redirects ?? (await loadRedirects(projectRoot));
  const recordedRoutes = options.recordedRoutes ?? (await collectRecordedRoutes(projectRoot));

  if (!appDir) {
    const existingCount = await countExistingSitemap(outputPath);
    if (existingCount === 0) {
      throw new Error(
        'No prerendered app directory with HTML was found (.next/server/app or .vercel/output/static). Run a production build before generating the sitemap.',
      );
    }

    // Vercel's postbuild hook may run after Next's output has been moved to the
    // Build Output API directory. When trim manifests are available, merge them
    // with the previously generated routes so new on-demand pages are listed.
    const existingPaths = await readExistingSitemapPaths(outputPath);
    if (recordedRoutes.length === 0 || existingPaths.length === 0) {
      return { count: existingCount, outputPath, keptExisting: true };
    }
    const mergedEntries = await buildSitemapEntries({
      appDir: null,
      baseUrl,
      redirects,
      recordedRoutes,
      existingPaths,
    });
    if (mergedEntries.length === 0) {
      return { count: existingCount, outputPath, keptExisting: true };
    }
    const mergedXml = renderSitemapXml(mergedEntries, process.env.SITEMAP_LAST_MOD ?? '');
    const mergedDir = path.dirname(outputPath);
    await mkdir(mergedDir, { recursive: true });
    const mergedTemp = path.join(
      mergedDir,
      `.sitemap.xml.${process.pid}.${Date.now()}.tmp`,
    );
    await writeFile(mergedTemp, mergedXml, 'utf8');
    await rename(mergedTemp, outputPath);
    return { count: mergedEntries.length, outputPath, xml: mergedXml };
  }

  const entries = await buildSitemapEntries({ appDir, baseUrl, redirects, recordedRoutes });
  if (entries.length === 0) {
    const existingCount = await countExistingSitemap(outputPath);
    if (existingCount > 0) {
      return { count: existingCount, outputPath, keptExisting: true };
    }
    throw new Error('Refusing to write an empty sitemap.xml');
  }

  const xml = renderSitemapXml(entries, process.env.SITEMAP_LAST_MOD ?? '');
  const outputDir = path.dirname(outputPath);
  await mkdir(outputDir, { recursive: true });
  const tempPath = path.join(
    outputDir,
    `.sitemap.xml.${process.pid}.${Date.now()}.tmp`,
  );
  try {
    await writeFile(tempPath, xml, 'utf8');
    await rename(tempPath, outputPath);
  } catch (error) {
    await rm(tempPath, { force: true }).catch(() => {});
    throw error;
  }

  return { count: entries.length, outputPath, xml };
}

async function main() {
  const { count, outputPath, keptExisting } = await generateSitemap();
  if (keptExisting) {
    console.warn(
      `No prerendered HTML directory available; kept existing sitemap.xml with ${count} URLs at ${path.relative(process.cwd(), outputPath)}`,
    );
  } else {
    console.log(
      `Generated sitemap.xml with ${count} URLs at ${path.relative(process.cwd(), outputPath)}`,
    );
  }
}

const isMain =
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
