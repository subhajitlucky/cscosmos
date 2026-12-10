export interface RedisFlashcard {
  id: string;
  category:
    | 'Core Engine'
    | 'Strings & TTL'
    | 'Hashes, Lists & Sets'
    | 'Sorted Sets'
    | 'Persistence & Eviction'
    | 'Cache Patterns';
  question: string;
  answer: string;
  code?: string;
  tip: string;
  difficulty: 'Junior' | 'Mid' | 'Senior' | 'Staff';
}

export const REDIS_FLASHCARDS: RedisFlashcard[] = [
  {
    id: 'rf-1',
    category: 'Core Engine',
    difficulty: 'Junior',
    question: 'Why is Redis single-threaded yet handles 100k+ ops/sec?',
    answer:
      'Data lives in RAM (no disk latency), per-command work is tiny, and one epoll-driven thread processes ready sockets serially. No locks or context switches on the hot path. Redis 7 adds background I/O threads, but execution stays serial — which also makes every command atomic for free.',
    code: '> INCR counter        # 1\n> INCR counter        # 2 — never lost, never raced',
    tip: 'The corollary is the danger: one slow O(N) command blocks every client.',
  },
  {
    id: 'rf-2',
    category: 'Core Engine',
    difficulty: 'Mid',
    question: 'What must you never run with KEYS * in production, and what replaces it?',
    answer:
      'KEYS * scans the entire keyspace on the single command thread — O(N) over every key — freezing all clients for its duration. Use SCAN instead: cursor-based incremental iteration that returns a few keys per call.',
    code: 'SCAN 0 MATCH user:*\n# iterate until cursor returns to 0',
    tip: 'KEYS is a development convenience; SCAN is the production iteration primitive.',
  },
  {
    id: 'rf-3',
    category: 'Core Engine',
    difficulty: 'Senior',
    question: 'How does Redis scale writes beyond one core?',
    answer:
      'Two axes: replicas (read scale + failover) and Cluster sharding (write scale across primaries). There is no intra-instance command parallelism to switch on — throughput scaling means more instances, sharded by keys (hash slots) or separated by function.',
    tip: 'If one instance saturates, the answers are shard or offload — never a bigger thread pool.',
  },
  {
    id: 'rf-4',
    category: 'Strings & TTL',
    difficulty: 'Junior',
    question: 'SET k v — what happens to an existing TTL on k?',
    answer:
      'It is cleared; the key becomes persistent. SET clears expiry by default. Pass KEEPTTL to preserve the deadline while replacing the value, or re-apply EXPIRE explicitly.',
    code: 'SET sess:1 data EX 300\nSET sess:1 rotated      # TTL gone!\nSET sess:1 rotated KEEPTTL  # TTL kept',
    tip: 'This default is the root of both immortal-session and surprise-expiry bugs.',
  },
  {
    id: 'rf-5',
    category: 'Strings & TTL',
    difficulty: 'Mid',
    question: 'How do you implement an atomic counter for 10k concurrent clients?',
    answer:
      'INCRBY key 1 (or INCR/DECR family). The read-modify-write happens inside one serial command execution, so no increment can be lost. GET+SET from app code races and loses updates under concurrency.',
    code: 'INCRBY stock -1\nGET stock',
    tip: 'Missing key counts as 0 for INCR — counters self-initialize.',
  },
  {
    id: 'rf-6',
    category: 'Strings & TTL',
    difficulty: 'Junior',
    question: 'What do TTL = -1 and TTL = -2 mean?',
    answer:
      '-1: the key exists but has no expiry (persistent). -2: the key does not exist (including just-expired). PTTL is the millisecond version of TTL.',
    code: 'TTL persistent-key   # (integer) -1\nTTL missing-key      # (integer) -2',
    tip: 'Distinguish "no deadline" from "no key" when debugging expiry behaviour.',
  },
  {
    id: 'rf-7',
    category: 'Strings & TTL',
    difficulty: 'Senior',
    question: 'How does Redis expire keys without a timer per key?',
    answer:
      'Deadlines live in a parallel expires dict. Lazily: any access to a due key deletes it and reports a miss (exact semantics). Actively: ~10×/sec the server samples keys from the expires dict, deletes due ones, and repeats while >25% of a sample was expired (time-budgeted). The sampler only bounds memory; reads never see stale keys.',
    tip: 'Correctness is lazy; memory reclamation is statistical.',
  },
  {
    id: 'rf-8',
    category: 'Hashes, Lists & Sets',
    difficulty: 'Junior',
    question: 'HSET returned 0 for a field write. Did the write fail?',
    answer:
      'No. HSET returns the count of NEW fields created. Updating an existing field\u2019s value succeeds and contributes 0 to the count. Use HSETNX when you want create-only semantics.',
    code: 'HSET user:1 name Ada   # (integer) 1 — new field\nHSET user:1 name Grace # (integer) 0 — updated',
    tip: 'Same convention as SADD (new members) and ZADD (new members).',
  },
  {
    id: 'rf-9',
    category: 'Hashes, Lists & Sets',
    difficulty: 'Mid',
    question: 'FIFO queue on lists: which commands pair, and why not the reverse?',
    answer:
      'LPUSH (enqueue at head) + RPOP (dequeue at tail) gives FIFO. LPUSH appends each value at the head in argument order; RPOP takes the oldest (tail). LPUSH+LPOP is LIFO (stack). The reliable-queue upgrade: BLMOVE from queue to a processing list and ack by deleting after success (at-least-once).',
    code: 'LPUSH jobs a b c   # head→tail: c b a\nRPOP jobs           # "a" — oldest first',
    tip: 'Plain pop-then-process is at-most-once: crash after pop loses the job.',
  },
  {
    id: 'rf-10',
    category: 'Hashes, Lists & Sets',
    difficulty: 'Mid',
    question: 'Why is SMEMBERS order not insertion order (usually)?',
    answer:
      'Sets are unordered by contract. Hashtable iteration order depends on hash seeds and resize history — never guaranteed. Intset-encoded integer sets happen to iterate sorted, which is an encoding accident. Sort client-side for display; use lists/zsets when order matters.',
    tip: 'Any UI or logic depending on set iteration order is a latent bug.',
  },
  {
    id: 'rf-11',
    category: 'Hashes, Lists & Sets',
    difficulty: 'Senior',
    question: 'Hash vs one string key per field — decision rule?',
    answer:
      'Hash when fields share lifecycle/TTL and are mostly read or written together (profile, product, session): one key, one round trip, atomic multi-field writes, ~90 fewer bytes per field of key overhead. Separate keys when fields need independent TTLs or wildly different access rates. HTML: JSON-blob strings only win for whole-object reads with no partial updates.',
    tip: 'Per-field TTL is impossible inside a hash — that requirement alone forces separate keys.',
  },
  {
    id: 'rf-12',
    category: 'Sorted Sets',
    difficulty: 'Mid',
    question: 'How is a sorted set implemented, and why two structures?',
    answer:
      'A dict maps member→score for O(1) ZSCORE/ZINCRBY, and a skiplist maintains (score, member) order for ZRANGE/ZRANK/ZCOUNT in O(log N). Each write updates both atomically. Small sets (≤128 members) use a listpack instead of dict+skiplist.',
    code: 'ZADD lb 1500 ada 2300 grace\nZRANK lb ada        # (integer) 0',
    tip: 'The skiplist\u2019s span counts are what make rank queries logarithmic.',
  },
  {
    id: 'rf-13',
    category: 'Sorted Sets',
    difficulty: 'Junior',
    question: 'Two members tie on score. Which ranks first in ZRANGE?',
    answer:
      'The lexicographically smaller member (byte order) ranks first ascending. ZRANGE … REV reverses score and member order together. Ties are deterministic but unrelated to insertion time.',
    code: 'ZADD lb 100 bob 100 alice\nZRANGE lb 0 -1   # alice, bob',
    tip: 'Never use zset order for "who reached this score first" — store timestamps as scores instead.',
  },
  {
    id: 'rf-14',
    category: 'Sorted Sets',
    difficulty: 'Senior',
    question: 'Leaderboard page 500 (ZRANGE 5000 5009) feels slow. Why, and what\u2019s the fix?',
    answer:
      'ZRANGE by rank walks the skiplist from the head — offset pagination is O(offset) even though rank lookup is O(log N) via spans for a single member. Deep pages still traverse. Fixes: paginate by score windows (ZRANGEBYSCORE with the last score as cursor), or materialize top-N pages into a list refreshed on writes.',
    tip: 'Rank-of-member is logarithmic; rank-range deep pages are linear walks.',
  },
  {
    id: 'rf-15',
    category: 'Sorted Sets',
    difficulty: 'Mid',
    question: 'Sliding-window rate limiter with a sorted set — sketch it.',
    answer:
      'ZADD rl:{user} {now_ms} {request_uuid} per request; ZREMRANGEBYSCORE rl:{user} -inf (now−window); ZCARD gives the exact count in the trailing window; reject above limit. Wrap check+add in Lua for atomicity. Memory is O(requests in window) — the price of exactness vs fixed-window counters.',
    code: 'ZADD rl:u42 1718000000000 req-9f2\nZREMRANGEBYSCORE rl:u42 -inf 1717999940000\nZCARD rl:u42',
    tip: 'Prune on every check, or dead members accumulate between checks.',
  },
  {
    id: 'rf-16',
    category: 'Persistence & Eviction',
    difficulty: 'Mid',
    question: 'RDB vs AOF: what does each guarantee on crash?',
    answer:
      'RDB: you lose everything since the last snapshot (fork+COW binary dump; fast restart). AOF appendfsync everysec: ~≤1s of acknowledged writes lost on OS/power failure; always: zero loss at sync-write latency. Redis 7 multi-part AOF = RDB-format base + incremental tail — usually enable AOF alone and get both.',
    code: '# redis.conf\nappendonly yes\nappendfsync everysec\nsave ""',
    tip: 'Persistence on one node ≠ zero-loss across replica promotion (needs WAITAOF-style sync).',
  },
  {
    id: 'rf-17',
    category: 'Persistence & Eviction',
    difficulty: 'Senior',
    question: 'Why can BGSAVE spike memory on a busy Redis?',
    answer:
      'Fork shares pages copy-on-write, but every page the parent dirties during the child\u2019s write is duplicated. Under heavy write churn during a long snapshot, RSS grows toward dataset + dirty pages — and fork can fail outright on overcommit-disabled kernels. Fork latency is a capacity metric (INFO persistence).',
    tip: 'Size hosts for dataset + write-churn-during-fork, not dataset alone.',
  },
  {
    id: 'rf-18',
    category: 'Persistence & Eviction',
    difficulty: 'Senior',
    question: 'allkeys-lru vs volatile-lru — when does the choice bite?',
    answer:
      'Volatile policies only evict keys WITH TTLs; persistent keys are untouchable (and if none are volatile, writes OOM-error). allkeys-* treats every key as cache. Bite case: mixed instance (sessions/queues + cache) under allkeys-lru evicts production state during cache churn. Rule: mixed data → volatile-* or separate instances; pure cache → allkeys-*.',
    tip: 'LRU/LFU here are sampled approximations (default 5 keys), updated on access.',
  },
  {
    id: 'rf-19',
    category: 'Persistence & Eviction',
    difficulty: 'Mid',
    question: 'What is OBJECT ENCODING and why check it before tuning?',
    answer:
      'It reports the physical encoding of a key (int/embstr/raw string; listpack/hashtable hash; intset/hashtable set; quicklist list; listpack/skiplist zset). Most memory/latency surprises are encoding stories: a listpack hash at 5,000 entries makes HGET a linear scan; an intset flipping to hashtable after one string member changes cost profiles. Diagnose first, tune second.',
    code: 'OBJECT ENCODING tags:user:7\nMEMORY USAGE tags:user:7',
    tip: 'Upgrades are automatic and mostly one-way — check before assuming symmetry.',
  },
  {
    id: 'rf-20',
    category: 'Cache Patterns',
    difficulty: 'Senior',
    question: 'Breakdown vs avalanche vs penetration — match each to its fix.',
    answer:
      'Penetration (missing keys reach DB): negative caching with short TTL, or Bloom filter. Breakdown (one hot key expires → stampede): single-flight rebuild lock (SET NX) + serve stale. Avalanche (mass synchronized expiry): per-key TTL jitter. Each failure mode has a distinct signature and a distinct fix — naming them correctly is half the interview.',
    code: 'SET lock:product:42 1 NX EX 10   # single-flight rebuild\nSET product:404 __NULL__ EX 60    # negative entry',
    tip: 'Uniform TTLs are a scheduled avalanche.',
  },
  {
    id: 'rf-21',
    category: 'Cache Patterns',
    difficulty: 'Mid',
    question: 'How does negative caching go wrong?',
    answer:
      'If the null entry\u2019s TTL is long and the key is created right after, users see 404s until it expires. Keep negative TTLs short (~60s) and delete the sentinel on legitimate writes of that id. At scale, a Bloom filter in front avoids caching negatives at all.',
    tip: 'Negative entries are a penetration shield with a freshness price — size the TTL deliberately.',
  },
  {
    id: 'rf-22',
    category: 'Cache Patterns',
    difficulty: 'Senior',
    question: 'Probabilistic early refresh (PER) — what problem does it solve?',
    answer:
      'Hot-key expiry stampedes happen at the worst moment — under load. PER refreshes a key slightly before expiry with probability growing as expiry approaches (β·δ·dT from the stampede literature), so rebuilds happen early and spread out. Combined with stale serving during rebuild, peak DB load flattens dramatically.',
    tip: 'Refresh before the cliff, probabilistically — not at it, deterministically.',
  },
  {
    id: 'rf-23',
    category: 'Core Engine',
    difficulty: 'Staff',
    question: 'Pub/sub vs Streams — the one-question filter?',
    answer:
      'Ask: "can this message be lost?" If loss is acceptable (presence, hints, live counters where state lives elsewhere), pub/sub: zero storage, instant fan-out. If loss corrupts state (jobs, payments, chat history), Streams with consumer groups (PEL + ack) or durable tasks in a primary store. Pub/sub delivered to zero subscribers is gone forever.',
    code: 'PUBLISH presence:u42 online   # (integer) 0 → gone\nHSET presence:u42 state online   # durable truth lives here',
    tip: 'Pub/sub carries hints; durable structures carry truth.',
  },
  {
    id: 'rf-24',
    category: 'Cache Patterns',
    difficulty: 'Staff',
    question: 'Fixed-window INCR+EXPIRE limiter admits 2× at the boundary. Your upgrade path?',
    answer:
      'Options by cost: sliding-window counter (weighted previous bucket — O(1) memory, smooth, tiny approximation error); sliding-window log in a zset (exact, O(requests) memory + prune per check); token bucket (hash with tokens/last-refill, allows controlled bursts). All need the check+increment atomic (Lua), and expiry set exactly once at window creation.',
    code: `# sliding log sketch
ZADD rl:u42 {now_ms} {req-id}
ZREMRANGEBYSCORE rl:u42 -inf {now_ms - 60000}
ZCARD rl:u42`,
    tip: 'The atomicity (Lua) matters more than which algorithm you pick.',
  },
];
