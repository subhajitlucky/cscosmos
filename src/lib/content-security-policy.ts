/**
 * Static CSP shared by Next.js routing rules. Policy selection depends only on
 * the incoming path; there is no request-time proxy or nonce generation.
 * Separate, non-overlapping rules preserve cross-origin framing on /embed only.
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

// Keep the previous proxy's asset exclusions. The embed branch is disjoint from
// the general rule so a response never receives two CSP headers on the CDN.
export const staticContentSecurityPolicyHeaders = () => [
  {
    source: '/((?!embed(?:/|$)|_next/static|_next/image|favicon.ico).*)',
    headers: [{ key: 'Content-Security-Policy', value: buildContentSecurityPolicy('/') }],
  },
  {
    source: '/embed/:path*',
    headers: [{ key: 'Content-Security-Policy', value: buildContentSecurityPolicy('/embed') }],
  },
];
