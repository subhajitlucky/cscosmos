import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Path-aware Content-Security-Policy.
 *
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` (same functionality, new
 * file convention); this is the route-aware header generator for CSP.
 *
 * Why CSP lives here instead of next.config.ts `headers()`:
 *  - Every route needs framing protection, but /embed and /embed/* are meant
 *    to be framed by other origins. `frame-ancestors` cannot be overridden by
 *    a later `headers()` entry, so the value has to be chosen per request.
 *  - Response-only header modification (no request header rewriting/rewrites)
 *    keeps static/SSG pages static.
 *
 * Residual directives:
 *  - script-src 'unsafe-inline' is required by the static/SSG App Router
 *    output (inline hydration/flight bootstrap scripts and the theme init
 *    script in src/app/layout.tsx). Removing it requires nonces and dynamic
 *    rendering of every route.
 *  - script-src 'unsafe-eval' is required by the in-browser Solidity compiler
 *    worker (eval of the locally served soljson bundle after SHA-256
 *    verification) and by teaching labs that evaluate user code.
 *  - script-src 'wasm-unsafe-eval' is required by WebAssembly labs.
 *  - Vercel Analytics loads its dev script from va.vercel-scripts.com and
 *    reports to vitals.vercel-insights.com; production uses same-origin
 *    /_vercel/insights/script.js.
 *  - connect-src keeps https: for BYO-endpoint AI tutor requests; dev adds
 *    localhost + websocket origins for HMR.
 */
const VERCEL_ANALYTICS_SCRIPT_SRC = [
  'https://va.vercel-scripts.com',
  'https://vitals.vercel-insights.com',
].join(' ');

const VERCEL_ANALYTICS_CONNECT_SRC = [
  'https://vitals.vercel-insights.com',
  'https://*.vercel-insights.com',
].join(' ');

export function buildContentSecurityPolicy(pathname: string): string {
  // /embed/topic/[topicSlug] is the explicit embed wrapper; allow any parent
  // origin to frame it. All other paths may only be framed same-origin.
  const isEmbedPath = pathname === '/embed' || pathname.startsWith('/embed/');
  const frameAncestors = isEmbedPath ? '*' : "'self'";

  const isDev = process.env.NODE_ENV === 'development';
  const connectSrc = isDev
    ? ["'self'", 'https:', 'http://localhost:*', 'http://127.0.0.1:*', 'ws:', 'wss:', VERCEL_ANALYTICS_CONNECT_SRC].join(' ')
    : ["'self'", 'https:', VERCEL_ANALYTICS_CONNECT_SRC].join(' ');

  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' ${VERCEL_ANALYTICS_SCRIPT_SRC}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "frame-src 'self' blob: data:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join('; ');
}

export function proxy(request: NextRequest): NextResponse {
  const response = NextResponse.next();
  response.headers.set(
    'Content-Security-Policy',
    buildContentSecurityPolicy(request.nextUrl.pathname),
  );
  return response;
}

export const config = {
  // Cover all pages and API routes (including /api and /embed), while skipping
  // immutable build assets and the favicon so static delivery is untouched.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
