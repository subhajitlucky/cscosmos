export interface LessonPrimer {
  /** One plain-English paragraph that explains the idea without jargon. */
  bigIdea: string;
  keyTerms: { term: string; plain: string }[];
}

export const LESSON_PRIMERS: Record<string, LessonPrimer> = {
  'http-intro': {
    bigIdea: 'HTTP is the request-and-response language browsers and servers use to exchange web pages, JSON, images, and everything else. It does not remember previous requests by itself — cookies and tokens are what make a site feel “logged in.”',
    keyTerms: [
      { term: 'Client', plain: 'The browser or app asking for something.' },
      { term: 'Server', plain: 'The machine that answers with data or an error.' },
      { term: 'Stateless', plain: 'Each request starts fresh unless headers carry state.' },
    ],
  },
  'request-response': {
    bigIdea: 'Every HTTP interaction is one request followed by one response: the client asks a specific question, and the server replies with a status, metadata, and optionally a body. The server never starts the conversation on its own.',
    keyTerms: [
      { term: 'Request line', plain: 'The first line: method, path, and HTTP version.' },
      { term: 'Status line', plain: 'The first response line: version, status code, and reason phrase.' },
      { term: 'Header block', plain: 'Key/value metadata that describes the message.' },
    ],
  },
  methods: {
    bigIdea: 'HTTP methods describe intent: GET reads, POST creates or processes, PUT replaces, PATCH edits part, and DELETE removes. Safe methods never change data; idempotent methods can be retried without extra side effects.',
    keyTerms: [
      { term: 'Safe method', plain: 'Does not change server state (GET, HEAD, OPTIONS).' },
      { term: 'Idempotent', plain: 'Repeating the request leaves the same final result (PUT, DELETE).' },
      { term: 'PATCH', plain: 'Applies a partial update and is not automatically idempotent.' },
    ],
  },
  'headers-intro': {
    bigIdea: 'HTTP headers are small labelled fields attached to requests and responses. They carry the context — who is asking, what format is accepted, how to cache, and how to secure the reply — without cluttering the body.',
    keyTerms: [
      { term: 'Request header', plain: 'Client preferences or credentials (Accept, Authorization).' },
      { term: 'Response header', plain: 'Server instructions and metadata (Cache-Control, Location).' },
      { term: 'Representation header', plain: 'Describes the body (Content-Type, Content-Encoding).' },
    ],
  },
  'request-headers': {
    bigIdea: 'Request headers tell the server who you are and how you want the answer. Host picks the site, Accept and Accept-Encoding describe formats you can handle, and Authorization or Cookie proves who you are.',
    keyTerms: [
      { term: 'Host', plain: 'Which domain the client wants to reach.' },
      { term: 'Accept', plain: 'Media types the client understands, such as JSON or HTML.' },
      { term: 'Authorization', plain: 'Credentials such as a Bearer token; treat it as secret.' },
    ],
  },
  'response-headers': {
    bigIdea: 'Response headers tell the browser how to treat the reply: what type the body is, how long it can be cached, how to validate it later, and whether to store cookies or redirect somewhere else.',
    keyTerms: [
      { term: 'Content-Type', plain: 'The format of the body, like text/html or application/json.' },
      { term: 'Cache-Control', plain: 'Who may cache the response and for how long.' },
      { term: 'Set-Cookie', plain: 'Asks the browser to store a cookie for future requests.' },
    ],
  },
  'status-codes': {
    bigIdea: 'A status code is a three-digit result summary. The first digit tells you the category — 2xx worked, 3xx moved or cached, 4xx the client has a problem, and 5xx the server failed.',
    keyTerms: [
      { term: '2xx', plain: 'Success, such as 200 OK or 201 Created.' },
      { term: '304 Not Modified', plain: 'Use the cached copy; this is not an error or redirect.' },
      { term: '5xx', plain: 'The server or an upstream dependency failed.' },
    ],
  },
  'http-semantics': {
    bigIdea: 'HTTP has precise rules for what methods mean and how conditional or partial requests work. If-Match prevents overwriting someone else’s update, If-None-Match validates caches, and Range lets a client download only part of a file.',
    keyTerms: [
      { term: 'If-Match', plain: 'Only apply a write if the current ETag matches.' },
      { term: 'If-None-Match', plain: 'Return 304 if the client already has the current version.' },
      { term: '206 Partial Content', plain: 'Returns only the requested byte range.' },
    ],
  },
  'caching-basics': {
    bigIdea: 'Caching keeps a copy of a response so future requests can be served faster. A cache hit avoids the network; a miss fetches from the origin and stores the result for later.',
    keyTerms: [
      { term: 'Cache hit', plain: 'A valid stored copy satisfies the request.' },
      { term: 'Cache miss', plain: 'No usable copy exists, so the request goes to the origin.' },
      { term: 'Revalidation', plain: 'Asking the server whether a stored copy is still valid.' },
    ],
  },
  'cache-control': {
    bigIdea: 'Cache-Control is the server’s instruction manual for caches. max-age sets how long a copy stays fresh, no-store forbids saving it, and no-cache means “you may store it, but check with me before using it.”',
    keyTerms: [
      { term: 'max-age', plain: 'Seconds a response stays fresh without asking the server.' },
      { term: 'no-store', plain: 'Never write this response to any cache.' },
      { term: 'no-cache', plain: 'Store it, but revalidate before every reuse.' },
    ],
  },
  'etag-last-modified': {
    bigIdea: 'ETags are version fingerprints for resources. When a cache’s copy expires, the browser sends the old ETag back; the server replies 304 Not Modified if nothing changed, saving bandwidth.',
    keyTerms: [
      { term: 'ETag', plain: 'A version tag that changes when the content changes.' },
      { term: 'If-None-Match', plain: 'Sends the stored ETag to ask for 304 if still valid.' },
      { term: '304 Not Modified', plain: 'No body is sent; reuse the cached copy.' },
    ],
  },
  'browser-vs-cdn': {
    bigIdea: 'Caching happens in layers. The browser cache is private and instant, the CDN cache is shared and close to many users, and the origin is the source of truth. Each layer follows its own freshness rules.',
    keyTerms: [
      { term: 'Private cache', plain: 'Lives in one browser and serves one user.' },
      { term: 'Shared cache', plain: 'A CDN or proxy serving many users; honors s-maxage.' },
      { term: 'Purge', plain: 'Invalidates shared edge copies, but not visitors’ browsers.' },
    ],
  },
  'advanced-caching': {
    bigIdea: 'Large sites need finer cache rules than a single max-age. s-maxage sets CDN freshness, stale-while-revalidate hides origin latency, and Vary keeps different encodings or languages from colliding in one cache slot.',
    keyTerms: [
      { term: 's-maxage', plain: 'Freshness lifetime that only shared caches obey.' },
      { term: 'stale-while-revalidate', plain: 'Serve a stale copy briefly while fetching a fresh one.' },
      { term: 'Vary', plain: 'Lists request headers that create separate cached variants.' },
    ],
  },
  https: {
    bigIdea: 'HTTPS is ordinary HTTP inside an encrypted TLS tunnel. Before any private data is sent, the browser verifies the server’s certificate and both sides derive temporary keys so eavesdroppers can neither read nor alter the traffic.',
    keyTerms: [
      { term: 'TLS', plain: 'The encryption and authentication protocol behind HTTPS.' },
      { term: 'Certificate', plain: 'A signed document proving a server owns a hostname.' },
      { term: 'HSTS', plain: 'Tells browsers to use HTTPS automatically on future visits.' },
    ],
  },
  'tls-certificates': {
    bigIdea: 'TLS 1.3 establishes an encrypted channel in one round trip using temporary key shares. The browser trusts it only if the server’s certificate chains to a trusted authority and matches the hostname in its Subject Alternative Name.',
    keyTerms: [
      { term: '1-RTT', plain: 'One round trip to complete a full TLS 1.3 handshake.' },
      { term: 'SAN', plain: 'The certificate field listing valid hostnames.' },
      { term: '0-RTT', plain: 'Faster resumed handshake whose early data can be replayed.' },
    ],
  },
  cookies: {
    bigIdea: 'Cookies are small pieces of state a server asks the browser to store and send back later. They turn stateless HTTP into sessions — keeping you logged in, remembering preferences, and tracking visits.',
    keyTerms: [
      { term: 'Set-Cookie', plain: 'Response header that creates or updates a cookie.' },
      { term: 'Cookie', plain: 'Request header that sends stored cookies back to the server.' },
      { term: 'Session cookie', plain: 'A cookie tied to one login/session, often deleted on browser close.' },
    ],
  },
  'cookie-security': {
    bigIdea: 'Cookie attributes decide how safely a session token is handled. HttpOnly stops JavaScript from reading it, Secure keeps it on HTTPS, and SameSite limits cross-site sending to reduce CSRF risk.',
    keyTerms: [
      { term: 'HttpOnly', plain: 'Hides the cookie from document.cookie.' },
      { term: 'Secure', plain: 'Sends the cookie only over HTTPS.' },
      { term: 'SameSite=Lax', plain: 'Sends on safe top-level navigation, blocks cross-site POSTs.' },
    ],
  },
  'cors-security': {
    bigIdea: 'Browsers block cross-origin JavaScript from reading responses unless the server explicitly allows it with CORS headers. Complex cross-origin requests trigger a preflight OPTIONS check first.',
    keyTerms: [
      { term: 'Same-origin policy', plain: 'Scripts can only read responses from their own scheme, host, and port.' },
      { term: 'Preflight', plain: 'An automatic OPTIONS request sent before a non-simple cross-origin request.' },
      { term: 'Access-Control-Allow-Origin', plain: 'The response header naming which origin may read the reply.' },
    ],
  },
  'http2-http3': {
    bigIdea: 'HTTP/2 sends many requests as independent streams over one TCP connection, which removes HTTP-level waiting but still suffers when TCP loses a packet. HTTP/3 moves streams onto QUIC over UDP so one lost packet only delays its own stream.',
    keyTerms: [
      { term: 'Multiplexing', plain: 'Interleaving multiple requests on one connection.' },
      { term: 'Head-of-line blocking', plain: 'One stalled item forces everything behind it to wait.' },
      { term: 'QUIC', plain: 'UDP-based transport used by HTTP/3 with per-stream reliability.' },
    ],
  },
  'websockets-sse': {
    bigIdea: 'WebSockets keep a two-way connection open after an HTTP upgrade, while Server-Sent Events use a normal long-lived HTTP response for server-to-client updates. Pick WebSockets for interaction and SSE for streams.',
    keyTerms: [
      { term: '101 Switching Protocols', plain: 'The response that upgrades HTTP to WebSocket frames.' },
      { term: 'SSE', plain: 'A text/event-stream response that pushes events one way.' },
      { term: 'Full-duplex', plain: 'Both client and server can send messages at any time.' },
    ],
  },
  'dns-connection-lifecycle': {
    bigIdea: 'Before an HTTP request can fly, the client turns a hostname into an IP address (DNS), opens a reliable connection (TCP), and secures it (TLS). Caching and connection reuse remove most of this cost on later requests.',
    keyTerms: [
      { term: 'DNS lookup', plain: 'Translating a domain name into an IP address.' },
      { term: 'TCP handshake', plain: 'SYN, SYN-ACK, ACK to establish a reliable connection.' },
      { term: 'Connection reuse', plain: 'Keeping sockets open so repeated requests skip setup.' },
    ],
  },
  performance: {
    bigIdea: 'Fast web pages are mostly about doing less work: cache what can be cached, compress text, reuse connections, and avoid blocking the first render. Measure before optimizing so effort goes to the real bottleneck.',
    keyTerms: [
      { term: 'immutable', plain: 'Safe to cache a versioned asset for a very long time.' },
      { term: 'Brotli', plain: 'A strong compression format for text assets.' },
      { term: 'TTFB', plain: 'Time to first byte — the server delay before download begins.' },
    ],
  },
  'security-headers': {
    bigIdea: 'Security headers tell the browser which powers a page may use. A strict Content-Security-Policy blocks injected scripts, HSTS forces HTTPS, and frame-ancestors prevents clickjacking.',
    keyTerms: [
      { term: 'CSP', plain: 'Content-Security-Policy restricts where scripts and resources load from.' },
      { term: 'Nonce', plain: 'A one-time token that authorizes one specific inline script.' },
      { term: 'frame-ancestors', plain: 'CSP rule controlling which sites may embed the page in a frame.' },
    ],
  },
};
