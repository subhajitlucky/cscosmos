import { interviewQuestions } from "@/data/interview";
import {
  FILLER_IDS,
  MAX_AI_FEEDBACK_LENGTH,
  MAX_VOICE_FILLER_COUNT,
  MAX_VOICE_PAUSE_COUNT,
  MAX_VOICE_SENTENCE_WORDS,
  MAX_VOICE_SPEAKING_SECONDS,
  MAX_VOICE_WORD_COUNT,
  MAX_VOICE_WPM,
  getPacingFeedback,
  getTopFillers,
  sanitizeVoiceMetrics,
  type VoiceMetrics,
} from "./interview-voice";

/**
 * Mock Interview Studio — pure, local-first engine.
 *
 * Everything in this module is deterministic and SSR-safe: no browser globals
 * are touched at module scope, and every randomness path goes through a seeded
 * PRNG so a session can be rebuilt from its seed.
 */

/* -------------------------------------------------------------------------- */
/*  Tracks & rounds                                                           */
/* -------------------------------------------------------------------------- */

export type TrackId =
  | "frontend-engineer"
  | "backend-engineer"
  | "systems-infra-engineer"
  | "fullstack-engineer"
  | "new-grad-generalist";

export const TRACK_IDS: readonly TrackId[] = [
  "frontend-engineer",
  "backend-engineer",
  "systems-infra-engineer",
  "fullstack-engineer",
  "new-grad-generalist",
];

export type StudioRound = "coding" | "system-design" | "behavioral";
export type StudioRoundChoice = StudioRound | "mixed";
export type StudioDifficulty = "beginner" | "intermediate" | "advanced";

export const STUDIO_ROUNDS: readonly StudioRound[] = ["coding", "system-design", "behavioral"];
export const STUDIO_ROUND_CHOICES: readonly StudioRoundChoice[] = [
  ...STUDIO_ROUNDS,
  "mixed",
];

export const STUDIO_ROUND_LABELS: Record<StudioRoundChoice, string> = {
  coding: "Coding",
  "system-design": "System design",
  behavioral: "Behavioral",
  mixed: "Mixed round",
};

export const STUDIO_ROUND_DESCRIPTIONS: Record<StudioRoundChoice, string> = {
  coding: "Algorithms, data structures and debugging — think out loud, then write the plan.",
  "system-design": "Requirements, estimates, architecture and tradeoffs for real systems.",
  behavioral: "Ownership, impact and collaboration stories scored on structured anchors.",
  mixed: "A balanced blend of coding, system design and behavioral prompts in one sitting.",
};

export const STUDIO_DIFFICULTY_LABELS: Record<StudioDifficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const TRACK_STYLE_DISCLAIMER =
  "Interview styles are generic practice archetypes, not official question banks of any company.";

export interface StudioPrompt {
  id: string;
  round: StudioRound;
  title: string;
  prompt: string;
  focusAreas: readonly string[];
  difficulty: StudioDifficulty;
  timeMinutes: number;
  hints: readonly string[];
  /** Optional link back to a CSCosmos interview-bank walkthrough. */
  sourceSlug?: string;
}

export interface StudioTrack {
  id: TrackId;
  name: string;
  shortName: string;
  style: string;
  styleNote: string;
  tagline: string;
  description: string;
  focus: readonly string[];
  /** Curated prompt ids for each round (6 per round, always ≥ MAX_QUESTIONS). */
  rounds: Record<StudioRound, readonly string[]>;
}

/* -------------------------------------------------------------------------- */
/*  Prompt catalog                                                            */
/* -------------------------------------------------------------------------- */

export const STUDIO_PROMPTS: readonly StudioPrompt[] = [
  /* ------------------------------ Coding -------------------------------- */
  {
    id: "fe-debounce",
    round: "coding",
    title: "Debounce with cancel and flush",
    prompt:
      "Implement debounce(fn, wait) in TypeScript. It should delay calls by wait milliseconds, preserve the latest arguments and `this` binding, and return a debounced function with cancel() and flush() methods. Explain the edge cases around rapid calls and cleanup.",
    focusAreas: ["Closures & timers", "Edge cases", "API design"],
    difficulty: "intermediate",
    timeMinutes: 15,
    hints: [
      "Clarify whether the first call or the trailing call should fire, then implement trailing by default.",
      "Track the pending arguments and timer id so flush() can invoke immediately and clear the timer.",
      "Test rapid bursts, cancel() mid-wait, and preserving `this`.",
    ],
  },
  {
    id: "fe-event-loop-order",
    round: "coding",
    title: "What does this event-loop snippet print?",
    prompt:
      "You are given a short snippet mixing synchronous logs, setTimeout(…, 0), Promise.resolve().then(…) and an async function with an await. Predict the exact output order, then explain which queues run on each tick. Describe how you would verify your answer in a browser or Node.",
    focusAreas: ["Event loop", "Microtasks vs macrotasks", "Async/await desugaring"],
    difficulty: "intermediate",
    timeMinutes: 15,
    hints: [
      "Write down the stack, microtask queue and macrotask queue before executing anything.",
      "Remember that the code after an await resumes as a microtask.",
      "Finish by naming one production bug this ordering causes.",
    ],
    sourceSlug: "event-loop-timeout-vs-promise-order",
  },
  {
    id: "fe-useeffect-strict-mode",
    round: "coding",
    title: "Why does this effect run twice in Strict Mode?",
    prompt:
      "A React component fetches data inside useEffect and fires two network requests in development. Explain why this happens in Strict Mode, walk through how you would fix the effect so it is safe in both development and production, and describe how you would verify the fix.",
    focusAreas: ["React effects", "Cleanup & idempotency", "Debugging"],
    difficulty: "intermediate",
    timeMinutes: 15,
    hints: [
      "Separate the symptom from the cause: what is Strict Mode trying to surface?",
      "Use an AbortController or an ignore flag and clean up on unmount.",
      "Mention why removing Strict Mode is the wrong fix.",
    ],
    sourceSlug: "useeffect-runs-twice-strict-mode",
  },
  {
    id: "fe-deep-equal",
    round: "coding",
    title: "Deep equality with cycles",
    prompt:
      "Implement deepEqual(a, b) for JavaScript values including primitives, arrays, plain objects, Date, Map and Set, handling circular references without infinite recursion. State the complexity and any cases you intentionally leave out.",
    focusAreas: ["Recursion", "Data structures", "Cycle handling"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "Use a WeakMap (or a set of visited object pairs) to remember objects you have already compared.",
      "Decide early how to treat NaN, +0/-0 and prototypes.",
      "Talk through tradeoffs before writing code.",
    ],
  },
  {
    id: "fe-promise-pool",
    round: "coding",
    title: "Implement a concurrency-limited task runner",
    prompt:
      "Implement runWithLimit(tasks, limit) that runs async task functions with at most `limit` in flight, resolves with results in the original order, and rejects or aggregates errors according to a policy you state up front. Explain how you would test the concurrency guarantee.",
    focusAreas: ["Promises", "Concurrency control", "Error handling"],
    difficulty: "advanced",
    timeMinutes: 25,
    hints: [
      "State whether one failure rejects immediately or all tasks still settle.",
      "Track active count and a moving index into the task list.",
      "Explain why Promise.all over a slice does not enforce the limit.",
    ],
  },
  {
    id: "fe-virtual-list",
    round: "coding",
    title: "Render a 10,000-row list smoothly",
    prompt:
      "Design and sketch the core logic for a windowed list component that renders only the rows visible in a scroll container plus a small overscan buffer. Cover fixed vs variable row heights, accessibility, and how you keep scrolling stable when rows resize.",
    focusAreas: ["Rendering performance", "Windowing math", "Accessibility"],
    difficulty: "advanced",
    timeMinutes: 25,
    hints: [
      "Start from the container height, row height and scrollTop to compute the visible range.",
      "Absolute positioning inside a spacer of total height keeps the scrollbar honest.",
      "Mention ARIA row counts or keyboard paging for screen-reader users.",
    ],
  },
  {
    id: "fs-flatten-object",
    round: "coding",
    title: "Flatten a nested object safely",
    prompt:
      "Write flattenObject(input) that turns nested plain objects into a flat map with dot-separated keys (for example { a: { b: 1 } } becomes { 'a.b': 1 }). Define how you treat arrays, null, empty objects and cycles, and do not mutate the input.",
    focusAreas: ["Recursion", "Type handling", "Immutability"],
    difficulty: "beginner",
    timeMinutes: 15,
    hints: [
      "Clarify array handling up front (treat as leaves or index keys).",
      "Guard cycles with a Set of ancestors on the current path.",
      "Test empty objects, null values and keys that already contain dots.",
    ],
  },
  {
    id: "fs-request-coalescing",
    round: "coding",
    title: "Implement request coalescing (singleflight)",
    prompt:
      "Implement a small singleflight helper around an async loader: concurrent calls with the same key share one in-flight promise, the entry is removed once it settles, and callers all see the result or error. Discuss what happens on failure and how you would add a short TTL.",
    focusAreas: ["Caching", "Promises", "Failure semantics"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "Map key to in-flight promise, and clean up in finally.",
      "Explain why sharing a rejected promise is usually right, and when you might evict earlier.",
      "Mention stampede protection (cache + singleflight together).",
    ],
  },
  {
    id: "fs-lru-cache",
    round: "coding",
    title: "Design an LRU cache with O(1) get and put",
    prompt:
      "Implement an LRU cache with a fixed capacity supporting O(1) get and put. Explain the data structures you combine, how eviction works on updates to existing keys, and which edge cases (capacity 0/1, overwriting a key) you would test.",
    focusAreas: ["Hash maps", "Linked lists", "Complexity"],
    difficulty: "advanced",
    timeMinutes: 25,
    hints: [
      "Name the two structures and the invariant tying them together.",
      "Walk through get() on the tail and put() on an existing key.",
      "State time and space complexity explicitly.",
    ],
    sourceSlug: "lru-cache-hashmap-doubly-linked-list",
  },
  {
    id: "be-two-sum",
    round: "coding",
    title: "Two Sum: from brute force to a hash map",
    prompt:
      "Given an array of integers and a target, return the indices of two numbers that add up to the target. Start with the brute-force idea, then improve it to one pass. State the complexity and handle duplicates and missing pairs.",
    focusAreas: ["Arrays & hashing", "Complexity", "Edge cases"],
    difficulty: "beginner",
    timeMinutes: 15,
    hints: [
      "Say the brute-force complexity before optimizing.",
      "Store seen value to index and check for target - current.",
      "Confirm whether the same index can be used twice.",
    ],
    sourceSlug: "two-sum-brute-force-to-hashmap",
  },
  {
    id: "be-rate-limiter-class",
    round: "coding",
    title: "Implement a sliding-window rate limiter",
    prompt:
      "Implement a RateLimiter class with allow(key) that permits at most N requests per rolling window of W seconds per key. It should be memory-bounded and correct under out-of-order timestamps or a monotonic clock. Describe the data structure and complexity.",
    focusAreas: ["Queues & timestamps", "Memory bounds", "Correctness"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "A deque per key gives O(1) amortized eviction.",
      "Decide whether the window is inclusive at the boundary.",
      "Explain how you would evict idle keys.",
    ],
  },
  {
    id: "be-top-k-stream",
    round: "coding",
    title: "K most frequent items in a stream",
    prompt:
      "You receive a stream of events and need the K most frequent keys at any point, with memory much smaller than the number of distinct keys. Compare an exact hash-map + heap approach with an approximate heavy-hitters approach (for example Misra-Gries or Count-Min Sketch) and state when you would choose each.",
    focusAreas: ["Heaps", "Streaming algorithms", "Tradeoffs"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "Exact approach: counts in a Map plus a min-heap of size K.",
      "Approximate approach trades exact counts for bounded memory.",
      "Ask whether deletions or time windows matter.",
    ],
  },
  {
    id: "be-floyd-cycle",
    round: "coding",
    title: "Detect and locate a cycle in a linked list",
    prompt:
      "Given the head of a singly linked list, determine whether it contains a cycle and, if so, return the node where the cycle begins. Explain Floyd's algorithm, why the two-pointer meeting works, and prove the O(1) space bound.",
    focusAreas: ["Two pointers", "Proof", "Linked lists"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "First show why slow and fast must meet if a cycle exists.",
      "Reset one pointer to head after meeting and move both one step.",
      "Handle empty list, single node and no cycle.",
    ],
    sourceSlug: "floyd-cycle-detection",
  },
  {
    id: "sys-path-normalize",
    round: "coding",
    title: "Normalize a POSIX path",
    prompt:
      "Implement normalizePath(path) that resolves '.', '..' and duplicate slashes in an absolute POSIX-style path without touching the filesystem. Handle root, trailing slashes and attempts to go above root.",
    focusAreas: ["Stack parsing", "Edge cases", "String handling"],
    difficulty: "beginner",
    timeMinutes: 15,
    hints: [
      "Split on '/' and keep a stack of segments.",
      "Ignore empty segments and '.', pop on '..' unless the stack is empty.",
      "Return '/' for empty results.",
    ],
  },
  {
    id: "sys-cidr-parse",
    round: "coding",
    title: "Parse IPv4 CIDR ranges",
    prompt:
      "Implement a function that parses an IPv4 CIDR block such as 10.0.0.0/8 into a 32-bit network address and prefix length, validates the input, and answers whether one block fully contains another. Explain how you avoid signed 32-bit bitwise pitfalls.",
    focusAreas: ["Bitwise math", "Input validation", "Boundaries"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "Convert octets to an unsigned 32-bit integer; >>> 0 keeps it unsigned.",
      "Mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0.",
      "Reject octets > 255, /33 and host bits set if you choose strict parsing.",
    ],
  },
  {
    id: "sys-token-bucket",
    round: "coding",
    title: "Implement a token bucket limiter",
    prompt:
      "Implement a token bucket limiter with capacity C and refill rate R tokens per second. It must support fractional refills based on monotonic time, allow() consuming a token, and expose a retryAfterSeconds hint when rejected. Discuss clock choices.",
    focusAreas: ["Rate limiting", "Floating-point & clocks", "API design"],
    difficulty: "intermediate",
    timeMinutes: 20,
    hints: [
      "Refill lazily on each call: elapsed * R capped at capacity.",
      "Use a monotonic clock to avoid wall-clock jumps.",
      "Compute retry time as (1 - tokens) / R when tokens < 1.",
    ],
  },
  {
    id: "sys-consistent-hash-ring",
    round: "coding",
    title: "Implement a consistent hash ring",
    prompt:
      "Implement a consistent hash ring mapping keys to nodes with virtual nodes. Support adding and removing a node while moving as few keys as possible, and explain how virtual node count affects load balance.",
    focusAreas: ["Hashing", "Data structures", "Distributed systems"],
    difficulty: "advanced",
    timeMinutes: 25,
    hints: [
      "Sort node hashes on a ring and binary-search the first hash >= key hash (wrap around).",
      "Virtual nodes spread each physical node across the ring.",
      "State the expected fraction of keys moved when one node of N leaves.",
    ],
  },
  {
    id: "sys-bounded-queue",
    round: "coding",
    title: "Bounded queue with backpressure",
    prompt:
      "Design the pseudocode or TypeScript for a bounded queue used between producers and consumers: enqueue blocks or fails when full, dequeue waits when empty, and all waiters are woken correctly. Explain how you would test fairness and avoid missed wakeups.",
    focusAreas: ["Concurrency", "Ring buffer", "Backpressure"],
    difficulty: "advanced",
    timeMinutes: 25,
    hints: [
      "State the exact full/empty invariants and head/tail/size.",
      "Describe how waiting producers and consumers are tracked in separate queues.",
      "Mention cancellation and spurious wakeups.",
    ],
  },
  {
    id: "ng-run-length-encode",
    round: "coding",
    title: "Run-length encode and decode",
    prompt:
      "Implement encode(text) and decode(encoded) for run-length encoding where counts can be multi-digit (for example 'aaabbc' becomes 'a3b2c1'). Define behavior for empty input and invalid encoded strings, and avoid ambiguity with digits in the input.",
    focusAreas: ["Strings", "Parsing", "Edge cases"],
    difficulty: "beginner",
    timeMinutes: 15,
    hints: [
      "Process runs with a while loop over consecutive equal characters.",
      "In decode, parse all consecutive digits, not just one.",
      "State whether digits are allowed in the source alphabet.",
    ],
  },
  {
    id: "ng-kmp",
    round: "coding",
    title: "KMP: linear-time substring search",
    prompt:
      "Given a text and a pattern, find the first index where the pattern occurs. Describe why naive matching can be quadratic, then implement or walk through KMP using the longest-prefix-suffix table. State time and space complexity.",
    focusAreas: ["Strings", "Prefix function", "Complexity"],
    difficulty: "advanced",
    timeMinutes: 25,
    hints: [
      "Define LPS[i] as the longest proper prefix of pattern[0..i] that is also a suffix.",
      "On mismatch, fall back to j = lps[j - 1] instead of restarting at i + 1.",
      "Test patterns with repeated prefixes like 'aaab'.",
    ],
    sourceSlug: "kmp-linear-string-matching",
  },

  /* --------------------------- System design ---------------------------- */
  {
    id: "sd-fe-news-feed",
    round: "system-design",
    title: "Design the frontend architecture for an infinite social feed",
    prompt:
      "Design the frontend architecture and API contract for an infinite social feed used by 10 million users. Cover pagination/cursor design, caching and optimistic updates, image loading, loading/error/empty states, and how you would keep the feed responsive on low-end phones.",
    focusAreas: ["Data fetching & caching", "Rendering performance", "Resilience & states"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "Start with requirements: feed freshness, ranking, offline behavior, accessibility.",
      "Compare offset vs cursor pagination and explain why cursors win for live feeds.",
      "Talk about cache keys, optimistic likes, and rollback on failure.",
    ],
  },
  {
    id: "sd-fe-design-system",
    round: "system-design",
    title: "Design a component library and theming system",
    prompt:
      "Design a component library and theming system shared by 50 engineers across several products. Cover component API design, design tokens, accessibility requirements, versioning, documentation and how you would measure adoption and bundle impact.",
    focusAreas: ["Component APIs", "Design tokens & theming", "Adoption & governance"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "Define the contract (props, slots, compound components) and what belongs in the library vs product code.",
      "Separate primitive tokens from semantic tokens so themes can change without touching components.",
      "Explain how visual regression and accessibility tests gate releases.",
    ],
  },
  {
    id: "sd-fe-realtime-dashboard",
    round: "system-design",
    title: "Design a real-time metrics dashboard",
    prompt:
      "Design a browser dashboard that renders live metrics for 200 streams at 1 update per second while staying at 60fps. Cover transport choices, client-side buffering and batching, chart rendering strategy, handling tab visibility, and slow or disconnected clients.",
    focusAreas: ["Streaming transport", "Rendering performance", "Backpressure & recovery"],
    difficulty: "advanced",
    timeMinutes: 35,
    hints: [
      "Estimate update volume and decide push vs polling/SSE/WebSocket.",
      "Batch updates with requestAnimationFrame or a fixed tick; don't re-render per event.",
      "Describe reconnect, snapshot + delta, and stale-data indicators.",
    ],
  },
  {
    id: "sd-fe-offline-notes",
    round: "system-design",
    title: "Design an offline-first notes app with sync",
    prompt:
      "Design an offline-first notes app that works in airplane mode and syncs when connectivity returns. Cover local storage, sync queue, conflict resolution for concurrent edits, background sync and how you keep the UI trustworthy about what is saved where.",
    focusAreas: ["Offline storage", "Sync & conflicts", "UX trust"],
    difficulty: "advanced",
    timeMinutes: 35,
    hints: [
      "Pick IndexedDB plus an operation log; explain why localStorage is a poor fit for large data.",
      "Choose CRDTs or last-write-wins per field and justify the user-visible tradeoff.",
      "Describe the pending/synced/conflict states the UI must expose.",
    ],
  },
  {
    id: "sd-be-notification-service",
    round: "system-design",
    title: "Design a multi-channel notification service",
    prompt:
      "Design a multi-channel notification service that sends email, SMS and push notifications triggered by internal events. Cover fan-out, user preferences and quiet hours, idempotency, retries with backoff, provider failover and observability.",
    focusAreas: ["Queues & fan-out", "Idempotency & retries", "Preferences & delivery"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "Separate event ingestion from channel-specific delivery workers.",
      "Explain dedupe keys and why at-least-once delivery requires idempotent sends.",
      "Mention dead-letter queues, provider rate limits and delivery receipts.",
    ],
  },
  {
    id: "sd-be-search-autocomplete",
    round: "system-design",
    title: "Design a typeahead autocomplete service",
    prompt:
      "Design a typeahead suggestion service for 10 million searches per day that returns top suggestions in under 100 ms. Cover index construction, prefix matching, ranking signals, caching, personalization vs freshness, and failure behavior when the index is stale.",
    focusAreas: ["Low-latency reads", "Indexes & ranking", "Caching & availability"],
    difficulty: "advanced",
    timeMinutes: 35,
    hints: [
      "Do the QPS math and note read dominance.",
      "Discuss trie vs sharded inverted index vs precomputed prefix tables.",
      "Explain cache tiers and graceful degradation to popular queries.",
    ],
  },
  {
    id: "sd-sys-log-pipeline",
    round: "system-design",
    title: "Design a multi-region log ingestion and search pipeline",
    prompt:
      "Design a log ingestion and search pipeline for 100k events/second per region with 30-day retention. Cover ingestion buffering, partitioning, durable storage, indexing for search, retention/cost controls and backpressure when consumers lag.",
    focusAreas: ["Ingestion & buffering", "Storage & retention", "Backpressure & cost"],
    difficulty: "advanced",
    timeMinutes: 40,
    hints: [
      "Start with volume math: bytes/sec, daily volume, 30-day footprint.",
      "Use a partitioned log (Kafka-style) between collectors and indexers.",
      "Separate the hot searchable index from cheap cold object storage.",
    ],
  },
  {
    id: "sd-sys-job-scheduler",
    round: "system-design",
    title: "Design a distributed job scheduler",
    prompt:
      "Design a distributed job scheduler that runs millions of scheduled and delayed jobs with at-least-once execution. Cover job storage, leasing and lease expiry, worker failure, idempotency, clock skew and how you prevent duplicate runs from corrupting job state.",
    focusAreas: ["Scheduling & leases", "Failure handling", "Idempotency & clocks"],
    difficulty: "advanced",
    timeMinutes: 40,
    hints: [
      "Explain why a single cron leader is a scaling and availability problem.",
      "Use time-bucketed queues plus leases with heartbeat renewal.",
      "Distinguish at-least-once execution from exactly-once side effects.",
    ],
  },
  {
    id: "sd-sys-cdn-cache",
    round: "system-design",
    title: "Design a CDN caching layer with invalidation",
    prompt:
      "Design a CDN caching layer for a global web app serving static assets and cacheable API responses. Cover cache keys, TTLs, stale-while-revalidate, invalidation/purge, cache stampedes, and how you would debug a low hit ratio.",
    focusAreas: ["Cache keys & TTLs", "Invalidation", "Observability"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "Differentiate immutable hashed assets from personalized or dynamic routes.",
      "Describe stampede protection (request coalescing, jittered TTLs).",
      "List headers and metrics you would inspect when debugging hit ratio.",
    ],
  },
  {
    id: "sd-sys-object-storage",
    round: "system-design",
    title: "Design a durable object storage service",
    prompt:
      "Design a durable object storage service (S3-like) for files up to 1 GB. Cover the upload path (including resumable/multipart uploads), durability strategy, metadata storage, consistency guarantees and lifecycle cleanup of abandoned uploads.",
    focusAreas: ["Durability & replication", "Upload protocol", "Metadata & lifecycles"],
    difficulty: "intermediate",
    timeMinutes: 35,
    hints: [
      "Separate the data plane (blob bytes) from metadata.",
      "Explain replication vs erasure coding and the durability tradeoff.",
      "Walk through multipart upload resume, checksum verification, and cleanup jobs.",
    ],
  },
  {
    id: "sd-fs-file-uploads",
    round: "system-design",
    title: "Design resumable file uploads for a web app",
    prompt:
      "Design a resumable file upload service for a web app where users upload files up to 2 GB. Cover direct-to-storage uploads with signed URLs, multipart/resumable chunks, virus scanning and thumbnail generation, progress reporting, and what happens if a user closes the tab mid-upload.",
    focusAreas: ["Uploads & signed URLs", "Async processing", "Failure recovery"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "Don't proxy gigabytes through your app servers; explain signed URLs.",
      "Use chunk-level retries and idempotent completion.",
      "Describe async scanning state and how the UI represents pending/rejected files.",
    ],
  },
  {
    id: "sd-fs-chat-presence",
    round: "system-design",
    title: "Design real-time chat presence for 1M connections",
    prompt:
      "Design real-time chat with presence and read receipts for 1 million concurrent connections. Cover connection management, message ordering and delivery guarantees, presence fan-out, offline push, and how you would handle a reconnect storm.",
    focusAreas: ["Realtime connections", "Ordering & delivery", "Presence & scale"],
    difficulty: "advanced",
    timeMinutes: 35,
    hints: [
      "Separate message history, delivery and presence planes.",
      "Use per-conversation sequence numbers to order messages.",
      "Explain presence TTLs, sharding gateways and reconnect backoff with jitter.",
    ],
  },
  {
    id: "sd-ng-pastebin",
    round: "system-design",
    title: "Design a simple Pastebin service",
    prompt:
      "Design a simple Pastebin-like service where users paste text and get a shareable link. It starts small but should handle about 1 million reads per day. Cover the API, key generation, storage, caching and abuse basics.",
    focusAreas: ["Requirements & estimates", "API & storage", "Caching & abuse"],
    difficulty: "beginner",
    timeMinutes: 25,
    hints: [
      "Estimate writes vs reads and storage per paste.",
      "Random keys vs sequential IDs — say what each buys you.",
      "Mention size limits, rate limiting and optional expiry.",
    ],
  },
  {
    id: "sd-url-shortener",
    round: "system-design",
    title: "Design a URL shortener at scale",
    prompt:
      "Design a URL shortener that handles 100 million new links per day with a 100:1 read-to-write ratio. Cover key generation, redirects, caching, analytics and failure modes.",
    focusAreas: ["Requirements & estimates", "Key generation", "Caching & redirects"],
    difficulty: "intermediate",
    timeMinutes: 35,
    hints: [
      "Do the QPS and storage math out loud.",
      "Compare counter-based, Snowflake and hashed key generation.",
      "Explain 301 vs 302 and the cache layers in front of the redirect.",
    ],
    sourceSlug: "design-url-shortener",
  },
  {
    id: "sd-rate-limiter",
    round: "system-design",
    title: "Design a distributed rate limiter",
    prompt:
      "Design a distributed rate limiter used by an API gateway across multiple regions. Choose an algorithm (token bucket, sliding window, etc.), explain where state lives, how you handle Redis/node failures, and what happens to latency and accuracy under partition.",
    focusAreas: ["Algorithms", "Distributed state", "Failure modes"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "State your accuracy vs latency vs memory tradeoff first.",
      "Discuss atomic Lua scripts/Redis and local token buckets with sync.",
      "Fail-open vs fail-closed is a product decision — justify one.",
    ],
    sourceSlug: "rate-limiter-design",
  },
  {
    id: "sd-exactly-once-payments",
    round: "system-design",
    title: "Design payments that charge exactly once",
    prompt:
      "Design a payment flow that guarantees a customer is charged exactly once even when clients retry, requests time out or workers crash. Cover idempotency keys, state machines, provider semantics and reconciliation.",
    focusAreas: ["Idempotency", "State machines", "Reconciliation & failure"],
    difficulty: "advanced",
    timeMinutes: 40,
    hints: [
      "Separate 'at-most-once' provider calls from your own state transitions.",
      "Walk through a timeout where the charge may or may not have happened.",
      "Describe reconciliation jobs and how you alert on mismatches.",
    ],
    sourceSlug: "exactly-once-payment-retries",
  },
  {
    id: "sd-csv-pipeline",
    round: "system-design",
    title: "Design a 10M-row CSV ingestion pipeline with live progress",
    prompt:
      "Design a pipeline that ingests a 10-million-row CSV upload, validates and transforms rows, and reports live progress to the browser. Cover chunking, processing workers, progress tracking, partial failure handling and idempotent retries.",
    focusAreas: ["Batch processing", "Progress & state", "Failure recovery"],
    difficulty: "advanced",
    timeMinutes: 35,
    hints: [
      "Stream/chunk the file instead of loading it all in memory.",
      "Store job and chunk checkpoints so retries skip completed work.",
      "Explain how progress is aggregated without hammering the database.",
    ],
    sourceSlug: "csv-pipeline-10m-rows-live-progress",
  },
  {
    id: "sd-fe-collaborative-editor",
    round: "system-design",
    title: "Design real-time collaborative document editing",
    prompt:
      "Design real-time collaborative document editing where multiple users edit the same paragraph offline and reconnect later. Compare OT and CRDT approaches, explain persistence and snapshots, and describe the presence and cursor protocol.",
    focusAreas: ["Conflict resolution", "Realtime transport", "Persistence & presence"],
    difficulty: "advanced",
    timeMinutes: 40,
    hints: [
      "Compare central OT server vs peer-friendly CRDTs on complexity and metadata size.",
      "Explain operation logs, snapshots and compaction.",
      "Describe how cursors/presence are ephemeral while document ops are durable.",
    ],
    sourceSlug: "collaborative-editor-ot-crdt-conflicts",
  },
  {
    id: "sd-rendering-strategy",
    round: "system-design",
    title: "Choose CSR, SSR, SSG or ISR for three routes",
    prompt:
      "A marketing page, a logged-in dashboard and a product catalog all live in one Next.js app. Recommend CSR, SSR, SSG or ISR (or a mix) for each, justify caching and personalization tradeoffs, and explain how you would measure whether the choice worked.",
    focusAreas: ["Rendering tradeoffs", "Caching & CDN", "Core Web Vitals"],
    difficulty: "intermediate",
    timeMinutes: 30,
    hints: [
      "Ask who needs the data at request time and how fresh it must be.",
      "Explain what gets cached at the CDN for each strategy.",
      "Tie the choice to LCP/TTFB and operational complexity.",
    ],
    sourceSlug: "rendering-strategy-ssr-ssg-isr-csr",
  },
  {
    id: "sd-rag-pipeline",
    round: "system-design",
    title: "Design a RAG feature over internal documentation",
    prompt:
      "Design a retrieval-augmented generation feature that answers questions over a company's internal documentation. Cover ingestion and chunking, embeddings and indexing, retrieval/reranking, grounding with citations, evaluation, and guarding against stale or private content leaks.",
    focusAreas: ["Ingestion & retrieval", "Grounding & citations", "Evaluation & safety"],
    difficulty: "intermediate",
    timeMinutes: 35,
    hints: [
      "Walk the query path from user question to cited answer.",
      "Discuss chunking, hybrid search and reranking tradeoffs.",
      "Describe offline evaluation plus online feedback and access-control filters.",
    ],
    sourceSlug: "rag-end-to-end-pipeline",
  },
  {
    id: "sd-consistent-hashing",
    round: "system-design",
    title: "Explain consistent hashing and virtual nodes",
    prompt:
      "Explain consistent hashing and virtual nodes to an engineer who only knows modulo sharding. Then design how you would use a hash ring to partition cache nodes, including what happens when a node joins or leaves and how many virtual nodes you would start with.",
    focusAreas: ["Hashing & ring math", "Rebalancing", "Load balance"],
    difficulty: "advanced",
    timeMinutes: 30,
    hints: [
      "Show why modulo remaps almost every key when N changes.",
      "Explain how virtual nodes smooth load and speed rebalancing.",
      "Quantify keys moved when one of N nodes leaves.",
    ],
    sourceSlug: "consistent-hashing-virtual-nodes",
  },

  /* ---------------------------- Behavioral ------------------------------ */
  {
    id: "bh-fe-accessibility",
    round: "behavioral",
    title: "Pushing back for an accessible UI",
    prompt:
      "Tell me about a time you pushed back to make a feature accessible, or caught an accessibility problem late. What was the situation, what did you do, and what changed because of it?",
    focusAreas: ["Influence", "Ownership", "User advocacy"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Use STAR: Situation, Task, Action, Result — spend most of the time on your actions.",
      "Name the concrete accessibility issue and who was affected.",
      "Finish with the measurable or lasting change you left behind.",
    ],
  },
  {
    id: "bh-fe-perf-incident",
    round: "behavioral",
    title: "Owning a UI performance regression",
    prompt:
      "Describe a production UI bug or performance regression you owned end to end. How did you detect it, communicate about it, fix it and prevent it from returning?",
    focusAreas: ["Ownership under pressure", "Debugging", "Prevention"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Clarify the user impact and how you measured it before and after.",
      "Explain how you communicated with stakeholders while debugging.",
      "Mention the guardrail (monitoring, bundle budget, test) you added.",
    ],
  },
  {
    id: "bh-fe-design-disagreement",
    round: "behavioral",
    title: "A disagreement with design or product",
    prompt:
      "Tell me about a disagreement with a designer or product manager about a UI decision. How did you understand their perspective, make your case and resolve it?",
    focusAreas: ["Collaboration", "Communication", "Tradeoffs"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Pick a real disagreement with stakes on both sides — avoid a story where you were simply right.",
      "Show how you listened and reframed the problem around user outcomes.",
      "Share what you would do differently in hindsight.",
    ],
  },
  {
    id: "bh-fe-learn-fast",
    round: "behavioral",
    title: "Learning an unfamiliar stack quickly",
    prompt:
      "Tell me about a time you had to learn an unfamiliar framework, library or tool quickly to deliver a frontend task. How did you get productive without shipping something fragile?",
    focusAreas: ["Learning strategy", "Resourcefulness", "Judgment"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Describe how you scoped what you actually needed to learn.",
      "Show how you validated your understanding (small spike, tests, pairing).",
      "Close with the result and how the learning paid off later.",
    ],
  },
  {
    id: "bh-fe-mentoring",
    round: "behavioral",
    title: "Unblocking or mentoring a teammate",
    prompt:
      "Describe a time you helped a teammate grow or unblocked them on a frontend task. How did you balance their ownership with the team's delivery goals?",
    focusAreas: ["Mentoring", "Empathy", "Clarity"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Show how you diagnosed what they needed rather than taking over.",
      "Explain the feedback or pairing approach you used.",
      "Name the outcome for them, for you and for the team.",
    ],
  },
  {
    id: "bh-fe-failure",
    round: "behavioral",
    title: "A frontend change that did not go as planned",
    prompt:
      "Tell me about a frontend change you shipped that did not go as planned. What happened, how did you respond, and what did you change in how you work afterward?",
    focusAreas: ["Accountability", "Reflection", "Systems thinking"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Own your part without blaming teammates or tooling.",
      "Describe both the immediate fix and the systemic safeguard.",
      "Be specific about what you changed in your own process.",
    ],
  },
  {
    id: "bh-be-outage",
    round: "behavioral",
    title: "Your role in a production incident",
    prompt:
      "Walk me through a production incident where your service was involved. What was your role, how did you diagnose and communicate, and what came out of the postmortem?",
    focusAreas: ["Incident ownership", "Calm communication", "Blameless learning"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Set the customer impact and timeline briefly, then focus on your decisions.",
      "Show how you balanced mitigation with root-cause investigation.",
      "Share the follow-up actions and how you verified they worked.",
    ],
  },
  {
    id: "bh-be-quality-deadline",
    round: "behavioral",
    title: "When a deadline collided with quality",
    prompt:
      "Tell me about a time a deadline conflicted with system quality or reliability. How did you decide what to cut or defer, and how did you communicate the tradeoff?",
    focusAreas: ["Prioritization", "Stakeholder communication", "Risk judgment"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Name the concrete risks of shipping vs delaying.",
      "Show how you brought options and a recommendation, not just a problem.",
      "Explain how you made the deferred work real rather than forgotten.",
    ],
  },
  {
    id: "bh-be-data-mistake",
    round: "behavioral",
    title: "A mistake that affected production data",
    prompt:
      "Describe a mistake you made that affected production data or a critical backend path. What did you do in the first hour, and what prevented a repeat?",
    focusAreas: ["Integrity", "Incident response", "Safeguards"],
    difficulty: "advanced",
    timeMinutes: 10,
    hints: [
      "Be candid and precise about the mistake and its blast radius.",
      "Walk through containment, communication and remediation in order.",
      "Describe the technical or process guardrail that followed.",
    ],
  },
  {
    id: "bh-be-cross-team-api",
    round: "behavioral",
    title: "Aligning teams on an API or migration",
    prompt:
      "Tell me about a time you had to align multiple teams on an API contract, schema change or migration. How did you handle differing priorities and keep the rollout safe?",
    focusAreas: ["Influence", "Clarity", "Migration planning"],
    difficulty: "advanced",
    timeMinutes: 10,
    hints: [
      "Clarify the constraints and incentives of each team involved.",
      "Show the artifact or process you used to create shared understanding.",
      "Describe versioning/rollback and how you knew the migration was done.",
    ],
  },
  {
    id: "bh-be-reliability",
    round: "behavioral",
    title: "Reducing toil or improving reliability beyond your ticket",
    prompt:
      "Describe a time you improved reliability or reduced operational toil beyond what was asked of you. How did you spot the opportunity and measure the impact?",
    focusAreas: ["Initiative", "Impact measurement", "Systems thinking"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Quantify the before state: alert noise, pager pages, manual minutes.",
      "Explain how you got buy-in and shipped without derailing the roadmap.",
      "Share the measured after state and what you would automate next.",
    ],
  },
  {
    id: "bh-be-disagreement",
    round: "behavioral",
    title: "A technical disagreement with a senior engineer",
    prompt:
      "Tell me about a technical disagreement with a senior engineer or tech lead. How did you make your case, respond if you were overruled, and what did you learn?",
    focusAreas: ["Listening", "Evidence-based influence", "Growth"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Show respect for their context while articulating your reasoning with evidence.",
      "Be clear about the decision process and how you committed afterward.",
      "Include what the disagreement taught you about communication.",
    ],
  },
  {
    id: "bh-sys-outage",
    round: "behavioral",
    title: "The most complex outage you responded to",
    prompt:
      "Describe the most complex outage or infrastructure incident you have responded to. How did you triage, communicate and decide when to roll back or fail over?",
    focusAreas: ["Incident command", "Triage under ambiguity", "Communication"],
    difficulty: "advanced",
    timeMinutes: 12,
    hints: [
      "Give a crisp timeline with the signals you had at each decision point.",
      "Highlight how you prioritized customer impact and kept responders coordinated.",
      "End with the reliability improvements and how they were validated.",
    ],
  },
  {
    id: "bh-sys-automation",
    round: "behavioral",
    title: "Automating a painful manual process",
    prompt:
      "Tell me about a manual operational process you automated. How did you choose what to automate, who was involved, and how did you measure the impact?",
    focusAreas: ["Initiative", "Impact & metrics", "Stakeholder adoption"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Explain why the manual process was risky or costly, with numbers if possible.",
      "Show how you piloted and got operators to trust the automation.",
      "Describe the measurable time, error-rate or reliability improvement.",
    ],
  },
  {
    id: "bh-sys-change-safety",
    round: "behavioral",
    title: "Planning a risky infrastructure change",
    prompt:
      "Tell me about a risky infrastructure or configuration change you planned. How did you reduce blast radius, prepare for rollback and verify success?",
    focusAreas: ["Risk management", "Rollback planning", "Observability"],
    difficulty: "advanced",
    timeMinutes: 12,
    hints: [
      "State the blast radius and what could have gone catastrophically wrong.",
      "Walk through staged rollout, canary checks and rollback triggers.",
      "Explain what monitoring or runbooks you updated.",
    ],
  },
  {
    id: "bh-sys-cost-tradeoff",
    round: "behavioral",
    title: "Pushing back on reliability, security or cost",
    prompt:
      "Describe a time you pushed back on a technical decision on reliability, security or cost grounds. How did you make the risk concrete and what was the outcome?",
    focusAreas: ["Judgment", "Influence", "Risk communication"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Translate the risk into user, business or cost terms.",
      "Show how you offered alternatives rather than just saying no.",
      "Be honest about the outcome, including if you compromised.",
    ],
  },
  {
    id: "bh-sys-influence",
    round: "behavioral",
    title: "Influencing another team to adopt an operational practice",
    prompt:
      "Tell me about a time you influenced another team to adopt an operational best practice — observability, safe deploys, on-call hygiene. How did you build trust without formal authority?",
    focusAreas: ["Influence without authority", "Empathy", "Adoption"],
    difficulty: "advanced",
    timeMinutes: 10,
    hints: [
      "Explain how you understood what that team was optimizing for.",
      "Show the lightweight first step you used to earn credibility.",
      "Share evidence of adoption and what you learned about change management.",
    ],
  },
  {
    id: "bh-sys-failure",
    round: "behavioral",
    title: "An infrastructure or operations mistake you made",
    prompt:
      "Share a mistake you made in infrastructure or operations and what changed afterward. What was the impact, how did you handle it and how did you make the system safer?",
    focusAreas: ["Accountability", "Reflection", "Systemic fixes"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Take ownership of the decision, not just the command that failed.",
      "Describe how you communicated and remediated the impact.",
      "Explain the guardrail you added and how you verified it works.",
    ],
  },
  {
    id: "bh-fs-ambiguous-project",
    round: "behavioral",
    title: "Shipping a project with vague requirements",
    prompt:
      "Tell me about a project with ambiguous requirements that you helped take from idea to production. How did you scope it, make decisions and keep stakeholders aligned?",
    focusAreas: ["Ownership", "Scoping", "Communication"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Show how you turned ambiguity into explicit assumptions and a small first milestone.",
      "Describe how you kept stakeholders informed as scope evolved.",
      "Share the shipped outcome and what you would clarify earlier next time.",
    ],
  },
  {
    id: "bh-fs-cross-layer-bug",
    round: "behavioral",
    title: "A bug spanning frontend, backend and data",
    prompt:
      "Describe a tricky bug that crossed frontend, backend and data layers. How did you narrow down where it lived, collaborate with others and prevent a repeat?",
    focusAreas: ["Debugging", "Systems thinking", "Collaboration"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Explain how you formed hypotheses and isolated layers instead of guessing.",
      "Show how you used logs, traces or requests to prove the root cause.",
      "Finish with the test or contract that prevents regressions.",
    ],
  },
  {
    id: "bh-fs-disagreement",
    round: "behavioral",
    title: "Disagreement about technical direction",
    prompt:
      "Tell me about a disagreement about technical direction on a full-stack team — for example framework choice, API style or database design. How did it play out?",
    focusAreas: ["Listening", "Tradeoffs", "Growth"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Frame both positions fairly and show how you gathered evidence.",
      "Explain how the team reached a decision and how you supported it.",
      "Reflect on what you learned about persuasion or compromise.",
    ],
  },
  {
    id: "bh-fs-scope-tradeoff",
    round: "behavioral",
    title: "Cutting scope or renegotiating a deadline",
    prompt:
      "Describe a time you had to cut scope or renegotiate a deadline on a feature you owned. How did you decide what stayed, and how did you protect user trust?",
    focusAreas: ["Prioritization", "Stakeholder trust", "Impact"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Show the framework you used to separate must-haves from nice-to-haves.",
      "Describe how you communicated the new plan early and concretely.",
      "Share how users responded and what you shipped next.",
    ],
  },
  {
    id: "bh-fs-mentoring",
    round: "behavioral",
    title: "Leveling up a teammate or team practice",
    prompt:
      "Tell me about a time you improved a team practice or helped a teammate grow — code reviews, testing, documentation or onboarding. What did you change and what was the effect?",
    focusAreas: ["Mentoring", "Documentation", "Impact"],
    difficulty: "beginner",
    timeMinutes: 10,
    hints: [
      "Point to a specific practice you introduced or improved.",
      "Show how you made it easy to adopt rather than adding bureaucracy.",
      "Provide evidence of the change sticking after you stepped back.",
    ],
  },
  {
    id: "bh-fs-user-failure",
    round: "behavioral",
    title: "A shipped feature that failed to land with users",
    prompt:
      "Tell me about a feature you shipped that failed to land with users or missed its goal. What signals told you, how did you respond, and how did you change your approach?",
    focusAreas: ["Customer focus", "Reflection", "Iteration"],
    difficulty: "intermediate",
    timeMinutes: 10,
    hints: [
      "Be direct about the outcome and the evidence that it missed.",
      "Explain how you talked with users or read the data to diagnose why.",
      "Describe what you changed in discovery or validation afterward.",
    ],
  },
  {
    id: "bh-ng-hard-project",
    round: "behavioral",
    title: "The hardest project you have built",
    prompt:
      "Tell me about the hardest project you have built — coursework, hackathon, open source or side project. What was your specific contribution and what made it challenging?",
    focusAreas: ["Ownership", "Problem solving", "Impact"],
    difficulty: "beginner",
    timeMinutes: 8,
    hints: [
      "Pick one project and scope it tightly: goal, constraints, your role.",
      "Spend most of the answer on the hardest problem and how you solved it.",
      "End with a concrete result and what you would improve.",
    ],
  },
  {
    id: "bh-ng-teamwork",
    round: "behavioral",
    title: "Coordinating with others to hit a deadline",
    prompt:
      "Describe a time you worked with others on a deadline — a class project, club or job. How did you coordinate, handle a blocker and keep the group on track?",
    focusAreas: ["Collaboration", "Communication", "Reliability"],
    difficulty: "beginner",
    timeMinutes: 8,
    hints: [
      "Be clear about the shared goal, your role and the timeline.",
      "Show how you surfaced a blocker early and what you did about it.",
      "Mention feedback you received from teammates or the outcome.",
    ],
  },
  {
    id: "bh-ng-failure",
    round: "behavioral",
    title: "When something went wrong",
    prompt:
      "Tell me about a time something went wrong in a project, class or competition. How did you handle it, and what did you take away?",
    focusAreas: ["Accountability", "Reflection", "Growth"],
    difficulty: "beginner",
    timeMinutes: 8,
    hints: [
      "Choose a real setback where you had agency.",
      "Describe what you did after noticing the problem.",
      "Name one specific habit you changed afterward.",
    ],
  },
  {
    id: "bh-ng-learn-fast",
    round: "behavioral",
    title: "Learning something new under pressure",
    prompt:
      "Describe a time you had to learn a new language, tool or concept quickly to finish something. How did you approach learning and how did you know you understood it well enough?",
    focusAreas: ["Learning strategy", "Resourcefulness", "Persistence"],
    difficulty: "beginner",
    timeMinutes: 8,
    hints: [
      "Explain how you prioritized what to learn first.",
      "Mention how you practiced or verified understanding.",
      "Connect the result to what you now know about learning.",
    ],
  },
  {
    id: "bh-ng-feedback",
    round: "behavioral",
    title: "Feedback that changed how you work",
    prompt:
      "Tell me about feedback you received that changed how you work or learn. What was the feedback, how did you react at first, and what did you do with it?",
    focusAreas: ["Self-awareness", "Coachability", "Growth"],
    difficulty: "beginner",
    timeMinutes: 8,
    hints: [
      "Quote or closely paraphrase the feedback and the context around it.",
      "Be honest about your initial reaction.",
      "Show the concrete behavior change and evidence it helped.",
    ],
  },
  {
    id: "bh-ng-ambiguity",
    round: "behavioral",
    title: "Making progress with incomplete information",
    prompt:
      "Describe a time you had to make progress on a problem with unclear requirements or missing information. How did you decide what to do, and when did you ask for help?",
    focusAreas: ["Initiative", "Asking good questions", "Tradeoffs"],
    difficulty: "intermediate",
    timeMinutes: 8,
    hints: [
      "Show how you separated what you knew from what you assumed.",
      "Explain the questions you asked and the reversible first step you took.",
      "Share how you kept others aligned as information changed.",
    ],
  },
];

export const STUDIO_PROMPT_BY_ID: ReadonlyMap<string, StudioPrompt> = new Map(
  STUDIO_PROMPTS.map((prompt) => [prompt.id, prompt]),
);

/* -------------------------------------------------------------------------- */
/*  Track catalog                                                             */
/* -------------------------------------------------------------------------- */

export const STUDIO_TRACKS: readonly StudioTrack[] = [
  {
    id: "frontend-engineer",
    name: "Frontend Engineer",
    shortName: "Frontend",
    style: "Product Startup",
    styleNote: "Product-led web teams",
    tagline: "Interfaces that stay fast, accessible and correct under real users.",
    description:
      "Coding, UI architecture and collaboration prompts for engineers who own the browser experience — from component APIs to Core Web Vitals.",
    focus: ["React & TypeScript", "Web performance", "Accessibility", "UI architecture"],
    rounds: {
      coding: [
        "fe-debounce",
        "fe-event-loop-order",
        "fe-useeffect-strict-mode",
        "fe-deep-equal",
        "fe-promise-pool",
        "fe-virtual-list",
      ],
      "system-design": [
        "sd-fe-news-feed",
        "sd-rendering-strategy",
        "sd-fe-collaborative-editor",
        "sd-fe-design-system",
        "sd-fe-realtime-dashboard",
        "sd-fe-offline-notes",
      ],
      behavioral: [
        "bh-fe-accessibility",
        "bh-fe-perf-incident",
        "bh-fe-design-disagreement",
        "bh-fe-learn-fast",
        "bh-fe-mentoring",
        "bh-fe-failure",
      ],
    },
  },
  {
    id: "backend-engineer",
    name: "Backend Engineer",
    shortName: "Backend",
    style: "Big Tech",
    styleNote: "High-scale service teams",
    tagline: "APIs, data and reliability when traffic and failures are real.",
    description:
      "Practice algorithm implementation, service decomposition, storage choices and incident stories for server-side roles.",
    focus: ["APIs & data modeling", "Caching & queues", "Reliability", "Algorithms"],
    rounds: {
      coding: [
        "be-two-sum",
        "fs-request-coalescing",
        "be-rate-limiter-class",
        "fs-lru-cache",
        "be-top-k-stream",
        "be-floyd-cycle",
      ],
      "system-design": [
        "sd-url-shortener",
        "sd-rate-limiter",
        "sd-exactly-once-payments",
        "sd-be-notification-service",
        "sd-csv-pipeline",
        "sd-be-search-autocomplete",
      ],
      behavioral: [
        "bh-be-outage",
        "bh-be-quality-deadline",
        "bh-be-data-mistake",
        "bh-be-cross-team-api",
        "bh-be-reliability",
        "bh-be-disagreement",
      ],
    },
  },
  {
    id: "systems-infra-engineer",
    name: "Systems / Infra Engineer",
    shortName: "Systems & Infra",
    style: "Infra & Cloud",
    styleNote: "Platform and SRE-style teams",
    tagline: "Networking, scheduling and failure modes from first principles.",
    description:
      "Rounds that test low-level reasoning, distributed infrastructure design and operational judgment under blast-radius pressure.",
    focus: ["Linux & networking", "Distributed systems", "Observability", "Incident response"],
    rounds: {
      coding: [
        "sys-path-normalize",
        "sys-cidr-parse",
        "sys-token-bucket",
        "fs-lru-cache",
        "sys-consistent-hash-ring",
        "sys-bounded-queue",
      ],
      "system-design": [
        "sd-consistent-hashing",
        "sd-rate-limiter",
        "sd-sys-log-pipeline",
        "sd-sys-job-scheduler",
        "sd-sys-cdn-cache",
        "sd-sys-object-storage",
      ],
      behavioral: [
        "bh-sys-outage",
        "bh-sys-automation",
        "bh-sys-change-safety",
        "bh-sys-cost-tradeoff",
        "bh-sys-influence",
        "bh-sys-failure",
      ],
    },
  },
  {
    id: "fullstack-engineer",
    name: "Full-Stack Engineer",
    shortName: "Full-Stack",
    style: "Product Startup",
    styleNote: "Small teams shipping end to end",
    tagline: "One engineer, browser to database, shipping the whole slice.",
    description:
      "Balanced rounds across frontend, APIs, data and product tradeoffs for teams where you own the feature from idea to production.",
    focus: ["TypeScript end to end", "Data fetching", "Product tradeoffs", "Debugging"],
    rounds: {
      coding: [
        "fs-flatten-object",
        "fe-debounce",
        "fe-event-loop-order",
        "fe-useeffect-strict-mode",
        "fs-request-coalescing",
        "fs-lru-cache",
      ],
      "system-design": [
        "sd-rendering-strategy",
        "sd-url-shortener",
        "sd-fs-file-uploads",
        "sd-fe-collaborative-editor",
        "sd-exactly-once-payments",
        "sd-fs-chat-presence",
      ],
      behavioral: [
        "bh-fs-ambiguous-project",
        "bh-fs-cross-layer-bug",
        "bh-fs-disagreement",
        "bh-fs-scope-tradeoff",
        "bh-fs-mentoring",
        "bh-fs-user-failure",
      ],
    },
  },
  {
    id: "new-grad-generalist",
    name: "New Grad Generalist",
    shortName: "New Grad",
    style: "Big Tech",
    styleNote: "Early-career generalist loops",
    tagline: "Fundamentals, clear thinking and coachability — without trivia.",
    description:
      "Friendly on-ramp rounds covering core DSA, practical system design and behavioral stories that show how you learn and collaborate.",
    focus: ["DSA fundamentals", "Practical design", "Communication", "Growth mindset"],
    rounds: {
      coding: [
        "be-two-sum",
        "ng-run-length-encode",
        "be-floyd-cycle",
        "fe-event-loop-order",
        "fe-useeffect-strict-mode",
        "ng-kmp",
      ],
      "system-design": [
        "sd-ng-pastebin",
        "sd-url-shortener",
        "sd-rendering-strategy",
        "sd-rag-pipeline",
        "sd-rate-limiter",
        "sd-consistent-hashing",
      ],
      behavioral: [
        "bh-ng-hard-project",
        "bh-ng-teamwork",
        "bh-ng-failure",
        "bh-ng-learn-fast",
        "bh-ng-feedback",
        "bh-ng-ambiguity",
      ],
    },
  },
];

const TRACK_BY_ID: ReadonlyMap<TrackId, StudioTrack> = new Map(
  STUDIO_TRACKS.map((track) => [track.id, track]),
);

export function isTrackId(value: unknown): value is TrackId {
  return typeof value === "string" && TRACK_BY_ID.has(value as TrackId);
}

export function isStudioRound(value: unknown): value is StudioRound {
  return typeof value === "string" && (STUDIO_ROUNDS as readonly string[]).includes(value);
}

export function isStudioRoundChoice(value: unknown): value is StudioRoundChoice {
  return typeof value === "string" && (STUDIO_ROUND_CHOICES as readonly string[]).includes(value);
}

export function getTrack(trackId: TrackId): StudioTrack {
  const track = TRACK_BY_ID.get(trackId);
  if (!track) throw new RangeError(`Unknown interview studio track: ${String(trackId)}`);
  return track;
}

export function findTrack(trackId: string): StudioTrack | undefined {
  return TRACK_BY_ID.get(trackId as TrackId);
}

export function getRoundLabel(round: StudioRoundChoice): string {
  return STUDIO_ROUND_LABELS[round];
}

/** Curated prompt pool for a track + round; "mixed" combines all three pools. */
export function getPromptsForTrackRound(
  trackId: TrackId,
  round: StudioRoundChoice,
): StudioPrompt[] {
  const track = getTrack(trackId);
  if (!isStudioRoundChoice(round)) {
    throw new RangeError(`Unknown interview studio round: ${String(round)}`);
  }
  if (round !== "mixed") {
    return track.rounds[round].map((id) => {
      const prompt = STUDIO_PROMPT_BY_ID.get(id);
      if (!prompt) throw new Error(`Missing studio prompt: ${id}`);
      return prompt;
    });
  }
  return STUDIO_ROUNDS.flatMap((item) =>
    track.rounds[item].map((id) => {
      const prompt = STUDIO_PROMPT_BY_ID.get(id);
      if (!prompt) throw new Error(`Missing studio prompt: ${id}`);
      return prompt;
    }),
  );
}

export interface BankReference {
  href: string;
  title: string;
}

/** Resolve a prompt's optional sourceSlug to a CSCosmos interview-bank walkthrough. */
export function getPromptBankReference(prompt: StudioPrompt): BankReference | null {
  if (!prompt.sourceSlug) return null;
  const source = interviewQuestions.find((question) => question.slug === prompt.sourceSlug);
  if (!source) return null;
  return {
    href: `/interview/${source.category}/${source.slug}`,
    title: source.title,
  };
}

/** Estimated total minutes for `count` questions: sum of the shortest / longest prompts in the pool. */
export function estimateSessionMinutes(
  trackId: TrackId,
  round: StudioRoundChoice,
  count: number,
): { min: number; max: number } {
  const safeCount = clampQuestionCount(count);
  const times = getPromptsForTrackRound(trackId, round)
    .map((prompt) => prompt.timeMinutes)
    .sort((a, b) => a - b);
  const min = times.slice(0, safeCount).reduce((sum, value) => sum + value, 0);
  const max = times.slice(-safeCount).reduce((sum, value) => sum + value, 0);
  return { min, max };
}

/* -------------------------------------------------------------------------- */
/*  Rubric scorecards                                                         */
/* -------------------------------------------------------------------------- */

export type StudioScore = 1 | 2 | 3 | 4 | 5;
export const STUDIO_SCORES: readonly StudioScore[] = [1, 2, 3, 4, 5];

export const SCORE_ANCHOR_LABELS: Record<StudioScore, string> = {
  1: "Needs work",
  2: "Developing",
  3: "Solid",
  4: "Strong",
  5: "Exceptional",
};

export interface RubricCriterion {
  id: string;
  label: string;
  description: string;
  weight: number;
  anchors: Record<StudioScore, string>;
}

export interface StudioRubric {
  round: StudioRound;
  label: string;
  description: string;
  criteria: readonly RubricCriterion[];
}

export const STUDIO_RUBRICS: Record<StudioRound, StudioRubric> = {
  coding: {
    round: "coding",
    label: "Coding rubric",
    description: "How you turn a prompt into a correct, explained and tested solution.",
    criteria: [
      {
        id: "problem-solving",
        label: "Problem solving",
        description:
          "Turns an ambiguous prompt into a plan: clarifies constraints, explores examples and picks an approach before coding.",
        weight: 0.25,
        anchors: {
          1: "Started coding with no plan or needed the interviewer to supply the approach.",
          2: "Recognized the goal but needed significant hints to find a workable direction.",
          3: "Reached a working approach with some prompting; stated basic assumptions.",
          4: "Asked sharp clarifying questions, weighed options and chose a sound approach before coding.",
          5: "Framed constraints and examples, compared multiple approaches and justified the chosen one.",
        },
      },
      {
        id: "correctness",
        label: "Correctness",
        description:
          "Produces a solution that handles normal inputs, boundaries and failure cases.",
        weight: 0.3,
        anchors: {
          1: "Solution would not produce correct results on basic inputs.",
          2: "Core idea is partially right but several standard cases fail.",
          3: "Handles the common cases correctly; some edge cases missed.",
          4: "Correct on normal and boundary cases with a clear trace of the logic.",
          5: "Correct and robust across edge cases, with invariants explained and verified.",
        },
      },
      {
        id: "complexity",
        label: "Complexity & tradeoffs",
        description:
          "States time and space bounds and can explain alternatives and optimizations.",
        weight: 0.2,
        anchors: {
          1: "No awareness of time or space costs.",
          2: "Gave vague or incorrect complexity; optimization needed heavy prompting.",
          3: "Stated reasonable time and space bounds for the implemented approach.",
          4: "Derived accurate bounds and explained the main tradeoff against another approach.",
          5: "Derived tight bounds, linked them to bottlenecks and chose the approach from measured constraints.",
        },
      },
      {
        id: "testing-communication",
        label: "Testing & communication",
        description:
          "Walks through the solution clearly and tests it with examples before declaring done.",
        weight: 0.25,
        anchors: {
          1: "Stayed silent or could not explain the code; no tests.",
          2: "Explanation was hard to follow or testing was limited to a single happy path.",
          3: "Explained the approach and walked through at least one example.",
          4: "Narrated decisions clearly, tested edge cases deliberately and incorporated feedback.",
          5: "Made the reasoning easy to follow, designed targeted test cases and discussed how to validate in production.",
        },
      },
    ],
  },
  "system-design": {
    round: "system-design",
    label: "System design rubric",
    description: "How you scope, structure and defend a system under real constraints.",
    criteria: [
      {
        id: "requirements",
        label: "Requirements & scoping",
        description:
          "Pins functional and non-functional requirements, estimates load and states what is out of scope.",
        weight: 0.15,
        anchors: {
          1: "Jumped into a solution with no requirements or success criteria.",
          2: "Listed features but skipped scale, latency or scope decisions.",
          3: "Covered core use cases and made rough capacity estimates.",
          4: "Separated functional and non-functional requirements and derived useful back-of-envelope numbers.",
          5: "Scoped ruthlessly, quantified assumptions and tied priorities to product and reliability goals.",
        },
      },
      {
        id: "architecture",
        label: "Architecture & data flow",
        description:
          "Decomposes the system into clear components with sound data flow and storage choices.",
        weight: 0.25,
        anchors: {
          1: "Components were missing or contradicted each other.",
          2: "High-level boxes existed but data flow and responsibilities were vague.",
          3: "Reasonable components with the main request path described.",
          4: "Clear component boundaries, data flow and storage choices with sensible technologies.",
          5: "Architecture fits the estimates: clean boundaries, explicit data ownership and failure-aware flows.",
        },
      },
      {
        id: "tradeoffs",
        label: "Tradeoffs & alternatives",
        description:
          "Names alternatives and justifies decisions by tradeoffs rather than defaulting to a favorite tool.",
        weight: 0.2,
        anchors: {
          1: "Presented one option as obviously right with no tradeoffs.",
          2: "Named tradeoffs only after being prompted.",
          3: "Identified one or two meaningful tradeoffs for key decisions.",
          4: "Compared alternatives on concrete axes and justified the choice for this context.",
          5: "Reasoned about competing constraints (cost, consistency, latency, operations) and explained when to revisit the decision.",
        },
      },
      {
        id: "scalability-reliability",
        label: "Scalability & reliability",
        description:
          "Explains how the system scales, fails and recovers: bottlenecks, replication, retries and monitoring.",
        weight: 0.25,
        anchors: {
          1: "Ignored growth, failure or data loss.",
          2: "Mentioned scaling only in buzzwords with no mechanism.",
          3: "Addressed a main bottleneck and one failure mode.",
          4: "Identified scaling paths, redundancy and recovery behavior for critical components.",
          5: "Quantified bottlenecks, designed graceful degradation, and covered observability and disaster recovery.",
        },
      },
      {
        id: "communication",
        label: "Communication & structure",
        description:
          "Drives the discussion with structure, checks understanding and adapts to follow-ups.",
        weight: 0.15,
        anchors: {
          1: "Disorganized; the interviewer had to lead the whole discussion.",
          2: "Jumped between topics; hard to follow the design narrative.",
          3: "Covered the design in a mostly logical order.",
          4: "Signposted the plan, summarized decisions and responded well to follow-ups.",
          5: "Led a crisp discussion, checked assumptions at the right moments and adapted the design when constraints changed.",
        },
      },
    ],
  },
  behavioral: {
    round: "behavioral",
    label: "Behavioral rubric",
    description:
      "How clearly your story shows ownership, judgment, measurable impact and growth.",
    criteria: [
      {
        id: "situation",
        label: "Situation & stakes",
        description:
          "Sets concise context: the situation, the goal and why it mattered.",
        weight: 0.15,
        anchors: {
          1: "No context; could not describe the situation or stakes.",
          2: "Context was rambling or missing why the situation mattered.",
          3: "Described the situation and task clearly enough to follow.",
          4: "Set concise context with the stakes, constraints and their specific responsibility.",
          5: "Framed the situation vividly and efficiently, making the stakes and decision clear.",
        },
      },
      {
        id: "ownership",
        label: "Ownership & actions",
        description:
          "Shows what you personally did, how you decided and how you worked with others.",
        weight: 0.25,
        anchors: {
          1: "Used 'we' throughout; personal contribution was unclear.",
          2: "Described activity but not decisions or personal accountability.",
          3: "Described their own actions and basic reasoning.",
          4: "Owned specific decisions and explained how they involved or influenced others.",
          5: "Showed end-to-end accountability, sound judgment and deliberate collaboration under constraints.",
        },
      },
      {
        id: "impact",
        label: "Impact & results",
        description:
          "Quantifies or concretely demonstrates the outcome and connects it to the original goal.",
        weight: 0.25,
        anchors: {
          1: "No outcome or result described.",
          2: "Outcome was vague ('it went well') with no evidence.",
          3: "Described a clear outcome, with limited evidence or metrics.",
          4: "Gave concrete results and tied them back to the original goal.",
          5: "Quantified impact with credible evidence and distinguished their contribution from team results.",
        },
      },
      {
        id: "reflection",
        label: "Reflection & growth",
        description:
          "Shows what you learned, what you would change and how it changed your future behavior.",
        weight: 0.2,
        anchors: {
          1: "No reflection or learning offered.",
          2: "Generic lesson with no connection to the story.",
          3: "Named a reasonable lesson from the experience.",
          4: "Explained what they would do differently and how they applied the lesson later.",
          5: "Showed deep self-awareness and described a concrete change in behavior or systems that followed.",
        },
      },
      {
        id: "clarity",
        label: "Clarity & delivery",
        description:
          "Tells a focused, easy-to-follow story that answers the question directly and respects time.",
        weight: 0.15,
        anchors: {
          1: "Answer was confusing or never addressed the question.",
          2: "Story was hard to follow or ran far over time with tangents.",
          3: "Answered the question with a mostly clear narrative.",
          4: "Structured, concise story with a clear beginning, middle and end.",
          5: "Told a compelling, tightly structured story and adapted details to the listener.",
        },
      },
    ],
  },
};

export function getRubric(round: StudioRound): StudioRubric {
  if (!isStudioRound(round)) {
    throw new RangeError(`Unknown interview studio round: ${String(round)}`);
  }
  return STUDIO_RUBRICS[round];
}

export function isValidStudioScore(value: unknown): value is StudioScore {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}

function assertStudioScore(value: unknown): StudioScore {
  if (!isValidStudioScore(value)) {
    throw new RangeError(`Score must be an integer from 1 to 5 (received ${String(value)}).`);
  }
  return value;
}

export function isAnswerScoreComplete(
  round: StudioRound,
  scores: Partial<Record<string, number>> | Record<string, unknown> | null | undefined,
): boolean {
  if (!scores || typeof scores !== "object" || Array.isArray(scores)) return false;
  const rubric = getRubric(round);
  const record = scores as Record<string, unknown>;
  return rubric.criteria.every((criterion) => isValidStudioScore(record[criterion.id]));
}

/** Map a 1–5 score (or a fractional average) onto the 0–100 scale used by reports. */
export function scoreToPercent(score: number): number {
  if (!Number.isFinite(score)) return 0;
  const clamped = Math.min(5, Math.max(1, score));
  return Math.round(((clamped - 1) / 4) * 100);
}

export function normalizeCriterionScores(
  round: StudioRound,
  scores: Record<string, number> | null | undefined,
): Record<string, StudioScore> {
  const rubric = getRubric(round);
  const normalized: Record<string, StudioScore> = {};
  for (const criterion of rubric.criteria) {
    const value = scores && typeof scores === "object" ? scores[criterion.id] : undefined;
    normalized[criterion.id] = assertStudioScore(value);
  }
  return normalized;
}

/** Weighted 0–100 score for one answer; every rubric criterion must be scored 1–5. */
export function computeWeightedScore(
  round: StudioRound,
  scores: Record<string, number> | null | undefined,
): number {
  const rubric = getRubric(round);
  const normalized = normalizeCriterionScores(round, scores);
  const totalWeight = rubric.criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (totalWeight <= 0) return 0;
  const weighted = rubric.criteria.reduce((sum, criterion) => {
    const fraction = (normalized[criterion.id] - 1) / 4;
    return sum + fraction * (criterion.weight / totalWeight);
  }, 0);
  return Math.round(weighted * 100);
}

export interface CriterionScoreRow {
  criterionId: string;
  label: string;
  description: string;
  weight: number;
  score: StudioScore;
  percent: number;
  anchorLabel: string;
  anchorDescription: string;
}

export interface AnswerScore {
  round: StudioRound;
  label: string;
  score: number;
  criteria: CriterionScoreRow[];
}

/** Weighted score plus per-criterion rows (with anchored descriptions) for one answer. */
export function scoreAnswer(
  round: StudioRound,
  scores: Record<string, number> | null | undefined,
): AnswerScore {
  const rubric = getRubric(round);
  const normalized = normalizeCriterionScores(round, scores);
  return {
    round,
    label: rubric.label,
    score: computeWeightedScore(round, normalized),
    criteria: rubric.criteria.map((criterion) => {
      const score = normalized[criterion.id];
      return {
        criterionId: criterion.id,
        label: criterion.label,
        description: criterion.description,
        weight: criterion.weight,
        score,
        percent: scoreToPercent(score),
        anchorLabel: SCORE_ANCHOR_LABELS[score],
        anchorDescription: criterion.anchors[score],
      };
    }),
  };
}

function aggregateScores(answerScores: readonly number[]): number {
  const valid = answerScores
    .filter((value) => typeof value === "number" && Number.isFinite(value))
    .map((value) => Math.min(100, Math.max(0, value)));
  if (valid.length === 0) return 0;
  return Math.round(valid.reduce((sum, value) => sum + value, 0) / valid.length);
}

/** Mean of weighted answer scores for a round, rounded to 0–100. */
export function computeRoundScore(answerScores: readonly number[]): number {
  return aggregateScores(answerScores);
}

/** Mean of weighted answer scores across the whole session, rounded to 0–100. */
export function computeOverallScore(answerScores: readonly number[]): number {
  return aggregateScores(answerScores);
}

/* -------------------------------------------------------------------------- */
/*  Seeded RNG, sessions & timers                                             */
/* -------------------------------------------------------------------------- */

export const MIN_QUESTIONS = 1;
export const MAX_QUESTIONS = 5;

export function normalizeSeed(seed: number): number {
  if (typeof seed !== "number" || !Number.isFinite(seed)) return 0;
  return Math.trunc(seed) >>> 0;
}

/** Pure mulberry32 PRNG returning floats in [0, 1). */
export function createSeededRng(seed: number): () => number {
  let state = normalizeSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function clampQuestionCount(count: number): number {
  if (typeof count !== "number" || !Number.isFinite(count)) return MIN_QUESTIONS;
  return Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, Math.round(count)));
}

function requireQuestionCount(count: unknown): number {
  if (
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < MIN_QUESTIONS ||
    count > MAX_QUESTIONS
  ) {
    throw new RangeError(
      `Question count must be an integer from ${MIN_QUESTIONS} to ${MAX_QUESTIONS}.`,
    );
  }
  return count;
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createSessionId(
  seed: number,
  trackId: TrackId,
  round: StudioRoundChoice,
  count: number,
  budgetMinutes?: number | null,
): string {
  const normalizedSeed = normalizeSeed(seed);
  const basis = `${trackId}|${round}|${normalizedSeed}|${count}|${budgetMinutes ?? "auto"}`;
  return `ses-${normalizedSeed.toString(36)}-${fnv1a32(basis).toString(36)}`;
}

export function createReportId(seed: number, createdAtMs: number, trackId: TrackId): string {
  const stamp = Math.max(
    0,
    Math.trunc(typeof createdAtMs === "number" && Number.isFinite(createdAtMs) ? createdAtMs : 0),
  );
  const basis = `${trackId}|${normalizeSeed(seed)}|${stamp}`;
  return `rpt-${stamp.toString(36)}-${fnv1a32(basis).toString(36)}`;
}

export interface BuildSessionInput {
  trackId: TrackId;
  round: StudioRoundChoice;
  count: number;
  seed: number;
  /** Optional total time cap in minutes; picks fewer prompts if `count` would exceed it. */
  budgetMinutes?: number;
}

export interface StudioSession {
  id: string;
  seed: number;
  trackId: TrackId;
  round: StudioRoundChoice;
  questions: StudioPrompt[];
  requestedCount: number;
  totalMinutes: number;
  timeBudgetMinutes: number | null;
}

/**
 * Deterministically select prompts for a track, round and count using a seeded PRNG.
 * When `budgetMinutes` is supplied, picks as many prompts as fit (at least one) without
 * exceeding the budget; throws if even the shortest prompt cannot fit.
 */
export function buildSession(input: BuildSessionInput): StudioSession {
  if (!input || typeof input !== "object") {
    throw new RangeError("Session input is required.");
  }
  const { trackId, round, count } = input;
  if (!isTrackId(trackId)) {
    throw new RangeError(`Unknown interview studio track: ${String(trackId)}`);
  }
  if (!isStudioRoundChoice(round)) {
    throw new RangeError(`Unknown interview studio round: ${String(round)}`);
  }
  const safeCount = requireQuestionCount(count);
  const normalizedSeed = normalizeSeed(input.seed);

  let budget: number | null = null;
  if (input.budgetMinutes !== undefined) {
    if (
      typeof input.budgetMinutes !== "number" ||
      !Number.isFinite(input.budgetMinutes) ||
      input.budgetMinutes <= 0
    ) {
      throw new RangeError("Time budget must be a positive number of minutes.");
    }
    budget = input.budgetMinutes;
  }

  const rng = createSeededRng(normalizedSeed);
  let candidates: StudioPrompt[];

  if (round === "mixed") {
    const roundOrder = shuffleWithRng(STUDIO_ROUNDS, rng);
    const pools = new Map<StudioRound, StudioPrompt[]>();
    for (const item of STUDIO_ROUNDS) {
      pools.set(item, shuffleWithRng(getPromptsForTrackRound(trackId, item), rng));
    }
    const longest = Math.max(...roundOrder.map((item) => pools.get(item)?.length ?? 0));
    candidates = [];
    for (let index = 0; index < longest; index += 1) {
      for (const item of roundOrder) {
        const prompt = pools.get(item)?.[index];
        if (prompt) candidates.push(prompt);
      }
    }
  } else {
    candidates = shuffleWithRng(getPromptsForTrackRound(trackId, round), rng);
  }

  const picked: StudioPrompt[] = [];
  let spent = 0;
  for (const prompt of candidates) {
    if (picked.length >= safeCount) break;
    if (budget !== null && spent + prompt.timeMinutes > budget) continue;
    picked.push(prompt);
    spent += prompt.timeMinutes;
  }

  if (picked.length === 0) {
    const pool = getPromptsForTrackRound(trackId, round);
    const minMinutes = Math.min(...pool.map((prompt) => prompt.timeMinutes));
    throw new RangeError(
      `Time budget of ${String(budget)} minutes is too small; this round needs at least ${minMinutes} minutes for one prompt.`,
    );
  }

  return {
    id: createSessionId(normalizedSeed, trackId, round, safeCount, budget),
    seed: normalizedSeed,
    trackId,
    round,
    questions: picked,
    requestedCount: safeCount,
    totalMinutes: spent,
    timeBudgetMinutes: budget,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getQuestionBudgetSeconds(question: Pick<StudioPrompt, "timeMinutes">): number {
  if (!question || typeof question.timeMinutes !== "number" || !Number.isFinite(question.timeMinutes)) {
    return 0;
  }
  return Math.max(0, Math.floor(question.timeMinutes * 60));
}

export function getRoundBudgetSeconds(
  questions: readonly Pick<StudioPrompt, "timeMinutes">[],
): number {
  return questions.reduce((sum, question) => sum + getQuestionBudgetSeconds(question), 0);
}

export function getElapsedSeconds(startedAtMs: number, nowMs: number = Date.now()): number {
  if (!Number.isFinite(startedAtMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
}

export function getRemainingSeconds(deadlineMs: number, nowMs: number = Date.now()): number {
  if (!Number.isFinite(deadlineMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}

export function isDeadlineExpired(deadlineMs: number, nowMs: number = Date.now()): boolean {
  if (!Number.isFinite(deadlineMs) || !Number.isFinite(nowMs)) return true;
  return nowMs >= deadlineMs;
}

/* -------------------------------------------------------------------------- */
/*  Reports, share encoding, summary & history                                */
/* -------------------------------------------------------------------------- */

export const REPORT_VERSION = 1 as const;
/** Maximum length of the base64url payload carried in `#r=...`. */
export const MAX_SHARED_REPORT_LENGTH = 18_000;
export const MAX_REPORT_NOTES_LENGTH = 4_000;
export const MAX_REPORT_REFLECTION_LENGTH = 600;
export const MAX_REPORT_AI_FEEDBACK_LENGTH = MAX_AI_FEEDBACK_LENGTH;
export const MAX_NICKNAME_LENGTH = 24;
export const MAX_REPORT_ID_LENGTH = 64;
export const MAX_REPORT_TITLE_LENGTH = 160;
export const MAX_REPORT_PROMPT_LENGTH = 600;
export const MAX_REPORT_QUESTION_TIME_MINUTES = 120;
export const MAX_DURATION_SECONDS = 7 * 24 * 60 * 60;

export const MAX_HISTORY_REPORTS = 10;
export const HISTORY_STORAGE_KEY = "cscosmos:interview-studio:history:v1";
export const REPORT_ROUTE_PATH = "/mock-interview/studio/report";
export const REPORT_HASH_PREFIX = "#r=";

export interface ReportQuestion {
  id: string;
  round: StudioRound;
  title: string;
  prompt: string;
  timeMinutes: number;
}

export interface ReportAnswer {
  questionId: string;
  /** What the candidate wrote during the timed session. */
  notes: string;
  notesTruncated?: boolean;
  /** Optional note added while self-scoring. */
  reflection?: string;
  reflectionTruncated?: boolean;
  /** Optional locally computed voice delivery metrics (never audio or transcript). */
  voice?: VoiceMetrics;
  /** Optional AI feedback generated with the candidate's own provider key. */
  aiFeedback?: string;
  aiFeedbackTruncated?: boolean;
  scores: Record<string, StudioScore>;
}

export interface StudioReport {
  version: typeof REPORT_VERSION;
  id: string;
  /** ISO-8601 timestamp (UTC, produced by `Date.prototype.toISOString`). */
  createdAt: string;
  trackId: TrackId;
  round: StudioRoundChoice;
  nickname?: string;
  questions: ReportQuestion[];
  answers: ReportAnswer[];
  /** Planned time budget: sum of the selected questions' time budgets. */
  totalMinutes: number;
  /** Actual seconds spent in the answering phase. */
  durationSeconds: number;
  /** Weighted self-assessment score, 0–100. */
  overall: number;
}

export interface ReportAnswerInput {
  questionId: string;
  notes?: string;
  reflection?: string;
  voice?: VoiceMetrics;
  aiFeedback?: string;
  scores: Record<string, number>;
}

export interface CreateReportInput {
  id: string;
  createdAt: string;
  trackId: TrackId;
  round: StudioRoundChoice;
  nickname?: string;
  questions: readonly StudioPrompt[];
  answers: readonly ReportAnswerInput[];
  durationSeconds: number;
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]+$/;
const REPORT_KEYS = [
  "version",
  "id",
  "createdAt",
  "trackId",
  "round",
  "nickname",
  "questions",
  "answers",
  "totalMinutes",
  "durationSeconds",
  "overall",
] as const;
const REPORT_QUESTION_KEYS = ["id", "round", "title", "prompt", "timeMinutes"] as const;
const REPORT_ANSWER_KEYS = [
  "questionId",
  "notes",
  "notesTruncated",
  "reflection",
  "reflectionTruncated",
  "voice",
  "aiFeedback",
  "aiFeedbackTruncated",
  "scores",
] as const;
const REPORT_VOICE_KEYS = [
  "wordCount",
  "speakingSeconds",
  "wordsPerMinute",
  "fillerCounts",
  "fillerTotal",
  "longestSentenceWords",
  "pauseCount",
] as const;
const FILLER_ID_SET = new Set<string>(FILLER_IDS);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(record: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}

function codePointLength(text: string): number {
  let count = 0;
  for (const _char of text) count += 1;
  return count;
}

/** Truncate by Unicode code points so surrogate pairs (emoji) are never split. */
export function truncateUnicode(
  text: string,
  maxCodePoints: number,
): { text: string; truncated: boolean } {
  if (typeof text !== "string" || text.length === 0) return { text: "", truncated: false };
  const limit = Number.isFinite(maxCodePoints) ? Math.max(0, Math.floor(maxCodePoints)) : 0;
  if (text.length <= limit) return { text, truncated: false };
  let count = 0;
  let index = 0;
  for (const char of text) {
    if (count >= limit) return { text: text.slice(0, index), truncated: true };
    count += 1;
    index += char.length;
  }
  return { text, truncated: false };
}

function isCanonicalIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 40) return false;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return false;
  try {
    return new Date(ms).toISOString() === value;
  } catch {
    return false;
  }
}

function isValidReportId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 1 &&
    value.length <= MAX_REPORT_ID_LENGTH &&
    TOKEN_PATTERN.test(value)
  );
}

export function sanitizeNickname(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error("Nickname must be text.");
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return truncateUnicode(trimmed, MAX_NICKNAME_LENGTH).text;
}

function parseScoresStrict(
  round: StudioRound,
  value: unknown,
): Record<string, StudioScore> | null {
  if (!isPlainRecord(value)) return null;
  const rubric = getRubric(round);
  if (Object.keys(value).length !== rubric.criteria.length) return null;
  const parsed: Record<string, StudioScore> = {};
  for (const criterion of rubric.criteria) {
    if (!Object.prototype.hasOwnProperty.call(value, criterion.id)) return null;
    const score = value[criterion.id];
    if (!isValidStudioScore(score)) return null;
    parsed[criterion.id] = score;
  }
  return parsed;
}

function parseReportQuestion(
  value: unknown,
  topRound: StudioRoundChoice,
): ReportQuestion | null {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, REPORT_QUESTION_KEYS)) return null;
  const { id, round, title, prompt, timeMinutes } = value;
  if (
    typeof id !== "string" ||
    id.length < 1 ||
    id.length > 80 ||
    !TOKEN_PATTERN.test(id)
  ) {
    return null;
  }
  if (!isStudioRound(round)) return null;
  if (topRound !== "mixed" && round !== topRound) return null;
  if (typeof title !== "string" || title.trim().length === 0) return null;
  if (codePointLength(title) > MAX_REPORT_TITLE_LENGTH) return null;
  if (typeof prompt !== "string" || prompt.trim().length === 0) return null;
  if (codePointLength(prompt) > MAX_REPORT_PROMPT_LENGTH) return null;
  if (
    typeof timeMinutes !== "number" ||
    !Number.isInteger(timeMinutes) ||
    timeMinutes < 1 ||
    timeMinutes > MAX_REPORT_QUESTION_TIME_MINUTES
  ) {
    return null;
  }
  return { id, round, title, prompt, timeMinutes };
}

function isBoundedVoiceInt(value: unknown, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= max
  );
}

function parseReportVoiceMetrics(value: unknown): VoiceMetrics | null {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, REPORT_VOICE_KEYS)) return null;
  const {
    wordCount,
    speakingSeconds,
    wordsPerMinute,
    fillerCounts,
    fillerTotal,
    longestSentenceWords,
    pauseCount,
  } = value;
  if (!isBoundedVoiceInt(wordCount, MAX_VOICE_WORD_COUNT)) return null;
  if (
    typeof speakingSeconds !== "number" ||
    !Number.isFinite(speakingSeconds) ||
    speakingSeconds < 0 ||
    speakingSeconds > MAX_VOICE_SPEAKING_SECONDS
  ) {
    return null;
  }
  if (!isBoundedVoiceInt(wordsPerMinute, MAX_VOICE_WPM)) return null;
  if (!isBoundedVoiceInt(fillerTotal, MAX_VOICE_FILLER_COUNT)) return null;
  if (!isPlainRecord(fillerCounts) || !hasOnlyKeys(fillerCounts, FILLER_IDS)) return null;
  const parsedCounts: VoiceMetrics["fillerCounts"] = {};
  for (const [key, count] of Object.entries(fillerCounts)) {
    if (!FILLER_ID_SET.has(key)) return null;
    if (!isBoundedVoiceInt(count, MAX_VOICE_FILLER_COUNT)) return null;
    parsedCounts[key as keyof VoiceMetrics["fillerCounts"]] = count;
  }
  const parsed: VoiceMetrics = {
    wordCount,
    speakingSeconds,
    wordsPerMinute,
    fillerCounts: parsedCounts,
    fillerTotal,
  };
  if (longestSentenceWords !== undefined) {
    if (!isBoundedVoiceInt(longestSentenceWords, MAX_VOICE_SENTENCE_WORDS)) return null;
    parsed.longestSentenceWords = longestSentenceWords;
  }
  if (pauseCount !== undefined) {
    if (!isBoundedVoiceInt(pauseCount, MAX_VOICE_PAUSE_COUNT)) return null;
    parsed.pauseCount = pauseCount;
  }
  return parsed;
}

function parseReportAnswer(value: unknown, question: ReportQuestion): ReportAnswer | null {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, REPORT_ANSWER_KEYS)) return null;
  if (value.questionId !== question.id) return null;
  if (typeof value.notes !== "string") return null;
  if (codePointLength(value.notes) > MAX_REPORT_NOTES_LENGTH) return null;
  if (value.notesTruncated !== undefined && typeof value.notesTruncated !== "boolean") {
    return null;
  }
  if (value.reflection !== undefined) {
    if (typeof value.reflection !== "string") return null;
    if (codePointLength(value.reflection) > MAX_REPORT_REFLECTION_LENGTH) return null;
  }
  if (value.reflectionTruncated !== undefined) {
    if (typeof value.reflectionTruncated !== "boolean") return null;
    if (value.reflection === undefined) return null;
  }
  let voice: VoiceMetrics | undefined;
  if (value.voice !== undefined) {
    const parsedVoice = parseReportVoiceMetrics(value.voice);
    if (!parsedVoice) return null;
    voice = parsedVoice;
  }
  if (value.aiFeedback !== undefined) {
    if (typeof value.aiFeedback !== "string") return null;
    if (codePointLength(value.aiFeedback) > MAX_REPORT_AI_FEEDBACK_LENGTH) return null;
  }
  if (value.aiFeedbackTruncated !== undefined) {
    if (typeof value.aiFeedbackTruncated !== "boolean") return null;
    if (value.aiFeedback === undefined) return null;
  }
  const scores = parseScoresStrict(question.round, value.scores);
  if (!scores) return null;
  return {
    questionId: question.id,
    notes: value.notes,
    ...(value.notesTruncated === true ? { notesTruncated: true } : {}),
    ...(typeof value.reflection === "string" ? { reflection: value.reflection } : {}),
    ...(value.reflectionTruncated === true ? { reflectionTruncated: true } : {}),
    ...(voice ? { voice } : {}),
    ...(typeof value.aiFeedback === "string" ? { aiFeedback: value.aiFeedback } : {}),
    ...(value.aiFeedbackTruncated === true ? { aiFeedbackTruncated: true } : {}),
    scores,
  };
}

/** Strict decoder for a parsed report payload. Returns null on any invalid field. */
export function parseReportPayload(value: unknown): StudioReport | null {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, REPORT_KEYS)) return null;
  if (value.version !== REPORT_VERSION) return null;
  if (!isValidReportId(value.id)) return null;
  if (!isCanonicalIsoDate(value.createdAt)) return null;
  if (!isTrackId(value.trackId)) return null;
  if (!isStudioRoundChoice(value.round)) return null;
  const topRound = value.round;

  let nickname: string | undefined;
  if (value.nickname !== undefined) {
    if (
      typeof value.nickname !== "string" ||
      value.nickname.length < 1 ||
      codePointLength(value.nickname) > MAX_NICKNAME_LENGTH ||
      value.nickname.trim() !== value.nickname
    ) {
      return null;
    }
    nickname = value.nickname;
  }

  if (!Array.isArray(value.questions)) return null;
  if (value.questions.length < 1 || value.questions.length > MAX_QUESTIONS) return null;
  const questions: ReportQuestion[] = [];
  const seenIds = new Set<string>();
  for (const rawQuestion of value.questions) {
    const question = parseReportQuestion(rawQuestion, topRound);
    if (!question || seenIds.has(question.id)) return null;
    seenIds.add(question.id);
    questions.push(question);
  }

  if (!Array.isArray(value.answers) || value.answers.length !== questions.length) return null;
  const answers: ReportAnswer[] = [];
  for (let index = 0; index < questions.length; index += 1) {
    const answer = parseReportAnswer(value.answers[index], questions[index]);
    if (!answer) return null;
    answers.push(answer);
  }

  const totalMinutes = questions.reduce((sum, question) => sum + question.timeMinutes, 0);
  if (value.totalMinutes !== totalMinutes) return null;

  if (
    typeof value.durationSeconds !== "number" ||
    !Number.isInteger(value.durationSeconds) ||
    value.durationSeconds < 0 ||
    value.durationSeconds > MAX_DURATION_SECONDS
  ) {
    return null;
  }

  const answerScores = answers.map((answer, index) =>
    computeWeightedScore(questions[index].round, answer.scores),
  );
  const overall = computeOverallScore(answerScores);
  if (value.overall !== overall) return null;

  return {
    version: REPORT_VERSION,
    id: value.id,
    createdAt: value.createdAt,
    trackId: value.trackId,
    round: topRound,
    ...(nickname !== undefined ? { nickname } : {}),
    questions,
    answers,
    totalMinutes,
    durationSeconds: value.durationSeconds,
    overall,
  };
}

function validateQuestionForCreate(prompt: StudioPrompt): ReportQuestion {
  if (!prompt || typeof prompt !== "object") throw new Error("Each question must be an object.");
  if (typeof prompt.id !== "string" || !TOKEN_PATTERN.test(prompt.id) || prompt.id.length > 80) {
    throw new Error(`Invalid question id: ${String(prompt.id)}`);
  }
  if (!isStudioRound(prompt.round)) {
    throw new RangeError(`Unknown round for question ${prompt.id}.`);
  }
  if (typeof prompt.title !== "string" || prompt.title.trim().length === 0) {
    throw new Error(`Question ${prompt.id} needs a title.`);
  }
  if (typeof prompt.prompt !== "string" || prompt.prompt.trim().length === 0) {
    throw new Error(`Question ${prompt.id} needs a prompt.`);
  }
  if (
    typeof prompt.timeMinutes !== "number" ||
    !Number.isInteger(prompt.timeMinutes) ||
    prompt.timeMinutes < 1 ||
    prompt.timeMinutes > MAX_REPORT_QUESTION_TIME_MINUTES
  ) {
    throw new RangeError(`Question ${prompt.id} has an invalid time budget.`);
  }
  return {
    id: prompt.id,
    round: prompt.round,
    title: truncateUnicode(prompt.title, MAX_REPORT_TITLE_LENGTH).text,
    prompt: truncateUnicode(prompt.prompt, MAX_REPORT_PROMPT_LENGTH).text,
    timeMinutes: prompt.timeMinutes,
  };
}

/**
 * Build a validated, self-contained report from a completed session.
 * Overlong notes/reflection/nickname are truncated with a `*Truncated` flag.
 */
export function createReport(input: CreateReportInput): StudioReport {
  if (!input || typeof input !== "object") throw new Error("Report input is required.");
  if (!isValidReportId(input.id)) {
    throw new Error(`Report id must be 1–${MAX_REPORT_ID_LENGTH} URL-safe characters.`);
  }
  if (!isCanonicalIsoDate(input.createdAt)) {
    throw new Error("Report date must be a valid ISO-8601 UTC timestamp.");
  }
  if (!isTrackId(input.trackId)) {
    throw new RangeError(`Unknown interview studio track: ${String(input.trackId)}`);
  }
  if (!isStudioRoundChoice(input.round)) {
    throw new RangeError(`Unknown interview studio round: ${String(input.round)}`);
  }
  const nickname = sanitizeNickname(input.nickname);

  if (!Array.isArray(input.questions)) throw new Error("Report questions are required.");
  if (input.questions.length < 1 || input.questions.length > MAX_QUESTIONS) {
    throw new RangeError(`A report must include 1–${MAX_QUESTIONS} questions.`);
  }
  const questions: ReportQuestion[] = [];
  const seenIds = new Set<string>();
  for (const prompt of input.questions) {
    const question = validateQuestionForCreate(prompt);
    if (seenIds.has(question.id)) {
      throw new Error(`Duplicate question id: ${question.id}`);
    }
    if (input.round !== "mixed" && question.round !== input.round) {
      throw new RangeError(
        `Question ${question.id} is a ${question.round} prompt but the session round is ${input.round}.`,
      );
    }
    seenIds.add(question.id);
    questions.push(question);
  }

  if (!Array.isArray(input.answers) || input.answers.length !== questions.length) {
    throw new RangeError("Every question must have exactly one answer.");
  }
  const answerByQuestion = new Map<string, ReportAnswerInput>();
  for (const answer of input.answers) {
    if (!answer || typeof answer !== "object" || typeof answer.questionId !== "string") {
      throw new Error("Each answer needs a questionId.");
    }
    if (!seenIds.has(answer.questionId)) {
      throw new Error(`Answer references unknown question: ${answer.questionId}`);
    }
    if (answerByQuestion.has(answer.questionId)) {
      throw new Error(`Duplicate answer for question: ${answer.questionId}`);
    }
    answerByQuestion.set(answer.questionId, answer);
  }

  const answers: ReportAnswer[] = [];
  for (const question of questions) {
    const raw = answerByQuestion.get(question.id);
    if (!raw) throw new Error(`Missing answer for question: ${question.id}`);
    if (raw.notes !== undefined && typeof raw.notes !== "string") {
      throw new Error(`Notes for ${question.id} must be text.`);
    }
    const notes = truncateUnicode(raw.notes ?? "", MAX_REPORT_NOTES_LENGTH);
    if (raw.reflection !== undefined && typeof raw.reflection !== "string") {
      throw new Error(`Reflection for ${question.id} must be text.`);
    }
    const trimmedReflection = (raw.reflection ?? "").trim();
    const reflection =
      trimmedReflection.length > 0
        ? truncateUnicode(trimmedReflection, MAX_REPORT_REFLECTION_LENGTH)
        : null;
    let voice: VoiceMetrics | undefined;
    if (raw.voice !== undefined && raw.voice !== null) {
      const sanitizedVoice = sanitizeVoiceMetrics(raw.voice);
      if (!sanitizedVoice) throw new Error(`Voice metrics for ${question.id} are invalid.`);
      voice = sanitizedVoice;
    }
    if (raw.aiFeedback !== undefined && typeof raw.aiFeedback !== "string") {
      throw new Error(`AI feedback for ${question.id} must be text.`);
    }
    const trimmedFeedback = (raw.aiFeedback ?? "").trim();
    const aiFeedback =
      trimmedFeedback.length > 0
        ? truncateUnicode(trimmedFeedback, MAX_REPORT_AI_FEEDBACK_LENGTH)
        : null;
    const scores = parseScoresStrict(question.round, raw.scores);
    if (!scores) {
      throw new RangeError(
        `Scores for ${question.id} must include every ${question.round} rubric criterion with an integer from 1 to 5.`,
      );
    }
    const answer: ReportAnswer = {
      questionId: question.id,
      notes: notes.text,
      ...(notes.truncated ? { notesTruncated: true } : {}),
      ...(reflection
        ? {
            reflection: reflection.text,
            ...(reflection.truncated ? { reflectionTruncated: true } : {}),
          }
        : {}),
      ...(voice ? { voice } : {}),
      ...(aiFeedback
        ? {
            aiFeedback: aiFeedback.text,
            ...(aiFeedback.truncated ? { aiFeedbackTruncated: true } : {}),
          }
        : {}),
      scores,
    };
    answers.push(answer);
  }

  if (
    typeof input.durationSeconds !== "number" ||
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds < 0 ||
    input.durationSeconds > MAX_DURATION_SECONDS
  ) {
    throw new RangeError("Duration must be a non-negative number of seconds.");
  }
  const durationSeconds = Math.round(input.durationSeconds);
  const totalMinutes = questions.reduce((sum, question) => sum + question.timeMinutes, 0);
  const overall = computeOverallScore(
    answers.map((answer, index) => computeWeightedScore(questions[index].round, answer.scores)),
  );

  const report: StudioReport = {
    version: REPORT_VERSION,
    id: input.id,
    createdAt: input.createdAt,
    trackId: input.trackId,
    round: input.round,
    ...(nickname !== undefined ? { nickname } : {}),
    questions,
    answers,
    totalMinutes,
    durationSeconds,
    overall,
  };
  const parsed = parseReportPayload(report);
  if (!parsed) throw new Error("Failed to build a valid report.");
  return parsed;
}

function normalizeReportForEncode(
  report: StudioReport,
  notesLimit: number,
  reflectionLimit: number,
  aiFeedbackLimit: number,
): StudioReport {
  if (!isPlainRecord(report as unknown)) throw new Error("Report must be an object.");
  const input = report as unknown as Record<string, unknown>;
  if (input.version !== REPORT_VERSION) {
    throw new RangeError(`Unsupported report version: ${String(input.version)}`);
  }
  if (!isValidReportId(input.id)) throw new Error("Invalid report id.");
  if (!isCanonicalIsoDate(input.createdAt)) throw new Error("Invalid report timestamp.");
  if (!isTrackId(input.trackId)) throw new RangeError("Unknown report track.");
  if (!isStudioRoundChoice(input.round)) throw new RangeError("Unknown report round.");
  const topRound = input.round;

  let nickname: string | undefined;
  if (input.nickname !== undefined && input.nickname !== null) {
    if (typeof input.nickname !== "string") throw new Error("Nickname must be text.");
    nickname = sanitizeNickname(input.nickname);
  }

  if (!Array.isArray(input.questions)) throw new Error("Report questions are required.");
  if (input.questions.length < 1 || input.questions.length > MAX_QUESTIONS) {
    throw new RangeError(`A report must include 1–${MAX_QUESTIONS} questions.`);
  }
  const questions: ReportQuestion[] = [];
  const seenIds = new Set<string>();
  for (const rawQuestion of input.questions) {
    const question = parseReportQuestion(rawQuestion, topRound);
    if (!question) throw new Error("Report contains an invalid question.");
    if (seenIds.has(question.id)) throw new Error(`Duplicate question id: ${question.id}`);
    seenIds.add(question.id);
    questions.push(question);
  }

  if (!Array.isArray(input.answers) || input.answers.length !== questions.length) {
    throw new RangeError("Every question must have exactly one answer.");
  }
  const answers: ReportAnswer[] = [];
  for (let index = 0; index < questions.length; index += 1) {
    const question = questions[index];
    const raw = input.answers[index];
    if (!isPlainRecord(raw)) throw new Error("Report contains an invalid answer.");
    if (raw.questionId !== question.id) {
      throw new Error("Report answers must match question order.");
    }
    if (raw.notes !== undefined && typeof raw.notes !== "string") {
      throw new Error(`Notes for ${question.id} must be text.`);
    }
    const notes = truncateUnicode(typeof raw.notes === "string" ? raw.notes : "", notesLimit);
    const notesTruncated = raw.notesTruncated === true || notes.truncated;

    let reflection: string | undefined;
    let reflectionTruncated = false;
    if (raw.reflection !== undefined && raw.reflection !== null) {
      if (typeof raw.reflection !== "string") {
        throw new Error(`Reflection for ${question.id} must be text.`);
      }
      if (raw.reflection.length > 0) {
        const truncated = truncateUnicode(raw.reflection, reflectionLimit);
        reflection = truncated.text;
        reflectionTruncated = raw.reflectionTruncated === true || truncated.truncated;
      }
    }

    // Voice metrics are strictly sanitized: only known numeric fields survive,
    // so accidental transcript text or other unknown properties never leak.
    let voice: VoiceMetrics | undefined;
    if (raw.voice !== undefined && raw.voice !== null) {
      const sanitizedVoice = sanitizeVoiceMetrics(raw.voice);
      if (sanitizedVoice) voice = sanitizedVoice;
    }

    let aiFeedback: string | undefined;
    let aiFeedbackTruncated = false;
    if (raw.aiFeedback !== undefined && raw.aiFeedback !== null) {
      if (typeof raw.aiFeedback !== "string") {
        throw new Error(`AI feedback for ${question.id} must be text.`);
      }
      const trimmedFeedback = raw.aiFeedback.trim();
      if (trimmedFeedback.length > 0) {
        const truncated = truncateUnicode(trimmedFeedback, aiFeedbackLimit);
        aiFeedback = truncated.text;
        aiFeedbackTruncated = raw.aiFeedbackTruncated === true || truncated.truncated;
      }
    }

    const scores = parseScoresStrict(question.round, raw.scores);
    if (!scores) throw new Error(`Invalid scores for question ${question.id}.`);

    answers.push({
      questionId: question.id,
      notes: notes.text,
      ...(notesTruncated ? { notesTruncated: true } : {}),
      ...(reflection !== undefined
        ? {
            reflection,
            ...(reflectionTruncated ? { reflectionTruncated: true } : {}),
          }
        : {}),
      ...(voice ? { voice } : {}),
      ...(aiFeedback !== undefined
        ? {
            aiFeedback,
            ...(aiFeedbackTruncated ? { aiFeedbackTruncated: true } : {}),
          }
        : {}),
      scores,
    });
  }

  if (
    typeof input.durationSeconds !== "number" ||
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds < 0 ||
    input.durationSeconds > MAX_DURATION_SECONDS
  ) {
    throw new RangeError("Duration must be a non-negative number of seconds.");
  }

  const totalMinutes = questions.reduce((sum, question) => sum + question.timeMinutes, 0);
  const overall = computeOverallScore(
    answers.map((answer, index) => computeWeightedScore(questions[index].round, answer.scores)),
  );

  const candidate: StudioReport = {
    version: REPORT_VERSION,
    id: input.id,
    createdAt: input.createdAt,
    trackId: input.trackId,
    round: topRound,
    ...(nickname !== undefined ? { nickname } : {}),
    questions,
    answers,
    totalMinutes,
    durationSeconds: Math.round(input.durationSeconds),
    overall,
  };
  const parsed = parseReportPayload(candidate);
  if (!parsed) throw new Error("Failed to normalize report.");
  return parsed;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, Math.min(index + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function encodeReportToken(report: StudioReport): string {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(report)));
}

export function isValidShareToken(token: unknown): token is string {
  return (
    typeof token === "string" &&
    token.length > 0 &&
    token.length <= MAX_SHARED_REPORT_LENGTH &&
    TOKEN_PATTERN.test(token)
  );
}

/**
 * Encode a report into a compact base64url token for `#r=<token>`.
 * Overlong notes/reflections are truncated (with flags) until the token fits
 * within `MAX_SHARED_REPORT_LENGTH`. Unknown properties are dropped.
 */
export function encodeReport(report: StudioReport): string {
  let notesLimit = MAX_REPORT_NOTES_LENGTH;
  let reflectionLimit = MAX_REPORT_REFLECTION_LENGTH;
  let aiFeedbackLimit = MAX_REPORT_AI_FEEDBACK_LENGTH;
  for (let attempt = 0; attempt < 96; attempt += 1) {
    const canonical = normalizeReportForEncode(
      report,
      notesLimit,
      reflectionLimit,
      aiFeedbackLimit,
    );
    const token = encodeReportToken(canonical);
    if (token.length <= MAX_SHARED_REPORT_LENGTH) return token;
    if (reflectionLimit > 0) {
      reflectionLimit = Math.floor(reflectionLimit / 2);
    } else if (aiFeedbackLimit > 0) {
      aiFeedbackLimit = Math.floor(aiFeedbackLimit / 2);
    } else if (notesLimit > 0) {
      const next = Math.floor(notesLimit * 0.7);
      notesLimit = next < notesLimit ? next : notesLimit - 1;
    } else {
      break;
    }
  }
  throw new RangeError("Report is too large to encode in a shareable link.");
}

/** Strictly decode a `#r=` token. Returns null for malformed, oversized or unsupported payloads. */
export function decodeReport(token: string | null | undefined): StudioReport | null {
  if (!isValidShareToken(token)) return null;
  if (token.length % 4 === 1) return null;
  const padded =
    token.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (token.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  // Reject non-canonical base64url encodings.
  if (bytesToBase64Url(bytes) !== token) return null;
  let json: string;
  try {
    json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  return parseReportPayload(parsed);
}

/* ------------------------------- Share URLs ------------------------------- */

export function buildReportHash(token: string): string {
  if (!isValidShareToken(token)) {
    throw new RangeError("Share token is not a valid base64url report payload.");
  }
  return `#r=${token}`;
}

export function buildReportPath(token: string): string {
  return `${REPORT_ROUTE_PATH}${buildReportHash(token)}`;
}

/** Build an absolute share URL from an origin (does not read `window`; SSR-safe). */
export function buildReportShareUrl(origin: string, token: string): string {
  const hash = buildReportHash(token);
  const base = typeof origin === "string" ? origin.trim().replace(/\/+$/, "") : "";
  return base ? `${base}${REPORT_ROUTE_PATH}${hash}` : `${REPORT_ROUTE_PATH}${hash}`;
}

export function extractReportTokenFromHash(hash: string | null | undefined): string | null {
  if (typeof hash !== "string" || hash.length === 0) return null;
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw.startsWith("r=")) return null;
  const token = raw.slice(2);
  return isValidShareToken(token) ? token : null;
}

export function extractReportTokenFromSearch(search: string | null | undefined): string | null {
  if (typeof search !== "string" || search.length === 0) return null;
  try {
    const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
    const token = params.get("r");
    return isValidShareToken(token) ? token : null;
  } catch {
    return null;
  }
}

/** Prefer the URL hash (`#r=...`) and fall back to `?r=` for resilience. */
export function extractReportToken(
  hash: string | null | undefined,
  search?: string | null,
): string | null {
  return extractReportTokenFromHash(hash) ?? extractReportTokenFromSearch(search);
}

export function parseSharedReport(
  hash: string | null | undefined,
  search?: string | null,
): StudioReport | null {
  const token = extractReportToken(hash, search);
  return token ? decodeReport(token) : null;
}

/* ------------------------------- Summary ---------------------------------- */

export interface ReportRoundSummary {
  round: StudioRound;
  label: string;
  score: number;
  count: number;
}

export interface ReportCriterionSummary {
  criterionId: string;
  round: StudioRound;
  roundLabel: string;
  label: string;
  /** Average raw 1–5 score, rounded to one decimal. */
  averageScore: number;
  /** Average mapped to 0–100. */
  percent: number;
  count: number;
}

export interface ReportQuestionSummary {
  questionId: string;
  round: StudioRound;
  title: string;
  score: number;
  criteria: CriterionScoreRow[];
}

export interface ReportSummary {
  overall: number;
  rounds: ReportRoundSummary[];
  criteria: ReportCriterionSummary[];
  strengths: ReportCriterionSummary[];
  growthAreas: ReportCriterionSummary[];
  questions: ReportQuestionSummary[];
}

interface CriterionAccumulator {
  criterionId: string;
  round: StudioRound;
  label: string;
  rawSum: number;
  count: number;
  order: number;
}

export function summarizeReport(report: StudioReport): ReportSummary {
  const questions: ReportQuestionSummary[] = [];
  const answerScores: number[] = [];
  const roundTotals = new Map<StudioRound, { sum: number; count: number }>();
  const criterionMap = new Map<string, CriterionAccumulator>();
  let order = 0;

  for (let index = 0; index < report.questions.length; index += 1) {
    const question = report.questions[index];
    const answer = report.answers[index];
    if (!answer) continue;
    const breakdown = scoreAnswer(question.round, answer.scores);
    answerScores.push(breakdown.score);
    questions.push({
      questionId: question.id,
      round: question.round,
      title: question.title,
      score: breakdown.score,
      criteria: breakdown.criteria,
    });

    const roundTotal = roundTotals.get(question.round) ?? { sum: 0, count: 0 };
    roundTotal.sum += breakdown.score;
    roundTotal.count += 1;
    roundTotals.set(question.round, roundTotal);

    for (const row of breakdown.criteria) {
      const key = `${question.round}:${row.criterionId}`;
      const existing = criterionMap.get(key);
      if (existing) {
        existing.rawSum += row.score;
        existing.count += 1;
      } else {
        criterionMap.set(key, {
          criterionId: row.criterionId,
          round: question.round,
          label: row.label,
          rawSum: row.score,
          count: 1,
          order,
        });
        order += 1;
      }
    }
  }

  const rounds: ReportRoundSummary[] = [];
  for (const round of STUDIO_ROUNDS) {
    const total = roundTotals.get(round);
    if (!total || total.count === 0) continue;
    rounds.push({
      round,
      label: STUDIO_ROUND_LABELS[round],
      // Round scores average per-answer weighted scores, matching overall scoring.
      score: computeRoundScore(
        questions.filter((item) => item.round === round).map((item) => item.score),
      ),
      count: total.count,
    });
  }

  const aggregated = [...criterionMap.values()]
    .sort((a, b) => a.order - b.order)
    .map((entry) => {
      const rawAverage = entry.rawSum / entry.count;
      return {
        rawAverage,
        order: entry.order,
        summary: {
          criterionId: entry.criterionId,
          round: entry.round,
          roundLabel: STUDIO_ROUND_LABELS[entry.round],
          label: entry.label,
          averageScore: Math.round(rawAverage * 10) / 10,
          percent: scoreToPercent(rawAverage),
          count: entry.count,
        } satisfies ReportCriterionSummary,
      };
    });

  const strengthEntries = [...aggregated]
    .sort((a, b) => b.rawAverage - a.rawAverage || a.order - b.order)
    .slice(0, 2);
  const strengthKeys = new Set(
    strengthEntries.map((entry) => `${entry.summary.round}:${entry.summary.criterionId}`),
  );
  const remainingEntries = aggregated.filter(
    (entry) => !strengthKeys.has(`${entry.summary.round}:${entry.summary.criterionId}`),
  );
  // Growth areas never repeat a strength; when scores tie, they come from the
  // next highest-priority criteria rather than duplicating the top two.
  const growthEntries = [...(remainingEntries.length > 0 ? remainingEntries : aggregated)]
    .sort((a, b) => a.rawAverage - b.rawAverage || a.order - b.order)
    .slice(0, 2);

  return {
    overall: computeOverallScore(answerScores),
    rounds,
    criteria: aggregated.map((entry) => entry.summary),
    strengths: strengthEntries.map((entry) => entry.summary),
    growthAreas: growthEntries.map((entry) => entry.summary),
    questions,
  };
}

/* ------------------------------- Markdown --------------------------------- */

export function reportToMarkdown(report: StudioReport): string {
  const summary = summarizeReport(report);
  const track = getTrack(report.trackId);
  const lines: string[] = [];
  lines.push(`# Mock Interview Report — ${track.name}`);
  lines.push("");
  lines.push(`- **Track:** ${track.name} (${track.style})`);
  lines.push(`- **Round:** ${STUDIO_ROUND_LABELS[report.round]}`);
  lines.push(`- **Date:** ${report.createdAt}`);
  if (report.nickname) lines.push(`- **Prepared for:** ${report.nickname}`);
  lines.push(`- **Overall self-assessed score:** ${summary.overall}/100`);
  lines.push(
    `- **Questions:** ${report.questions.length} · planned ${formatDuration(report.totalMinutes * 60)} · time spent ${formatDuration(report.durationSeconds)}`,
  );
  lines.push("");
  lines.push(
    "> Self-assessed practice report generated locally with CSCosmos Mock Interview Studio. Scores are your own ratings, not a hiring prediction.",
  );
  lines.push("");
  lines.push("## Round scores");
  for (const round of summary.rounds) {
    lines.push(
      `- ${round.label}: **${round.score}/100** (${round.count} ${round.count === 1 ? "question" : "questions"})`,
    );
  }
  lines.push("");
  lines.push("## Criterion breakdown");
  for (const criterion of summary.criteria) {
    lines.push(
      `- ${criterion.roundLabel} · ${criterion.label}: ${criterion.averageScore}/5 (${criterion.percent}%)`,
    );
  }
  lines.push("");
  lines.push("## Strengths");
  for (const strength of summary.strengths) {
    lines.push(`- **${strength.label}** (${strength.roundLabel}) — ${strength.averageScore}/5`);
  }
  lines.push("");
  lines.push("## Growth areas");
  for (const growth of summary.growthAreas) {
    lines.push(`- **${growth.label}** (${growth.roundLabel}) — ${growth.averageScore}/5`);
  }
  lines.push("");
  lines.push("## Questions");
  for (let index = 0; index < report.questions.length; index += 1) {
    const question = report.questions[index];
    const answer = report.answers[index];
    const questionSummary = summary.questions[index];
    if (!answer) continue;
    lines.push("");
    lines.push(`### ${index + 1}. ${question.title}`);
    lines.push("");
    lines.push(
      `*${STUDIO_ROUND_LABELS[question.round]} · ${question.timeMinutes} min budget · Score: **${questionSummary?.score ?? 0}/100***`,
    );
    lines.push("");
    lines.push(`> ${question.prompt}`);
    lines.push("");
    lines.push("**Your notes**");
    lines.push("");
    lines.push(answer.notes.trim() ? answer.notes : "_No notes recorded._");
    if (answer.notesTruncated) {
      lines.push("");
      lines.push("_Notes were shortened to fit the shared report._");
    }
    if (answer.reflection) {
      lines.push("");
      lines.push("**Self-assessment reflection**");
      lines.push("");
      lines.push(answer.reflection);
      if (answer.reflectionTruncated) {
        lines.push("");
        lines.push("_Reflection was shortened to fit the shared report._");
      }
    }
    if (answer.voice) {
      const pacing = getPacingFeedback(answer.voice.wordsPerMinute);
      const topFillers = getTopFillers(answer.voice.fillerCounts, 5);
      lines.push("");
      lines.push("**Voice delivery**");
      lines.push("");
      lines.push(
        `- Words: ${answer.voice.wordCount} · Pace: ${answer.voice.wordsPerMinute > 0 ? `${answer.voice.wordsPerMinute} wpm` : "n/a"} (${pacing.label}) · Speaking time: ${formatDuration(answer.voice.speakingSeconds)}`,
      );
      lines.push(
        `- Fillers: ${answer.voice.fillerTotal}${topFillers.length > 0 ? ` (${topFillers.map((filler) => `${filler.label} ×${filler.count}`).join(", ")})` : ""}`,
      );
      if (answer.voice.pauseCount !== undefined) {
        lines.push(`- Pauses between recorded segments: ${answer.voice.pauseCount}`);
      }
    }
    if (answer.aiFeedback) {
      lines.push("");
      lines.push("**AI feedback (BYO key)**");
      lines.push("");
      lines.push(answer.aiFeedback);
      if (answer.aiFeedbackTruncated) {
        lines.push("");
        lines.push("_AI feedback was shortened to fit the shared report._");
      }
      lines.push("");
      lines.push("_AI-generated feedback can be inaccurate; use your own judgment._");
    }
    lines.push("");
    lines.push("**Rubric**");
    lines.push("");
    lines.push("| Criterion | Weight | Score | Anchor |");
    lines.push("| --- | --- | --- | --- |");
    for (const row of questionSummary?.criteria ?? []) {
      lines.push(
        `| ${row.label} | ${Math.round(row.weight * 100)}% | ${row.score}/5 — ${row.anchorLabel} | ${row.anchorDescription.replace(/\|/g, "\\|")} |`,
      );
    }
  }
  lines.push("");
  lines.push("---");
  lines.push("Generated with CSCosmos Mock Interview Studio — free, local-first interview practice.");
  lines.push("");
  return lines.join("\n");
}

/* ------------------------------ Local history ----------------------------- */

function compareReportsNewestFirst(a: StudioReport, b: StudioReport): number {
  const timeA = Date.parse(a.createdAt);
  const timeB = Date.parse(b.createdAt);
  if (timeA !== timeB) return timeB - timeA;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function addHistoryReport(
  reports: readonly StudioReport[],
  report: StudioReport,
): StudioReport[] {
  const parsed = parseReportPayload(report);
  if (!parsed) throw new Error("Cannot save an invalid report to history.");
  const byId = new Map<string, StudioReport>();
  for (const item of reports) byId.set(item.id, item);
  byId.set(parsed.id, parsed);
  return [...byId.values()].sort(compareReportsNewestFirst).slice(0, MAX_HISTORY_REPORTS);
}

export function removeHistoryReport(
  reports: readonly StudioReport[],
  reportId: string,
): StudioReport[] {
  return reports.filter((report) => report.id !== reportId);
}

/** Safely parse the localStorage history payload; drops invalid entries, dedupes, caps at 10. */
export function parseHistory(raw: string | null | undefined): StudioReport[] {
  if (typeof raw !== "string" || raw.trim().length === 0) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const byId = new Map<string, StudioReport>();
  for (const item of parsed) {
    const report = parseReportPayload(item);
    if (!report) continue;
    if (!byId.has(report.id)) byId.set(report.id, report);
  }
  return [...byId.values()].sort(compareReportsNewestFirst).slice(0, MAX_HISTORY_REPORTS);
}

/** Serialize up to 10 valid reports, newest first, dropping invalid entries. */
export function serializeHistory(reports: readonly StudioReport[]): string {
  const byId = new Map<string, StudioReport>();
  for (const item of reports) {
    const parsed = parseReportPayload(item);
    if (parsed) byId.set(parsed.id, parsed);
  }
  const list = [...byId.values()].sort(compareReportsNewestFirst).slice(0, MAX_HISTORY_REPORTS);
  return JSON.stringify(list);
}

/** Read saved reports from localStorage. SSR-safe: returns [] when `window` is absent. */
export function loadHistory(): StudioReport[] {
  if (typeof window === "undefined") return [];
  try {
    return parseHistory(window.localStorage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Persist reports to localStorage. SSR-safe: returns false when `window` is absent or storage fails. */
export function saveHistory(reports: readonly StudioReport[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, serializeHistory(reports));
    return true;
  } catch {
    return false;
  }
}


