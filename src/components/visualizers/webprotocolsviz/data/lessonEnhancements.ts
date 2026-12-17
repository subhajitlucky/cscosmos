export interface LessonReference {
  label: string;
  href: string;
}

export interface LessonEnhancement {
  objectives: string[];
  pitfalls: string[];
  references: LessonReference[];
}

const RFC9110: LessonReference = { label: 'RFC 9110 · HTTP Semantics', href: 'https://www.rfc-editor.org/rfc/rfc9110.html' };
const RFC9111: LessonReference = { label: 'RFC 9111 · HTTP Caching', href: 'https://www.rfc-editor.org/rfc/rfc9111.html' };
const RFC9112: LessonReference = { label: 'RFC 9112 · HTTP/1.1', href: 'https://www.rfc-editor.org/rfc/rfc9112.html' };
const RFC9113: LessonReference = { label: 'RFC 9113 · HTTP/2', href: 'https://www.rfc-editor.org/rfc/rfc9113.html' };
const RFC9114: LessonReference = { label: 'RFC 9114 · HTTP/3', href: 'https://www.rfc-editor.org/rfc/rfc9114.html' };
const RFC8446: LessonReference = { label: 'RFC 8446 · TLS 1.3', href: 'https://www.rfc-editor.org/rfc/rfc8446.html' };
const RFC6265: LessonReference = { label: 'RFC 6265 · HTTP Cookies', href: 'https://www.rfc-editor.org/rfc/rfc6265.html' };
const RFC6455: LessonReference = { label: 'RFC 6455 · WebSocket Protocol', href: 'https://www.rfc-editor.org/rfc/rfc6455.html' };
const MDN_HTTP: LessonReference = { label: 'MDN · HTTP reference', href: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' };

export const LESSON_ENHANCEMENTS: Record<string, LessonEnhancement> = {
  'http-intro': {
    objectives: ['Define HTTP as a stateless request/response protocol', 'Identify clients, servers, and the role of TCP/TLS underneath', 'Explain why cookies or tokens add state'],
    pitfalls: ['Saying HTTP/1.1 closes the connection after every response', 'Confusing the protocol with HTML or the browser rendering engine'],
    references: [RFC9110, RFC9112],
  },
  'request-response': {
    objectives: ['Break a request into line, headers, and optional body', 'Break a response into status line, headers, and body', 'Trace the network phases before bytes are exchanged'],
    pitfalls: ['Assuming servers can push unsolicited responses in HTTP/1.1', 'Forgetting that the status line is not a header'],
    references: [RFC9110, RFC9112],
  },
  methods: {
    objectives: ['Classify methods as safe and/or idempotent', 'Choose between PUT and PATCH and between POST and PUT', 'Use HEAD and OPTIONS for discovery and preflight'],
    pitfalls: ['Calling PATCH idempotent by default', 'Using GET for state-changing actions'],
    references: [RFC9110],
  },
  'headers-intro': {
    objectives: ['Read header fields as case-insensitive key/value metadata', 'Distinguish request, response, representation, and custom headers', 'Recognize obsolete General/Entity classifications'],
    pitfalls: ['Treating header names as case-sensitive', 'Assuming headers are always trustworthy input'],
    references: [RFC9110, MDN_HTTP],
  },
  'request-headers': {
    objectives: ['Identify mandatory Host and useful negotiation headers', 'Use Accept, Accept-Encoding, and Authorization correctly', 'Explain how Cookie attaches to matching requests'],
    pitfalls: ['Sending credentials in URL query strings instead of headers', 'Assuming User-Agent uniquely identifies a browser'],
    references: [RFC9110, RFC9112],
  },
  'response-headers': {
    objectives: ['Select Content-Type and Content-Length for a payload', 'Use Cache-Control, ETag, and Vary for safe caching', 'Explain Set-Cookie and Location semantics'],
    pitfalls: ['Omitting Vary when responses differ by Accept-Encoding or Origin', 'Returning a body on 204 or 304 responses'],
    references: [RFC9110, RFC9111],
  },
  'status-codes': {
    objectives: ['Map 1xx–5xx families to outcome classes', 'Distinguish 401 vs 403 and 502 vs 504', 'Use 303/307/308 to preserve method semantics on redirects'],
    pitfalls: ['Returning 200 with an error payload instead of a 4xx/5xx status', 'Treating 304 as a redirect or error'],
    references: [RFC9110],
  },
  'caching-basics': {
    objectives: ['Explain cache hits, misses, and revalidation', 'Identify private browser vs shared CDN caches', 'List freshness and validation headers'],
    pitfalls: ['Confusing no-cache with no-store', 'Caching personalized responses in shared caches without private'],
    references: [RFC9111],
  },
  'cache-control': {
    objectives: ['Combine max-age, no-store, no-cache, and public/private', 'Explain how shared caches honor s-maxage', 'Choose TTLs by content volatility'],
    pitfalls: ['Setting one-year max-age on unversioned assets', 'Using no-cache as "do not cache"'],
    references: [RFC9111],
  },
  'etag-last-modified': {
    objectives: ['Describe strong vs weak ETag validators', 'Trace If-None-Match → 304 and If-Match → 412', 'Decide between ETag and Last-Modified validation'],
    pitfalls: ['Generating a new ETag per request from timestamps', 'Ignoring If-Match on concurrent updates'],
    references: [RFC9110, RFC9111],
  },
  'browser-vs-cdn': {
    objectives: ['Compare private and shared cache layers', 'Explain CDN edge routing and cache keys', 'Plan invalidation and versioned asset names'],
    pitfalls: ['Assuming flushing the CDN clears browser caches', 'Forgetting Vary when the CDN serves multiple encodings'],
    references: [RFC9111],
  },
  https: {
    objectives: ['Explain HTTPS as HTTP over TLS', 'Outline TLS 1.3 key share and certificate verification', 'Describe HSTS and ALPN roles'],
    pitfalls: ['Calling the protocol SSL instead of TLS', 'Skipping hostname/SAN validation'],
    references: [RFC8446, MDN_HTTP],
  },
  cookies: {
    objectives: ['Explain statelessness and how Set-Cookie adds state', 'Trace cookie send-back on matching domains/paths', 'Identify session cookies vs persistent cookies'],
    pitfalls: ['Storing sensitive data in cookies without HttpOnly/Secure', 'Assuming cookies work across arbitrary domains'],
    references: [RFC6265, RFC9110],
  },
  'cors-security': {
    objectives: ['Identify simple vs preflighted cross-origin requests', 'Read allow-origin/methods/headers/credentials headers', 'Apply CSP, HSTS, and nosniff headers'],
    pitfalls: ['Thinking CORS blocks the server from receiving the request', 'Combining Access-Control-Allow-Credentials with wildcard origin'],
    references: [RFC9110, MDN_HTTP],
  },
  'http2-http3': {
    objectives: ['Explain HTTP/2 binary framing and multiplexing', 'Contrast TCP head-of-line blocking with QUIC streams', 'Describe 0-RTT trade-offs and connection migration'],
    pitfalls: ['Assuming HTTP/2 removes all head-of-line blocking', 'Using 0-RTT for non-idempotent requests'],
    references: [RFC9113, RFC9114, RFC8446],
  },
  'websockets-sse': {
    objectives: ['Describe the WebSocket upgrade handshake and framing', 'Explain SSE event streams and reconnection', 'Choose between WebSockets, SSE, and polling'],
    pitfalls: ['Using WebSockets for simple server-to-client streams', 'Skipping Origin validation on WebSocket upgrades'],
    references: [RFC6455, MDN_HTTP],
  },
  'dns-connection-lifecycle': {
    objectives: ['Order DNS, TCP, TLS, and HTTP phases', 'Explain recursive DNS resolution and TTL caching', 'Describe TCP 3-way handshake and keep-alive pooling'],
    pitfalls: ['Ignoring DNS/TCP/TLS setup time in latency budgets', 'Opening a new TCP+TLS connection for every asset'],
    references: [RFC9112, RFC8446],
  },
  performance: {
    objectives: ['Apply immutable versioned static caching', 'Identify cache-busting, under-caching, and over-caching', 'Measure TTFB and Core Web Vitals'],
    pitfalls: ['Optimizing images without fixing server TTFB', 'Serving oversized uncompressed text assets'],
    references: [RFC9111, MDN_HTTP],
  },
  'http-semantics': {
    objectives: ['Apply the safe/idempotent method matrix', 'Use If-Match and If-None-Match for concurrency and cache validation', 'Serve byte ranges and negotiate representations with Vary'],
    pitfalls: ['Using PATCH for replacements instead of PUT', 'Forgetting Vary when content negotiation returns different bodies'],
    references: [RFC9110, RFC9111],
  },
  'cookie-security': {
    objectives: ['Configure HttpOnly, Secure, SameSite, and scope attributes', 'Explain how cookies and CSRF interact', 'Evaluate third-party cookie restrictions and partitioned cookies'],
    pitfalls: ['Using SameSite=None without Secure', 'Relying solely on SameSite for CSRF protection on state-changing endpoints'],
    references: [RFC6265, MDN_HTTP],
  },
  'advanced-caching': {
    objectives: ['Choose s-maxage and stale-while-revalidate for shared caches', 'Compute freshness age and handle Vary variants', 'Design invalidation and purge strategy'],
    pitfalls: ['Setting stale-while-revalidate on personalized responses', 'Forgetting Age/Date math when debugging CDN staleness'],
    references: [RFC9111],
  },
  'tls-certificates': {
    objectives: ['Order TLS 1.3 handshake messages and key exchange', 'Validate a certificate chain and SAN hostname match', 'Explain SNI, ALPN, and 0-RTT replay risk'],
    pitfalls: ['Ignoring SAN when checking a certificate', 'Enabling 0-RTT for POST/PATCH requests'],
    references: [RFC8446, RFC9114],
  },
  'security-headers': {
    objectives: ['Deploy a CSP with nonces/hashes and strict-dynamic', 'Apply HSTS, frame-ancestors, and isolation headers', 'Use SRI and Permissions-Policy to limit third-party risk'],
    pitfalls: ['Leaving unsafe-inline in script-src', 'Using X-Frame-Options alone without frame-ancestors'],
    references: [RFC9110, MDN_HTTP],
  },
};
