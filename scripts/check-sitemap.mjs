/* global console, process, fetch, URL, AbortSignal */
import { readFile } from 'node:fs/promises';

// Only hit a local Next production server, never the public deployment.
const base = new URL(`http://127.0.0.1:${Number(process.env.PORT ?? 3000)}`);
const xml = await readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]));
if (!urls.length) throw new Error('No URLs found in public/sitemap.xml');
const paths = new Set(urls.map(url => url.pathname));
if (paths.size !== urls.length) throw new Error('Duplicate sitemap paths');

const issues = [];
const titles = new Map();
const links = new Map();
async function check(path, source, hops = 0) {
  try {
    const local = new URL(base);
    local.pathname = path;
    const response = await fetch(local, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
    const html = await response.text();
    if (response.status !== 200 || /NEXT_HTTP_ERROR_FALLBACK;404|id="__next_error__"/.test(html)) {
      // Non-indexed internal links can intentionally redirect, e.g. a legacy alias.
      const location = response.headers.get('location');
      if (source && location && hops < 5 && [301, 302, 303, 307, 308].includes(response.status)) {
        const next = new URL(location, local);
        if (next.origin !== base.origin && next.origin !== urls[0].origin) return;
        if (paths.has(next.pathname)) return; // Checked by the sitemap pass.
        return check(next.pathname, source, hops + 1);
      }
      issues.push(`${path} returned ${response.status} or an error page${source ? ' from ' + source : ''}`);
      return;
    }
    if (source) return;

    // Match Next's rendered HTML, excluding serialized React data.
    const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const title = markup.match(/<title>([^<]+)<\/title>/i)?.[1];
    if (!title) issues.push(`${path} has no title`);
    else if (titles.has(title)) issues.push(`${path} shares its title with ${titles.get(title)}`);
    else titles.set(title, path);

    const canonical = markup.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    if (!canonical || new URL(canonical).href !== new URL(path, urls[0]).href) {
      issues.push(`${path} has canonical ${canonical ?? 'missing'}`);
    }
    if (/<meta name="robots" content="[^"]*noindex/i.test(markup)) issues.push(`${path} is noindex`);
    if ((markup.match(/<h1[ >]/gi) ?? []).length !== 1) issues.push(`${path} needs one h1`);
    for (const [, href] of markup.matchAll(/<a\b[^>]*?\shref="([^"]+)"/gi)) {
      const link = new URL(href, new URL(path, urls[0]));
      if (link.origin !== urls[0].origin || paths.has(link.pathname)) continue;
      if (link.pathname.startsWith('/api/') || links.has(link.pathname)) continue;
      links.set(link.pathname, path);
    }
  } catch (error) {
    issues.push(`${path} — ${error.message}`);
  }
}

async function scan(iterator) {
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (const [path, source] of iterator) await check(path, source);
  }));
}

await scan(Array.from(paths, path => [path]).values());
await scan(links.entries());
console.log(`Checked ${paths.size} sitemap pages and ${links.size} additional internal paths. Found ${issues.length} issues.`);
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
}
