import type { RedisTopic } from './types';

// Topics 1–5: engine model, strings, expiry, encodings, hashes.
export const PART1_TOPICS: RedisTopic[] = [
  {
    id: 'engine-model',
    topicNumber: 1,
    title: 'Single-Threaded Event Loop: Why Redis Is Fast',
    category: 'architecture',
    difficulty: 'Beginner',
    summary:
      'Redis executes one command at a time on a single thread, driven by an epoll-backed event loop — and that constraint is the source of both its speed (100k+ ops/sec, no races) and its hard limits.',
    definition:
      'Redis is a single-threaded, event-loop-driven, in-memory data structure server. One thread reads socket commands, executes them in order, and writes replies — there is no parallelism across commands and therefore no locking, no race conditions, and no context-switch cost on the hot path.Modern Redis (7.x) additionally uses background I/O threads for socket reads/writes and protocol parsing, but command execution remains serial by design.',
    eli5: 'Imagine one super-fast chef with a single counter. Every order ticket is taken, cooked, and served strictly in arrival order — never two pans at once. Because there is only one chef, tickets never collide; because the chef is very fast and everything needed is already on the counter, thousands of orders fly out per second.',
    realWorldExample: {
      description:
        'A flash-sale checkout appends each order to a Redis list with LPUSH. 40,000 buyers hit the site in one minute; the single thread interleaves their commands fairly, so no buyer\u2019s order can overtake or corrupt another\u2019s — ordering is simply arrival order.',
      setupCommands: ['LPUSH queue order-1001', 'LPUSH queue order-1002', 'LLEN queue', 'LRANGE queue 0 -1'],
      explanation:
        'LPUSH is O(1). At 40k pushes per minute the loop spends microseconds per command; fairness comes free because epoll serves readable sockets round-robin and each command runs to completion before the next is read.',
    },
    syntaxSteps: [
      {
        step: 'Push two orders onto the queue',
        code: 'LPUSH queue order-1001 order-1002',
        note: 'LPUSH with multiple values applies them left-to-right; the last value ends up at the head.',
      },
      {
        step: 'Inspect queue depth',
        code: 'LLEN queue',
        note: 'O(1) — Redis stores the length on the list object.',
      },
      {
        step: 'Read the whole queue',
        code: 'LRANGE queue 0 -1',
        note: 'O(N) network + memory. Fine here; dangerous on million-element lists.',
      },
    ],
    rulesTable: [
      { rule: 'One command at a time', explanation: 'Commands never run in parallel and never preempt each other. A slow command blocks every client behind it.' },
      { rule: 'Memory-resident working set', explanation: 'Keys live in RAM (dict + expires dict). The hot path has no disk seeks; the bottleneck is CPU per command and RAM bandwidth.' },
      { rule: 'O(1)-ish or it\u2019s a liability', explanation: 'Redis advertises per-command complexity because a single O(N) command over a big key stalls the whole server.' },
      { rule: 'Threads help I/O, not logic', explanation: 'Redis 7 offloads socket I/O and reply parsing to background threads, but execution order and atomicity still come from the single main thread.' },
    ],
    deepDive: {
      title: 'The event loop anatomy',
      description:
        'The loop multiplexes client sockets with epoll (kqueue on BSD/macOS), accepts new connections, reads complete commands from per-client query buffers, executes them, and flushes replies. Timed events (active expiry, persistence checkpoints) are interleaved: the loop wakes at least every 100ms (server.hz) to run cron work such as sampling expiring keys and checking AOF/RDB triggers. Because execution is serial, MULTI/EXEC transactions and even Lua scripts (EVAL) get atomicity without locks — nothing can interleave mid-command.',
      codeSnippet: `> LPUSH queue order-1001 order-1002
(integer) 2
> LLEN queue
(integer) 2`,
      warning: 'KEYS *, long LRANGEs, and huge DELs are regular ways teams accidentally stall a production Redis: they are O(N) over the keyspace or a big value, executed on the one thread.',
    },
    advantages: [
      'No locks, races, or lost updates between commands — MULTI and scripts are trivially atomic',
      'Predictable latency: no thread scheduling surprises on the hot path',
      'Excellent efficiency: one core can serve ~100k+ simple ops/sec',
    ],
    disadvantages: [
      'One slow command (or one huge value) blocks every client — head-of-line blocking',
      'Single core caps throughput per instance; scale-out means sharding (clusters) or replicas',
      'CPU-heavy work (big JSON operations, complex Lua) has nowhere to run',
    ],
    interviewQuestions: [
      {
        question: 'Redis is single-threaded — how does it handle 100k requests per second?',
        answer:
          'Three reasons compound. (1) Data is in RAM, so no disk latency dominates. (2) Work per command is tiny and allocation-light (jemalloc, reused buffers). (3) epoll removes kernel wakeup overhead: one thread waits on thousands of sockets and processes only ready ones. Background I/O threads in Redis 7 further parallelize socket reads and reply writes, but execution stays serial.',
      },
      {
        question: 'What is the risk of running KEYS * in production?',
        answer:
          'KEYS scans the entire keyspace on the single command thread — O(N) with N = every key — freezing all other clients for its duration and emitting a huge reply. Use SCAN (cursor-based, incremental) instead, or track key sets yourself.',
        codeBlock: 'SCAN 0 MATCH user:1001:*\n# preferred iteration: incremental, non-blocking',
      },
    ],
    interviewReadyAnswer:
      'Redis trades parallelism for determinism: one epoll-driven thread executes commands serially against in-memory structures, which eliminates locking and gives ~100k+ ops/sec per core with tight latency. The cost is a hard rule — every command must be fast and bounded, because a single O(N) operation stalls the entire server. That is why Redis publishes complexity per command, why KEYS is banned in production, and why throughput scaling goes through replicas and cluster sharding rather than more threads.',
    quickTest: {
      question: 'A client sends a command that takes 200ms to execute. What happens to other clients during that time?',
      codeBlock: 'LRANGE huge-list 0 -1   # one 200ms command',
      options: [
        { key: 'A', text: 'Nothing — other threads keep serving them' },
        { key: 'B', text: 'They all wait: commands execute serially on the single thread' },
        { key: 'C', text: 'Only clients on the same connection are delayed' },
        { key: 'D', text: 'Redis automatically shunts the command to a worker thread' },
      ],
      correctAnswer: 'B',
      explanation:
        'Execution is single-threaded (I/O threads in Redis 7 do not execute commands). A 200ms command blocks every other client for 200ms — the classic head-of-line blocking failure mode.',
    },
    mentalModel: 'One counter, one chef, tickets in arrival order. Speed comes from the chef never waiting on a pantry (disk) and never colliding with a second chef.',
    codeSnippet: `> LPUSH queue order-1001 order-1002
(integer) 2
> RPOP queue
"order-1001"`,
    takeaways: [
      'Serial execution = free atomicity, zero locks, and head-of-line risk on slow commands',
      'Speed = RAM + epoll + tiny per-command work, not parallelism',
      'Every command\u2019s complexity is a production contract — KEYS * and unbounded scans violate it',
    ],
    commonPitfall: {
      mistake: 'LRANGE on a million-element list (or KEYS *) in a request handler because "it worked fine in dev".',
      fix: 'Bound every range (LRANGE 0 99), iterate with SCAN, and alarm on slowlog entries >10ms.',
    },
  },
  {
    id: 'strings-counters',
    topicNumber: 2,
    title: 'Strings, Counters & Atomic Increments',
    category: 'strings-ttl',
    difficulty: 'Beginner',
    summary:
      'The string type is Redis\u2019s most versatile primitive: binary-safe values up to 512 MB, integer counters with atomic INCR, and SET options (EX, NX, XX, GET) that cover caching, locks, and rate counters in a few commands.',
    definition:
      'A Redis string is a mutable byte array (binary-safe, max 512 MB) stored per key. When the content parses as a decimal integer, INCR/DECR/INCRBY treat it as a 64-bit counter and update it atomically in one step — no read-modify-write race. SET additionally supports expiry (EX/PX), conditionals (NX only-if-absent, XX only-if-present), KEEPTTL, and GET (return the old value) in a single atomic command.',
    eli5: 'A string key is like a labeled sticky note that can hold any bytes — words, numbers, even a tiny photo. The magic trick: if the note holds a whole number, Redis can bump it by one instantly and atomically, so a million people counting at once never lose a count.',
    realWorldExample: {
      description:
        'A flash-sale page shows "tickets left" from a counter that 5,000 browsers decrement concurrently. Each purchase does INCRBY  stock -1 (or DECR): the single-threaded store applies increments one by one, so the displayed number is always exact.',
      setupCommands: ['SET stock 100', 'DECR stock', 'DECR stock', 'GET stock'],
      explanation:
        'Because execution is serial (Lesson 1), each DECR is atomic — no read-modify-write window exists for a lost update. The counter is a plain string under the hood; GET returns the same bytes.',
    },
    syntaxSteps: [
      { step: 'Create a counter', code: 'SET stock 100', note: 'SET overwrites any existing value and clears any TTL (unless KEEPTTL).' },
      { step: 'Atomically decrement twice', code: 'DECR stock', note: 'Returns the new value as an integer reply. Missing key is treated as 0.' },
      { step: 'Create only if absent (lock pattern)', code: 'SET lock:order-77 done NX EX 30', note: 'NX + EX in one command: the classic distributed-lock primitive.' },
      { step: 'Read the value', code: 'GET stock', note: 'Bulk-string reply; (nil) when the key does not exist.' },
    ],
    rulesTable: [
      { rule: 'SET clears TTL by default', explanation: 'Re-SETting a key drops its expiry unless KEEPTTL is passed — a classic silent session-extension bug in reverse (sessions that suddenly never expire, or gates that suddenly expire).' },
      { rule: 'INCR is atomic, pairs are not', explanation: 'GET-then-SET in application code races; INCRBY in one command cannot. Multi-step invariants need MULTI/Lua/functions.' },
      { rule: 'Errors are exact strings', explanation: 'INCR on "abc" fails fast: ERR value is not an integer or out of range — the string type does not coerce.' },
      { rule: '512 MB is a ceiling, not a target', explanation: 'A multi-MB value serializes on the single thread for every GET — big values are latency, budget them.' },
    ],
    deepDive: {
      title: 'Binary-safe and (mostly) integer-fast',
      description:
        'Strings are SDS (simple dynamic strings): length-prefixed byte arrays, so arbitrary bytes (including \\x00) survive round-trips. Redis has two encodings: embstr (≤44 bytes, one allocation with the object header — the common case for small values) and raw. Separately, when a string parses as an integer that fits in a long, Redis stores it as a pure integer object (encoding=int) and INCR/DECR operate on the number directly without allocating an SDS — that is why includeRedis counters are nearly free.',
      codeSnippet: `> INCR pageviews:home
(integer) 1
> INCR pageviews:home
(integer) 2
> APPEND pageviews:home "!"
> GET pageviews:home
"2!"`,
      warning: 'APPEND converts an integer-encoded value back to a string (it stops being an int object), after which INCR will fail — encoding follows content, silently.',
    },
    advantages: [
      'Atomic counters, cache values, and lock tokens in one command each',
      'SET NX/EX/GET compose into locks, idempotency keys, and cache fills without transactions',
      'Binary-safe up to 512 MB; integer encoding makes counters allocation-free',
    ],
    disadvantages: [
      'Whole-value reads/writes: no partial updates except APPEND/SETBIT-style ranges',
      'Rewriting a big value copies it — write amplification on hot large keys',
      'SET without KEEPTTL silently drops expiry (footgun, see rules)',
    ],
    interviewQuestions: [
      {
        question: 'How do you implement an atomic counter that 10,000 clients increment concurrently?',
        answer:
          'INCRBY key 1 (or INCR). The read-modify-write happens inside one command execution on the single thread, so increments can never be lost — unlike GET+SET from application code, which races. DECRBY for decrements; the value must be a decimal integer string or Redis returns an error.',
        codeBlock: 'INCRBY stock -1\nGET stock',
      },
      {
        question: 'What do NX, XX, EX and GET do in one SET command?',
        answer:
          'NX: set only if the key does not exist. XX: only if it exists. EX/PX: set expiry seconds/milliseconds atomically with the write. GET: return the previous string value (error instead if the old value is not a string). Composed, SET k v NX EX 30 is the standard lock/idempotency primitive.',
      },
    ],
    interviewReadyAnswer:
      'Strings are the Swiss-army type: byte arrays up to 512 MB with an integer fast-path. The production-critical property is atomicity — INCR/INCRBY collapse read-modify-write into a single serial command, which is how you build exact counters and rate-limit windows without races. SET\u2019s option composition (NX/XX + EX/PX + GET + KEEPTTL) turns the same primitive into locks and cache fills, but remember the default: a plain SET clears any existing TTL.',
    quickTest: {
      question: 'Session key "sess:9" has a TTL. You run SET sess:9 <newdata> (no options). What happens to the TTL?',
      options: [
        { key: 'A', text: 'It is preserved automatically' },
        { key: 'B', text: 'It is cleared — the key becomes persistent' },
        { key: 'C', text: 'It is extended by the same amount' },
        { key: 'D', text: 'The command fails because the key has an expiry' },
      ],
      correctAnswer: 'B',
      explanation:
        'SET without KEEPTTL removes any existing expiry. Pass KEEPTTL (or re-apply EXPIRE) when rotation of the value must not change the deadline.',
    },
    mentalModel: 'A sticky note that can hold any bytes — and if it holds a whole number, many hands can bump it at once without losing count.',
    codeSnippet: `> SET lock:order-77 done NX EX 30
OK
> SET lock:order-77 done NX EX 30
(nil)`,
    takeaways: [
      'INCR-family = atomic read-modify-write in one command; never emulate with GET+SET',
      'SET defaults: overwrite value AND clear TTL — NX/XX/EX/GET/KEEPTTL make it precise',
      'Integer strings stay allocation-free ints until mutated into non-integers',
    ],
    commonPitfall: {
      mistake: 'Refreshing a session value with plain SET and losing its expiry (key becomes immortal), or worse, timing out active users by resetting EX on every write.',
      fix: 'Use SET ... KEEPTTL for value rotation, or explicitly re-apply EXPIRE only on the events that should extend the session.',
    },
  },
  {
    id: 'expiry-ttl',
    topicNumber: 3,
    title: 'Expiry & TTL: Lazy + Active Halloween',
    category: 'strings-ttl',
    difficulty: 'Intermediate',
    summary:
      'Keys expire by deadline, not by timer thread: reads check lazily, and a sampling loop proactively deletes a subset of due keys ~10×/sec. Understanding the two mechanisms explains TTL quirks (stale reads are impossible, memory reclamation is approximate).',
    definition:
      'Every key may carry an absolute expiry deadline stored in a separate expires dictionary parallel to the main keyspace. EXPIRE sets it (relative seconds; PX milliseconds; negative values delete immediately). Expiration is enforced two ways: lazily — any access to a due key treats it as missing and deletes it — and actively — a cron function samples random keys from the expires dict and deletes those due, repeating while >25% of the sample was expired. TTL/PTTL report remaining time (ceil to seconds for TTL; −1 = persistent, −2 = missing).',
    eli5: 'Every expiring key has a kitchen timer. When you need the key, Redis first checks the timer (lazy). Separately, a helper walks past every so often glancing at a few timers and throwing out the expired ones (active) — so memory doesn\u2019t fill with dead keys nobody reads.',
    realWorldExample: {
      description:
        'OTP codes live for 5 minutes: SET otp:98765 481516 EX 300. Verification does GET — after 300s the lazy check treats the key as gone even if the active sampler hasn\u2019t reached it, so an old code can never verify.',
      setupCommands: ['SET otp:98765 481516 EX 300', 'TTL otp:98765', 'GET otp:98765'],
      explanation:
        'The 300-second deadline is stored once at SET time. Reads are always correct (lazy expiry on access); the active sampler only bounds how long dead keys occupy memory.',
    },
    syntaxSteps: [
      { step: 'Set a verification code with a 5-minute TTL', code: 'SET otp:98765 481516 EX 300', note: 'EX sets expiry atomically with the write — no window where the code is immortal.' },
      { step: 'Check remaining lifetime', code: 'TTL otp:98765', note: 'Seconds remaining (rounded up). −1 means no expiry, −2 means no key.' },
      { step: 'Remove the deadline', code: 'PERSIST otp:98765', note: 'Returns 1 if a timeout was removed, 0 if the key had none.' },
      { step: 'Expire in milliseconds (fine-grained)', code: 'SET cache:reco:dq PX 1500', note: 'PX is for sub-second locks/windows; TTL still reports ceil seconds.' },
    ],
    rulesTable: [
      { rule: 'Reads never see expired keys', explanation: 'Lazy expiry on every access path (GET, EXISTS, TYPE, KEYS purge) means correctness never depends on the sampler.' },
      { rule: 'Memory reclamation is approximate', explanation: 'Unread expired keys linger until sampled. Under write floods of short-TTL keys, memory can spike above the live set — size maxmemory for the spike, not the steady state.' },
      { rule: 'EXPIRE ≤ 0 deletes now', explanation: 'Zero/negative timeouts are a delete with a success reply, not an error — handy for immediate invalidation.' },
      { rule: 'Overwrite resets the clock', explanation: 'SET clears expiry (Lesson 2); HSET/LPUSH on an existing key leave it untouched. Know which commands preserve TTLs.' },
    ],
    deepDive: {
      title: 'The active expiry sampling loop',
      description:
        'About 10 times per second Redis runs active expiry: it samples up to 20 keys from the expires dictionary (the sample size scales with keyspace), deletes the due ones, and if more than 25% of the sample was expired it immediately samples another batch — bounded by a time budget (~25% of the cron budget) so expiry cannot starve clients. This statistical design keeps CPU bounded while guaranteeing that a keyspace of mostly-dead keys drains quickly. Combined with lazy checks, the observable contract is exact (expired = absent) while memory usage is the only approximate part.',
      codeSnippet: `> SET temp:token abc EX 5
OK
> TTL temp:token
(integer) 5
> GET temp:token
"abc"
# ...5 seconds pass, no reads needed:
> EXISTS temp:token
(integer) 0   # lazy expiry: treated as missing`,
      warning: 'TTL is evaluated against the server clock. Clock skew between app servers and Redis (or Docker host time drift) shifts every deadline — sync NTP everywhere expiry matters.',
    },
    advantages: [
      'Exact semantics for readers: expired means absent, always',
      'Bounded CPU: sampling keeps expiry work proportional without a timer thread per key',
      'One mechanism powers sessions, OTPs, caches, locks, and rate windows'
    ],
    disadvantages: [
      'Dead keys occupy memory until sampled — short-TTL floods inflate peak RSS',
      'TTL granularity is seconds for EX (PX for ms) — sub-second policies need care',
      'Expiry interacts with eviction: volatile-* policies only evict keys *with* TTLs'
    ],
    interviewQuestions: [
      {
        question: 'How does Redis expire keys if there is no per-key timer thread?',
        answer:
          'Two mechanisms. Lazy: every lookup checks the deadline in the expires dict and deletes+misses if due. Active: ~10×/sec the server samples keys from the expires dict, deletes expired ones, and repeats while >25% of a sample was expired (time-budgeted). Correctness for readers comes from the lazy path; the active loop only bounds memory.',
      },
      {
        question: 'What do TTL = −1 and −2 mean?',
        answer:
          '−1: the key exists but has no expiry (persistent). −2: the key does not exist (including just-expired). PTTL is the millisecond twin of TTL.',
        codeBlock: 'TTL persistent-key   # (integer) -1\nTTL missing-key      # (integer) -2',
      },
    ],
    interviewReadyAnswer:
      'Expiry is deadline-based, not timer-based: a parallel expires dictionary stores absolute deadlines; reads lazily delete-and-miss due keys (exact semantics), while a sampling loop (~10×/sec, up to 20 keys, looping while >25% expired, time-budgeted) proactively reclaims memory. The design trades a small, bounded memory overhang for zero per-key timer overhead — which is why TTL floods need memory headroom and why volatile eviction policies exist as a separate concept.',
    quickTest: {
      question: 'A key\u2019s TTL passed 10 seconds ago, but nothing has read it and the active sampler hasn\u2019t sampled it. A GET arrives now. What does it return?',
      options: [
        { key: 'A', text: 'The stale value — expiry only happens in the sampler' },
        { key: 'B', text: '(nil) — lazy expiry deletes it on access and reports a miss' },
        { key: 'C', text: 'An error asking to retry' },
        { key: 'D', text: 'The value with a negative TTL warning' },
      ],
      correctAnswer: 'B',
      explanation:
        'Lazy expiry runs on every access: the key is deleted and the read is a miss. The active sampler exists only to bound memory, never for correctness.',
    },
    mentalModel: 'Kitchen timers checked at pickup (lazy) plus a helper who periodically glances at a few timers and bins the expired (active).',
    codeSnippet: `> SET otp:98765 481516 EX 300
OK
> TTL otp:98765
(integer) 300
> PERSIST otp:98765
(integer) 1`,
    takeaways: [
      'Deadline in a parallel dict; reads are exact, memory reclamation is sampled/approximate',
      'TTL −1 = persistent, −2 = missing; EXPIRE ≤ 0 = immediate delete',
      'SET clears TTL by default; structural writes (HSET/LPUSH) preserve it',
    ],
    commonPitfall: {
      mistake: 'Issuing SET then a separate EXPIRE — a crash between them leaves an immortal OTP/lock key.',
      fix: 'Always set value+expiry atomically: SET k v EX 300 (or PX). One round trip, no window.',
    },
  },
  {
    id: 'encodings',
    topicNumber: 4,
    title: 'Encodings: How Redis Stores Each Type Efficiently',
    category: 'architecture',
    difficulty: 'Intermediate',
    summary:
      'Behind every Redis type sit multiple physical encodings — embstr/raw strings, intset/listpack/hashtable collections, quicklist lists, dict+skiplist sorted sets — chosen by size thresholds. Memory efficiency is engineered, and OBJECT ENCODING tells you which one you\u2019re paying for.',
    definition:
      'Redis objects carry an encoding optimized for the current contents: strings are embstr (small, single allocation), raw (large), or int (pure integer); hashes are listpack (tiny) or hashtable; sets are intset (all-integer, small) or hashtable; lists are quicklist (chain of listpack nodes); sorted sets are listpack (tiny) or dict+skiplist. Encodings upgrade automatically as data grows and mostly never downgrade. OBJECT ENCODING key reveals the active encoding.',
    eli5: 'Redis packs each collection like a suitcase: a few shirts fold into a tiny pouch (listpack), a big wardrobe gets a full rack (hashtable). It repacks automatically when you outgrow the pouch — same clothes, different luggage.',
    realWorldExample: {
      description:
        'An app stores each user\u2019s tags in a Redis set. Most users have 3 numeric tags — intset encoding, a few dozen bytes. A power user with 100k tags flips the same key to hashtable encoding automatically; the app code never changed.',
      setupCommands: ['SADD tags:user:7 101 205 309', 'OBJECT ENCODING tags:user:7', 'SADD tags:user:7 alpha beta', 'OBJECT ENCODING tags:user:7'],
      explanation:
        'Integer-only small sets use intset (sorted int array, binary search). Adding the first non-integer member forces hashtable encoding — a one-way upgrade that also changes iteration order guarantees.',
    },
    syntaxSteps: [
      { step: 'Small integer set → intset encoding', code: 'SADD ids 101 205 309', note: 'All-int, ≤512 members (set-max-intset-entries): intset.' },
      { step: 'Ask Redis how it is stored', code: 'OBJECT ENCODING ids', note: 'intset / listpack / hashtable / quicklist / embstr / raw / int.' },
      { step: 'Mix in a string member', code: 'SADD ids featured', note: 'String member is unrepresentable in intset → upgrades to hashtable.' },
      { step: 'Small string value → embstr', code: 'SET greeting "hello"', note: '≤44 bytes: embstr (object+SDS in one allocation) until mutated.' },
    ],
    rulesTable: [
      { rule: 'Upgrades are automatic and one-way', explanation: 'Crossing a threshold (size/element size) swaps encoding; shrinking rarely downgrades. Workloads that oscillate around a threshold pay the upgrade cost.' },
      { rule: 'Tiny is the common case — and optimized', explanation: 'listpack replaces ziplist (denser, no cascade-of-updates); most production keys are small, so the small encoding is the fast path.' },
      { rule: 'Encoding changes complexity cliffs', explanation: 'HGETALL on a hashtable hash is O(N) fields; range ops on a listpack zset are linear scans — fine small, painful at scale.' },
      { rule: 'OBJECT ENCODING is the diagnostic', explanation: 'Before tuning memory or latency, ask the key how it is stored — most surprises explain themselves.' },
    ],
    deepDive: {
      title: 'Thresholds that matter (defaults, Redis 7)',
      description:
        'Hash: listpack while ≤128 entries AND ≤64 bytes per entry (hash-max-listpack-entries/value), else hashtable. Set: intset while ≤512 all-integer members, else hashtable. ZSet: listpack ≤128 entries and ≤64-byte members, else dict + skiplist. List: quicklist — a doubly-linked list of listpack nodes (list-max-listpack-size default 8KB per node since 7.0 replaced ziplist/quicklist sizes). String: embstr ≤44 bytes, int if it parses as a long. These are server-configurable (CONFIG GET hash-max-listpack-entries etc.); the right tuning is per-workload, measured with OBJECT ENCODING + MEMORY USAGE.',
      codeSnippet: `> SADD ids 101 205 309
(integer) 3
> OBJECT ENCODING ids
"intset"
> SADD ids featured
(integer) 1
> OBJECT ENCODING ids
"hashtable"`,
      warning: 'Raising listpack thresholds trades CPU (linear scans per op) for memory. A hash at 5,000 listpack entries makes every HGET a scan — encoding thresholds are a latency/memory dial, not a free win.',
    },
    advantages: [
      'Small keys — the overwhelming majority — cost tens of bytes, not kilobytes',
      'Integer/counter strings skip allocation entirely (encoding=int)',
      'Automatic upgrades keep semantics identical while data grows',
    ],
    disadvantages: [
      'One-way upgrades can surprise: a set that flips to hashtable changes iteration patterns',
      'Linear-scan encodings degrade if thresholds are raised blindly',
      'Encoding state is invisible unless you ask (OBJECT ENCODING) — easy to misdiagnose memory',
    ],
    interviewQuestions: [
      {
        question: 'Why does Redis have multiple encodings per type instead of one implementation?',
        answer:
          'Memory and CPU trade differently at different sizes. A dict per tiny hash costs ~72+ bytes overhead; a listpack holds the same fields in a few dozen bytes but scans linearly. Redis picks per-key by size thresholds: listpack/intset/quicklist for small data (the common case) and hashtable/skiplist when cardinality makes O(1) worth the overhead. OBJECT ENCODING exposes the choice.',
      },
      {
        question: 'What happens when an intset set gains a non-integer member?',
        answer:
          'It cannot be represented, so Redis upgrades the set to hashtable encoding (one-way). From then on members are strings in a dict — SISMEMBER/SMEMBERS semantics unchanged, memory per member higher, iteration order arbitrary (it already was).',
      },
    ],
    interviewReadyAnswer:
      'Encodings are Redis\u2019s memory strategy: every type ships a compact small-data encoding (listpack/intset/quicklist/embstr) and a scalable one (hashtable/skiplist), auto-selected by configurable size thresholds. Most production keys live in the compact tier, which is why Redis RAM footprints beat naive implementations by multiples — and why tuning work starts with OBJECT ENCODING and MEMORY USAGE rather than guesses.',
    quickTest: {
      question: 'A set contains only integers today. Tomorrow app code adds one string member. What does OBJECT ENCODING report tomorrow?',
      codeBlock: 'SADD ids 101 205\nOBJECT ENCODING ids   # intset\nSADD ids featured\nOBJECT ENCODING ids   # ?',
      options: [
        { key: 'A', text: 'Still intset — strings are coerced to numbers' },
        { key: 'B', text: 'hashtable — intset can only hold integers, so it upgraded' },
        { key: 'C', text: 'listpack' },
        { key: 'D', text: 'The SADD fails with an error' },
      ],
      correctAnswer: 'B',
      explanation:
        'Intset is an integer-only encoding. The first non-integer member forces a one-way upgrade to hashtable encoding; semantics are unchanged.',
    },
    mentalModel: 'Same clothes, different luggage — pouch first, rack when you outgrow it, repacked automatically.',
    codeSnippet: `> OBJECT ENCODING ids
"intset"
> SADD ids featured
> OBJECT ENCODING ids
"hashtable"`,
    takeaways: [
      'Compact encodings (listpack/intset/quicklist/embstr) serve the common small-key case',
      'Upgrades are automatic, threshold-based, and effectively one-way',
      'Diagnose with OBJECT ENCODING + MEMORY USAGE before tuning anything',
    ],
    commonPitfall: {
      mistake: 'Raising hash-max-listpack-entries to 4096 "to save memory", turning every HGET on those hashes into a 4,096-entry linear scan on the single thread.',
      fix: 'Keep thresholds near defaults unless MEMORY USAGE proves memory (not CPU) is the binding constraint.',
    },
  },
  {
    id: 'hashes',
    topicNumber: 5,
    title: 'Hashes: Objects in One Key',
    category: 'hashes-lists',
    difficulty: 'Beginner',
    summary:
      'A hash maps field→value inside one key — the natural shape for records like user profiles and product attributes. One key replaces dozens of string keys: one round trip, one expiry, atomic field updates.',
    definition:
      'Hash values are field-value pairs stored under one key (listpack when small, hashtable when large). HSET writes one or many fields atomically per call, HGET/HGETALL read them, HINCRBY atomically increments a numeric field in place. Unlike JSON blobs, individual fields are addressable without rewriting the whole value — the difference between updating one attribute and reserializing an object.',
    eli5: 'Imagine a user\u2019s profile card inside one envelope instead of a separate note per fact. You can flip straight to the "city" line and rewrite just that line — the rest of the card is untouched.',
    realWorldExample: {
      description:
        'A profile service stores user:1001 as one hash {name, city, plan, logins}. Updating the city is one HSET; reading the whole profile is one HGETALL — versus GET+parse+SET of a JSON blob on every change.',
      setupCommands: ['HSET user:1001 name Ada city Pune plan pro', 'HGETALL user:1001', 'HINCRBY user:1001 logins 1'],
      explanation:
        'HSET counts only newly added fields (2 here on first write of name/city/plan... actually 3 new). HINCRBY maintains the logins counter inside the same key atomically.',
    },
    syntaxSteps: [
      { step: 'Create/update fields (multi-pair in one call)', code: 'HSET user:1001 name Ada city Pune plan pro', note: 'Reply counts NEW fields only (updates return 0 for existing fields).' },
      { step: 'Read the whole record', code: 'HGETALL user:1001', note: 'Flat array: field, value, field, value… O(N) in fields — bound huge hashes.' },
      { step: 'Atomically increment a field', code: 'HINCRBY user:1001 logins 1', note: 'Missing field starts at 0; non-integer field errors like INCR.' },
      { step: 'Delete one field', code: 'HDEL user:1001 plan', note: 'Deleting the last field deletes the key itself.' },
    ],
    rulesTable: [
      { rule: 'One expiry per record', explanation: 'TTL lives on the key, not per field. Per-field expiry requires separate keys (or a sorted-set timestamp trick).' },
      { rule: 'HGETALL is O(fields)', explanation: 'Fetching a 10k-field hash to read one field is a self-inflicted stall — HGET the fields you need.' },
      { rule: 'Atomic per call, not per intention', explanation: 'HSET of 3 fields is atomic as one command; three separate HSETs can interleave with readers. Batch fields per call.' },
      { rule: 'Hash vs JSON string is a trade-off', explanation: 'Hash wins for partial updates/field reads; JSON string wins for whole-object cache reads and schema flexibility. Pick per access pattern.' },
    ],
    deepDive: {
      title: 'When a hash is the wrong tool',
      description:
        'Hashes shine when the whole record is the unit of expiry and most operations touch few fields. They mislead when: fields need independent TTLs (use parent key + per-field keys, or a zset of timestamps); field count explodes (a hash with 1M fields makes HGETALL a latency bomb and eviction all-or-nothing); or you need range queries over field values (that\u2019s a sorted set/index job, not a hash). Also note HSETNX exists for create-only field semantics — the per-field analogue of SET NX.',
      codeSnippet: `> HSET user:1001 name Ada city Pune
(integer) 2
> HINCRBY user:1001 logins 1
(integer) 1
> HGET user:1001 city
"Pune"`,
      warning: 'Storing a serialized JSON blob INSIDE a hash field gets you the costs of both designs and the benefits of neither — if you need field access, store fields natively.',
    },
    advantages: [
      'One key = one round trip, one expiry, atomic multi-field writes',
      'Field-level updates without rewriting the whole value (no serialization churn)',
      'HINCRBY counters embedded in the record stay atomic'
    ],
    disadvantages: [
      'No per-field TTL — expiry is all-or-nothing per record',
      'HGETALL on giant hashes is an O(N) latency hazard',
      'No querying by field value — hashes are storage, not indexes'
    ],
    interviewQuestions: [
      {
        question: 'Hash vs separate string keys per field — when each?',
        answer:
          'Hash when fields share lifecycle/expiry and are usually read or written together (profile, product, session): fewer keys, one round trip, atomic multi-field updates. Separate keys when fields have independent TTLs, wildly different access frequencies (hot field vs cold archive), or per-field eviction needs. Memory also differs: per-key overhead (~90 bytes) × fields vs one hash object.',
      },
      {
        question: 'HSET returned 0 for an existing field — is that an error?',
        answer:
          'No. HSET returns the count of NEW fields added; updating existing fields’ values returns 0 added. The write still happened. (HSETNX is the variant that fails the write if the field exists.)',
      },
    ],
    interviewReadyAnswer:
      'Hashes are Redis\u2019s record type: field-value pairs under one key with one TTL, written atomically in batches and updated per-field without reserializing a blob. The design questions are granularity (one expiry for the whole record) and fetch discipline (HGET fields you need; HGETALL is O(fields)). Choose hashes over per-field string keys when fields share lifecycle, and over JSON strings when partial updates matter.',
    quickTest: {
      question: 'HSET user:1 name Ada returned 0 the second time you ran it with a different name. Did the value change?',
      options: [
        { key: 'A', text: 'No — 0 means the write was rejected' },
        { key: 'B', text: 'Yes — 0 counts newly *created* fields; existing fields still update' },
        { key: 'C', text: 'Only if you also passed NX' },
        { key: 'D', text: 'It depends on the encoding' },
      ],
      correctAnswer: 'B',
      explanation:
        'HSET\u2019s integer reply is the number of fields added, not updated. Updates to existing fields succeed silently.',
    },
    mentalModel: 'One envelope per record, rewrite just the line that changed.',
    codeSnippet: `> HSET user:1001 name Ada city Pune plan pro
(integer) 3
> HGETALL user:1001
1) "name"
2) "Ada"
3) "city"
4) "Pune"`,
    takeaways: [
      'Hash = record with field-addressable updates and one shared TTL',
      'HSET reply counts new fields; HINCRBY gives in-record atomic counters',
      'HGETALL cost is O(fields) — fetch surgically on large hashes',
    ],
    commonPitfall: {
      mistake: 'Storing per-field expiry expectations on a hash ("expire just the token field").',
      fix: 'Fields cannot expire independently — model expiring attributes as their own keys or accept whole-record TTL.',
    },
  },
];
