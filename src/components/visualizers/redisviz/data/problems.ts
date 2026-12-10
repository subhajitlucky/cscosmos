import {
  getLiveEntry,
  sortedZset,
  type RedisStoreState,
} from '../lib/redisStore';

export type RedisProblemCategory =
  | 'Strings & TTL'
  | 'Hashes'
  | 'Lists & Queues'
  | 'Sets & Relations'
  | 'Sorted Sets & Rankings'
  | 'Expiry, Limits & Patterns';

export interface RedisProblem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Intermediate' | 'Advanced' | 'Expert';
  category: RedisProblemCategory;
  description: string;
  expectedOutput: string;
  /** Commands preloaded into the console store before the attempt. */
  setup: string[];
  initialCode: string;
  hint: string;
  /** Full solution command(s), run after setup; must make validate() pass. */
  solution: string;
  validate: (store: RedisStoreState, now: number) => { valid: boolean; message?: string };
}

function strVal(store: RedisStoreState, key: string, now: number): string | undefined {
  const e = getLiveEntry(store, key, now);
  return e && e.value.type === 'string' ? e.value.value : undefined;
}
function hashVal(store: RedisStoreState, key: string, field: string, now: number): string | undefined {
  const e = getLiveEntry(store, key, now);
  return e && e.value.type === 'hash' ? e.value.value.get(field) : undefined;
}
function listVal(store: RedisStoreState, key: string, now: number): string[] | undefined {
  const e = getLiveEntry(store, key, now);
  return e && e.value.type === 'list' ? [...e.value.value] : undefined;
}
function setVal(store: RedisStoreState, key: string, now: number): Set<string> | undefined {
  const e = getLiveEntry(store, key, now);
  return e && e.value.type === 'set' ? new Set(e.value.value) : undefined;
}
function zsetVal(store: RedisStoreState, key: string, now: number): Map<string, number> | undefined {
  const e = getLiveEntry(store, key, now);
  return e && e.value.type === 'zset' ? e.value.value : undefined;
}
function ttlWithin(store: RedisStoreState, key: string, now: number, targetMs: number, toleranceMs = 1500): boolean {
  const e = getLiveEntry(store, key, now);
  return !!e && e.expiresAt !== null && Math.abs(e.expiresAt - now - targetMs) <= toleranceMs;
}
function eqSet(a: Set<string> | undefined, expected: string[]): boolean {
  return !!a && a.size === expected.length && expected.every((m) => a.has(m));
}
function eqList(a: string[] | undefined, expected: string[]): boolean {
  return !!a && a.length === expected.length && expected.every((v, i) => a[i] === v);
}

export const REDIS_PROBLEMS: RedisProblem[] = [
  // Strings & TTL
  {
    id: 'rp-1',
    title: 'Session Token With a Deadline',
    difficulty: 'Easy',
    category: 'Strings & TTL',
    description: 'Store "user42" at key sess:tok1 with a 5-minute TTL, in a single atomic command.',
    expectedOutput: 'GET sess:tok1 → "user42" with TTL ≈ 300 seconds',
    setup: [],
    initialCode: 'SET sess:tok1 ',
    hint: 'SET supports EX seconds: SET key value EX 300 — one round trip, no separate EXPIRE call.',
    solution: 'SET sess:tok1 user42 EX 300',
    validate: (store, now) =>
      strVal(store, 'sess:tok1', now) === 'user42' && ttlWithin(store, 'sess:tok1', now, 300_000)
        ? { valid: true }
        : { valid: false, message: 'Expected sess:tok1 = "user42" with a ~300s TTL. Use SET ... EX 300.' },
  },
  {
    id: 'rp-2',
    title: 'Atomic Visitor Counter',
    difficulty: 'Easy',
    category: 'Strings & TTL',
    description: 'The visit counter starts at 41. Increment it atomically to 42 — thousands of clients will do this concurrently, so GET+SET (read-modify-write in app code) will lose counts.',
    expectedOutput: 'GET visits → "42"',
    setup: ['SET visits 41'],
    initialCode: '',
    hint: 'INCR increments in one server-side step — no race window.',
    solution: 'INCR visits',
    validate: (store, now) =>
      strVal(store, 'visits', now) === '42'
        ? { valid: true }
        : { valid: false, message: 'Expected visits = "42". Use INCR visits (atomic), not GET+SET.' },
  },
  {
    id: 'rp-3',
    title: 'Lock Only If Free',
    difficulty: 'Intermediate',
    category: 'Strings & TTL',
    description: 'lock:job is held by owner-a with a 60s TTL. Try to take the lock for owner-b WITHOUT overwriting the holder. Your SET must fail to write (NX) and leave the key intact.',
    expectedOutput: 'GET lock:job still → "owner-a"',
    setup: ['SET lock:job owner-a EX 60'],
    initialCode: 'SET lock:job owner-b ',
    hint: 'SET ... NX EX 60 only writes when the key is absent — here it must return (nil) and change nothing.',
    solution: 'SET lock:job owner-b NX EX 60',
    validate: (store, now) =>
      strVal(store, 'lock:job', now) === 'owner-a'
        ? { valid: true }
        : { valid: false, message: 'The lock was overwritten. Use SET ... NX so an existing key is never replaced.' },
  },
  // Hashes
  {
    id: 'rp-4',
    title: 'Build a User Profile Hash',
    difficulty: 'Easy',
    category: 'Hashes',
    description: 'Create the profile record user:7 as ONE hash with fields name=Ada, city=Pune, plan=pro — using a single HSET command with multiple field/value pairs.',
    expectedOutput: 'HGETALL user:7 → name Ada, city Pune, plan pro',
    setup: [],
    initialCode: 'HSET user:7 ',
    hint: 'HSET key field value [field value ...] writes many fields in one atomic call.',
    solution: 'HSET user:7 name Ada city Pune plan pro',
    validate: (store, now) =>
      hashVal(store, 'user:7', 'name', now) === 'Ada' &&
      hashVal(store, 'user:7', 'city', now) === 'Pune' &&
      hashVal(store, 'user:7', 'plan', now) === 'pro'
        ? { valid: true }
        : { valid: false, message: 'Expected hash user:7 with name=Ada, city=Pune, plan=pro.' },
  },
  {
    id: 'rp-5',
    title: 'Atomic Login Counter In-Record',
    difficulty: 'Easy',
    category: 'Hashes',
    description: 'user:7 already exists with logins=41. Bump the logins FIELD by 1 without touching other fields, atomically.',
    expectedOutput: 'HGET user:7 logins → "42"',
    setup: ['HSET user:7 name Ada logins 41'],
    initialCode: '',
    hint: 'HINCRBY key field delta increments a numeric field in place.',
    solution: 'HINCRBY user:7 logins 1',
    validate: (store, now) =>
      hashVal(store, 'user:7', 'logins', now) === '42' && hashVal(store, 'user:7', 'name', now) === 'Ada'
        ? { valid: true }
        : { valid: false, message: 'Expected logins=42 with name intact. Use HINCRBY user:7 logins 1.' },
  },
  {
    id: 'rp-6',
    title: 'Upgrade Plan, Keep the Counter',
    difficulty: 'Intermediate',
    category: 'Hashes',
    description: 'user:7 has plan=free and logins=9. Change ONLY the plan to pro. The logins field must survive untouched — rewriting the whole record from app memory would risk losing it.',
    expectedOutput: 'plan → "pro", logins still "9"',
    setup: ['HSET user:7 plan free logins 9'],
    initialCode: '',
    hint: 'HSET on a single existing field updates just that field; other fields are preserved.',
    solution: 'HSET user:7 plan pro',
    validate: (store, now) =>
      hashVal(store, 'user:7', 'plan', now) === 'pro' && hashVal(store, 'user:7', 'logins', now) === '9'
        ? { valid: true }
        : { valid: false, message: 'Expected plan=pro AND logins=9. Update the single field with HSET.' },
  },
  // Lists & Queues
  {
    id: 'rp-7',
    title: 'Enqueue Behind Existing Work',
    difficulty: 'Easy',
    category: 'Lists & Queues',
    description: 'The jobs queue already holds welcome-email (waiting). Enqueue invoice-gen so it is processed AFTER welcome-email by a consumer that pops from the right (RPOP).',
    expectedOutput: 'LRANGE jobs 0 -1 → invoice-gen (head) … welcome-email (tail)',
    setup: ['LPUSH jobs welcome-email'],
    initialCode: '',
    hint: 'Consumers RPOP from the tail, so new work must enter at the head: LPUSH jobs invoice-gen.',
    solution: 'LPUSH jobs invoice-gen',
    validate: (store, now) =>
      eqList(listVal(store, 'jobs', now), ['invoice-gen', 'welcome-email'])
        ? { valid: true }
        : { valid: false, message: 'Expected list [invoice-gen, welcome-email] head→tail. Use LPUSH for FIFO with RPOP consumers.' },
  },
  {
    id: 'rp-8',
    title: 'Consume the Oldest Job',
    difficulty: 'Intermediate',
    category: 'Lists & Queues',
    description: 'jobs currently reads (head→tail): c, b, a. Consume the OLDEST job (the tail) so the queue becomes c, b.',
    expectedOutput: 'After consuming: LRANGE jobs 0 -1 → c, b',
    setup: ['LPUSH jobs a b c'],
    initialCode: '',
    hint: 'Oldest sits at the tail: RPOP removes it. (LPOP would take the newest — that\u2019s a stack.)',
    solution: 'RPOP jobs',
    validate: (store, now) =>
      eqList(listVal(store, 'jobs', now), ['c', 'b'])
        ? { valid: true }
        : { valid: false, message: 'Expected remaining [c, b]. The oldest job is at the tail — RPOP it.' },
  },
  {
    id: 'rp-9',
    title: 'Blocking Pop Wins the Job',
    difficulty: 'Intermediate',
    category: 'Lists & Queues',
    description: 'A job "urgent-1" is waiting in queue jobs. Consume it with a BLOCKING pop (timeout 5s), the way idle workers should wait instead of polling.',
    expectedOutput: 'Queue empty afterwards (the job was BLPOPped)',
    setup: ['LPUSH jobs urgent-1'],
    initialCode: 'BLPOP jobs ',
    hint: 'BLPOP key timeout — returns [key, element] immediately when an element is present.',
    solution: 'BLPOP jobs 5',
    validate: (store, now) =>
      (listVal(store, 'jobs', now)?.length ?? 0) === 0
        ? { valid: true }
        : { valid: false, message: 'Expected jobs to be drained. Use BLPOP jobs 5 to consume the waiting job.' },
  },
  // Sets & Relations
  {
    id: 'rp-10',
    title: 'Posts With Both Tags',
    difficulty: 'Easy',
    category: 'Sets & Relations',
    description: 'tag:redis = {p1, p4} and tag:postgres = {p4, p9} already exist. Materialize the intersection into a new set both:tags using the STORE variant (result must be a real key, not just a reply).',
    expectedOutput: 'both:tags = {p4}',
    setup: ['SADD tag:redis p1 p4', 'SADD tag:postgres p4 p9'],
    initialCode: '',
    hint: 'SINTERSTORE destination key [key ...] writes the intersection to a new key.',
    solution: 'SINTERSTORE both:tags tag:redis tag:postgres',
    validate: (store, now) =>
      eqSet(setVal(store, 'both:tags', now), ['p4'])
        ? { valid: true }
        : { valid: false, message: 'Expected both:tags = {p4}. Use SINTERSTORE both:tags tag:redis tag:postgres.' },
  },
  {
    id: 'rp-11',
    title: 'Friends Who Are Online',
    difficulty: 'Intermediate',
    category: 'Sets & Relations',
    description: 'online:now = {u1, u2, u3}; friends:u1 = {u2, u9}. Compute friends:online:u1 = friends of u1 who are currently online, as a stored set.',
    expectedOutput: 'friends:online:u1 = {u2}',
    setup: ['SADD online:now u1 u2 u3', 'SADD friends:u1 u2 u9'],
    initialCode: '',
    hint: 'Intersection again — SINTERSTORE with the two source sets, destination first.',
    solution: 'SINTERSTORE friends:online:u1 friends:u1 online:now',
    validate: (store, now) =>
      eqSet(setVal(store, 'friends:online:u1', now), ['u2'])
        ? { valid: true }
        : { valid: false, message: 'Expected friends:online:u1 = {u2}. SINTERSTORE it from friends:u1 and online:now.' },
  },
  {
    id: 'rp-12',
    title: 'Strip Banned Tags',
    difficulty: 'Intermediate',
    category: 'Sets & Relations',
    description: 'post:tags = {spam, curated, featured}; banned:tags = {spam}. Produce post:tags:clean = post tags minus banned tags, as a stored set. Do not modify the originals.',
    expectedOutput: 'post:tags:clean = {curated, featured}',
    setup: ['SADD post:tags spam curated featured', 'SADD banned:tags spam'],
    initialCode: '',
    hint: 'SDIFFSTORE destination firstset [otherset ...] computes first minus rest into a new key.',
    solution: 'SDIFFSTORE post:tags:clean post:tags banned:tags',
    validate: (store, now) =>
      eqSet(setVal(store, 'post:tags:clean', now), ['curated', 'featured']) &&
      eqSet(setVal(store, 'post:tags', now), ['spam', 'curated', 'featured'])
        ? { valid: true }
        : { valid: false, message: 'Expected post:tags:clean = {curated, featured} with originals intact. Use SDIFFSTORE.' },
  },
  // Sorted Sets & Rankings
  {
    id: 'rp-13',
    title: 'Seed the Leaderboard',
    difficulty: 'Easy',
    category: 'Sorted Sets & Rankings',
    description: 'Create leaderboard game:42 with ada=1500, grace=2300, linus=1800 in ONE ZADD command (score/member pairs).',
    expectedOutput: 'ZRANGE game:42 0 -1 WITHSCORES → ada 1500, linus 1800, grace 2300',
    setup: [],
    initialCode: 'ZADD game:42 ',
    hint: 'ZADD key score member [score member ...] — scores first, then members, alternating.',
    solution: 'ZADD game:42 1500 ada 2300 grace 1800 linus',
    validate: (store, now) => {
      const z = zsetVal(store, 'game:42', now);
      return z && z.get('ada') === 1500 && z.get('grace') === 2300 && z.get('linus') === 1800
        ? { valid: true }
        : { valid: false, message: 'Expected ada=1500, grace=2300, linus=1800. Use one multi-pair ZADD.' };
    },
  },
  {
    id: 'rp-14',
    title: 'Stage a Comeback',
    difficulty: 'Easy',
    category: 'Sorted Sets & Rankings',
    description: 'ada (1500) trails linus (1800) on game:42. Give ada +300 points atomically so she ties/pulls even — without rewriting anyone else\u2019s score.',
    expectedOutput: 'ada = 1800 (ZSCORE game:42 ada)',
    setup: ['ZADD game:42 1500 ada 1800 linus'],
    initialCode: '',
    hint: 'ZINCRBY key delta member increments atomically — no read-modify-write.',
    solution: 'ZINCRBY game:42 300 ada',
    validate: (store, now) => {
      const z = zsetVal(store, 'game:42', now);
      return z && z.get('ada') === 1800 && z.get('linus') === 1800
        ? { valid: true }
        : { valid: false, message: 'Expected ada=1800, linus unchanged at 1800. Use ZINCRBY game:42 300 ada.' };
    },
  },
  {
    id: 'rp-15',
    title: 'Purge Everything Below the Podium',
    difficulty: 'Advanced',
    category: 'Sorted Sets & Rankings',
    description: 'Leaderboard lb has a=10, b=20, c=30, d=40. Remove everyone BELOW the top 2 (i.e. keep only c and d) with a single rank-range removal.',
    expectedOutput: 'lb afterwards = {c: 30, d: 40}',
    setup: ['ZADD lb 10 a 20 b 30 c 40 d'],
    initialCode: '',
    hint: 'Ranks are 0-based ascending: the bottom two are ranks 0..1. ZREMRANGEBYRANK lb 0 1 deletes them in one call.',
    solution: 'ZREMRANGEBYRANK lb 0 1',
    validate: (store, now) => {
      const z = zsetVal(store, 'lb', now);
      const ordered = z ? sortedZset(z).map(([m]) => m) : [];
      return ordered.length === 2 && ordered[0] === 'c' && ordered[1] === 'd'
        ? { valid: true }
        : { valid: false, message: 'Expected only c and d remaining. Use ZREMRANGEBYRANK lb 0 1.' };
    },
  },
  // Expiry, Limits & Patterns
  {
    id: 'rp-16',
    title: 'OTP With a Deadline',
    difficulty: 'Easy',
    category: 'Expiry, Limits & Patterns',
    description: 'Store the one-time code 2291 at otp:555 so it self-destructs after 5 minutes — set value and expiry in ONE command (a separate EXPIRE leaves an immortal-code window if the app crashes between calls).',
    expectedOutput: 'otp:555 = "2291" with TTL ≈ 300s',
    setup: [],
    initialCode: 'SET otp:555 ',
    hint: 'SET key value EX 300 — atomic value+deadline.',
    solution: 'SET otp:555 2291 EX 300',
    validate: (store, now) =>
      strVal(store, 'otp:555', now) === '2291' && ttlWithin(store, 'otp:555', now, 300_000)
        ? { valid: true }
        : { valid: false, message: 'Expected otp:555 = "2291" with ~300s TTL from one SET ... EX 300.' },
  },
  {
    id: 'rp-17',
    title: 'Open a Rate-Limit Window',
    difficulty: 'Intermediate',
    category: 'Expiry, Limits & Patterns',
    description: 'Start a per-user fixed-window limiter for user 42: the counter rl:user:42 must exist at 1 AND carry a 60-second expiry. (On the second request you would INCR again — but only the creator sets the expiry.)',
    expectedOutput: 'rl:user:42 = "1" with TTL ≈ 60s',
    setup: [],
    initialCode: '',
    hint: 'INCR creates the key at 1 (expiry unset), then EXPIRE anchors the window. Order matters; expiry exactly once.',
    solution: 'INCR rl:user:42\nEXPIRE rl:user:42 60',
    validate: (store, now) =>
      strVal(store, 'rl:user:42', now) === '1' && ttlWithin(store, 'rl:user:42', now, 60_000)
        ? { valid: true }
        : { valid: false, message: 'Expected rl:user:42 = "1" with ~60s TTL. INCR first, then EXPIRE 60 (only on creation).' },
  },
  {
    id: 'rp-18',
    title: 'Touch the Session (Sliding Expiry)',
    difficulty: 'Advanced',
    category: 'Expiry, Limits & Patterns',
    description: 'Session sess:9 is a hash that expires in 60 seconds. The user just made an authenticated request — slide the session expiry to a full 30 minutes from now WITHOUT touching the hash fields.',
    expectedOutput: 'sess:9 hash intact, TTL ≈ 1800s',
    setup: ['HSET sess:9 user 42 role admin', 'EXPIRE sess:9 60'],
    initialCode: '',
    hint: 'EXPIRE resets the deadline on any key type — hashes included. Fields stay untouched.',
    solution: 'EXPIRE sess:9 1800',
    validate: (store, now) =>
      hashVal(store, 'sess:9', 'user', now) === '42' && ttlWithin(store, 'sess:9', now, 1800_000)
        ? { valid: true }
        : { valid: false, message: 'Expected sess:9 fields intact with ~1800s TTL. Re-EXPIRE the key (touch), don\u2019t rewrite fields.' },
  },
];
