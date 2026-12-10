import type { RedisTopic } from './types';

// Topics 6–10: lists, sets, sorted sets, pub/sub, persistence.
export const PART2_TOPICS: RedisTopic[] = [
  {
    id: 'lists-queues',
    topicNumber: 6,
    title: 'Lists as Queues & Stacks (and Blocking Pops)',
    category: 'hashes-lists',
    difficulty: 'Intermediate',
    summary:
      'A list is an ordered sequence with O(1) pushes/pops at both ends (quicklist under the hood). LPUSH+RPOP is a FIFO queue, LPUSH+LPOP a LIFO stack, and BLPOP turns polling into waiting — the three patterns behind most Redis-backed job queues.',
    definition:
      'Lists keep insertion order and allow constant-time operations at both ends: LPUSH/RPUSH insert, LPOP/RPOP remove, LRANGE reads a slice, LINDEX indexes (negatives count from the tail). Physically a list is a quicklist — a doubly linked list of listpack nodes (~8 KB each) — so end operations are O(1) amortized while mid-list edits and huge LRANGEs are linear. BLPOP/BRPOP block the client (releasing the thread to others via the event loop) until an element arrives or a timeout expires.',
    eli5: 'A list is a line of people. Newcomers join at the back (or cut to the front), the front person gets served next. A blocking pop is just saying "wake me when the food arrives" instead of checking every few seconds.',
    realWorldExample: {
      description:
        'An email worker drains a jobs list: producers LPUSH job ids, consumers BLPOP with a timeout — idle workers cost zero CPU, and the moment a job lands a worker wakes instantly. Order is FIFO because producers push left and consumers pop right.',
      setupCommands: ['LPUSH jobs send-mail-1 send-mail-2', 'RPOP jobs', 'BLPOP jobs 0', 'LLEN jobs'],
      explanation:
        'LPUSH with two values ends with send-mail-2 at the head; RPOP takes from the tail, giving send-mail-1 first — FIFO. BLPOP on a non-empty list returns immediately in real Redis.',
    },
    syntaxSteps: [
      { step: 'Enqueue two jobs at the head', code: 'LPUSH jobs send-mail-1 send-mail-2', note: 'Values insert left-to-right; head ends as send-mail-2. Reply = new length.' },
      { step: 'Dequeue FIFO from the tail', code: 'RPOP jobs', note: 'Returns send-mail-1 — push-left/pop-right is the queue discipline.' },
      { step: 'Block-pop with timeout (0 = forever)', code: 'BLPOP jobs 5', note: 'Reply is a 2-element array [key, element], or (nil) on timeout. The thread is free while waiting.' },
      { step: 'Read a bounded window', code: 'LRANGE jobs 0 9', note: 'Negative indexes count from the tail (−1 = last). Always bound ranges on big lists.' },
    ],
    rulesTable: [
      { rule: 'LPUSH+RPOP = queue; LPUSH+LPOP = stack', explanation: 'Which ends you pair decides FIFO vs LIFO. Mixing ends arbitrarily is the #1 list bug.' },
      { rule: 'Blocking beats polling', explanation: 'BLPOP wakes instantly on push and uses no CPU while waiting; poll-loops burn cycles and add latency.' },
      { rule: 'Mid-list ops are O(N)', explanation: 'LINSERT/LREM/LSET away from the ends scan nodes. Lists are end-optimized structures.' },
      { rule: 'Empty list = missing key', explanation: 'Popping the last element deletes the key (TYPE→none, EXISTS→0), same as empty sets/hashes.' },
    ],
    deepDive: {
      title: 'Quicklist: why both ends are fast',
      description:
        'A list is not one giant array (insert-at-head would be O(N)) nor a naive linked list (range reads would crawl node-by-node). The quicklist chains listpack nodes: each node packs up to ~8 KB of elements contiguously, so end operations touch one node (near-O(1) with tiny constants), LRANGE walks nodes but copies packed arrays rather than pointer-chasing per element, and memory stays dense. Node splits/merges are amortized. The practical consequence: push/pop lengths in the millions are fine; full-list LRANGE 0 -1 on a million elements is a 3 MB+ reply assembled on the single thread — bound it.',
      codeSnippet: `> LPUSH jobs a b c
(integer) 3
> LRANGE jobs 0 -1
1) "c"
2) "b"
3) "a"
> RPOP jobs
"a"   # FIFO: first in, first out`,
      warning: 'BLPOP with timeout 0 blocks forever — a stuck consumer holding that connection is fine (thread is free), but a forgotten BLPOP in a script/Lua context can hang the server. Blocking calls are client commands, not script commands.',
    },
    advantages: [
      'O(1) push/pop at both ends → queues, stacks, timelines, recent-items windows',
      'BLPOP gives efficient work distribution with zero polling',
      'Quicklist keeps memory dense (listpack nodes) at millions of elements'
    ],
    disadvantages: [
      'No random-access efficiency in the middle (LINDEX/LSET are linear-ish)',
      'Unbounded LRANGE on huge lists stalls the loop building the reply',
      'At-most-once delivery by default: pop-then-crash loses the job (use reliable pattern: BRPOPLPUSH/atomic move to a processing list)'
    ],
    interviewQuestions: [
      {
        question: 'How do you build a reliable queue on Redis lists so a crashed consumer doesn\u2019t lose jobs?',
        answer:
          'The naive LPUSH/RPOP pair is at-most-once: popped-then-crashed = lost. The standard fix is the reliable-queue pattern: consumers atomically move items from the queue to a per-worker processing list (BLMOVE/RPOPLPUSH), delete from processing only after successful handling, and a reaper requeues items stuck in processing lists past a visibility timeout. That upgrades you to at-least-once with explicit ack.',
      },
      {
        question: 'Why is BLPOP better than polling LLEN in a loop?',
        answer:
          'BLPOP suspends the client without a thread in Redis (event loop serves others) and wakes the instant an element arrives — zero idle CPU, minimal latency. Polling either adds latency (sleep interval) or burns CPU (tight loop), and LLEN polling from many workers creates a thundering herd.',
      },
    ],
    interviewReadyAnswer:
      'Lists are end-optimized sequences on a quicklist of listpacks. The canonical pairings are LPUSH+RPOP for FIFO queues and LPUSH+LPOP for stacks, with BLPOP/BRPOP providing blocking consumption. The production nuance is delivery semantics: naive pop-then-process is at-most-once, so reliable queues layer on an atomic move to a processing list with a visibility-timeout reaper for at-least-once delivery.',
    quickTest: {
      question: 'Producers LPUSH jobs, consumers RPOP. Jobs are processed in which order?',
      codeBlock: 'LPUSH jobs A B C\nRPOP jobs   # returns ?',
      options: [
        { key: 'A', text: 'C — last in, first out (stack)' },
        { key: 'B', text: 'A — first in, first out (queue)' },
        { key: 'C', text: 'Random — lists are unordered' },
        { key: 'D', text: 'B — middle element' },
      ],
      correctAnswer: 'B',
      explanation:
        'LPUSH inserts each value at the head (head ends as C, tail as A). RPOP takes from the tail → A. Push-left/pop-right is FIFO; push-left/pop-left would be LIFO.',
    },
    mentalModel: 'A line of people: join at either end, serve from either end. Blocking pop = "wake me when served".',
    codeSnippet: `> LPUSH jobs send-mail-1 send-mail-2
(integer) 2
> RPOP jobs
"send-mail-1"`,
    takeaways: [
      'End operations are O(1) on quicklist; middle operations and unbounded ranges are not',
      'LPUSH+RPOP = FIFO queue; BLPOP = free, instant wakeup instead of polling',
      'Reliable queues need the processing-list pattern — plain pop is at-most-once',
    ],
    commonPitfall: {
      mistake: 'Consumers RPOP then process; a deploy/crash mid-job silently loses it.',
      fix: 'BLMOVE to a processing list, delete only after success, requeue stuck items after a visibility timeout.',
    },
  },
  {
    id: 'sets-relations',
    topicNumber: 7,
    title: 'Sets: Tags, Membership & Set Algebra',
    category: 'sets-sorted',
    difficulty: 'Intermediate',
    summary:
      'Sets store unique members with O(1) membership and native set algebra — SINTER, SUNION, SDIFF — which turns "posts tagged both redis and postgres" or "friends online now" into single commands instead of application-side joins.',
    definition:
      'A Redis set is an unordered collection of unique strings backed by a hashtable (or intset when all members are small integers). SADD/SREM maintain membership, SISMEMBER tests it in O(1), and SINTER/SUNION/SDIFF compute intersections, unions, and differences server-side in one call. SPOP/SRANDMEMBER sample members; empty sets are deleted automatically.',
    eli5: 'A set is a bag with no duplicates — a marble either is in the bag or it isn\u2019t. Redis can also answer "in both bags?", "in either bag?", "in this bag but not that one?" instantly, without hauling every marble out to count.',
    realWorldExample: {
      description:
        'A blog indexes posts by tag: tag:redis = {p1, p4}, tag:postgres = {p4, p9}. "Posts about both" is SINTER tag:redis tag:postgres → {p4} in one round trip, computed where the data lives.',
      setupCommands: ['SADD tag:redis p1 p4', 'SADD tag:postgres p4 p9', 'SINTER tag:redis tag:postgres', 'SISMEMBER tag:redis p4'],
      explanation:
        'SINTER walks the smallest set and probes the others (O(min-cardinality) hash probes). The answer is exact and ordered-arbitrary — sets promise uniqueness, not order.',
    },
    syntaxSteps: [
      { step: 'Tag two posts', code: 'SADD tag:redis p1 p4', note: 'Reply counts NEW members (duplicates silently ignored).' },
      { step: 'Intersection: posts with both tags', code: 'SINTER tag:redis tag:postgres', note: 'SINTERSTORE/SUNIONSTORE/SDIFFSTORE materialize results into new keys.' },
      { step: 'Membership test', code: 'SISMEMBER tag:redis p4', note: 'O(1) — the set as a perfect "has X?" oracle.' },
      { step: 'Exists in either (union)', code: 'SUNION tag:redis tag:postgres', note: 'Duplicates across sets collapse — sets contain each member once.' },
    ],
    rulesTable: [
      { rule: 'Uniqueness is the contract', explanation: 'Adding an existing member is a no-op (counted as not-added). If you need counts per member, that\u2019s a hash/zset, not a set.' },
      { rule: 'Order is unspecified', explanation: 'SMEMBERS order (hashtable iteration) must never be assumed — sort client-side if display order matters.' },
      { rule: 'Algebra is server-side and O(smaller set)', explanation: 'SINTER probes the smallest set against the rest — one round trip beats fetching both sets to the client.' },
      { rule: 'Empty set deletes the key', explanation: 'Removing the last member removes the key; EXISTS flips to 0. Design alerts accordingly.' },
    ],
    deepDive: {
      title: 'Intset: when members are integers',
      description:
        'Below 512 integer-only members a set uses intset encoding: a sorted array of int16/int32/int64 chosen by the largest member, searched by binary search. It is dramatically more memory-efficient than a hashtable for id collections (user ids, tag ids) and makes SINTER scans cache-friendly. The first non-integer member (or the 513th) triggers a one-way upgrade to hashtable encoding. Practical upshot: model id collections as integer sets where natural (they\u2019re nearly free), and expect SMEMBERS on intsets to come back sorted while hashtable order is arbitrary — don\u2019t build UI logic on either accident.',
      codeSnippet: `> SADD online:now u101 u205 u309
(integer) 3
> SINTER online:now tag:redis
1) "u101"
> SISMEMBER online:now u999
(integer) 0`,
      warning: 'SPOP/SRANDMEMBER randomness is real: never use SRANDMEMBER for pagination or sampling-with-guarantees — use SSAN? (no such thing) — use sorted sets for ranked sampling, or SCAN the set via SSCAN.',
    },
    advantages: [
      'Membership in O(1) with no index maintenance',
      'Set algebra (inter/union/diff) in one round trip — tags, friends, permissions',
      'Intset encoding makes integer-id collections almost free'
    ],
    disadvantages: [
      'No duplicates, no counts, no order — wrong shape for frequencies or sequences',
      'SINTER over giant sets costs CPU proportional to the smaller set — bound inputs',
      'Members are strings; numeric ranges need sorted sets instead'
    ],
    interviewQuestions: [
      {
        question: 'How do you find posts tagged with BOTH redis and postgres?',
        answer:
          'SINTER tag:redis tag:postgres. Redis iterates the smaller set and probes membership in the rest — O(min cardinality) hash probes, one round trip, no client-side join. SUNION for either-tag, SDIFF for redis-but-not-postgres. The *STORE variants materialize the result into a new key when you need it repeatedly (with its own TTL management).',
      },
      {
        question: 'Why does SMEMBERS order change between calls after updates?',
        answer:
          'Hashtable iteration order depends on hash seeds and resize history — it was never promised. Treat sets as unordered; sort for display. (Intset-encoded integer sets happen to iterate sorted, which is an encoding accident, not a contract.)',
      },
    ],
    interviewReadyAnswer:
      'Sets give you uniqueness + O(1) membership + server-side boolean algebra. The canonical uses are tag indexes (SINTER/SUNION), permission/role membership (SISMEMBER), and social graphs (followers, common friends via SINTER). Integer-only sets under 512 members collapse into intsets — nearly free memory — and flip to hashtable on the first string member or the 513th element.',
    quickTest: {
      question: 'tag:a = {p1, p2}, tag:b = {p2, p3}. SINTER tag:a tag:b returns?',
      options: [
        { key: 'A', text: '{p1, p2, p3} (union)' },
        { key: 'B', text: '{p2} (intersection)' },
        { key: 'C', text: '{p1} (difference)' },
        { key: 'D', text: 'Error — operands must be identical' },
      ],
      correctAnswer: 'B',
      explanation:
        'SINTER returns members present in ALL operand sets. SUNION would give {p1,p2,p3}; SDIFF tag:a tag:b gives {p1}.',
    },
    mentalModel: 'Bags of unique marbles with instant "in both?", "in either?", "in this but not that?" answers.',
    codeSnippet: `> SADD tag:redis p1 p4
(integer) 2
> SADD tag:postgres p4 p9
(integer) 2
> SINTER tag:redis tag:postgres
1) "p4"`,
    takeaways: [
      'Uniqueness + O(1) membership + one-round-trip set algebra',
      'Integer sets ≤512 members use intset (sorted array), else hashtable',
      'Never depend on SMEMBERS order',
    ],
    commonPitfall: {
      mistake: 'Assuming SMEMBERS returns insertion order and building "recent first" UI on it.',
      fix: 'Sets are unordered by contract — use lists (order) or sorted sets (rank) when sequence matters.',
    },
  },
  {
    id: 'sorted-sets-skiplists',
    topicNumber: 8,
    title: 'Sorted Sets & Skiplists: Rankings That Stay Fast',
    category: 'sets-sorted',
    difficulty: 'Advanced',
    summary:
      'A sorted set keeps every member scored and ordered — implemented as a hash table for O(1) score lookups plus a skiplist for ranked range queries. Leaderboards, rate-limit windows, and priority queues are one ZADD/ZRANGE away.',
    definition:
      'Each member of a sorted set has a double-precision score; members are unique and ordered by (score, lexicographic member). Physically: a dict maps member→score for O(1) ZSCORE, and a skip list (probabilistic balanced tree) maintains score order so ZRANGE/ZREVRANGE/ZRANK/ZCOUNT are logarithmic-ish. Small sorted sets (≤128 members, ≤64-byte members) use listpack instead of dict+skiplist.',
    eli5: 'A leaderboard where every player\u2019s score is pinned to their name tag. Redis keeps two views at once: a lookup card ("what\u2019s Ana\u2019s score?") and a sorted ladder ("who\u2019s in the top 10?") — update either, both stay in sync.',
    realWorldExample: {
      description:
        'A game leaderboard: ZADD game:42 scores for each player, ZINCRBY on every win, ZRANGE game:42 0 9 WITHSCORES for the top-10 board. Rank queries (ZRANK) answer "where am I?" without scanning anyone.',
      setupCommands: ['ZADD game:42 1500 ada 2300 grace 1800 linus', 'ZRANGE game:42 0 -1 WITHSCORES', 'ZINCRBY game:42 300 ada', 'ZRANK game:42 ada'],
      explanation:
        'After +300, ada (1800) leapfrogs linus — the skiplist repositions the node by score; ZRANK walks level pointers in O(log N) instead of counting rows.',
    },
    syntaxSteps: [
      { step: 'Seed three players', code: 'ZADD game:42 1500 ada 2300 grace 1800 linus', note: 'Score/member pairs; reply counts NEW members (updates return 0-added).' },
      { step: 'Read the podium', code: 'ZRANGE game:42 0 2 WITHSCORES', note: '0-based inclusive range; REV (or ZREVRANGE) flips order. Ties break lexicographically.' },
      { step: 'Bump a score', code: 'ZINCRBY game:42 300 ada', note: 'Atomic increment — the node moves in the skiplist.' },
      { step: 'Ask for a rank', code: 'ZRANK game:42 ada', note: '0-based rank by ascending score; WITHSCORE variant returns [rank, score].' },
    ],
    rulesTable: [
      { rule: 'Two structures, one truth', explanation: 'Dict answers ZSCORE in O(1); skiplist answers order/rank queries. Every write updates both together, atomically.' },
      { rule: 'Ties break lexicographically', explanation: 'Equal scores order by member string bytes — deterministic, but not by insertion time. Don\u2019t expect FIFO ties.' },
      { rule: 'Scores are doubles', explanation: 'Precision is float64: incrementing 10^15 by 1 loses the +1. Use scaled integers for exact large counters.' },
      { rule: 'Ranges are index-based', explanation: 'ZRANGE 0 9 = "10 rows" (offset pagination), not keyset pagination — deep offsets still walk O(offset) in the skip list.' },
    ],
    deepDive: {
      title: 'How a skiplist ranks in O(log N)',
      description:
        'A skiplist layers linked lists: level-0 links every node in score order; higher levels skip ahead over exponentially many nodes (each node gets height h with probability 2^-h, geometric). Search starts at the top level and decelerates — expected O(log N) steps to find a rank boundary, with no rebalancing work on insert (no rotations like a B-tree). Rank computation accumulates span counts along the path, which is how ZRANK/ZREVRANGE return positions without counting. Redis caps levels at 32 and stores spans per forward pointer. In the Structure Lab you can see the lanes: the same members, linked at multiple heights.',
      codeSnippet: `> ZADD game:42 1500 ada 2300 grace 1800 linus
(integer) 3
> ZRANGE game:42 0 -1 WITHSCORES
1) "ada"
2) "1500"
3) "linus"
4) "1800"
5) "grace"
6) "2300"`,
      warning: 'ZREVRANGE and ZRANGE … REV differ subtly in tie-breaking (REV reverses the whole (score, member) order, including lexicographic tie order). Pick one convention and test your leaderboard against it.',
    },
    advantages: [
      'Rank, range-by-rank, and range-by-score in logarithmic time',
      'O(1) score lookup via the parallel dict',
      'Leaderboards, sliding-window rate limits, priority queues, time-series indexes — one structure'
    ],
    disadvantages: [
      'Float64 scores lose precision above 2^53 increments',
      'Lexicographic tie-breaking surprises anyone expecting insertion order',
      'Offset pagination (ZRANGE 10000 10009) still walks — use score ranges for deep windows'
    ],
    interviewQuestions: [
      {
        question: 'How does Redis implement a sorted set ordered by score?',
        answer:
          'Dually: a hash table member→score for O(1) ZSCORE/ZINCRBY, and a skiplist (layered forward-linked lists with span counts) ordered by (score, member) for ZRANGE/ZRANK/ZCOUNT in O(log N). Small sets (≤128 members, ≤64B members) skip both and use a listpack. Random levels (geometric, p=0.25) give expected logarithmic search without rotations.',
      },
      {
        question: 'Two players have the same score. Who ranks first?',
        answer:
          'The lexicographically smaller member string (byte order) ranks first in ascending order; ZRANGE … REV reverses both score and member order. It is deterministic but has nothing to do with who reached the score first.',
      },
    ],
    interviewReadyAnswer:
      'Sorted sets maintain score order with a dict + skiplist pair: the dict makes score lookup O(1), the skiplist (randomized levels, span-counted forward pointers) makes rank and range queries O(log N) with no rebalancing. That dual structure is why leaderboards, sliding-window rate limiters (member = request id, score = timestamp), and priority queues are all one-command-deep in Redis — and why tie-breaking is lexicographic, scores are float64, and deep offset pagination still walks the list.',
    quickTest: {
      question: 'ZADD lb 100 bob 100 alice — ZRANGE lb 0 -1 returns which order?',
      options: [
        { key: 'A', text: 'bob, alice (insertion order)' },
        { key: 'B', text: 'alice, bob (lexicographic member order breaks the tie)' },
        { key: 'C', text: 'Random — equal scores have no defined order' },
        { key: 'D', text: 'The command errors on duplicate scores' },
      ],
      correctAnswer: 'B',
      explanation:
        'Members order by (score, member): equal scores fall back to lexicographic byte order of the member string, so alice precedes bob.',
    },
    mentalModel: 'A scoreboard ladder drawn as express lanes: highways on top for long jumps, streets below for door-to-door.',
    codeSnippet: `> ZADD game:42 1500 ada 1800 linus
(integer) 2
> ZINCRBY game:42 300 ada
"1800"
> ZRANK game:42 ada
(integer) 1`,
    takeaways: [
      'Dict for score lookup + skiplist for order/rank — updated together, atomically',
      'Ties break lexicographically; scores are float64',
      'ZRANGE by rank and by score (ZCOUNT/ZRANGEBYSCORE family) are the leaderboard primitives',
    ],
    commonPitfall: {
      mistake: 'Recursive "top 10 per page" via ZRANGE offset on a 10M-member set every page — walking 10k nodes per request adds up on the single thread.',
      fix: 'Paginate hot leaderboards by score windows (ZRANGEBYSCORE) or cache pages in a list/hash materialized on score changes.',
    },
  },
  {
    id: 'pubsub',
    topicNumber: 9,
    title: 'Pub/Sub: Fire-and-Forget Messaging',
    category: 'messaging',
    difficulty: 'Intermediate',
    summary:
      'PUBLISH/SUBSCRIBE broadcasts messages to whoever is listening right now — pattern subscriptions included. It is instant and cheap, and deliberately unreliable: no persistence, no offline delivery, no ordering beyond arrival. Knowing when that is enough (and when it isn\u2019t) is the lesson.',
    definition:
      'Publish/subscribe is a broadcast bus inside Redis: publishers PUBLISH to a named channel; subscribers (subscribed via SUBSCRIBE channel or PSUBSCRIBE pattern) receive a copy at that moment. There is no storage, no acknowledgment, no replay — a message published with zero subscribers vanishes. Sharded pub/sub (SPUBLISH/SSUBSCRIBE, Redis 7) scopes channels to cluster slots for horizontal subscribe scaling.',
    eli5: 'Pub/sub is a town crier: shout a message in the square and whoever happens to be listening hears it. Arrive late and you missed it — nobody writes it down for you.',
    realWorldExample: {
      description:
        'A chat backend fans out typing indicators and presence: clients PUBLISH presence:user:42 "online", dashboards SUBSCRIBE presence:* and update live. If a dashboard restarts, it re-reads current presence from a hash — pub/sub only carried the *changes*.',
      setupCommands: ['PUBLISH presence:user:42 online', 'HSET presence:user:42 state online', 'HGET presence:user:42 state'],
      explanation:
        'PUBLISH returns receiver count (0 if nobody listens — the message is gone). Durable current-state lives in the hash; pub/sub is the change notification on top.',
    },
    syntaxSteps: [
      { step: 'Publish with nobody listening (returns 0 receivers)', code: 'PUBLISH presence:user:42 online', note: 'Receiver count 0 = message dropped forever. Pub/sub keeps nothing.' },
      { step: 'Store the durable state separately', code: 'HSET presence:user:42 state online', note: 'Hashes/sets are the source of truth; pub/sub is only the live edge.' },
      { step: 'Pattern subscribe (modelled here as a publish)', code: 'PUBLISH news:tech:redis-8 released', note: 'Real PSUBSCRIBE clients match patterns like news:*; delivery is per matching subscriber.' },
    ],
    rulesTable: [
      { rule: 'No subscribers, no delivery', explanation: 'Pub/sub is fire-and-forget: no queue, no retry, no dead-letter. Losing a message must be acceptable by design.' },
      { rule: 'No ordering or replay guarantees', explanation: 'Messages arrive in publish order per channel while subscribed, but late joiners get no history. Consumers must resync state (e.g. read the hash).' },
      { rule: 'Slow consumers endanger publishers', explanation: 'A subscriber that stops reading fills its output buffer until Redis disconnects it (client-output-buffer limits) — slow consumers are isolated, not backpressured.' },
      { rule: 'Channels are names, not topics with retention', explanation: 'There is no offset log to replay from (that\u2019s Streams). Channel taxonomy is your naming discipline.' },
    ],
    deepDive: {
      title: 'Pub/sub vs Streams: pick your guarantee',
      description:
        'Pub/sub optimizes for zero-latency fan-out: PUBLISH is O(subscribers) copies on the loop, memory O(1) regardless of volume. Streams (XADD/XREADGROUP) keep an append-only log with consumer groups, pending-entry lists, and acknowledgments — durable, replayable, at-least-once. Rule of thumb: if losing a message corrupts state (payments, jobs, audit events), use Streams or lists+processing sets; if the message is a hint ("something changed, re-read the source"), pub/sub is perfect and cheapest. Sharded pub/sub (Redis 7.0+) fixes the cluster-era problem that regular channels are broadcast to all nodes by placing channels in hash-tagged slots.',
      codeSnippet: `> PUBLISH presence:user:42 online
(integer) 0   # nobody listening -> gone forever
> HGET presence:user:42 state
"online"    # durable state lives in the hash`,
      warning: 'Never publish secrets or PII on pub/sub channels: every subscriber on a pattern-matched channel receives every message, and there is no per-channel ACL granularity beyond client auth categories.',
    },
    advantages: [
      'O(1) publish cost independent of volume; near-zero latency fan-out',
      'Pattern subscriptions (PSUBSCRIBE) enable topic hierarchies with strings',
      'Perfect for hints/notifications layered over durable state elsewhere'
    ],
    disadvantages: [
      'At-most-once, no persistence, no replay — loss is silent (receiver count aside)',
      'Slow subscribers get disconnected, not backpressured',
      'No consumer groups or acknowledgments (use Streams when you need them)'
    ],
    interviewQuestions: [
      {
        question: 'A subscriber was offline when PUBLISH happened. What does it receive on reconnect?',
        answer:
          'Nothing — pub/sub keeps no log. The message was delivered only to clients subscribed at that instant. If consumers need history or at-least-once delivery, that\u2019s Streams (XADD + consumer groups with PEL/ack) or a list-based queue, not pub/sub.',
      },
      {
        question: 'Pub/sub or Streams for chat messages?',
        answer:
          'Streams (or your primary DB + pub/sub hints). Chat needs history, ordering per conversation, and delivery to offline users — all absent in pub/sub. The common production shape: persist messages in Postgres/Streams, use pub/sub only to signal "new message, fetch it" with a sequence id.',
      },
    ],
    interviewReadyAnswer:
      'Pub/sub is a zero-storage broadcast: PUBLISH copies the message to currently-subscribed clients (pattern subscriptions included) and forgets it. That makes it ideal as a change-notification layer over durable state held elsewhere — presence, cache invalidation hints, live counters — and wrong for anything needing history or guarantees, which is what Streams/consumer-groups are for. The design rule: pub/sub carries hints, durable structures carry truth.',
    quickTest: {
      question: 'PUBLISH returns (integer) 0. What happened to the message?',
      options: [
        { key: 'A', text: 'It was queued until a subscriber arrives' },
        { key: 'B', text: 'It was delivered to nobody and discarded forever' },
        { key: 'C', text: 'It was stored on the channel for the next subscriber' },
        { key: 'D', text: 'Redis retried until a subscriber connected' },
      ],
      correctAnswer: 'B',
      explanation:
        'Pub/sub has no storage: zero receivers means the message is gone. Durable delivery requires Streams or list-based queues.',
    },
    mentalModel: 'A town crier: whoever hears it, hears it; nobody writes it down.',
    codeSnippet: `> PUBLISH alerts "deploy finished"
(integer) 2
> HSET deploy:state status finished`,
    takeaways: [
      'Fire-and-forget: no persistence, no replay, no acks — hints only',
      'Durable state belongs in hashes/sets/DB; pub/sub announces changes to it',
      'Need history or at-least-once? Streams with consumer groups',
    ],
    commonPitfall: {
      mistake: 'Treating pub/sub as a message queue ("we\u2019ll publish jobs and workers subscribe").',
      fix: 'Jobs need durability: lists with processing-set pattern, or Streams. Pub/sub loses every job published while a worker is down.',
    },
  },
  {
    id: 'persistence',
    topicNumber: 10,
    title: 'Persistence: RDB Snapshots vs AOF Logs',
    category: 'architecture',
    difficulty: 'Advanced',
    summary:
      'Redis is in-memory first; durability is bolted on two ways — RDB point-in-time snapshots (compact, fork-based, can lose minutes) and AOF append-only logs (everysec fsync ≈ ≤1s loss, bigger files). Redis 7+ runs them together: multi-part AOF with an RDB base.',
    definition:
      'RDB periodically forks the process and writes a compact binary snapshot of the dataset (fork uses copy-on-write, so the parent keeps serving). AOF appends every write command to a log; with appendfsync everysec the OS flushes ~1/sec (the default, ≤1s data loss), always fsyncs per write (slowest, safest), or never (fastest, OS-dependent). AOF rewrite (BGREWRITEAOF) compacts the log back to a minimal command sequence; Redis 7 stores AOF as a base RDB plus incremental append files (multi-part AOF).',
    eli5: 'RDB is taking a photo of the whole whiteboard every so often — fast to restore from, but anything erased since the last photo is gone. AOF is writing every change on a notepad as it happens — you can replay the notepad, but it gets long and needs tidying (rewrite).',
    realWorldExample: {
      description:
        'A session store can lose its last minute on crash (sessions re-login), so RDB-only every 5 minutes is fine and restarts are seconds. A billing counter store chooses AOF everysec: replay is longer, but a crash costs at most ~1 second of writes.',
      setupCommands: ['SET counter:visits 1000', 'INCR counter:visits', 'GET counter:visits'],
      explanation:
        'Every write lands in RAM instantly; durability concerns only the *replay* story: RDB would restore "1000", AOF replays SET+INCR to reach exactly 1001 (minus whatever the last fsync hadn\u2019t flushed).',
    },
    syntaxSteps: [
      { step: 'Write a counter (in AOF once executed)', code: 'INCR counter:visits', note: 'Mutating commands are appended to the AOF (normalized forms: SETEXPIREAT etc.).' },
      { step: 'Snapshot the dataset now (RDB-style)', code: 'BGSAVE', note: 'Forks + writes dump.rdb in background; clients never block (COW). Conceptually: T−5min state.' },
      { step: 'Read the value back', code: 'GET counter:visits', note: 'Reads always come from memory — persistence only matters at restart.' },
    ],
    rulesTable: [
      { rule: 'Fork is copy-on-write, not a copy', explanation: 'BGSAVE/BGREWRITE fork shares pages; writes then copy-on-write. Peak memory ≈ dataset + dirty pages since fork — fork under heavy write load can spike RSS.' },
      { rule: 'everysec ≈ ≤1s loss, not zero', explanation: 'appendfsync everysec can lose ~1s of acknowledged writes on OS/power failure. always = zero loss, ~100x slower writes.' },
      { rule: 'RDB restarts fast, AOF replays exact', explanation: 'RDB load is O(dataset) deserialization; AOF-only restart replays history (bounded by rewrite-compacted size). Multi-part AOF gets both: RDB base + tail.' },
      { rule: 'Persistence ≠ replication durability', explanation: 'Replicas can promote a state that never fsynced on the primary. For zero-loss, combine WAITAOF with synchronous replication — a latency/availability trade.' },
    ],
    deepDive: {
      title: 'Multi-part AOF: the best of both (Redis 7.0+)',
      description:
        'Modern Redis runs AOF as: a base file in RDB format, followed by incremental append-only files. BGREWRITEAOF forks, writes a fresh minimal base (RDB) plus manifest, and starts new incremental files — so restart loads the compact base at RDB speed, then replays only the short incremental tail. During rewrite, writes go to both old and new files (dual-buffering), and the manifest swap is atomic. Size is bounded by base + rewrites cadence (auto-aof-rewrite-percentage/min-size). This retired the classic dilemma: you no longer choose between RDB\u2019s compactness and AOF\u2019s fidelity — enable AOF alone and you get RDB-format bases automatically.',
      codeSnippet: `# redis.conf essentials
appendonly yes
appendfsync everysec
save ""            # RDB snapshots off: AOF base is RDB-format anyway
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb`,
      warning: 'Fork cost is real: BGSAVE/BGREWRITEAOF on a 100 GB dataset duplicates page-table overhead and can stall on overcommit-disabled kernels. Monitor fork latency (INFO persistence: rdb_bgsave_in_progress / fork time) like you monitor slowlog.',
    },
    advantages: [
      'RDB: compact, fast restart, ideal for caches that tolerate loss',
      'AOF everysec: ≤1s loss with near-full speed; multi-part AOF bounds replay',
      'Fork+COW keeps serving writes during snapshot/rewrite'
    ],
    disadvantages: [
      'Fork memory spike (COW dirty pages) under write-heavy load',
      'AOF files grow between rewrites; rewrite itself is I/O + CPU heavy',
      'Neither option alone gives zero-loss across primary crash + replica promotion without sync replication'
    ],
    interviewQuestions: [
      {
        question: 'RDB vs AOF — which, and what does \u2018appendfsync everysec\u2019 promise?',
        answer:
          'RDB: periodic fork+snapshot; compact and fast to load, but you lose everything since the last snapshot (minutes by default config). AOF: append every write; everysec fsyncs ~1/sec so a crash loses about a second of acknowledged writes (not zero — only always gives zero, at large latency cost). Redis 7 multi-part AOF combines them: RDB-format base + incremental tail, usually the right default (appendonly yes, save "" optional).',
      },
      {
        question: 'Why can BGSAVE spike memory on a busy instance?',
        answer:
          'Fork shares pages copy-on-write: parent and child share the dataset, but every page the parent writes post-fork is duplicated. Under heavy write churn during a long snapshot, RSS can approach 2× the dirty subset — on overcommit-disabled systems fork itself can fail. Rewrite cadence and dataset size are capacity inputs, not afterthoughts.',
      },
    ],
    interviewReadyAnswer:
      'Durability in Redis is a menu, not a default: RDB snapshots (fork + COW + compact binary, lose minutes, restart fast), AOF logs (every write appended; everysec ≈ ≤1s loss, always = zero loss at sync cost), and since 7.0 multi-part AOF — an RDB base with incremental append files and atomic manifest swaps on rewrite, which is the usual recommendation. The engineering is in the trade: fork memory spikes, rewrite I/O, and the fact that persistence on one node never upgrades async replication to zero-loss without WAITAOF-style synchronization.',
    quickTest: {
      question: 'appendfsync everysec, power loss hits. How much acknowledged data can be lost?',
      options: [
        { key: 'A', text: 'Zero — every write was fsynced' },
        { key: 'B', text: 'About one second of writes (since the last fsync flush)' },
        { key: 'C', text: 'Everything since the last RDB snapshot' },
        { key: 'D', text: 'Nothing — writes are in RAM and RAM survives power loss' },
      ],
      correctAnswer: 'B',
      explanation:
        'everysec flushes the AOF roughly once a second; a crash can lose the unflushed tail (~1s of acknowledged writes). Zero-loss requires appendfsync always (much slower) plus synchronous replication care.',
    },
    mentalModel: 'RDB = periodic photo of the whiteboard. AOF = diary of every change. Modern Redis keeps a photo plus a short diary since the photo.',
    codeSnippet: `> INCR counter:visits
(integer) 1001
# everysec: this write reaches disk within ~1s
# RDB-only config: this write also needs a snapshot to survive`,
    takeaways: [
      'RDB = fast/compact, lossy window; AOF everysec ≈ ≤1s loss; always ≈ zero at sync cost',
      'Multi-part AOF (7.0+) = RDB base + incremental tail — usually enable AOF alone',
      'Fork+COW is the mechanism and the memory risk; persistence ≠ replica durability',
    ],
    commonPitfall: {
      mistake: 'Running cache-only tuning (no persistence) under a "sessions" use case, then losing all sessions on deploy.',
      fix: 'Decide the loss budget per dataset first; sessions/counters/jobs each get the persistence mode their loss budget allows.',
    },
  },
];
