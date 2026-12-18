export type ApiReviewCategory =
  | 'REST Design'
  | 'GraphQL'
  | 'Protocols'
  | 'Resilience'
  | 'Security'
  | 'Caching';

export interface ApiReviewCase {
  id: string;
  title: string;
  category: ApiReviewCategory;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  request: string;
  problem: string;
  options: string[];
  answer: number;
  explanation: string;
  guardrail: string;
}

export const API_REVIEW_CATEGORIES: ApiReviewCategory[] = [
  'REST Design',
  'GraphQL',
  'Protocols',
  'Resilience',
  'Security',
  'Caching',
];

export const API_REVIEW_CASES: ApiReviewCase[] = [
  {
    id: 'review-1',
    title: 'Charging the card twice on retry',
    category: 'Resilience',
    difficulty: 'Foundation',
    request:
      'POST /payments\nIdempotency-Key: 8f4c2a1e\n{ "orderId": "ord_42", "amount": 4999 }',
    problem:
      'The client times out after sending the charge and retries the same request. The bank sees two charges.',
    options: [
      'Add CORS headers so the browser can retry safely.',
      'Require an idempotency key, persist the key/result atomically, and replay the stored response for duplicate keys.',
      'Change the endpoint to GET so HTTP caches deduplicate it.',
      'Ask the client to generate a new request ID on every retry so the server can count attempts.',
    ],
    answer: 1,
    explanation:
      'At-least-once delivery is the norm. The server must enforce at-most-once side effects by storing the idempotency key with the response in the same transaction as the charge, then returning the original result for retries.',
    guardrail:
      'Scope keys to the authenticated account, reject mismatched payloads reusing a key, and expire records only after the client retry window closes.',
  },
  {
    id: 'review-2',
    title: 'Page 2 skips and duplicates rows',
    category: 'REST Design',
    difficulty: 'Foundation',
    request: 'GET /orders?offset=100&limit=20',
    problem:
      'New orders are inserted while a client paginates. Page 2 shows duplicates and misses older rows.',
    options: [
      'Increase the page size to 1000 so drift happens less often.',
      'Use keyset (cursor) pagination on a stable sort key, such as (created_at, id), and return a next_cursor token.',
      'Cache the entire orders table forever.',
      'Switch the endpoint to POST so middleware cannot change ordering.',
    ],
    answer: 1,
    explanation:
      'Offset pagination counts positions that shift whenever rows are inserted or deleted. Keyset pagination filters by the last seen sort key, so the next page is anchored to a value rather than a moving offset.',
    guardrail:
      'Encode an opaque cursor carrying the sort tuple, enforce a deterministic tiebreaker, and reject cursors that do not match the requested sort/filter.',
  },
  {
    id: 'review-3',
    title: 'Nested resolver explodes queries',
    category: 'GraphQL',
    difficulty: 'Intermediate',
    request: 'query { posts(limit: 20) { title author { name } } }',
    problem:
      'One GraphQL request fires 1 query for 20 posts and then 20 separate author lookups.',
    options: [
      'Increase the database connection pool until the N+1 pattern disappears.',
      'Batch and cache author lookups per request with DataLoader (or resolver-level joins) so keys resolve in one query.',
      'Move the author field into a REST endpoint called 20 times.',
      'Disable field resolvers and serialize the entire database in the root resolver.',
    ],
    answer: 1,
    explanation:
      'A parent resolver returning N objects invokes the child resolver N times. DataLoader collects all keys requested in the same microtask tick and executes one batched query, while memoizing repeat keys for that request.',
    guardrail:
      'Create loaders per request (never globally), return results in input-key order, and monitor query counts per GraphQL operation.',
  },
  {
    id: 'review-4',
    title: 'Which status for a duplicate account?',
    category: 'REST Design',
    difficulty: 'Foundation',
    request: 'POST /users { "email": "ada@example.com" }',
    problem:
      'The email is already registered. The client needs to distinguish a conflict from malformed JSON.',
    options: [
      'Return 200 OK with { "error": "duplicate" } and let every client inspect the body.',
      'Return 409 Conflict with a machine-readable problem detail, while malformed input stays 400/422.',
      'Return 500 Internal Server Error because the database rejected the unique constraint.',
      'Return 302 Redirect to the existing user profile automatically.',
    ],
    answer: 1,
    explanation:
      'HTTP status codes carry coarse semantics that proxies, SDKs, and retry logic understand. A state conflict against an existing resource is 409; malformed syntax/validation is 400 or 422. Keep a machine-readable error body for specifics.',
    guardrail:
      'Use a consistent error envelope (type, title, status, detail, instance) and never encode expected business conflicts as 500s.',
  },
  {
    id: 'review-5',
    title: 'Retry storm after a 503',
    category: 'Resilience',
    difficulty: 'Intermediate',
    request: 'HTTP/1.1 503 Service Unavailable\nRetry-After: 2',
    problem:
      'Thousands of mobile clients retry immediately in lockstep, keeping the service down.',
    options: [
      'Return 200 with stale data forever so clients stop retrying.',
      'Honor Retry-After on the client, add exponential backoff with jitter, cap retries per request, and spread load with a retry budget/circuit breaker.',
      'Ask clients to retry every 10ms until the first success.',
      'Disable TLS so retries are cheaper.',
    ],
    answer: 1,
    explanation:
      'Synchronized retries amplify an outage. Jitter breaks lockstep waves, exponential backoff gives the dependency room to recover, and a retry budget or circuit breaker prevents retry traffic from consuming the remaining capacity.',
    guardrail:
      'Retry only idempotent operations (or those protected by idempotency keys), cap total attempts, and monitor retry amplification separately from client traffic.',
  },
  {
    id: 'review-6',
    title: 'CDN cached one user’s cart',
    category: 'Caching',
    difficulty: 'Advanced',
    request:
      'GET /api/cart\nAuthorization: Bearer <user>\nCache-Control: public, max-age=300',
    problem:
      'A shared cache served one user’s cart to another user.',
    options: [
      'Increase max-age so the stale cart is replaced less often.',
      'Use private/no-store for authenticated responses, vary on Authorization if shared caching is unavoidable, and separate user-specific endpoints from public data.',
      'Remove the Authorization header from the request.',
      'Switch the endpoint to POST to prevent all caching automatically.',
    ],
    answer: 1,
    explanation:
      '`public` authorizes shared caches (CDNs/proxies) to store a response and reuse it for other users. Authenticated per-user data must be `private` or `no-store`; never rely on a single `Vary` header as a substitute for correct API design.',
    guardrail:
      'Default authenticated responses to `Cache-Control: private, no-store`; reserve shared caching for explicitly public, non-personalized representations with proper Vary keys.',
  },
  {
    id: 'review-7',
    title: 'Deeply nested GraphQL query',
    category: 'GraphQL',
    difficulty: 'Advanced',
    request:
      'query { user { friends { friends { friends { friends { friends { name } } } } } } }',
    problem:
      'A malicious client sends a recursive-looking query that fans out thousands of resolver calls.',
    options: [
      'Only disable GraphQL introspection in production; that blocks the query cost.',
      'Enforce query depth and complexity/cost limits, reject overly expensive operations, and prefer persisted/allow-listed queries for sensitive workloads.',
      'Increase the resolver timeout to 60 seconds.',
      'Accept only GET requests for GraphQL so browsers cannot send complex queries.',
    ],
    answer: 1,
    explanation:
      'GraphQL’s flexibility moves API shape decisions to the client, so cost must be bounded at execution time. Depth limits, complexity scoring, and persisted queries cap work independently of introspection settings.',
    guardrail:
      'Compute cost before execution, reject operations over budget with a structured error, and log expensive operations per client/query hash.',
  },
  {
    id: 'review-8',
    title: 'Verifying an incoming webhook',
    category: 'Security',
    difficulty: 'Intermediate',
    request:
      'POST /webhooks/stripe\nStripe-Signature: t=1700000000,v1=...\nbody: {"id":"evt_1","type":"paid"}',
    problem:
      'You need to reject forged webhooks without breaking on retries.',
    options: [
      'Trust any request from the provider’s IP range without checking the signature.',
      'Verify the HMAC over the exact raw request body and timestamp using a timing-safe compare, enforce a tolerance window, and deduplicate event IDs for idempotency.',
      'Decode the JSON, then re-serialize it and verify against the new string.',
      'Require the sender to include the secret in a query parameter.',
    ],
    answer: 1,
    explanation:
      'Signatures bind the event to the shared secret and exact bytes. Parsing/reserializing can change whitespace/key order and break verification. A timestamp window blocks replay, and event-ID deduplication makes repeated deliveries safe.',
    guardrail:
      'Read the raw body before JSON parsing, compare signatures with a constant-time function, and acknowledge quickly while processing side effects asynchronously with idempotency.',
  },
  {
    id: 'review-9',
    title: 'CORS fails only with credentials',
    category: 'Security',
    difficulty: 'Intermediate',
    request:
      'Origin: https://app.example.com\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true',
    problem:
      'Browser requests with credentials are blocked even though the CORS header is present.',
    options: [
      'The wildcard `*` is forbidden with credentials; echo the exact allowed origin from an allow-list and add `Vary: Origin`.',
      'Add `Access-Control-Allow-Origin: null` so every origin matches.',
      'Disable HTTPS on the API so the browser skips preflight.',
      'Send credentials as query-string parameters instead; browsers allow that cross-origin by default.',
    ],
    answer: 0,
    explanation:
      'For credentialed cross-origin requests, the browser requires an explicit origin (not `*`) and `Access-Control-Allow-Credentials: true`. Reflecting arbitrary origins would be a security hole, so validate against an allow-list and vary responses by Origin.',
    guardrail:
      'Keep an explicit origin allow-list, set Vary: Origin on dynamic responses, and do not treat CORS as authentication.',
  },
  {
    id: 'review-10',
    title: 'gRPC called directly from browser JS',
    category: 'Protocols',
    difficulty: 'Intermediate',
    request:
      'const client = new UserServiceClient("https://users.internal:50051");\n// invoked from browser fetch()',
    problem:
      'The browser cannot speak raw HTTP/2 gRPC frames directly to the internal service.',
    options: [
      'Expose the internal gRPC port publicly and disable TLS.',
      'Keep gRPC for internal service-to-service calls and expose an HTTP/GraphQL gateway or Connect/gRPC-Web proxy for browser clients.',
      'Compile the Protocol Buffer schema into a browser extension.',
      'Switch the browser to raw TCP sockets.',
    ],
    answer: 1,
    explanation:
      'Standard browser APIs do not expose the HTTP/2 trailers and frame control required by raw gRPC. Use an edge gateway/BFF or a gRPC-Web/Connect-compatible transport while keeping gRPC for internal low-latency contracts.',
    guardrail:
      'Treat the browser-facing API as a separate contract with auth, rate limiting, and payload shaping; do not expose internal service ports directly.',
  },
  {
    id: 'review-11',
    title: 'Breaking change shipped as “v1”',
    category: 'Protocols',
    difficulty: 'Intermediate',
    request:
      '// Before\nGET /v1/orders/42 -> { "total": 19.99 }\n// After\nGET /v1/orders/42 -> { "totalCents": 1999 }',
    problem:
      'Older mobile clients break because the field changed type and name inside the same version.',
    options: [
      'Add the new field alongside the old one with a deprecation window, or introduce a new version/media type for the breaking change and migrate clients.',
      'Force all mobile clients to update instantly by returning 410 Gone.',
      'Rely on clients ignoring JSON fields they do not recognize; renaming is always safe.',
      'Rename the endpoint URL without versioning and keep the old response hidden.',
    ],
    answer: 0,
    explanation:
      'Additive changes (new optional fields) are usually backward compatible; renaming or changing types breaks existing decoders. Expand-and-contract migrations or explicit versioning give clients time to move.',
    guardrail:
      'Document compatibility rules, track usage of deprecated fields, and remove them only after telemetry shows clients no longer depend on them.',
  },
  {
    id: 'review-12',
    title: 'Token refresh races on parallel tabs',
    category: 'Security',
    difficulty: 'Advanced',
    request:
      'POST /auth/refresh\nCookie: refresh_token=...\n// two tabs refresh at the same time with the same token',
    problem:
      'Refresh token rotation invalidates the token after first use, so the second tab logs the user out.',
    options: [
      'Disable rotation forever and keep refresh tokens valid indefinitely.',
      'Allow a short grace window that returns the same rotated token family for the winning request (or coordinate refresh), detect true reuse, and revoke the family only on actual replay.',
      'Store access tokens in localStorage and skip refresh entirely.',
      'Make refresh tokens valid for 30 days and check only the password on refresh.',
    ],
    answer: 1,
    explanation:
      'Concurrent refresh from multiple tabs is normal. Strict rotation without idempotency creates false-positive reuse detections. A brief grace window keyed to the token family keeps rotation safe while supporting concurrent clients; genuine reuse still triggers family revocation.',
    guardrail:
      'Keep refresh tokens in HttpOnly Secure SameSite cookies, rotate on use, detect anomalous replay, and use BFF/cookie flows for browser clients.',
  },
];
