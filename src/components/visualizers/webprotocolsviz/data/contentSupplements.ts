type Supplement = {
  detailedSections?: { title: string; content?: string; code?: string; subItems?: { label: string; description: string }[] }[];
  syntax?: string;
  analogy?: string;
  example?: {
    request?: string;
    response?: string;
    explanation?: string;
    highlights?: string[];
  };
};

/** Fills the remaining template gaps so every module has syntax, analogy, and an example. */
export const CONTENT_SUPPLEMENTS: Record<string, Supplement> = {
  'request-response': {
    syntax: 'GET /users/42 HTTP/1.1\nHost: example.com\nAccept: application/json\n\nHTTP/1.1 200 OK\nContent-Type: application/json\n\n{"id":42}',
    analogy: 'A request/response exchange is like mailing a prepaid reply envelope: the request carries the address and question, and the response comes back with a status stamp and the content you asked for.',
  },
  methods: {
    syntax: 'GET    /users/42 HTTP/1.1   # safe + idempotent\nPUT    /users/42 HTTP/1.1   # idempotent replace\nPATCH  /users/42 HTTP/1.1   # partial update\nDELETE /users/42 HTTP/1.1   # idempotent remove',
    analogy: 'HTTP methods are action verbs on a work order: GET reads the file, PUT replaces the whole page, PATCH edits a paragraph, DELETE removes the page, and POST files a brand-new report.',
  },
  'headers-intro': {
    analogy: 'Headers are the shipping label and handling instructions attached to a parcel — they never become the item inside, but they tell every handler how to route, decode, cache, and secure it.',
  },
  'request-headers': {
    detailedSections: [
      {
        title: 'Conditional and range request fields',
        content: 'If-None-Match and If-Modified-Since turn a GET into a conditional validation request. If-Match and If-Unmodified-Since protect writes as preconditions. Range asks for a byte slice and If-Range resumes only when the validator still matches.',
      },
    ],
    syntax: 'Host: example.com\nAccept: application/json\nAccept-Encoding: br, gzip\nAuthorization: Bearer <token>\nIf-None-Match: "v2"',
    analogy: 'Request headers are the preferences slip you hand a restaurant: what you can eat (Accept), what language you speak (Accept-Language), and your membership card (Authorization).',
  },
  'response-headers': {
    detailedSections: [
      {
        title: 'Response fields that control caching and security',
        content: 'Cache-Control sets freshness and scope, ETag and Last-Modified supply validators, Vary declares cache-key dimensions, and security headers such as Strict-Transport-Security and Content-Security-Policy restrict browser behavior.',
      },
    ],
    syntax: 'HTTP/1.1 200 OK\nContent-Type: text/html; charset=utf-8\nCache-Control: public, max-age=3600\nETag: "v2"\nVary: Accept-Encoding',
    analogy: 'Response headers are the packing slip on a delivered box: they say what is inside (Content-Type), how long it stays fresh (Cache-Control), and what to check before accepting a replacement (ETag).',
  },
  'status-codes': {
    detailedSections: [
      {
        title: 'Choosing the right error response',
        content: 'Use 400 for malformed syntax, 401 when authentication is missing/invalid, 403 when authenticated but forbidden, 404 when the resource is absent, 409 for state conflicts, 412 for failed preconditions, 429 for rate limits (with Retry-After), and 503 for temporary unavailability. Do not tunnel failures through 200.',
      },
    ],
    syntax: '1xx Informational  · 2xx Success (200, 201, 204, 206)\n3xx Redirection (301, 304, 307, 308)\n4xx Client error (400, 401, 403, 404, 412, 429)\n5xx Server error (500, 502, 503, 504)',
    analogy: 'Status codes are delivery tracking states: 2xx delivered, 3xx redirected or “use the copy you already have”, 4xx the address/problem is on your side, 5xx the warehouse failed.',
  },
  'caching-basics': {
    syntax: 'Cache-Control: public, max-age=3600\nETag: "v3"\nAge: 120',
    example: {
      request: 'GET /app.js HTTP/1.1\nHost: example.com\nIf-None-Match: "v3"',
      response: 'HTTP/1.1 304 Not Modified\nETag: "v3"\nCache-Control: public, max-age=3600',
      explanation: 'The browser already holds a fresh-enough copy, validates it with the stored ETag, and the server answers 304 with no body so zero file bytes cross the network.',
      highlights: ['Freshness avoids the network entirely', 'Validation saves bytes when freshness expires'],
    },
  },
  'cache-control': {
    detailedSections: [
      {
        title: 'Shared caches, Vary and revalidation',
        content: 'Shared caches such as CDNs honor s-maxage and must respect private; Vary keeps negotiated variants separate. When freshness expires, the cache revalidates with If-None-Match or If-Modified-Since, and stale-while-revalidate can hide origin latency by serving stale during background validation.',
      },
    ],
    analogy: 'Cache-Control is the expiry label on a milk carton: max-age tells the browser when it is still fresh, no-store says never put it in the fridge, and no-cache says check the date with the store before drinking.',
  },
  'etag-last-modified': {
    syntax: 'ETag: "v2"\nIf-None-Match: "v2"   → 304 Not Modified\nIf-Match: "v7"        → 412 Precondition Failed on mismatch',
    analogy: 'An ETag is a fingerprint on a document: the browser sends the fingerprint back, and the server answers “still identical” (304) or sends a new copy because the fingerprint changed.',
  },
  'browser-vs-cdn': {
    syntax: 'Cache-Control: public, s-maxage=600, max-age=60\nVary: Accept-Encoding',
    analogy: 'A browser cache is your personal pantry; a CDN is the neighborhood warehouse. The pantry is checked first, the warehouse serves nearby users, and the origin factory is the last resort.',
    example: {
      request: 'GET /logo.png HTTP/1.1\nHost: cdn.example.com',
      response: 'HTTP/1.1 200 OK\nCache-Control: public, s-maxage=600\nX-Cache: HIT\nAge: 120',
      explanation: 'The nearest CDN edge has a fresh shared copy and serves it in one short hop. A user whose browser still has the asset would not even send this request.',
      highlights: ['s-maxage controls the shared edge TTL', 'Purge CDN does not clear individual browser caches'],
    },
  },
  https: {
    syntax: 'TLS 1.3: ClientHello(key_share, sni, alpn) → ServerHello + Certificate + Finished → encrypted HTTP',
    example: {
      request: 'TLS ClientHello\nserver_name: example.com\nalpn: h2, http/1.1\nkey_share: X25519',
      response: 'TLS ServerHello\ncipher: TLS_AES_128_GCM_SHA256\nCertificate: SAN=DNS:example.com\nFinished ✓ → HTTP/2 encrypted',
      explanation: 'The client verifies the certificate and derives forward-secret traffic keys from the key shares; every application byte that follows is encrypted.',
      highlights: ['TLS 1.3 completes in 1-RTT', 'HSTS prevents future HTTP downgrades'],
    },
  },
  cookies: {
    syntax: 'Set-Cookie: session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600\nCookie: session=abc123',
    analogy: 'A cookie is a coat-check ticket: the server gives you a small token, you present it automatically on return visits, and the server looks up the real session in its own storage.',
  },
  'http2-http3': {
    syntax: ':method: GET\n:path: /index.html\n:scheme: https\n:authority: example.com    # HTTP/2 pseudo-headers; HTTP/3 keeps semantics over QUIC streams',
    example: {
      request: 'HTTP/2 HEADERS stream=1\n:method: GET, :path: /app.js, :authority: example.com',
      response: 'HTTP/3 200 OK\nAlt-Svc: h3=":443"; ma=86400\ncontent-type: application/javascript\n[stream 1 DATA]',
      explanation: 'Both HTTP/2 and HTTP/3 keep HTTP semantics (methods, status, fields) while changing transport framing: multiplexed streams over TCP vs independent QUIC streams over UDP.',
      highlights: ['HTTP/2 removes HTTP-level ordering but still has TCP HOL blocking', 'HTTP/3 removes TCP HOL blocking and supports connection migration'],
    },
  },
  'dns-connection-lifecycle': {
    syntax: 'DNS A/AAAA lookup → TCP SYN / SYN-ACK / ACK → TLS 1.3 handshake → HTTP request/response',
    example: {
      request: 'GET / HTTP/2\n:authority: example.com',
      response: 'Connection setup trace:\nDNS 18ms → TCP 26ms → TLS 30ms → TTFB 44ms\nHTTP/2 200 OK\ncontent-type: text/html',
      explanation: 'Before the first HTTP byte, the client resolves the host, establishes TCP, and completes TLS. Cached DNS records and reused connections remove most of that setup cost.',
      highlights: ['DNS TTL controls cache lifetime', 'Keep-alive and TLS resumption cut repeat latency'],
    },
  },
  performance: {
    syntax: 'Cache-Control: public, max-age=31536000, immutable\nContent-Encoding: br\n<link rel="preconnect" href="https://cdn.example.com">',
    analogy: 'Performance work is packing for a trip: cache what you will reuse, compress bulky items, and only pack what you need for this page — packing everything twice slows every arrival.',
    example: {
      request: 'GET /assets/app.9f3c.js HTTP/1.1\nAccept-Encoding: br, gzip',
      response: 'HTTP/1.1 200 OK\nContent-Encoding: br\nCache-Control: public, max-age=31536000, immutable\nContent-Length: 48210',
      explanation: 'Hashed immutable assets can be cached for a year, Brotli shrinks transfer size, and a new deploy changes the filename so caches never serve stale code.',
      highlights: ['Versioned filenames make year-long caching safe', 'preconnect hides DNS/TCP/TLS setup latency'],
    },
  },
};
