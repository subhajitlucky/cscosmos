import type { RedisTopic } from './types';

// Topics 11–15: eviction, cache patterns, rate limiting & sessions, clustering, limits.
export const PART3_TOPICS: RedisTopic[] = [
  {
    id: 'eviction',
    topicNumber: 11,
    title: 'Eviction: maxmemory & Approximate LRU/LFU',
    category: 'caching',
    difficulty: 'Advanced',
    summary:
      'When memory hits maxmemory, Redis must free space synchronously: it samples a handful of keys, picks a victim by policy (LRU/LFU/TTL/random over allkeys or volatile subsets), and evicts — approximately, cheaply, and on the single thread. Policies are a workload decision, not a default to inherit.',
    definition:
      'maxmemory caps dataset memory; when exceeded, writes trigger eviction before executing. Eight policies: noeviction (error), allkeys-lru/lfu/random, volatile-lru/lfu/random/ttl (only keys with TTLs are candidates). LRU/LFU are approximations: each key carries a 24-bit access clock (LRU) or access counter with aging (LFU); eviction samples maxmemory-samples keys (default 5) and evicts the best victim found, looping until under the limit.',
    eli5: 'The fridge is full and a new item must go in. Redis glances at a few random items, checks which was touched least recently (or used least often), and throws that one out to make room — it never reads every label in the fridge.',
    realWorldExample: {
      description:
        'A product cache caps at 500 MB with volatile-lru: only TTL-bearing cache entries are evictable, so permanent reference data (volatile-exempt persistent keys) survives while hot catalog entries cycle. When the cap hits mid-traffic, eviction samples a few keys per write and drops the coldest.',
      setupCommands: ['SET product:1 {...} EX 3600', 'SET config:region ap-south', 'GET product:1'],
      explanation:
        'product:1 is a volatile candidate (has TTL); config:region is not. Under memory pressure the sampler only considers keys with expiry under volatile-* policies.',
    },
    syntaxSteps: [
      { step: 'Cache an entry with TTL (evictable under volatile-*)', code: 'SET product:1 {cached-json} EX 3600', note: 'TTL presence is what makes a key a volatile candidate.' },
      { step: 'Store a permanent key (never evicted by volatile-*)', code: 'SET config:region ap-south', note: 'No TTL → invisible to volatile policies; still counted by allkeys-*.' },
      { step: 'Touch a key to refresh its LRU clock', code: 'GET product:1', note: 'Reads update the 24-bit LRU clock sampled during eviction.' },
    ],
    rulesTable: [
      { rule: 'Eviction happens on the write path', explanation: 'When over maxmemory, the server evicts BEFORE executing your write — eviction cost is paid by producers, in the loop.' },
      { rule: 'Approximate by design', explanation: 'Sampling 5 keys per round trades exactness for bounded CPU. maxmemory-samples 10 tightens the approximation at higher eviction cost.' },
      { rule: 'Volatile policies protect persistent keys', explanation: 'volatile-lru/lfu/random/ttl only ever evict keys with TTLs. If no volatile keys exist, writes error (unless noeviction semantics kick in per policy).' },
      { rule: 'LFU needs warm-up', explanation: 'LFU counters start at 5 and saturate logarithmic counting; cold keys can look artificially attractive — lfu-log-factor/lfu-decay-time tune this.' },
    ],
    deepDive: {
      title: 'The sampling loop, concretely',
      description:
        'On each write while over maxmemory: pick the eviction pool (all keys or TTL keys), sample N keys (maxmemory-samples, default 5) — for LRU, compare their 24-bit LRU clocks (server seconds mod 2^24, refreshed on access); for LFU compare decayed counters; for volatile-ttl pick the sampled key expiring soonest; for random, first sample wins. Evict the victim, repeat until usage ≤ limit or pools exhausted. ZADD/SET-heavy bursts can therefore spend real CPU evicting — eviction storms are a throughput cliff to monitor (evicted_keys in INFO stats), not a background detail.',
      codeSnippet: `# redis.conf shape of the decision
maxmemory 500mb
maxmemory-policy volatile-lru
maxmemory-samples 5`,
      warning: 'allkeys-* on a mixed dataset evicts sessions and queues alongside cache entries — if you ever store non-rebuildable data in the same instance as cache, volatile-* (or a separate instance) is not optional.',
    },
    advantages: [
      'Hard memory bound with bounded CPU: sampling keeps eviction O(samples), never O(keyspace)',
      'Policy menu matches workloads: LRU for recency, LFU for frequency, TTL-first for expirable caches',
      'Volatile scoping protects permanent data inside a shared instance'
    ],
    disadvantages: [
      'Approximation means hot keys can be evicted (sampling misses them) and cold keys survive rounds',
      'Eviction runs synchronously on writes — memory pressure becomes write latency',
      'LFU/LRU metadata is per-key overhead and resets on restart (approximations re-warm)'
    ],
    interviewQuestions: [
      {
        question: 'How does Redis implement LRU if it\u2019s only approximate?',
        answer:
          'Each key\u2019s object header carries a 24-bit LRU clock (server time in seconds, truncated) updated on access. Eviction samples maxmemory-samples keys (default 5 random keys from the pool), compares clocks, evicts the oldest, and repeats until under maxmemory. Sampling bounds CPU per eviction round; raising samples tightens the approximation at higher cost.',
      },
      {
        question: 'allkeys-lru vs volatile-lru — when does it matter?',
        answer:
          'Volatile policies only consider keys with TTLs as victims; persistent keys are untouchable. Use volatile-* when the instance mixes permanent data (config, queues, counters-that-matter) with cache entries. If everything has TTLs (pure cache), allkeys-* gives the sampler the whole keyspace to work with.',
      },
    ],
    interviewReadyAnswer:
      'Eviction is synchronous, sampled, and policy-driven: over maxmemory, writes evict victims chosen from a 5-key random sample by LRU clock (24-bit), LFU counter (log-counted with decay), TTL proximity, or chance — scoped to all keys or only TTL-bearing keys. The approximation is the point: exact LRU would require touching every key. Operationally you pick allkeys vs volatile by what must never be evicted, LRU vs LFU by recency-vs-frequency skew, and you watch evicted_keys as a first-class metric.',
    quickTest: {
      question: 'maxmemory-policy is volatile-lru and every key in the instance is persistent (no TTLs). The instance hits maxmemory and a SET arrives. What happens?',
      options: [
        { key: 'A', text: 'Redis evicts the least-recently-used persistent key anyway' },
        { key: 'B', text: 'The write fails with OOM — there are no volatile candidates to evict' },
        { key: 'C', text: 'Redis raises maxmemory automatically' },
        { key: 'D', text: 'The oldest key expires immediately regardless of TTL' },
      ],
      correctAnswer: 'B',
      explanation:
        'Volatile policies only evict keys with TTLs. With zero volatile keys the pool is empty and writes are rejected with an OOM error until space frees.',
    },
    mentalModel: 'Full fridge, new item incoming: glance at a few labels, toss the stalest sampled one, move on.',
    codeSnippet: `maxmemory 500mb
maxmemory-policy volatile-lru
maxmemory-samples 5`,
    takeaways: [
      'Eviction is sampled approximation on the write path — bounded CPU, imperfect choices',
      'volatile-* protects persistent keys; allkeys-* treats everything as cache',
      'Monitor evicted_keys; treat eviction storms as write-latency incidents',
    ],
    commonPitfall: {
      mistake: 'allkeys-lru on an instance that also holds sessions/queues — cache churn evicts production state.',
      fix: 'Separate instances per data class, or volatile-* with TTL discipline on everything cache-shaped.',
    },
  },
  {
    id: 'cache-patterns',
    topicNumber: 12,
    title: 'Cache Patterns: Aside, Breakdown, Avalanche, Penetration',
    category: 'caching',
    difficulty: 'Advanced',
    summary:
      'The three classic cache failure modes — penetration (missing keys hammer the DB), breakdown (one hot key expires and stampedes), avalanche (mass simultaneous expiry) — plus the mitigations: null caching, jittered TTLs, locks/single-flight, and stale-while-revalidate.',
    definition:
      'Cache-aside: read cache first; on miss, load from DB, SET with TTL, return. Its failure modes are systematic: penetration (attackers/typos query nonexistent keys → every request hits DB), breakdown (a hot key expires under load → N concurrent misses stampede the DB for the same key), avalanche (many keys share a TTL → synchronized expiry wall + DB thundering herd). Mitigations map one-to-one: cache nulls/negative entries (penetration short TTL), mutex/single-flight rebuild (breakdown), TTL jitter + staggered expiries (avalanche), Bloom filters (penetration at scale), stale-while-revalidate (serve stale during rebuild).',
    eli5: 'Cache-aside is checking the pantry before shopping. Penetration is asking for unicorns that don\u2019t exist. Breakdown is everyone rushing the store when the one popular snack runs out. Avalanche is every snack expiring at midnight at once.',
    realWorldExample: {
      description:
        'A product page caches under product:{id} with 1h TTL. A celebrity shares the link: the hot product expires mid-spike and 2,000 requests miss simultaneously, each querying the DB (breakdown). Fix in layers: jittered TTLs (avalanche), a rebuild lock so one request reloads while others serve stale (breakdown), and null-caching for deleted ids (penetration).',
      setupCommands: ['SET product:42 {json} EX 3600', 'GET product:42', 'SET product:404 __NULL__ EX 60'],
      explanation:
        'The __NULL__ sentinel is negative caching: nonexistent ids answer from Redis for 60s instead of hitting the DB per request. Jitter (EX 3600 ± random 300) desynchronizes mass expiry.',
    },
    syntaxSteps: [
      { step: 'Cache-aside fill with TTL', code: 'SET product:42 {json} EX 3600', note: 'Jitter in practice: EX 3600 + random(0..300) per key — never a shared round TTL.' },
      { step: 'Negative-cache a missing id', code: 'SET product:404 __NULL__ EX 60', note: 'Short TTL, distinct sentinel: penetration attempts now cost one Redis GET.' },
      { step: 'Single-flight rebuild lock (SET NX)', code: 'SET lock:product:42 1 NX EX 10', note: 'Winner rebuilds; losers serve stale or wait briefly (see deep dive).' },
    ],
    rulesTable: [
      { rule: 'Penetration → cache the negative', explanation: 'Missing keys need short-TTL null entries (or a Bloom filter fronting the cache) — otherwise every miss is a DB query.' },
      { rule: 'Breakdown → one rebuilder', explanation: 'Hot-key expiry needs single-flight: lock the rebuild (SET NX with short EX), others serve stale or spin briefly, then read cache.' },
      { rule: 'Avalanche → jitter everything', explanation: 'Per-key TTL = base ± random(10–20%). Uniform TTLs are a scheduled outage.' },
      { rule: 'Stale is a policy, not an accident', explanation: 'Stale-while-revalidate (serve old value, refresh async) trades freshness for availability — choose explicitly per key class.' },
    ],
    deepDive: {
      title: 'The rebuild window, honestly',
      description:
        'The dangerous instant in cache-aside is a popular key\u2019s expiry: arrival rate λ misses/sec each trigger a DB load (cost ~10–100ms serialized per key), so DB load spikes by λ×rebuild-cost while the first request rebuilds. Three mitigations compose: (1) probabilistic early refresh — refresh ahead of expiry with probability proportional to time-since-last-refresh (the PER algorithm), so rebuilds happen under low load; (2) mutex rebuild — SET lock NX EX 10; non-winners return stale value if present (kept past TTL in a shadow key or served from a second stale slot) or poll for ~50ms; (3) jittered TTLs shrink the correlated-expiry blast radius. None is free: early refresh costs extra DB reads in peacetime; mutexes add a failure mode (lock holder dies → waiters wait out the short EX).',
      codeSnippet: `# cache-aside with stampede protection
v = GET product:42
if v: return v
if SET lock:product:42 1 NX EX 10:
    v = DB.load(42); SET product:42 v EX 3600+jitter; DEL lock:product:42; return v
else:
    return STALE or sleep 50ms and retry GET`,
      warning: 'Negative caching without a short TTL turns "product created later" into 404s for minutes — penetration protection must expire fast and be invalidated on writes of that id.',
    },
    advantages: [
      'Cache-aside is simple and demand-driven: only hot data occupies memory',
      'Mitigations compose: nulls + jitter + lock cover all three failure modes',
      'Stale-while-revalidate keeps latency flat through rebuilds'
    ],
    disadvantages: [
      'Every mitigation adds a failure mode (stale locks, poisoned nulls, jitter mis-tuning)',
      'Consistency is eventual on writes unless you add write-through/invalidation discipline',
      'Hot-key breakdown under extreme λ may need request coalescing at the app tier too'
    ],
    interviewQuestions: [
      {
        question: 'What\u2019s the difference between cache breakdown, penetration, and avalanche?',
        answer:
          'Penetration: queries for keys that don\u2019t exist — every one reaches the DB (fix: null caching/Bloom filter). Breakdown: ONE hot key expires under load — concurrent misses stampede the DB for that key (fix: rebuild lock/single-flight, stale serving). Avalanche: MANY keys expire together (uniform TTLs) — mass miss wall (fix: TTL jitter/staggering).',
      },
      {
        question: 'How do you prevent a cache stampede on a hot key\u2019s expiry?',
        answer:
          'Layered: probabilistic early refresh before expiry, or a SET NX rebuild lock where losers serve stale/brief-wait, plus jittered TTLs so expiries decorrelate. The lock alone suffices for most systems if stale serving is acceptable during the ~100ms rebuild.',
      },
    ],
    interviewReadyAnswer:
      'Cache-aside fails in three named ways: penetration (nonexistent keys → DB every time; fix with short-TTL negative caching or a Bloom filter), breakdown (one hot key expires → miss stampede; fix with single-flight rebuild locks and stale serving), and avalanche (correlated mass expiry; fix with per-key TTL jitter). Production caching is mostly the discipline of applying those three mitigations deliberately per key class, and accepting explicit staleness where availability matters more than freshness.',
    quickTest: {
      question: 'Every product is cached with EX 3600 exactly. At the top of the hour the DB falls over under load. Which failure mode is this?',
      options: [
        { key: 'A', text: 'Penetration' },
        { key: 'B', text: 'Breakdown' },
        { key: 'C', text: 'Avalanche' },
        { key: 'D', text: 'Eviction' },
      ],
      correctAnswer: 'C',
      explanation:
        'Uniform TTLs synchronize expiry: everything cached at :00 dies at :00 next hour — an avalanche. Fix: jitter TTLs per key (e.g. 3600 + rand(0..600)).',
    },
    mentalModel: 'Penetration = asking for unicorns. Breakdown = one snack runs out mid-rush. Avalanche = every snack expires at midnight.',
    codeSnippet: `# jittered TTL + negative caching
SET product:42 {json} EX 3877      # 3600 + random jitter
SET product:404 __NULL__ EX 60     # negative entry, short TTL`,
    takeaways: [
      'Penetration→null cache/Bloom; Breakdown→single-flight lock; Avalanche→TTL jitter',
      'Uniform TTLs are a scheduled outage; always jitter',
      'Stale serving during rebuild is an explicit availability policy',
    ],
    commonPitfall: {
      mistake: 'Caching with a single shared TTL (EX 3600 everywhere) and no null entries — the system self-DDoSes hourly and on every bad id.',
      fix: 'TTL = base ± 10–20% jitter per key; negative-cache misses for ~60s; lock hot rebuilds.',
    },
  },
  {
    id: 'rate-limiting-sessions',
    topicNumber: 13,
    title: 'Rate Limiting & Sessions on Redis Primitives',
    category: 'caching',
    difficulty: 'Intermediate',
    summary:
      'INCR+EXPIRE fixed windows, sorted-set sliding logs, and hash+TTL session records: the three primitives behind most production rate limiters and session stores — each with a different precision/memory/accuracy trade-off worth choosing deliberately.',
    definition:
      'Fixed-window limiter: INCR a counter key, set EXPIRE on first hit; reject when count exceeds the limit — O(1) memory, approximate at window boundaries. Sliding-window log: ZADD each request with score=timestamp, ZREMRANGEBYSCORE old entries, ZCARD counts the window — exact, O(requests) memory. Sliding-window counter: interpolate between current/previous fixed windows — smooth approximation, O(1) memory. Sessions: HSET the session hash (user, ua, ip, csrf…) + EXPIRE refreshed on activity.',
    eli5: 'Fixed window is counting door stamps per hour — except at 11:59→12:00 you get a fresh quota twice in a minute. Sliding log writes down every visit time and counts the last hour exactly. Sessions are a wallet card that stops working if you don\u2019t use it for a while.',
    realWorldExample: {
      description:
        'An API allows 100 requests/minute per user. The limiter does INCR rl:user:42 (creating the minute bucket), EXPIRE 60 on the first hit only, and rejects above 100. Session keys sess:{id} are hashes refreshed with EXPIRE on each authenticated request (sliding expiry).',
      setupCommands: ['INCR rl:user:42', 'EXPIRE rl:user:42 60', 'INCR rl:user:42', 'TTL rl:user:42'],
      explanation:
        'First INCR creates the key (value 1, no TTL yet) — the EXPIRE must be issued exactly then (or use SET NX EX pattern / Lua) or the window never closes. That race is the classic fixed-window bug; the TTL Lab and Problems drill it.',
    },
    syntaxSteps: [
      { step: 'Open the window (first request)', code: 'INCR rl:user:42', note: 'Returns 1 on a fresh key. Setting EXPIRE only when the returned value is 1 closes the race.' },
      { step: 'Anchor the window', code: 'EXPIRE rl:user:42 60', note: 'Only on creation — re-expiring every hit creates a sliding (never-closing) window by accident.' },
      { step: 'Sliding log alternative: record the request', code: 'ZADD rl:log:user:42 1718000000 req-uuid-1', note: 'Score = timestamp (ms). Then ZREMRANGEBYSCORE −inf (now−60000), ZCARD = count.' },
      { step: 'Session hash with sliding refresh', code: 'HSET sess:abc user 42 role admin', note: 'EXPIRE sess:abc 1800 on login; refresh the same EXPIRE on activity (touch).' },
    ],
    rulesTable: [
      { rule: 'Set expiry exactly once — at creation', explanation: 'INCR returns 1 only on creation: pair EXPIRE with that check (or a Lua script) or windows leak/perpetuate.' },
      { rule: 'Fixed window has a 2× boundary burst', explanation: '99 hits at 11:59 + 99 at 12:00 = 198 in 2 minutes against a "100/min" rule. Sliding algorithms exist to close this.' },
      { rule: 'Sliding log is exact but O(requests) memory', explanation: 'Every request is a zset member until pruned — precision costs RAM and write rate.' },
      { rule: 'Sessions slide, tokens don\u2019t', explanation: 'Refresh session TTL on activity (touch), but absolute caps (max lifetime) need a separate created-at field — sliding alone allows immortal sessions.' },
    ],
    deepDive: {
      title: 'Picking the limiter algorithm',
      description:
        'Fixed window (INCR+EXPIRE): simplest, O(1) memory, boundary burst up to 2× limit. Sliding window log (zset per user): exact, but memory and write cost scale with request rate and pruning must run per check (ZREMRANGEBYSCORE is O(log N + removed)). Sliding window counter: keep current+previous fixed buckets; estimate = prev_count × (1 − overlap_fraction) + curr_count — O(1) memory, smooth, small approximation error. Token bucket (hash with tokens + last_refill, refilled lazily on read) allows controlled bursts. In atomicity terms: each algorithm\u2019s check-and-update must be a single Lua script or MULTI/EXEC transaction, or concurrent nodes race the counter.',
      codeSnippet: `# fixed window, race-safe via Lua (check+incr+expire atomically)
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
return n`,
      warning: 'A limiter whose check and increment are two round trips has a race window exactly at the limit — under burst load it admits more than the limit. Atomic scripts are the fix, not retries.',
    },
    advantages: [
      'Fixed window: O(1) memory, one INCR — cheapest viable limiter',
      'Sliding log/counter: closes the boundary-burst loophole at chosen cost',
      'Sessions as hash+TTL: sliding expiry and per-field updates in one key'
    ],
    disadvantages: [
      'Every algorithm choice trades accuracy for memory or burst tolerance explicitly',
      'Distributed limiters converge on the Redis instance\u2019s availability — fail-open vs fail-closed is a policy decision',
      'Clock skew across app nodes distorts sliding logs (use Redis TIME or server timestamps)'
    ],
    interviewQuestions: [
      {
        question: 'INCR + EXPIRE fixed-window limiter — what\u2019s the race and the boundary flaw?',
        answer:
          'Race: if EXPIRE is set unconditionally on every hit, the window slides forever and never resets; if set only on creation via returned-value==1, two concurrent first-hits can both see creation-ish states across separate connections without a script — hence Lua. Boundary flaw: up to 2× limit in the seconds spanning a window edge (99 at :59 + 99 at :00 vs limit 100). Sliding log/counter algorithms close the second hole.',
      },
      {
        question: 'Sliding window log vs counter — pick?',
        answer:
          'Log (zset of timestamps): exact, memory O(requests in window) — right for low-rate strict limits (login attempts). Counter (weighted previous bucket): O(1) memory, smooth approximation — right for high-rate API limits. Token bucket when controlled bursts are a feature.',
      },
    ],
    interviewReadyAnswer:
      'Rate limiting on Redis is three algorithms trading precision for cost: fixed-window INCR+EXPIRE (O(1), 2× boundary burst, creation-time EXPIRE race solved with Lua), sliding-window log in a zset scored by timestamp (exact, O(requests) memory, pruned per check), and sliding-window counter (weighted buckets, O(1) smooth approximation). Sessions follow the same primitives: a hash with EXPIRE refreshed on touch, plus an absolute-lifetime field if immortal sessions are unacceptable. The atomicity requirement — check-and-increment in one script — matters more than the algorithm choice.',
    quickTest: {
      question: 'Fixed-window limiter, limit 100/min. A client sends 100 requests at 11:59:59 and 100 more at 12:00:00. How many does it get admitted?',
      options: [
        { key: 'A', text: '100 total — the limit is exact' },
        { key: 'B', text: '200 — each window grants a fresh 100 (boundary burst)' },
        { key: 'C', text: '101 — one over due to races' },
        { key: 'D', text: '0 — the key expired mid-flight' },
      ],
      correctAnswer: 'B',
      explanation:
        'Fixed windows reset discretely: the last second of window 1 and first second of window 2 each grant a full quota — up to 2× the limit across the boundary. Sliding algorithms close this.',
    },
    mentalModel: 'Fixed window counts stamps per hour-sheet; sliding log keeps every visit\u2019s timestamp and counts the trailing hour exactly.',
    codeSnippet: `> INCR rl:user:42
(integer) 1
> EXPIRE rl:user:42 60
(integer) 1
> INCR rl:user:42
(integer) 2`,
    takeaways: [
      'Set the window expiry exactly once (creation) — atomically via Lua',
      'Fixed=cheap+bursty · Sliding log=exact+memory · Sliding counter=smooth+O(1)',
      'Sessions: hash + sliding EXPIRE touch + absolute-lifetime guard field',
    ],
    commonPitfall: {
      mistake: 'Calling EXPIRE on every request (window never closes — limiter silently becomes a lifetime cap) or never (counter grows forever).',
      fix: 'Expire only when INCR returns 1 (or inside the Lua script), and always pair limiters with the atomic check.',
    },
  },
  {
    id: 'clustering',
    topicNumber: 14,
    title: 'Cluster: 16,384 Slots & Hash Tags',
    category: 'architecture',
    difficulty: 'Expert',
    summary:
      'Redis Cluster shards the keyspace into 16,384 hash slots (CRC16(key) mod 16384). Multi-key operations only work inside one slot — hence hash tags {…} to co-locate related keys. Gossip, MOVED/ASK redirects, and resharding make the cluster operable; client-side slot routing is mandatory.',
    definition:
      'In cluster mode every key maps to slot = CRC16(key) mod 16384; slots are assigned to primary nodes (≥3 recommended for quorum). Clients cache the slot→node map from CLUSTER SLOTS/gossip and route directly; wrong-slot replies (MOVED permanently, ASK temporarily during resharding) redirect them. Multi-key commands and transactions require all keys in one slot — hash tags {curly braces} force co-location by hashing only the tagged substring.',
    eli5: 'The keyspace is a huge bookshelf divided into 16,384 numbered sections. Each key belongs to exactly one section by a hash of its name. Related books that must sit together get the same shelf label in curly braces — {user:42}:profile and {user:42}:cart live side by side.',
    realWorldExample: {
      description:
        'A per-user feature store needs atomic multi-key ops per user: keys are named {user:42}:profile, {user:42}:settings, {user:42}:cart — all hash to one slot (only "user:42" inside braces is hashed), so MULTI and Lua work across them while the keyspace still shards over the cluster.',
      setupCommands: ['HSET {user:42}:profile name Ada', 'HSET {user:42}:settings theme dark', 'CLUSTER KEYSLOT {user:42}:profile'],
      explanation:
        'Without tags, profile/settings/cart land on random nodes and a cross-key Lua script dies with CROSSSLOT. The tag is the contract: anything in {} shares a slot.',
    },
    syntaxSteps: [
      { step: 'Compute a key\u2019s slot', code: 'CLUSTER KEYSLOT {user:42}:profile', note: 'CRC16 of the substring between the first { and } (whole key if no tags), mod 16384.' },
      { step: 'Co-locate related keys with a hash tag', code: 'HSET {user:42}:settings theme dark', note: 'Same tag ⇒ same slot ⇒ MULTI/Lua/SINTER across the tagged keys work.' },
      { step: 'Single-key ops need no routing thought', code: 'GET {user:42}:profile', note: 'Clients route by slot automatically; raw socket clients must handle MOVED.' },
    ],
    rulesTable: [
      { rule: 'Multi-key ⇒ same slot, by tag', explanation: 'MSET, SINTERSTORE, Lua, MULTI across keys: either one slot (via {}) or CROSSSLOT error. Design key naming around this from day one.' },
      { rule: '16,384 is a gossip compromise', explanation: 'Slot count balances heartbeat payload size vs load granularity; it is not a power-of-two shard fantasy — you cannot raise it later.' },
      { rule: 'MOVED = permanent, ASK = temporary', explanation: 'MOVED: update your slot map. ASK: migrating — retry against the target once, do not update the map (may flip back).' },
      { rule: 'No FLUSHALL/KEYS over the whole cluster', explanation: 'Cluster-wide ops fan out to every node (blocking each). SCAN per node, FLUSHALL only via cluster tooling/keyspace events design.' },
    ],
    deepDive: {
      title: 'Resharding without downtime (and its failure modes)',
      description:
        'Migrating a slot: the receiver imports the slot (wants), the sender serves reads but replies ASK for keys now owned by the receiver, keys migrate one by one (each key\u2019s transfer is atomic via MIGRATE), then the slot flips (setslot node) and gossip propagates the new ownership. Clients mid-migration must handle ASK-with-delayed-map-update semantics correctly — buggy clients loop or cache stale maps. Hash-tag overuse creates hot slots (skew): tagging everything {global}:… pins it all to one node. Slot assignment for a 3-primary cluster divides 16384 by 3 (~5461 slots each); adding a primary rebalances by moving slot ranges the same way. Failover: replicas promote via Raft-like consensus on epoch/gossip votes — a minority partition cannot promote (no split-brain writes), at the cost of availability below quorum.',
      codeSnippet: `# slot math: only the tagged substring is hashed
CLUSTER KEYSLOT {user:42}:profile   # CRC16("user:42") % 16384
CLUSTER KEYSLOT {user:42}:cart      # identical slot
CLUSTER KEYSLOT other:key          # CRC16("other:key") % 16384`,
      warning: 'A single oversized hash tag ({global}:everything) recreates a single-node bottleneck inside your cluster — tag at the granularity of the transactional unit (per user/order), never globally.',
    },
    advantages: [
      'Horizontal scale-out for memory and throughput while keeping single-key semantics',
      'Automatic failover with quorum-safe promotion (no split-brain writes)',
      'Hash tags restore multi-key atomicity exactly where the data model needs it'
    ],
    disadvantages: [
      'Multi-key/Lua/transactions become a naming-design constraint (tags or CROSSSLOT)',
      'No cross-slot aggregation; fan-out queries are client-orchestrated',
      'Operational surface: resharding, slot maps, ASK/MOVED handling in every client'
    ],
    interviewQuestions: [
      {
        question: 'Why 16,384 slots?',
        answer:
          'Three reasons: the slot→node map must fit in gossip heartbeats exchanged every second (16384 slots ≈ 2 KB bitfield — compact); 16k is plenty of granularity for thousands of nodes (no node needs sub-slot load balancing beyond a few hundred slots); and CRC16 computation per key is cheap yet well-distributed. It is an engineering compromise frozen forever — you cannot change slot count on a live cluster.',
      },
      {
        question: 'Your Lua script works standalone but throws CROSSSLOT in cluster. Fix?',
        answer:
          'All keys the script touches must hash to one slot. Put a shared hash tag in every key name — e.g. {user:42}:profile and {user:42}:settings — so CRC16 sees the same tagged substring. If keys genuinely span users, the operation must be redesigned (fan-out client-side or denormalize per-tag).',
      },
    ],
    interviewReadyAnswer:
      'Cluster mode partitions by CRC16(key) mod 16384 with slot ownership gossiped among nodes; clients route by cached slot maps and obey MOVED (permanent) / ASK (migration) redirects. The design constraint that shapes data modeling is single-slot atomicity — hash tags {…} are how you declare "these keys are one transactional unit" so MULTI/Lua/set-algebra keep working. Resharding migrates slots key-by-key with ASK semantics, and failover needs majority gossip so a partitioned minority can\u2019t promote and diverge.',
    quickTest: {
      question: 'CLUSTER KEYSLOT {cart:7}:items and CLUSTER KEYSLOT {cart:7}:user — same slot or different?',
      options: [
        { key: 'A', text: 'Different — full key names differ' },
        { key: 'B', text: 'Same — only the substring inside {} is hashed' },
        { key: 'C', text: 'Same only if the suffixes match too' },
        { key: 'D', text: 'Random — slots are assigned round-robin' },
      ],
      correctAnswer: 'B',
      explanation:
        'Hash tags exist precisely for this: CRC16 is computed over "cart:7" only, so both keys land in one slot and multi-key operations between them are legal.',
    },
    mentalModel: '16,384 numbered shelves; curly braces are the shelf label that keeps a family of keys together.',
    codeSnippet: `> HSET {user:42}:profile name Ada
(integer) 1
> HSET {user:42}:settings theme dark
(integer) 1
# same slot -> MULTI/Lua across both keys works`,
    takeaways: [
      'Slot = CRC16(key or hash-tag) mod 16384; ownership gossiped, clients self-route',
      'Multi-key atomicity requires co-location — design key names with tags first',
      'MOVED (remap) vs ASK (retry once, don\u2019t remap) is the resharding contract',
    ],
    commonPitfall: {
      mistake: 'Tagging everything {global} for convenience, then wondering why one node melts while others idle.',
      fix: 'Tag at the transactional-unit granularity (per user/order/cart), monitor per-node memory/CPU for hot slots.',
    },
  },
  {
    id: 'when-not-redis',
    topicNumber: 15,
    title: 'When Not to Use Redis: Limits & Alternatives',
    category: 'architecture',
    difficulty: 'Intermediate',
    summary:
      'Redis is a RAM-resident, single-threaded, schemaless structure store — superb inside that envelope, wrong outside it. This lesson draws the boundary: data-volume economics, CPU ceilings, missing query power, and the decision matrix vs Postgres, MongoDB, Kafka, and dedicated caches.',
    definition:
      'Redis holds the entire working dataset in RAM, executes serially on one core, and offers no ad-hoc querying, joins, or transactions across arbitrary key sets. Those properties are features inside their envelope (sub-ms lookups, atomic counters/queues/sets, cache at scale) and liabilities outside it: datasets that exceed affordable RAM, CPU-bound workloads, and analytic/relational access patterns belong in Postgres, MongoDB, Kafka/Streams, or purpose-built caches.',
    eli5: 'Redis is a sports car: unbeatable on the right road. It carries passengers fast but hauls no furniture — try to move a house with it and you\u2019ll learn about payload limits the expensive way.',
    realWorldExample: {
      description:
        'A team stores 800 GB of “just in case” event history in Redis (it\u2019s fast, after all). RAM bills explode, forks for persistence take minutes, and a single-thread ceiling makes batch scans freeze user traffic. The fix that finally lands: hot working set stays in Redis (~20 GB), history moves to Postgres/S3 — same app code, honest storage tiers.',
      setupCommands: ['SET cache:product:42 {json}', 'MEMORY STATS', 'INFO memory'],
      explanation:
        'MEMORY STATS / INFO make the economics visible: used_memory, fragmentation ratio, and evicted_keys tell you when RAM stopped being the cheap option.',
    },
    syntaxSteps: [
      { step: 'Cache the hot slice, not the archive', code: 'SET cache:product:42 {json} EX 3600', note: 'TTL + eviction-compatible: the value is rebuildable from the source of truth.' },
      { step: 'Inspect memory economics', code: 'MEMORY STATS', note: 'used_memory vs rss exposes fragmentation — the hidden tax on churn-heavy instances.' },
      { step: 'Ask what the instance is costing', code: 'INFO stats', note: 'evicted_keys, expired_keys, keyspace hits/misses: the three numbers that decide keep-vs-move.' },
    ],
    rulesTable: [
      { rule: 'RAM is the product budget', explanation: 'Every byte costs RAM-priced storage plus fork/overhead. If the dataset is archive-shaped, store it on disk-priced systems and cache the hot slice.' },
      { rule: 'One core is the CPU budget', explanation: 'Throughput ceilings per instance are real (~100k simple ops). CPU-bound scans/querying belongs on engines built for it.' },
      { rule: 'No ad-hoc query, period', explanation: 'No joins, no aggregation over attributes, no secondary ad-hoc indexes (search modules aside). If the question starts with SELECT/GROUP BY, Redis is the wrong primary store.' },
      { rule: 'Big keys are incidents', explanation: 'A 500 MB string or 10M-member set turns single commands into stalls and forks into events. Bound value sizes at the write path.' },
    ],
    deepDive: {
      title: 'The decision matrix (and the hot-key/big-key/corner cases)',
      description:
        'Pick by access pattern and data gravity: sub-ms point lookups + TTL + atomic counters/queues/sets → Redis. Relational integrity, joins, ad-hoc analytics → Postgres. Document flexibility with rich queries → MongoDB. Ordered durable event logs with replay → Kafka (or Redis Streams when volume is modest). CDN/edge caching → dedicated HTTP caches. The failure taxonomy to recognize: hot keys (one key takes most traffic → replicate/read-through with local caches or shard the key), big keys (one value dominates → split or move off Redis), memory fragmentation (allocator churn → active defrag, sized allocations), and single-thread saturation (slowlog full of O(N) commands you wrote). None of these are tuning problems first — they are shape problems: the data/access pattern left the envelope.',
      codeSnippet: `# the three numbers that start every "should this live in Redis?" review
INFO stats     # evicted_keys, expired_keys, keyspace_hits/misses
MEMORY STATS   # used_memory vs used_memory_rss (fragmentation)
SLOWLOG GET 5  # your top-of-loop offenders, named`,
      warning: 'Storing the only copy of derived-but-expensive data in Redis with allkeys-lru is a data-loss plan wearing a cache costume. If it cannot be rebuilt from elsewhere, it needs persistence + replication semantics — or a different primary store.',
    },
    advantages: [
      'Inside the envelope: unbeatable latency/throughput per dollar for lookups, counters, queues, sets',
      'A cache tier in front of a strong primary (Postgres) is the canonical, durable architecture',
      'Operational simplicity: one binary, predictable memory, mature tooling'
    ],
    disadvantages: [
      'RAM-priced storage for everything, including cold data',
      'Single-thread CPU ceiling; scale-out means sharding complexity',
      'No relational/query power — modeling around it eventually fights back'
    ],
    interviewQuestions: [
      {
        question: 'Your Redis instance\u2019s memory keeps growing despite maxmemory set. First checks?',
        answer:
          'Fragmentation (used_memory_rss vs used_memory in MEMORY STATS — enable active defrag), big keys (redis-cli --bigkeys), eviction-disabled policy (noeviction → writes error rather than free), and replication buffers/output buffers invisible to maxmemory accounting. The dataset size from INFO keyspace is the denominator for all of it.',
      },
      {
        question: 'When is Postgres the right answer over Redis for caching?',
        answer:
          'When the “cache” is actually the system of record, needs joins/constraints/ad-hoc queries, or its size makes RAM economics absurd. Postgres with good indexing (and maybe pg retention) serves those reads at single-digit-ms; Redis then only fronts the truly hot, rebuildable slice — or nothing.',
      },
    ],
    interviewReadyAnswer:
      'Redis is the right tool when the working set fits RAM economics, access is point-lookup/atomic-structure shaped, and the data is either rebuildable or persistence-backed with eyes open. Outside that envelope — archive-scale data, CPU-bound scans, relational querying, durable event logs — you pay RAM prices for disk-shaped problems and single-thread stalls for parallelism-shaped work. Production architectures respect the boundary: Postgres (or the domain store) is truth, Redis is the fast, loss-aware accelerator in front of it.',
    quickTest: {
      question: 'A feature needs: “all orders from users in Pune over ₹10,000 last month, grouped by category.” Best primary store?',
      options: [
        { key: 'A', text: 'Redis sorted sets — score by amount, scan the range' },
        { key: 'B', text: 'Postgres — relational filtering, grouping, and aggregation are its core job' },
        { key: 'C', text: 'Redis hashes — HGETALL per order then filter in app code' },
        { key: 'D', text: 'Redis pub/sub streams of orders' },
      ],
      correctAnswer: 'B',
      explanation:
        'Ad-hoc relational filtering/grouping is Postgres\u2019 home turf. Redis has no joins or aggregation over attributes; abusing hashes/zsets for analytics means fetching everything to the client.',
    },
    mentalModel: 'A sports car for hot data: phenomenal inside its envelope, the wrong vehicle for hauling the archive.',
    codeSnippet: `> MEMORY STATS
used_memory_rss: 1.32G   # fragmentation tells the real story
> INFO stats
evicted_keys: 48213`,
    takeaways: [
      'Envelope = RAM-fitting working set + point/atomic access + rebuildable-or-persisted data',
      'Postgres for truth + queries; Redis as the accelerator in front',
      'Hot keys, big keys, fragmentation, single-thread saturation are shape problems, not tuning knobs',
    ],
    commonPitfall: {
      mistake: 'Catching every new workload in Redis because “it\u2019s fast” — until RAM bills, fork stalls, and unqueryable data force a migration under pressure.',
      fix: 'Classify by access pattern first (point lookup? atomic structure? relational? log?), then assign the store — cache the hot slice of relational systems in Redis.',
    },
  },
];
