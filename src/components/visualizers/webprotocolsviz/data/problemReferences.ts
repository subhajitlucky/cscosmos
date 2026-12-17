export interface ProblemReference {
  label: string;
  href: string;
}

const RFC = (n: number) => `https://www.rfc-editor.org/rfc/rfc${n}.html`;

export const PROBLEM_REFERENCES: Record<string, ProblemReference> = {
  'http-intro': { label: 'RFC 9110 · HTTP Semantics', href: RFC(9110) },
  'request-response': { label: 'RFC 9112 · HTTP/1.1', href: RFC(9112) },
  methods: { label: 'RFC 9110 §9 · Methods', href: RFC(9110) },
  'headers-intro': { label: 'RFC 9110 §5 · Fields', href: RFC(9110) },
  'request-headers': { label: 'RFC 9110 §7 · Request fields', href: RFC(9110) },
  'response-headers': { label: 'RFC 9110 §10 · Response fields', href: RFC(9110) },
  'status-codes': { label: 'RFC 9110 §15 · Status codes', href: RFC(9110) },
  'caching-basics': { label: 'RFC 9111 · HTTP Caching', href: RFC(9111) },
  'cache-control': { label: 'RFC 9111 §5.2 · Cache-Control', href: RFC(9111) },
  'etag-last-modified': { label: 'RFC 9111 §4.3 · Validation', href: RFC(9111) },
  'browser-vs-cdn': { label: 'RFC 9111 §3 · Storing responses', href: RFC(9111) },
  https: { label: 'RFC 8446 · TLS 1.3', href: RFC(8446) },
  cookies: { label: 'RFC 6265 · HTTP Cookies', href: RFC(6265) },
  'cors-security': { label: 'Fetch Standard · CORS protocol', href: 'https://fetch.spec.whatwg.org/#http-cors-protocol' },
  'http2-http3': { label: 'RFC 9113 · HTTP/2 & RFC 9114 · HTTP/3', href: RFC(9113) },
  'websockets-sse': { label: 'RFC 6455 · WebSocket & WHATWG SSE', href: RFC(6455) },
  'dns-connection-lifecycle': { label: 'RFC 9112 · HTTP/1.1 & RFC 8446 · TLS 1.3', href: RFC(9112) },
  performance: { label: 'RFC 9111 · Caching & MDN Web Vitals', href: RFC(9111) },
  'http-semantics': { label: 'RFC 9110 §8–14 · Semantics & Range', href: RFC(9110) },
  'cookie-security': { label: 'RFC 6265 & Fetch · Cookies', href: RFC(6265) },
  'advanced-caching': { label: 'RFC 9111 · HTTP Caching', href: RFC(9111) },
  'tls-certificates': { label: 'RFC 8446 & RFC 5280 · TLS & PKIX', href: RFC(8446) },
  'security-headers': { label: 'W3C CSP Level 3 & Fetch', href: 'https://www.w3.org/TR/CSP3/' },
};
