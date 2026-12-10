export interface RedisCheatSheetRecipe {
  title: string;
  description: string;
  code: string;
  pitfall?: string;
}

export interface RedisCheatSheetSection {
  id: string;
  title: string;
  subtitle: string;
  recipes: RedisCheatSheetRecipe[];
}

export const REDIS_CHEATSHEET: RedisCheatSheetSection[] = [
  {
    id: 'generic-keyspace',
    title: '1. Generic & Keyspace Commands',
    subtitle: 'Lifecycle, discovery and expiry controls that apply to every type.',
    recipes: [
      {
        title: 'Set with expiry + conditional write',
        description: 'The atomic primitive behind locks, OTPs, and idempotency keys.',
        code: `SET lock:order-77 done NX EX 30
SET sess:9 {json} EX 900`,
        pitfall: 'Plain SET clears any existing TTL — pass KEEPTTL when rotating values.',
      },
      {
        title: 'Expiry controls',
        description: 'TTL\u2019s -1 (persistent) / -2 (missing) protocol and deadline management.',
        code: `EXPIRE sess:9 900     # slide a session deadline
TTL sess:9            # seconds left (ceil)
PERSIST sess:9        # drop the deadline`,
      },
      {
        title: 'Existence, type, deletion',
        description: 'Cheap probes before expensive reads.',
        code: `EXISTS user:7
TYPE user:7
DEL user:7 user:8`,
      },
      {
        title: 'Iterate the keyspace safely',
        description: 'SCAN is incremental and non-blocking; KEYS is a full-scan stall.',
        code: `SCAN 0 MATCH user:*:profile COUNT 100
# repeat with returned cursor until 0`,
        pitfall: 'KEYS * in production = self-inflicted outage. ALWAYS SCAN.',
      },
    ],
  },
  {
    id: 'strings',
    title: '2. Strings & Counters',
    subtitle: 'Cache values, atomic counters, appends and bitmap-adjacent patterns.',
    recipes: [
      {
        title: 'Atomic counters',
        description: 'Single-command read-modify-write — the race-free counter.',
        code: `INCR pageviews:home
INCRBY stock -1
DECRBY quota:user:42 5`,
      },
      {
        title: 'Float counters',
        description: 'INCRBYFLOAT for money-ish accumulators (prefer integer cents for exactness).',
        code: `INCRBYFLOAT revenue:today 19.99
# (bulk) "1234.56"`,
        pitfall: 'Float64 rounding: use integer minor units (cents) for money.',
      },
      {
        title: 'Append & length',
        description: 'APPEND grows a string (creating it if needed); note encoding flips from int.',
        code: `APPEND log:session:9 "event-1;"
STRLEN log:session:9`,
      },
      {
        title: 'Bulk fetch (MGET)',
        description: 'One round trip for many string keys; (nil) per missing key.',
        code: 'MGET product:1 product:2 product:3',
      },
    ],
  },
  {
    id: 'hashes',
    title: '3. Hashes',
    subtitle: 'Records with field-addressable atomic updates.',
    recipes: [
      {
        title: 'Write a whole record at once',
        description: 'Multi-pair HSET is atomic per call; reply counts NEW fields.',
        code: 'HSET user:1001 name Ada city Pune plan pro',
      },
      {
        title: 'Field reads & increments',
        description: 'Surgical reads and in-record counters.',
        code: `HGET user:1001 city
HINCRBY user:1001 logins 1`,
      },
      {
        title: 'Whole-record read (bounded!)',
        description: 'HGETALL is O(fields) — fine for profiles, dangerous for mega-hashes.',
        code: 'HGETALL user:1001',
        pitfall: 'Never HGETALL a hash you can\u2019t bound — HGET the fields you need.',
      },
      {
        title: 'Create-only field + delete field',
        description: 'HSETNX for claim-once fields; deleting the last field deletes the key.',
        code: `HSETNX coupon:42 claimedBy u1001
HDEL user:1001 plan`,
      },
    ],
  },
  {
    id: 'lists-sets',
    title: '4. Lists & Sets',
    subtitle: 'Queues/stacks at the ends; uniqueness and algebra for relations.',
    recipes: [
      {
        title: 'FIFO job queue',
        description: 'LPUSH to enqueue, RPOP/BLPOP to consume oldest-first.',
        code: `LPUSH jobs email-1 email-2
BLPOP jobs 5            # blocks efficiently, returns [key, value]`,
        pitfall: 'Plain pop-then-process is at-most-once — use a processing list for reliability.',
      },
      {
        title: 'Bounded recent-items window',
        description: 'Push + trim keeps only the newest N (feeds, activity).',
        code: `LPUSH activity:u42 "login"
LTRIM activity:u42 0 99`,
      },
      {
        title: 'Tag algebra in one round trip',
        description: 'Intersection/union/difference computed next to the data.',
        code: `SINTER  tag:redis tag:postgres
SUNION  tag:redis tag:golang
SDIFF   tag:redis tag:deprecated`,
      },
      {
        title: 'Membership oracle',
        description: 'O(1) has-tag / is-friend / is-banned checks.',
        code: `SISMEMBER banned:users u1001   # (integer) 1`,
      },
    ],
  },
  {
    id: 'sorted-sets',
    title: '5. Sorted Sets',
    subtitle: 'Leaderboards, sliding windows, priority queues — score-ordered everything.',
    recipes: [
      {
        title: 'Seed + read a leaderboard',
        description: 'ZADD pairs, ZRANGE/ZREVRANGE for podiums with scores.',
        code: `ZADD game:42 1500 ada 2300 grace 1800 linus
ZREVRANGE game:42 0 2 WITHSCORES`,
      },
      {
        title: 'Atomic score bump & rank lookup',
        description: 'ZINCRBY moves the member in the skiplist atomically; ZRANK is O(log N).',
        code: `ZINCRBY game:42 300 ada
ZRANK game:42 ada`,
      },
      {
        title: 'Sliding-window log (exact limiter)',
        description: 'Timestamped members + prune + count = exact trailing-window rate.',
        code: `ZADD rl:u42 1718000000000 req-uuid
ZREMRANGEBYSCORE rl:u42 -inf 1717999940000
ZCARD rl:u42`,
      },
      {
        title: 'Range by score (cursor pagination)',
        description: 'Paginate deep leaderboards by score window instead of offsets.',
        code: `ZRANGEBYSCORE lb (1800 +inf WITHSCORES LIMIT 0 10`,
        pitfall: 'Offset ZRANGE deep pages still walk the skiplist — prefer score cursors.',
      },
    ],
  },
  {
    id: 'patterns',
    title: '6. Production Patterns',
    subtitle: 'Write-ahead discipline: atomic expiry, single-flight rebuilds, jittered caches.',
    recipes: [
      {
        title: 'Cache-aside with jitter + negative entry',
        description: 'The three mitigations in four lines: TTL jitter, null caching, short negative TTL.',
        code: `SET product:42 {json} EX 3877        # 3600 + jitter
SET product:404 __NULL__ EX 60     # penetration shield`,
      },
      {
        title: 'Single-flight rebuild lock',
        description: 'One winner reloads a hot key; others serve stale or wait briefly.',
        code: `SET lock:product:42 1 NX EX 10
# winner: DB.load → SET product:42 ... → DEL lock:product:42`,
      },
      {
        title: 'Fixed-window limiter (atomic)',
        description: 'INCR + expire-once, ideally inside one Lua script to close the creation race.',
        code: `local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
return n`,
      },
      {
        title: 'Session touch (sliding expiry)',
        description: 'Refresh deadline on activity; keep an absolute cap field for hard logout.',
        code: `HSET sess:abc user 42 created_at 1718000000
EXPIRE sess:abc 1800   # touch on each authenticated request`,
      },
    ],
  },
];
