// Personalized revision sheets — pure, SSR-safe engine.
//
// This module owns the curated revision knowledge catalog, topic matching,
// sheet building, deterministic topic selection/ranking, snapshot
// fingerprinting, and Markdown export. It never touches `window` or
// `document` at module scope, so it can run on the server (to pass a compact
// catalog + topic list to the client) or be imported directly in tests.

import { domains, type DomainKey } from "@/data/domains";
import { topics as catalogTopics, type Topic } from "@/data/topics";
import type { LearningState } from "./local-learning";
import {
  DEFAULT_EASE,
  MASTERY_LEVEL_LABELS,
  calendarDayDiff,
  calculateTopicMastery,
  createEmptyReviewStore,
  parseReviewStore,
  type MasteryLevel,
  type ReviewStore,
  type TopicMastery,
} from "./mastery";
import { formatNoteSnippet, humanizeSlug, parseNotesRecord } from "./notes";

/* -------------------------------------------------------------------------- */
/*  Constants & core types                                                    */
/* -------------------------------------------------------------------------- */

export const DEFAULT_REVISION_LIMIT = 4;
/** Selection caps automatic suggestions at 4 sheets. */
export const MAX_SELECTED_REVISION_SHEETS = 4;
/** The workspace allows up to 6 sheets total (auto + user-added). */
export const MAX_REVISION_SHEETS = 6;

/** Starter sheets shown when there is no local progress to personalize from. */
export const STARTER_TOPIC_SLUGS = [
  "arrayviz",
  "operating-systems",
  "dbms",
  "webprotocols",
] as const;

export type RevisionReason =
  | "Due for review"
  | "Bookmarked"
  | "From your notes"
  | "Needs practice"
  | "Starter"
  | "Added by you";

export interface RevisionQuestion {
  prompt: string;
  answer: string;
  explanation: string;
}

export interface RevisionFormula {
  label: string;
  detail: string;
}

export interface RevisionLink {
  label: string;
  href: string;
}

export interface RevisionTopicMeta {
  slug: string;
  title: string;
  domain: DomainKey;
  domainName?: string;
  canonicalPath: string;
  status?: "active" | "coming-soon";
  tags?: readonly string[];
}

/** Compact topic option passed from the server to the client workspace. */
export interface RevisionTopicOption {
  slug: string;
  title: string;
  domain: DomainKey;
  canonicalPath: string;
}

export interface RevisionCatalogEntry {
  /** Stable identifier for the curated entry. */
  id: string;
  /** Canonical topic slugs (and common aliases) this entry is curated for. */
  slugs: readonly string[];
  /** Lowercase keywords/phrases used to match arbitrary topic slugs or titles. */
  keywords: readonly string[];
  title: string;
  domain: DomainKey;
  concepts: readonly string[];
  formulas: readonly RevisionFormula[];
  pitfalls: readonly string[];
  questions: readonly RevisionQuestion[];
  links?: readonly RevisionLink[];
}

export interface TopicRevisionSheet {
  topicSlug: string;
  title: string;
  domain: DomainKey;
  domainName: string;
  canonicalPath: string;
  reason: RevisionReason;
  masteryScore: number;
  masteryLevel: MasteryLevel;
  masteryLevelLabel: string;
  concepts: string[];
  formulas: RevisionFormula[];
  pitfalls: string[];
  questions: RevisionQuestion[];
  notesExcerpt?: string;
  links: RevisionLink[];
}

export interface BuildSheetOptions {
  learning?: LearningState;
  now?: number;
  reason?: RevisionReason;
}

export interface SelectRevisionTopicsInput {
  masteryStore: ReviewStore;
  learning: LearningState;
  notes: Record<string, string>;
  limit?: number;
  includeBookmarked?: boolean;
  now?: number;
  topics?: readonly RevisionTopicMeta[];
  catalog?: readonly RevisionCatalogEntry[];
}

export interface RevisionFingerprintInput {
  masteryStore: ReviewStore;
  learning: LearningState;
  notes: Record<string, string>;
}

export interface CreateRevisionDocumentOptions {
  title?: string;
  generatedAt?: string;
}

export interface RevisionDocument {
  title: string;
  generatedAt: string;
  fingerprint: string;
  sheets: TopicRevisionSheet[];
}

/* -------------------------------------------------------------------------- */
/*  Domain helpers                                                            */
/* -------------------------------------------------------------------------- */

const DOMAIN_KEYS: readonly DomainKey[] = [
  "fullstack",
  "dsa",
  "web3",
  "ai",
  "corecs",
  "devops",
  "security",
  "advanced",
];

const DOMAIN_NAMES = new Map<string, string>(
  domains.map((domain) => [domain.domainKey, domain.name])
);

const DOMAIN_FALLBACK_NAMES = new Map<string, string>([
  ["fullstack", "Full Stack Development"],
  ["dsa", "Data Structures & Algorithms"],
  ["web3", "Web3 & Blockchain"],
  ["ai", "Artificial Intelligence"],
  ["corecs", "Core Computer Science"],
  ["devops", "DevOps / Cloud / Engineering"],
  ["security", "Cybersecurity & Ethical Hacking"],
  ["advanced", "Advanced Engineering & Systems"],
]);

export function getRevisionDomainLabel(domain: DomainKey | string): string {
  const key = typeof domain === "string" ? domain : "";
  return (
    DOMAIN_NAMES.get(key) ??
    DOMAIN_FALLBACK_NAMES.get(key) ??
    (key ? humanizeSlug(key) : "General")
  );
}

function normalizeDomain(value: unknown): DomainKey {
  return typeof value === "string" && (DOMAIN_KEYS as readonly string[]).includes(value)
    ? (value as DomainKey)
    : "corecs";
}

/* -------------------------------------------------------------------------- */
/*  Curated revision knowledge catalog (19 core CS topics)                    */
/* -------------------------------------------------------------------------- */

export const REVISION_CATALOG: readonly RevisionCatalogEntry[] = [
  {
    id: "arrays",
    slugs: ["arrayviz", "arrays", "array", "dynamic-array"],
    keywords: ["array visualizer", "arrays", "dynamic array", "big-o", "complexity analysis", "sliding window", "two pointers", "amortized"],
    title: "Arrays, Memory Layout & Big-O",
    domain: "dsa",
    concepts: [
      "Arrays store elements contiguously in memory, so random access by index is O(1): the address is base + index × element size.",
      "Appending to a dynamic array (ArrayList, std::vector, JS Array) is amortized O(1): when capacity fills, capacity usually doubles and existing elements are copied.",
      "Inserting or deleting in the middle is O(n) because every following element shifts. JS splice / unshift / shift are O(n); push / pop are O(1) amortized.",
      "Big-O is an asymptotic upper bound that ignores constants; Θ is a tight bound and Ω is a lower bound. Always name the variable, e.g. O(n·m) for two inputs.",
      "Two pointers and sliding-window patterns exploit order or a maintained window invariant to turn an O(n²) nested scan into O(n).",
    ],
    formulas: [
      { label: "Random access", detail: "address(a[i]) = base + i × sizeof(element) — O(1) time." },
      { label: "Amortized append", detail: "Doubling capacity gives n inserts < 2n total copies → O(1) amortized per append, O(n) worst-case single append." },
      { label: "Growth hierarchy", detail: "O(1) < O(log n) < O(√n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!)" },
      { label: "Sliding window", detail: "Each index enters and leaves the window once → O(n) time, O(1) extra space (or O(k) for window state)." },
    ],
    pitfalls: [
      "Off-by-one errors at boundaries: prefer half-open ranges [lo, hi) and verify empty (lo == hi) and single-element cases.",
      "Mutating an array while iterating by index can skip elements or run past the end when deleting.",
      "Big-O hides constants: an O(n log n) sort with poor cache locality can lose to insertion sort on small arrays.",
      "Array.includes / indexOf is a linear O(n) scan — calling it inside a loop turns the algorithm into O(n²).",
    ],
    questions: [
      {
        prompt: "Why is appending to a dynamic array O(1) amortized rather than O(1) worst-case?",
        answer: "Resizing copies all n elements, which is O(n) for that single append; doubling capacity means copies happen after 1, 2, 4, … insertions, so the total over n appends is less than 2n copies.",
        explanation: "Amortized analysis spreads the occasional O(n) resize across all appends since the previous resize. A single append can still be O(n) worst-case.",
      },
      {
        prompt: "What is the difference between O(n) and Θ(n)?",
        answer: "O(n) is an upper bound — the work grows no faster than n; Θ(n) is a tight bound — it grows neither faster nor slower than n.",
        explanation: "A linear scan is both O(n) and Θ(n); it is also technically O(n²), which is why Θ is more precise when it applies.",
      },
      {
        prompt: "How does a sliding window reduce an O(n²) subarray scan to O(n)?",
        answer: "Maintain the window state (sum, count, frequency map) incrementally: advance the right edge to add one element and the left edge to remove one, so each index enters and leaves once.",
        explanation: "The invariant is that the window state always reflects the current [left, right] range; each pointer only moves forward, giving at most 2n updates.",
      },
    ],
    links: [{ label: "Array Visualizer lesson", href: "/dsa/arrayviz" }],
  },
  {
    id: "hash-tables",
    slugs: ["hash-table-hashing-collisions", "hash-table", "hash-tables", "hashmap"],
    keywords: ["hash table", "hash tables", "hash map", "hashmap", "load factor", "open addressing", "separate chaining", "linear probing"],
    title: "Hash Tables & Hashing",
    domain: "dsa",
    concepts: [
      "A hash function maps a key to a bucket index (usually hash(key) % m); a good hash is deterministic, fast, and spreads keys uniformly.",
      "Collisions are unavoidable once keys exceed buckets. Chaining stores a list per bucket; open addressing probes another slot (linear, quadratic, or double hashing).",
      "Average lookup, insert, and delete are O(1) while the load factor stays bounded; worst case is O(n) when many keys collide or the table is never resized.",
      "Load factor α = n / m measures fullness. Resizing to roughly double capacity and rehashing keeps α below a threshold (commonly 0.75 for open addressing).",
      "Hash maps require consistent key equality: equal keys must hash identically, and mutating a key after insertion makes the entry unreachable.",
    ],
    formulas: [
      { label: "Load factor", detail: "α = n / m (n stored keys, m buckets). Keep α ≤ ~0.75 for open addressing; ~1.0 is typical for separate chaining." },
      { label: "Expected successful search (chaining)", detail: "Θ(1 + α) — O(1) while α stays bounded." },
      { label: "Linear probing (successful search)", detail: "≈ ½ · (1 + 1 / (1 − α)) expected probes with a uniform hash; performance collapses as α → 1." },
      { label: "Rehash cost", detail: "Growing m → 2m and reinserting n keys costs O(n); O(1) amortized per insertion across all inserts." },
    ],
    pitfalls: [
      "In JavaScript, Map compares object keys by reference, not by value; two structurally equal objects are different keys.",
      "A weak hash (ignoring high bits, constant hash) creates adversarial collisions and O(n) lookups.",
      "Forgetting to rehash when a mutable key field changes breaks lookup — prefer immutable keys.",
      "Iteration order differs: plain JavaScript objects order integer-like keys numerically, while Map preserves insertion order.",
    ],
    questions: [
      {
        prompt: "Why can a hash table degrade to O(n) even with a good hash function?",
        answer: "If the load factor grows without resizing, or an attacker supplies many keys with the same hash (hash flooding), every lookup scans one long chain or probe sequence of length n.",
        explanation: "Expected O(1) assumes uniform hashing and a bounded load factor; resizing and hash seeding protect those assumptions.",
      },
      {
        prompt: "What happens to the load factor when you resize, and why must you rehash?",
        answer: "Resizing allocates a larger bucket array, which changes the modulus; every existing key must be rehashed into the new array, and α drops from n/m to n/(2m).",
        explanation: "Because bucket indices depend on table size, old positions are invalid after resizing. Rehashing costs O(n) but keeps future operations O(1) amortized.",
      },
      {
        prompt: "Separate chaining vs open addressing — what is one key trade-off?",
        answer: "Chaining tolerates higher load factors and makes deletion simple, but stores pointers and allocates many small nodes; open addressing has better cache locality and no per-node allocation, but clustering and tombstones hurt as α approaches 1.",
        explanation: "Open addressing requires α < 1 and careful deletion (tombstones). Chaining degrades more gracefully but pays per-node memory overhead.",
      },
    ],
  },
  {
    id: "sorting",
    slugs: ["sorting-algorithms-stability-complexity", "sorting-algorithms", "sorting"],
    keywords: ["sorting algorithms", "sorting", "quicksort", "merge sort", "mergesort", "heapsort", "stable sort"],
    title: "Sorting Algorithms: Stability & Complexity",
    domain: "dsa",
    concepts: [
      "Comparison-based sorts need Ω(n log n) comparisons in the worst case because there are n! orderings and each comparison yields at most one bit.",
      "Merge sort is stable, always Θ(n log n), and needs Θ(n) auxiliary space; quicksort is usually in-place and cache-friendly with Θ(n log n) average but Θ(n²) worst case.",
      "Heapsort is O(n log n) worst-case and in-place but not stable; insertion sort is O(n²) worst-case yet fast on small or nearly sorted inputs.",
      "Stability preserves the relative order of equal keys, which matters when sorting records by multiple fields across passes.",
      "Non-comparison sorts (counting, radix, bucket) run in O(n + k) or O(d·(n + b)) when keys are bounded integers or fixed-width strings.",
    ],
    formulas: [
      { label: "Comparison lower bound", detail: "log₂(n!) = Θ(n log n) comparisons in the worst case." },
      { label: "Merge sort recurrence", detail: "T(n) = 2T(n/2) + Θ(n) → Θ(n log n) by the Master Theorem." },
      { label: "Randomized quicksort average", detail: "T(n) = T(k) + T(n−k−1) + Θ(n) → expected Θ(n log n); worst case Θ(n²) with maximally unbalanced partitions." },
      { label: "Counting sort", detail: "O(n + k) time and O(k) extra space for integer keys in [0, k)." },
    ],
    pitfalls: [
      "Naive quicksort with a fixed first/last pivot hits O(n²) on sorted input; randomize the pivot or use median-of-three.",
      "Quicksort and heapsort are not stable — do not use them for multi-key sorts when equal-key order matters.",
      "A JavaScript comparator must return a negative, zero, or positive number ((a, b) => a - b), not a boolean; a > b silently mis-sorts.",
      "Merge sort needs O(n) auxiliary space for arrays; it is not in-place (linked-list merge sort is a different case).",
    ],
    questions: [
      {
        prompt: "Why can't a comparison sort beat Ω(n log n) in the worst case?",
        answer: "Each comparison has at most two outcomes, so a decision tree sorting n distinct items needs at least n! leaves; a binary tree with n! leaves has height at least log₂(n!) = Θ(n log n).",
        explanation: "An adversary can keep two permutations consistent until enough comparisons distinguish every possible ordering.",
      },
      {
        prompt: "What does stability mean and when does it matter?",
        answer: "A stable sort keeps equal keys in their original relative order. It matters when sorting records by a secondary key after a primary sort, or when preserving arrival order of equal-priority items.",
        explanation: "LSD radix sort and multi-pass record sorting rely on stability so earlier passes are not destroyed.",
      },
      {
        prompt: "Quicksort vs merge sort on an array — which do you pick and why?",
        answer: "Quicksort for typical in-memory arrays: good cache locality, in-place partitioning, and low constant factors. Merge sort for guaranteed O(n log n), stability, or sequential access such as external sorting or linked lists.",
        explanation: "Quicksort's O(n²) worst case is mitigated with random pivots or introsort's fallback to heapsort.",
      },
    ],
    links: [{ label: "Sorting Algorithms topic", href: "/dsa/sorting-algorithms-stability-complexity" }],
  },
  {
    id: "binary-search",
    slugs: ["binary-search-monotonic-search", "binary-search"],
    keywords: ["binary search", "monotonic predicate", "lower bound", "upper bound", "search sorted"],
    title: "Binary Search & Monotonic Predicates",
    domain: "dsa",
    concepts: [
      "Binary search finds a boundary in a monotonic predicate (false…false, true…true) by halving the search interval each step; the array need not be sorted if the predicate is monotone.",
      "Use a half-open interval [lo, hi) with the invariant that lo is the first candidate and hi is one past the last; loop while lo < hi and shrink to [lo, mid] or [mid + 1, hi).",
      "Midpoint lo + ((hi − lo) >> 1) avoids overflow in fixed-width integer languages.",
      "Lower bound finds the first index with a[i] >= target; upper bound finds the first with a[i] > target. Their difference counts duplicates.",
      "Binary search on the answer is valid when feasibility is monotone: if x works, every larger (or smaller) value works too.",
    ],
    formulas: [
      { label: "Time complexity", detail: "T(n) = T(n/2) + O(1) → O(log n); at most ⌊log₂ n⌋ + 1 iterations." },
      { label: "Overflow-safe midpoint", detail: "mid = lo + (hi − lo) / 2 (integer floor)." },
      { label: "Lower bound", detail: "First index i in [0, n] with a[i] >= target; returns n if none exists." },
      { label: "Upper bound", detail: "First index i in [0, n] with a[i] > target; duplicate count = upper − lower." },
    ],
    pitfalls: [
      "Using mid = (lo + hi) / 2 with 32-bit ints overflows when lo + hi exceeds INT_MAX.",
      "Mixing inclusive [lo, hi] and exclusive [lo, hi) bounds causes infinite loops or missed answers — pick one invariant and stay consistent.",
      "Applying binary search to a non-monotonic predicate returns a wrong index without any error.",
      "Off-by-one in lower vs upper bound: check whether the predicate uses >= or >.",
    ],
    questions: [
      {
        prompt: "How do you binary search a rotated sorted array?",
        answer: "Compare a[mid] with the right edge to decide which half is sorted, then check whether the target lies inside that sorted half; if so search there, otherwise search the other half. Duplicates can degrade this to O(n).",
        explanation: "The key invariant is that at least one half of a rotated sorted array is sorted; deciding which half still contains the target preserves halving.",
      },
      {
        prompt: "When can you binary search an answer space instead of an array?",
        answer: "When a monotone feasibility check can(x) exists over a numeric or discrete range: if can(x) is true, can(y) is true for every y ≥ x (or ≤ x). Binary search for the smallest feasible x.",
        explanation: "Examples: minimum capacity to ship packages in D days, minimum eating speed, or kth smallest in a sorted matrix.",
      },
      {
        prompt: "Why does mid = lo + (hi - lo) / 2 avoid a bug that (lo + hi) / 2 has?",
        answer: "In fixed-width signed integers (Java, C++), lo + hi can exceed INT_MAX and wrap negative; computing the difference first keeps all intermediate values inside the index range.",
        explanation: "Languages with arbitrary-precision integers or doubles do not overflow here, but the habit is portable and costs nothing.",
      },
    ],
  },
  {
    id: "graphs",
    slugs: [
      "graph-traversal-bfs-level-order",
      "graph-traversal-dfs-depth-order",
      "shortest-path-algorithms-relaxation",
      "minimum-spanning-tree-greedy-cuts",
      "strongly-connected-components-graph-cycles",
      "graphs",
    ],
    keywords: ["graph traversal", "graphs", "bfs", "dfs", "dijkstra", "shortest path", "topological sort", "spanning tree", "breadth first", "depth first"],
    title: "Graphs: Traversal, Shortest Paths & Topological Order",
    domain: "dsa",
    concepts: [
      "Represent graphs as adjacency lists (O(V + E) space, better for sparse graphs) or adjacency matrices (O(V²) space, O(1) edge lookup).",
      "BFS explores in layers with a queue and finds shortest paths in unweighted graphs; DFS goes deep with a stack or recursion and supports cycle detection, topological sort, and connected components.",
      "Dijkstra settles the closest unvisited vertex using a min-heap and relaxes outgoing edges; it requires non-negative edge weights.",
      "Bellman-Ford handles negative edges and detects negative cycles in O(V·E); a topological order exists iff a directed graph is a DAG.",
      "Track node state (unvisited, in-progress, done) to avoid revisiting nodes or recursing forever; mark nodes visited when enqueuing for BFS to keep it O(V + E).",
    ],
    formulas: [
      { label: "Traversal cost", detail: "BFS/DFS with adjacency lists: O(V + E) time, O(V) extra space." },
      { label: "Dijkstra (binary heap)", detail: "O((V + E) log V) time, O(V) space." },
      { label: "Bellman-Ford", detail: "O(V · E) time: relax all E edges V − 1 times, then one more pass detects a negative cycle." },
      { label: "MST (Kruskal)", detail: "Sort E edges: O(E log E) = O(E log V) with union-find; Prim with a heap is O(E log V)." },
    ],
    pitfalls: [
      "Running Dijkstra with negative edge weights can settle a vertex at a non-minimal distance — use Bellman-Ford or Johnson reweighting.",
      "Recursive DFS can overflow the call stack on deep graphs; use an explicit stack for large inputs.",
      "Marking nodes visited on push vs on pop changes duplicate enqueues; be consistent to stay O(V + E).",
      "A topological sort is impossible if a directed cycle exists; Kahn's algorithm detects it when fewer than V nodes are emitted.",
    ],
    questions: [
      {
        prompt: "Why does BFS find shortest paths only in unweighted graphs?",
        answer: "BFS visits nodes in non-decreasing order of edge count from the source, so the first time it reaches a node it has used the fewest edges. A weighted graph can have a longer-hop path with smaller total weight.",
        explanation: "Dijkstra generalizes BFS by always expanding the node with the smallest accumulated weight instead of the fewest edges.",
      },
      {
        prompt: "How does Kahn's algorithm produce a topological ordering?",
        answer: "Compute in-degrees, queue all zero in-degree vertices, then repeatedly pop a vertex, append it to the order, and decrement its neighbors' in-degrees, queuing any that reach zero. If the order has fewer than V vertices, a cycle exists.",
        explanation: "Zero in-degree means every prerequisite has been emitted; the queue order is a valid topological order and the emitted count doubles as cycle detection.",
      },
      {
        prompt: "Dijkstra vs A*?",
        answer: "Dijkstra prioritizes g(n), the cost so far; A* prioritizes f(n) = g(n) + h(n), where h is an admissible heuristic that never overestimates. With a good admissible heuristic A* expands fewer nodes while still finding an optimal path.",
        explanation: "If h(n) = 0, A* reduces to Dijkstra; if h is not admissible, A* can return a suboptimal path.",
      },
    ],
  },
  {
    id: "operating-systems",
    slugs: ["operating-systems", "os"],
    keywords: ["operating systems", "operating system", "process scheduling", "cpu scheduling", "virtual memory", "page fault", "deadlock", "thrashing"],
    title: "Operating Systems: Processes, Scheduling & Memory",
    domain: "corecs",
    concepts: [
      "A process is a program in execution with its own address space, file descriptors, and PCB; threads share the address space and open files but have separate stacks and registers.",
      "CPU schedulers pick from ready processes. FCFS suffers the convoy effect, SJF/SRTF minimize average wait but need burst estimates, Round Robin bounds response time with a quantum, and priority scheduling risks starvation (fixed by aging).",
      "Virtual memory gives each process a private contiguous view; the MMU translates virtual pages to physical frames through page tables, with the TLB caching recent translations.",
      "On a page fault the OS loads the page from disk or allocates a zero page. If no frame is free, a replacement policy such as LRU, Clock, or FIFO evicts a victim.",
      "Deadlock requires all four Coffman conditions simultaneously: mutual exclusion, hold-and-wait, no preemption, and circular wait. Prevent it by breaking one condition, avoid it with Banker's algorithm, or detect and recover.",
      "A context switch saves the current thread's registers and program counter and restores another's; it is pure overhead, which motivates reasonable time slices.",
    ],
    formulas: [
      { label: "CPU utilization", detail: "Utilization = 1 − idle fraction. For I/O-bound jobs, U ≈ 1 − pⁿ (p = I/O wait fraction, n = number of processes)." },
      { label: "Average waiting time", detail: "Waiting time = turnaround time − burst time; average over all processes." },
      { label: "Round Robin", detail: "With n ready processes and quantum q, a process gets a turn within (n − 1)·q time; q → ∞ becomes FCFS and tiny q raises context-switch overhead." },
      { label: "Effective access time (paging)", detail: "EAT = (1 − p) × memory access + p × page-fault service time, where p is the page-fault rate." },
      { label: "Deadlock safety", detail: "Banker's algorithm: a state is safe if some ordering lets each process finish using currently available resources plus those released by earlier processes." },
    ],
    pitfalls: [
      "Confusing process vs thread: threads share heap and globals but each has its own stack; one crashing thread can take down the whole process.",
      "FIFO page replacement can exhibit Belady's anomaly (more frames, more faults); LRU and optimal (MIN) are stack algorithms and do not.",
      "Starvation vs deadlock: a starving process is runnable but never scheduled; a deadlocked set can never proceed.",
      "Spinlocks waste CPU on a single-core machine; sleeping mutexes and condition variables are needed when the holder can be preempted.",
    ],
    questions: [
      {
        prompt: "What is thrashing and how do you fix it?",
        answer: "Thrashing is when the system spends most of its time servicing page faults because the active processes' working sets exceed physical memory. Fix it by reducing the degree of multiprogramming (suspend processes), using working-set or page-fault-frequency control, or adding memory.",
        explanation: "With too few frames per process, every evicted page is needed again soon, so the page-fault rate spikes and CPU utilization collapses.",
      },
      {
        prompt: "Compare preemptive and non-preemptive scheduling with one example each.",
        answer: "Non-preemptive scheduling lets a running process keep the CPU until it blocks or finishes (FCFS, SJF). Preemptive scheduling can interrupt a running process to run another (Round Robin, SRTF, preemptive priority), improving response time at the cost of context switches.",
        explanation: "Preemption makes systems feel responsive to interactive jobs; it requires the kernel to safely save and restore execution context.",
      },
      {
        prompt: "Name the four Coffman conditions and one way to break each.",
        answer: "Mutual exclusion (make resources shareable, e.g. read-only files), hold-and-wait (request all resources at once before starting), no preemption (allow the OS to preempt resources), circular wait (impose a global ordering on resource acquisition).",
        explanation: "Deadlock is impossible if any one condition cannot hold; practical systems mostly prevent circular wait via lock ordering.",
      },
    ],
    links: [{ label: "Operating Systems topic", href: "/corecs/operating-systems" }],
  },
  {
    id: "dbms",
    slugs: ["dbms", "dbms-foundations"],
    keywords: ["dbms", "normalization", "acid", "transaction isolation", "functional dependency", "erd", "relational model", "bcnf"],
    title: "DBMS Foundations: ACID, Normalization & Isolation",
    domain: "corecs",
    concepts: [
      "ACID: Atomicity (all or nothing via undo/logging), Consistency (preserves constraints), Isolation (concurrent transactions do not corrupt each other), Durability (committed data survives crashes via WAL/fsync).",
      "Normalization removes redundancy and update anomalies: 1NF atomic values, 2NF no partial dependency on part of a candidate key, 3NF no transitive dependency on non-keys, BCNF every determinant is a superkey.",
      "An ERD models entities, attributes, and relationships with cardinality (1:1, 1:N, M:N); M:N relationships become junction tables with composite keys.",
      "Isolation levels trade consistency for concurrency: Read Uncommitted allows dirty reads; Read Committed prevents dirty reads; Repeatable Read prevents non-repeatable reads but may allow phantoms; Serializable prevents all anomalies.",
      "Write-Ahead Logging (WAL) writes redo/undo records before data pages are flushed, enabling crash recovery and durability.",
    ],
    formulas: [
      { label: "Normalization ladder", detail: "1NF (atomic) → 2NF (1NF + no partial dependency) → 3NF (2NF + no transitive dependency) → BCNF (every determinant is a superkey)." },
      { label: "Lost-update prevention", detail: "Use SELECT … FOR UPDATE, an atomic UPDATE (SET x = x + 1), or SERIALIZABLE isolation." },
      { label: "ACID vs BASE", detail: "ACID prioritizes immediate consistency; BASE (Basically Available, Soft state, Eventually consistent) trades strict consistency for availability in distributed systems." },
    ],
    pitfalls: [
      "Saying 3NF removes all redundancy: BCNF can still have join dependencies requiring 4NF/5NF, and denormalization is sometimes deliberate for read performance.",
      "Read Committed does not prevent write skew or phantoms; Repeatable Read implementations differ (MySQL InnoDB uses next-key locks, PostgreSQL uses snapshot isolation and can still allow write skew).",
      "Adding an index speeds reads but slows writes and consumes storage; unused indexes are pure overhead.",
      "NULL is not equal to NULL: use IS NULL, and remember NULL behaves differently in UNIQUE constraints across DBMSs.",
    ],
    questions: [
      {
        prompt: "Explain the difference between 3NF and BCNF with a quick example.",
        answer: "A relation is in 3NF if it is in 2NF and every non-key attribute depends only on candidate keys (no transitive dependency). BCNF is stricter: every determinant must be a candidate key. In R(student, subject, teacher) with teacher → subject and {student, subject} → teacher, teacher is not a superkey, so R is in 3NF but not BCNF.",
        explanation: "Deleting the last student of a teacher would lose that teacher's subject, because teacher → subject is stored redundantly across student rows.",
      },
      {
        prompt: "What is the difference between a dirty read, a non-repeatable read, and a phantom read?",
        answer: "Dirty read: reading uncommitted data from another transaction that may roll back. Non-repeatable read: re-reading the same row gives a different value because another transaction committed an update. Phantom read: re-running the same range query returns new rows inserted by another transaction.",
        explanation: "Read Committed blocks dirty reads, Repeatable Read blocks dirty and non-repeatable reads, and Serializable blocks all three.",
      },
      {
        prompt: "Why does a DBMS use WAL instead of writing data pages in place immediately?",
        answer: "WAL writes the log record describing the change to stable storage before the data page is flushed; after a crash, redo replays committed changes and undo rolls back uncommitted ones, giving atomicity and durability with sequential I/O.",
        explanation: "Sequential log writes are much faster than random page writes, and the log is the source of truth for crash recovery.",
      },
    ],
    links: [{ label: "DBMS curriculum", href: "/corecs/dbms" }],
  },
  {
    id: "sql",
    slugs: ["sqlcosmos", "sql"],
    keywords: ["sql", "sql queries", "joins", "b-tree", "query optimization", "select query", "composite index"],
    title: "SQL: Joins, Indexes & Query Performance",
    domain: "fullstack",
    concepts: [
      "Logical evaluation order: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. SELECT aliases are not visible in WHERE.",
      "INNER JOIN keeps matches; LEFT/RIGHT JOIN keeps all rows from one side with NULLs for the other; FULL OUTER JOIN keeps all rows. A WHERE predicate on the right table of a LEFT JOIN removes NULL-extended rows and effectively turns it into an INNER JOIN — put it in ON instead.",
      "A B-tree index speeds equality/range lookups, sorting, and joins. The leftmost-prefix rule means a composite index (a, b) helps WHERE a = ? and WHERE a = ? AND b = ? but not WHERE b = ? alone.",
      "Inspect plans with EXPLAIN / EXPLAIN ANALYZE: sequential scan vs index scan, estimated vs actual rows, nested loop vs hash/merge join, and sort spills.",
      "NULL uses three-valued logic: NULL = NULL is UNKNOWN; use IS NULL, and remember NOT IN (subquery with NULL) returns no rows.",
    ],
    formulas: [
      { label: "Selectivity", detail: "Selectivity = distinct values / total rows. High selectivity is a good index candidate; low selectivity (e.g. boolean) usually is not." },
      { label: "B-tree lookup", detail: "Height ≈ log_B(N) for branching factor B; a few million rows fit in a 3–4 level tree, so a lookup is ~3–4 page reads." },
      { label: "Join cost", detail: "Nested loop O(N × M); hash join O(N + M) after an O(N) build; sort-merge O((N + M) log(N + M)), or linear if inputs are already sorted." },
    ],
    pitfalls: [
      "N+1 queries: fetching a list then querying each item's relation in a loop — use a JOIN or a batched IN query.",
      "Functions on indexed columns (WHERE DATE(created_at) = '2026-01-01') prevent ordinary index use; use a range predicate instead.",
      "SELECT * fetches unused columns, breaks covering indexes, and makes schemas fragile.",
      "COUNT(*) vs COUNT(col) differ on NULLs: COUNT(col) ignores NULLs, COUNT(*) counts rows.",
    ],
    questions: [
      {
        prompt: "Why can a composite index (a, b) serve WHERE a = 1 ORDER BY b but not WHERE b = 2 efficiently?",
        answer: "B-tree entries are ordered lexicographically by (a, b): rows with a = 1 are already ordered by b, so the index provides both the filter and the sort order. Searching by b alone requires skipping across every distinct a, so the engine typically falls back to a full scan.",
        explanation: "Leftmost-prefix rule: an index can be used from its first column onward; a gap in the prefix breaks the ordered lookup.",
      },
      {
        prompt: "What does EXPLAIN ANALYZE show that EXPLAIN alone does not?",
        answer: "EXPLAIN ANALYZE actually executes the query and reports actual row counts, actual time per node, loops, and buffer usage alongside the planner's estimates, revealing misestimates and slow operators.",
        explanation: "Large gaps between estimated and actual rows often point to stale statistics or correlated columns, leading the planner to pick a bad join order or join algorithm.",
      },
      {
        prompt: "How do you find the second-highest salary without LIMIT/OFFSET?",
        answer: "SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees); ordering DISTINCT salaries with LIMIT 1 OFFSET 1 is another option, but the subquery works naturally when duplicates exist.",
        explanation: "The inner MAX finds the top salary; the outer MAX restricted below it yields the next distinct lower value, returning NULL when none exists.",
      },
    ],
    links: [{ label: "SQL Visualizer", href: "/fullstack/sqlcosmos" }],
  },
  {
    id: "networking",
    slugs: ["computer-networks-internals-tcpip", "computer-networks", "networking"],
    keywords: ["computer networks", "networking", "tcp", "udp", "tcp/ip", "subnetting", "cidr", "ip routing", "osi model", "congestion control", "three-way handshake"],
    title: "Computer Networks & TCP/IP",
    domain: "corecs",
    concepts: [
      "TCP is connection-oriented, reliable, ordered, and byte-stream oriented (SYN → SYN-ACK → ACK handshake, sequence/ack numbers, retransmission, receive-window flow control). UDP is connectionless, best-effort, preserves message boundaries, and has no congestion control — used by DNS, real-time media, and QUIC.",
      "TCP congestion control: slow start (cwnd roughly doubles each RTT until ssthresh), congestion avoidance (additive increase), fast retransmit after 3 duplicate ACKs, and fast recovery. A timeout resets to slow start.",
      "IPv4 uses CIDR /prefix addressing: /24 has 256 addresses (254 usable). Subnetting splits a network into smaller broadcast domains; routing forwards hop-by-hop using longest-prefix match.",
      "OSI has 7 layers (Physical, Data Link, Network, Transport, Session, Presentation, Application); TCP/IP collapses to 4–5 (Link, Internet, Transport, Application).",
      "NAT rewrites private source addresses to a public IP/port; ARP resolves IPv4 addresses to MAC addresses on the local link; DNS resolves names to IP addresses and caches by TTL.",
    ],
    formulas: [
      { label: "IPv4 usable hosts", detail: "For prefix /p: 2^(32 − p) − 2 usable hosts (network + broadcast; /31 and /32 are special cases)." },
      { label: "TCP throughput", detail: "Throughput ≤ window size / RTT; the bandwidth-delay product caps in-flight bytes, so window scaling is needed on high-BDP links." },
      { label: "TCP slow start", detail: "cwnd starts at ~10 MSS (RFC 6928) and roughly doubles each RTT until ssthresh, then grows by ~1 MSS per RTT." },
      { label: "Subnet masks", detail: "/24 = 255.255.255.0, /25 = 255.255.255.128, /26 = 255.255.255.192, /27 = 255.255.255.224." },
    ],
    pitfalls: [
      "TCP does not preserve message boundaries: one recv() can return partial or coalesced writes. Add framing (length prefix or delimiter) on top of TCP.",
      "Flow control (receive window, protects the receiver) is not congestion control (cwnd, protects the network); the effective send window is min(rwnd, cwnd).",
      "Waiting for a timeout on every loss is slow: 3 duplicate ACKs trigger fast retransmit without collapsing cwnd to slow start.",
      "The handshake needs three messages so both sides synchronize initial sequence numbers and confirm bidirectional reachability; a stale duplicate SYN could otherwise open a half-open connection.",
    ],
    questions: [
      {
        prompt: "Why does TCP use a 3-way handshake instead of 2?",
        answer: "Both sides must agree on initial sequence numbers and confirm that each can send and receive. With only two messages, an old duplicate SYN could open a half-open connection and the server would not know the client received its ISN. The third ACK confirms the client received the server's SYN-ACK.",
        explanation: "Sequence-number synchronization prevents old duplicate segments from being mistaken for new data and confirms bidirectional reachability.",
      },
      {
        prompt: "What is the difference between flow control and congestion control in TCP?",
        answer: "Flow control protects the receiver: the advertised receive window tells the sender how much buffer space is available. Congestion control protects the network: the sender maintains a congestion window (cwnd) and backs off on loss or delay signals.",
        explanation: "The effective send window is min(rwnd, cwnd); a fast receiver on a congested network still requires cwnd to back off.",
      },
      {
        prompt: "Given 192.168.1.0/24, how many /26 subnets can you make and how many usable hosts each?",
        answer: "4 subnets (2 bits borrowed: 2² = 4), each with 64 addresses and 62 usable hosts (2⁶ − 2). They are .0/26, .64/26, .128/26, and .192/26.",
        explanation: "Borrowing b bits from the host part creates 2^b equal subnets; the remaining host bits h = 32 − newPrefix give 2^h − 2 usable host addresses.",
      },
    ],
    links: [{ label: "TCP/IP internals", href: "/corecs/computer-networks-internals-tcpip" }],
  },
  {
    id: "web-protocols",
    slugs: ["webprotocols", "http-web-protocols"],
    keywords: ["web protocols", "http", "http/2", "http/3", "http headers", "http caching", "cache-control", "status codes", "etag"],
    title: "HTTP, Caching & Web Protocols",
    domain: "fullstack",
    concepts: [
      "HTTP is a stateless request/response protocol over TCP (HTTP/1.1, HTTP/2) or QUIC/UDP (HTTP/3). Safe methods (GET, HEAD, OPTIONS) do not change state; idempotent methods (GET, PUT, DELETE, HEAD, OPTIONS) can be retried safely; POST is neither.",
      "Status codes: 1xx informational; 2xx success (200 OK, 201 Created, 204 No Content); 3xx redirect/cache (301 permanent, 302 temporary, 304 Not Modified, 307/308 preserve method); 4xx client error (400, 401 unauthenticated, 403 forbidden, 404, 409, 429); 5xx server error (500, 502 bad gateway, 503 unavailable, 504 gateway timeout).",
      "Caching: Cache-Control (max-age, no-cache, no-store, private, public, s-maxage, stale-while-revalidate), ETag + If-None-Match for validation, Last-Modified + If-Modified-Since, and Vary for content negotiation.",
      "HTTPS is HTTP over TLS: the handshake authenticates the server with a certificate, negotiates keys (ECDHE for forward secrecy), and encrypts/authenticates all traffic. HSTS forces HTTPS on future visits.",
      "HTTP/2 adds multiplexing over one TCP connection, header compression (HPACK), and stream prioritization; HTTP/3 moves to QUIC to eliminate TCP head-of-line blocking.",
    ],
    formulas: [
      { label: "Cache freshness", detail: "Fresh while age < max-age (or Expires − Date); once stale, revalidate with ETag/If-None-Match — a 304 has no body." },
      { label: "HTTP/1.1 head-of-line blocking", detail: "One slow response blocks later responses on the same connection; browsers open ~6 connections per origin. HTTP/2 fixes it at the stream layer; HTTP/3 avoids TCP loss blocking." },
      { label: "Status code families", detail: "2xx success, 3xx redirect/cache, 4xx client error, 5xx server error." },
    ],
    pitfalls: [
      "no-cache does not mean 'do not cache': it means cache but always revalidate. Use no-store to forbid storing.",
      "301/302 may be cached by browsers; use 307/308 when the request method must be preserved and 303 to force GET after POST (PRG pattern).",
      "On a CDN, max-age applies to shared caches too; use s-maxage for shared TTL and private to prevent shared caching.",
      "CORS is enforced by the browser, not the server: a request can still reach the server even if the response lacks Access-Control-Allow-Origin. Preflight OPTIONS is triggered for non-simple cross-origin requests.",
    ],
    questions: [
      {
        prompt: "What is the difference between 401 and 403? And 502 vs 504?",
        answer: "401 Unauthorized means authentication is missing or invalid (include WWW-Authenticate); 403 Forbidden means the server understood the request but refuses to authorize it. 502 Bad Gateway means an upstream returned an invalid response; 504 Gateway Timeout means the upstream did not respond in time.",
        explanation: "Matching the status code to the failure layer helps clients and monitoring distinguish auth failures, permission failures, and proxy/upstream failures.",
      },
      {
        prompt: "How does ETag revalidation save bandwidth?",
        answer: "The server sends an ETag with the response. Next time the client sends If-None-Match: <etag>; if unchanged, the server replies 304 Not Modified with no body and the client reuses its cached copy.",
        explanation: "Validation avoids re-transferring the representation while still guaranteeing freshness; it works with strong and weak validators.",
      },
      {
        prompt: "What triggers a CORS preflight, and what does it return?",
        answer: "A browser sends an OPTIONS preflight when a cross-origin request is non-simple: methods other than GET/HEAD/POST, non-safelisted headers, or certain content types such as application/json. The server replies with Access-Control-Allow-Origin, -Methods, -Headers, and optionally -Max-Age and -Credentials.",
        explanation: "Simple requests skip the preflight but still need Access-Control-Allow-Origin on the actual response before JavaScript can read it.",
      },
    ],
    links: [{ label: "HTTP & Web Protocols", href: "/fullstack/webprotocols" }],
  },
  {
    id: "system-design",
    slugs: ["systemdesignviz", "system-design", "system-design-scalability-caching-sharding"],
    keywords: ["system design", "scalability", "sharding", "consistent hashing", "cap theorem", "load balancing", "distributed systems", "pacelc", "quorum"],
    title: "System Design: Scaling, Caching & Consistency",
    domain: "advanced",
    concepts: [
      "Scale up (vertical) by making one machine bigger; scale out (horizontal) by adding machines behind a load balancer. Stateless services scale out easily; stateful ones need sharding or replication.",
      "Caching layers: browser/CDN → reverse proxy/API gateway → application cache (Redis/Memcached) → database buffer pool. Use TTLs, cache-aside (lazy loading), write-through/write-behind, and explicit invalidation.",
      "CAP: during a network partition a distributed store chooses Consistency or Availability (partition tolerance is mandatory in practice). PACELC adds: else (no partition), trade Latency vs Consistency.",
      "Sharding partitions data by a key (range or hash). Hash sharding balances load but breaks range queries; consistent hashing with virtual nodes minimizes key movement when nodes join or leave.",
      "Replication improves read throughput and availability. Synchronous replication is strongly consistent but slower; asynchronous replication risks stale reads and lost writes on failover. Quorums: R + W > N gives read-your-writes on the latest value.",
      "Idempotency keys make retried writes safe; rate limiting protects services; circuit breakers and timeouts prevent cascading failures.",
    ],
    formulas: [
      { label: "Quorum consistency", detail: "Strong read-your-writes when R + W > N (N replicas; R read quorum, W write quorum). Example: N = 3, W = 2, R = 2." },
      { label: "Availability (serial)", detail: "For components in series, A_total = A₁ × A₂ × …; redundant parallel paths multiply unavailability: A_total ≈ 1 − (1 − A₁)(1 − A₂)." },
      { label: "Cache hit ratio", detail: "Average latency = hitRatio × cacheLatency + (1 − hitRatio) × originLatency. 95% hits at 1 ms cache / 100 ms origin ≈ 6 ms average." },
      { label: "Consistent hashing", detail: "With K keys and N nodes, adding or removing one node moves ~K/N keys instead of nearly all keys with modulo hashing." },
    ],
    pitfalls: [
      "Caching without an invalidation strategy causes stale reads; always define a TTL and write-path invalidation or versioned keys.",
      "Sharding by a low-cardinality or hot key creates hotspots; choose a high-cardinality key or salt hot partitions.",
      "Claiming 'strong consistency' with async replication is wrong — failover can lose the last writes.",
      "Ignoring the thundering herd when a popular key expires; use request coalescing (singleflight) or probabilistic early expiry.",
    ],
    questions: [
      {
        prompt: "Design a URL shortener: how do you generate short codes and avoid collisions?",
        answer: "Use a globally unique ID (distributed counter/Snowflake or UUID) encoded in base62; collisions are impossible if the ID is unique. Alternatively hash the long URL and resolve collisions with a counter suffix, or check-and-insert with a unique constraint.",
        explanation: "Base62 of a 64-bit ID yields ~10–11 characters; a key-value store maps code → long URL and a 301/302 redirect points to the target. Cache hot codes at the edge.",
      },
      {
        prompt: "Why is consistent hashing preferred over hash(key) % N for a distributed cache?",
        answer: "With modulo hashing, changing N remaps almost every key, causing a cache-miss storm. Consistent hashing places nodes and keys on a ring, so adding or removing one node moves only about K/N keys.",
        explanation: "Virtual nodes (multiple ring positions per physical node) smooth load distribution and let heterogeneous machines take a proportional share of keys.",
      },
      {
        prompt: "What is the difference between cache-aside and write-through caching?",
        answer: "Cache-aside (lazy loading) reads miss → load from DB → populate cache, and writes update the DB then invalidate or update the cache. Write-through writes to cache and DB synchronously for consistency at the cost of write latency. Write-behind buffers writes in cache and flushes asynchronously, risking data loss.",
        explanation: "Cache-aside is simple and resilient to cache failures but has a cold-start miss penalty; write-through is consistent but slower on writes.",
      },
    ],
    links: [{ label: "System Design & Scalability", href: "/advanced/systemdesignviz" }],
  },
  {
    id: "digital-logic",
    slugs: ["digital-logic"],
    keywords: ["digital logic", "boolean algebra", "logic gates", "k-map", "karnaugh", "flip-flop", "finite state machine", "multiplexer", "adders"],
    title: "Digital Logic: Gates, Boolean Algebra & Sequential Circuits",
    domain: "corecs",
    concepts: [
      "Combinational circuits depend only on current inputs (gates, adders, multiplexers, decoders); sequential circuits have state stored in flip-flops/latches and depend on inputs plus state.",
      "NAND and NOR are functionally complete: any Boolean function can be built from only NANDs or only NORs. De Morgan: ¬(A·B) = ¬A + ¬B and ¬(A+B) = ¬A·¬B.",
      "Sum-of-products (SOP) comes from a truth table; Karnaugh maps minimize two-level logic by grouping 1s in power-of-two rectangles (including wrap-around edges) and exploiting don't-cares.",
      "Half adder: S = A ⊕ B, C = A·B. Full adder: S = A ⊕ B ⊕ Cin, Cout = A·B + Cin·(A ⊕ B). Ripple-carry delay grows O(n); carry-lookahead trades gates for O(log n) depth.",
      "Flip-flops: SR (invalid when S = R = 1), JK (toggles when J = K = 1), D (Q_next = D, used in registers), T (toggles when T = 1). Setup and hold times must be respected around the clock edge.",
      "Mealy outputs depend on state + input; Moore outputs depend only on state. A sequence detector is a classic Mealy/Moore FSM.",
    ],
    formulas: [
      { label: "De Morgan", detail: "¬(A · B) = ¬A + ¬B; ¬(A + B) = ¬A · ¬B." },
      { label: "Full adder", detail: "S = A ⊕ B ⊕ Cin; Cout = A·B + Cin·(A ⊕ B)." },
      { label: "Flip-flop next state", detail: "D: Q⁺ = D; JK: Q⁺ = J·Q̄ + K̄·Q; T: Q⁺ = T ⊕ Q; SR: Q⁺ = S + R̄·Q (S·R = 0 required)." },
      { label: "N-bit ripple-carry delay", detail: "t_ripple ≈ N × t_FA (carry propagation dominates); carry-lookahead computes carries in parallel." },
      { label: "State capacity", detail: "k state bits can represent up to 2^k states; a sequence detector for an n-bit pattern needs ~n states." },
    ],
    pitfalls: [
      "SR latch with S = R = 1 is forbidden/unpredictable; encode valid inputs or use JK/D flip-flops.",
      "K-map groups must have size 1, 2, 4, 8, …; diagonal groups are invalid, but edges wrap around.",
      "Setup/hold violations cause metastability: data must be stable for t_setup before and t_hold after the active clock edge.",
      "A Mealy machine can glitch outputs when inputs change asynchronously; Moore outputs are cleaner but react one cycle later.",
    ],
    questions: [
      {
        prompt: "Why are NAND gates called universal gates?",
        answer: "Any Boolean function can be expressed with AND, OR, and NOT, and each of those can be built from NANDs alone: NOT = NAND tied inputs, AND = NAND + NOT, OR = NOTs into NAND by De Morgan. Therefore any circuit can be built from NANDs.",
        explanation: "NOR is likewise universal; CMOS favors NAND/NOR because AND/OR need an extra inverter stage.",
      },
      {
        prompt: "What is the difference between a latch and a flip-flop?",
        answer: "A latch is level-sensitive and transparent while its enable is active, so input changes propagate through. A flip-flop is edge-triggered (or master-slave) and updates its output only at the clock edge, making synchronous timing analysis predictable.",
        explanation: "CPU registers use edge-triggered D flip-flops; latches are used for timing borrowing and low-area storage but complicate static timing analysis.",
      },
      {
        prompt: "How many 2-input NAND gates do you need for a 2-input XOR?",
        answer: "Four: n = NAND(a, b); x = NAND(a, n); y = NAND(b, n); out = NAND(x, y) = a ⊕ b.",
        explanation: "XOR is not monotonic, so it cannot be built with AND/OR alone; sharing the intermediate NAND(a, b) brings the classic implementation down to four gates.",
      },
    ],
  },
  {
    id: "computer-architecture",
    slugs: ["computer-architecture"],
    keywords: ["computer architecture", "cpu pipeline", "pipelining", "cache hierarchy", "risc-v", "endianness", "instruction set", "branch prediction"],
    title: "Computer Architecture: CPU, Caches & Endianness",
    domain: "corecs",
    concepts: [
      "Instruction cycle: fetch → decode → execute → memory → writeback. The ISA is the contract between software and hardware; microarchitecture is how a chip implements it (pipelining, out-of-order, branch prediction).",
      "Performance = Instructions × Cycles per instruction (CPI) × Clock cycle time (Iron Law). Pipelining increases throughput, not single-instruction latency, and is limited by data, control, and structural hazards.",
      "Memory hierarchy: registers → L1/L2/L3 caches → DRAM → SSD/disk. Caches exploit temporal and spatial locality; average access time AMAT = hit time + miss rate × miss penalty.",
      "Little-endian stores the least significant byte at the lowest address (x86, typical ARM); big-endian stores the most significant byte first (network byte order).",
      "RISC uses fixed-length instructions and load/store architecture, making pipelining easier; CISC has variable-length, memory-operand instructions and decodes to micro-ops internally.",
      "Forwarding/bypassing resolves many data hazards; stalls handle load-use; branch prediction + speculative execution handle control hazards, flushing on misprediction.",
    ],
    formulas: [
      { label: "CPU performance (Iron Law)", detail: "CPU time = Instruction count × CPI × Clock cycle time = IC × CPI / clock rate." },
      { label: "AMAT", detail: "AMAT = Hit time + Miss rate × Miss penalty. Multi-level: T_L1 + m_L1 × (T_L2 + m_L2 × T_mem)." },
      { label: "Speedup (Amdahl)", detail: "Speedup = 1 / ((1 − p) + p / s), where p is the improved fraction and s its speedup." },
      { label: "Pipeline speedup", detail: "Ideal throughput speedup ≈ number of stages k, limited by hazards; single-instruction latency is roughly k × stage delay plus fill/drain." },
      { label: "Endianness example", detail: "0x12345678 in memory at increasing addresses: little-endian → 78 56 34 12; big-endian → 12 34 56 78." },
    ],
    pitfalls: [
      "Pipelining does not reduce the latency of a single instruction; it increases instruction throughput.",
      "A bigger cache is not always faster: higher associativity/size can increase hit time, and oversized cache lines waste bandwidth.",
      "Endianness matters when casting byte buffers, reading files/network data, or type-punning; use explicit byte-order conversion (htons/ntohl).",
      "Amdahl's law: speeding up only part of a program caps the overall gain; optimize the frequently executed critical path first.",
    ],
    questions: [
      {
        prompt: "What is AMAT and how does a second-level cache improve it?",
        answer: "AMAT = hit time + miss rate × miss penalty. An L2 cache reduces the effective miss penalty of L1: L1 misses that hit in L2 cost L2 hit time instead of full DRAM latency, lowering average memory access time.",
        explanation: "L2 is larger but slower than L1; it catches many L1 misses so expensive DRAM traffic is reserved for a small fraction of accesses.",
      },
      {
        prompt: "Convert 0x0A0B0C0D to bytes for little-endian and big-endian at increasing addresses.",
        answer: "Little-endian: 0D 0C 0B 0A (least significant byte first). Big-endian: 0A 0B 0C 0D (most significant byte first).",
        explanation: "Endianness defines byte order in memory, not bit order within a byte; network protocols use big-endian ('network byte order').",
      },
      {
        prompt: "What is a data hazard and how does forwarding help?",
        answer: "A data hazard occurs when an instruction needs a result a previous instruction in the pipeline has not yet written back. Forwarding routes the result from the EX/MEM or MEM/WB pipeline register directly to the dependent instruction's ALU input, avoiding a stall; a load-use hazard still needs one bubble.",
        explanation: "Without forwarding the pipeline stalls 1–2 cycles on every ALU dependency; load-use cannot be fully hidden because the loaded value is only available after MEM.",
      },
    ],
    links: [{ label: "Computer Architecture topic", href: "/corecs/computer-architecture" }],
  },
  {
    id: "memory-allocators",
    slugs: ["memory-allocators", "malloc", "heap-management"],
    keywords: ["memory allocators", "memory allocation", "malloc", "free()", "fragmentation", "malloc bins", "slab allocator", "heap management"],
    title: "Memory Allocators: malloc, Fragmentation & Bins",
    domain: "corecs",
    concepts: [
      "The heap allocator manages a contiguous virtual region; malloc returns an aligned block and free returns it to a free list/bin. Headers store size/flags just before the payload (e.g. glibc chunk headers).",
      "Internal fragmentation is wasted space inside an allocated block (rounding, minimum chunk size); external fragmentation is free memory split into pieces too small to satisfy a request.",
      "Allocation strategies: first-fit, next-fit, best-fit, segregated free lists/bins by size class, and slab allocators for fixed-size objects to cut overhead and fragmentation.",
      "sbrk extends the heap contiguously; mmap creates separate mappings for large allocations so they can be returned to the OS immediately on free. glibc uses per-thread arenas to reduce lock contention.",
      "Virtual memory backs malloc lazily: pages are demand-zeroed on first touch; RSS grows as pages are written, not when malloc returns.",
      "Coalescing adjacent free blocks on free keeps large regions available; boundary tags make backward coalescing O(1).",
    ],
    formulas: [
      { label: "Header overhead", detail: "≈ 8–16 bytes per allocation plus 16-byte alignment on 64-bit; malloc(1) commonly consumes 32 bytes including header and alignment." },
      { label: "External fragmentation", detail: "1 − (largest free block / total free memory); closer to 0 is better." },
      { label: "Allocator time", detail: "Segregated fits / slab: O(1) average allocate and free; unsorted first-fit can degrade toward O(n) in the free list." },
      { label: "Alignment", detail: "malloc guarantees alignment for any fundamental type (16 bytes on x86-64 System V); returned addresses are multiples of 16." },
    ],
    pitfalls: [
      "Freeing a pointer twice or freeing a non-heap pointer is undefined behavior and corrupts allocator metadata.",
      "Use-after-free: reading or writing a freed block may silently corrupt a reallocated object; AddressSanitizer catches it.",
      "Memory leaks are reachable allocations with no remaining pointer; RSS grows until OOM. Valgrind/LeakSanitizer detect leaks.",
      "Mixing malloc/free with new/delete or freeing across different allocator DLLs is undefined behavior.",
    ],
    questions: [
      {
        prompt: "Internal vs external fragmentation — give an example of each.",
        answer: "Internal: malloc(1) returns a 32-byte chunk because of header + alignment/minimum chunk size, wasting 31 bytes inside the block. External: 1 MB of free memory is split into 4 KB fragments, so a 100 KB request cannot be satisfied without growing the heap.",
        explanation: "Internal fragmentation is predictable per allocation (size-class rounding); external fragmentation depends on allocation/free patterns and is reduced by coalescing, compaction, or segregated size classes.",
      },
      {
        prompt: "Why doesn't touching 100 MB allocated by malloc immediately show 100 MB of RSS?",
        answer: "malloc reserves address space via sbrk/mmap, but physical pages are allocated lazily on first write (demand paging). Until pages are touched they are mapped but not resident; reading fresh anonymous pages returns zero pages.",
        explanation: "This is why calloc for large allocations can use mmap'd zero pages cheaply, and why tools distinguish virtual size (VSZ) from resident set size (RSS).",
      },
      {
        prompt: "What does coalescing do and how can it be done in O(1)?",
        answer: "Coalescing merges adjacent free blocks into a larger block when one is freed, reducing external fragmentation. Boundary tags store size/free flags at both ends of a block, so free() can inspect the previous block's footer and the next block's header in O(1).",
        explanation: "Without coalescing, repeated allocate/free cycles fragment the heap into many small non-adjacent holes; boundary tags make merging constant time.",
      },
    ],
    links: [{ label: "Memory Allocators topic", href: "/corecs/memory-allocators" }],
  },
  {
    id: "c-programming",
    slugs: ["c-programming"],
    keywords: ["c programming", "c language", "c pointers", "undefined behavior", "pointers", "c memory", "structs"],
    title: "C Programming: Pointers, Memory & Undefined Behavior",
    domain: "corecs",
    concepts: [
      "Memory layout of a process: text (code), data (initialized globals), BSS (zero-initialized globals), heap (grows up, malloc), and stack (grows down, locals/call frames).",
      "A pointer stores an address; *p dereferences and &x takes an address. Pointer arithmetic is scaled by the pointed-to type and is only defined within the same array object (one past the end is allowed; dereferencing it is not).",
      "Arrays decay to pointers when passed to functions; sizeof(arr) inside a function gives pointer size, not array size — pass the length explicitly.",
      "Undefined behavior (UB): signed integer overflow, out-of-bounds access, use-after-free, uninitialized reads, strict-aliasing violations. The compiler may assume UB never happens and optimize unpredictably.",
      "String functions expect NUL-terminated char arrays; strlen does not include the terminator. Use snprintf and check truncation; gets is unsafe and removed from C11.",
      "Storage duration and linkage: automatic (stack), static (whole program), dynamic (malloc/free). static locals keep their value across calls; const means read-only through that name, not immutable storage.",
    ],
    formulas: [
      { label: "Array indexing", detail: "a[i] is defined as *(a + i) — address = base + i × sizeof(*a)." },
      { label: "Pointer arithmetic", detail: "p + n advances by n × sizeof(*p) bytes; p2 − p1 yields the number of elements between them in the same array." },
      { label: "Stack frame", detail: "Each call pushes a frame (return address, saved registers, locals); deep recursion overflows the stack (typically ~8 MB on Linux)." },
      { label: "Integer sizes (LP64)", detail: "char 1, short 2, int 4, long 8, pointer 8 bytes; use <stdint.h> types for fixed widths." },
    ],
    pitfalls: [
      "char *s = \"hello\"; s[0] = 'H'; is undefined behavior — string literals may live in read-only memory; use const char * or a char[] array.",
      "malloc returns uninitialized void * memory; check for NULL and compile as C (implicit conversion from void * fails in C++).",
      "Comparing pointers from different arrays with < or > (or subtracting them) is undefined behavior; use == / != for equality only.",
      "scanf(\"%s\", buf) has no bounds check; use a width limit or fgets. Never use gets.",
      "Signed overflow is UB, so if (x + 1 < x) may be optimized away; use unsigned arithmetic when wrap-around is intended.",
    ],
    questions: [
      {
        prompt: "What is the difference between char s[] = \"abc\" and char *s = \"abc\"?",
        answer: "char s[] allocates a mutable 4-byte array on the stack (or static storage) containing 'a', 'b', 'c', '\\0'. char *s points to a string literal that should not be modified (writing is undefined behavior); only the pointer itself is mutable.",
        explanation: "Use const char * for literals and char[] when you need to modify the characters.",
      },
      {
        prompt: "Why is dereferencing a pointer after free() undefined behavior even if the memory still contains the old bytes?",
        answer: "The pointer's lifetime ended with free(); the allocator may reuse or unmap the block at any time, and the compiler may assume freed memory is never accessed. It may appear to work until malloc reuses the chunk, causing silent corruption.",
        explanation: "AddressSanitizer quarantines freed memory to catch use-after-free; in production it often shows up as hard-to-reproduce data corruption or crashes.",
      },
      {
        prompt: "What does sizeof return for an array parameter inside a function?",
        answer: "It returns the size of the pointer parameter (e.g. 8 bytes on a 64-bit system), not the array size, because the array decays to a pointer in the parameter list.",
        explanation: "Pass the length as a separate parameter, or pass a pointer to an array (int (*a)[N]) which preserves the size.",
      },
    ],
    links: [{ label: "C Programming topic", href: "/corecs/c-programming" }],
  },
  {
    id: "javascript",
    slugs: ["jsviz", "javascript"],
    keywords: ["javascript", "ecmascript", "closures", "promises", "prototype chain", "async await", "destructuring"],
    title: "JavaScript: Event Loop, Closures & Equality",
    domain: "fullstack",
    concepts: [
      "JavaScript is single-threaded with an event loop: the synchronous call stack runs to completion, then all microtasks (Promise callbacks, queueMicrotask) drain, then one macrotask (setTimeout, I/O, UI events) runs, then rendering.",
      "Closures capture bindings (variables) by reference from their lexical environment, not snapshots of values; a returned function keeps its outer scope alive.",
      "== performs type coercion ('' == 0 is true, null == undefined is true) while === requires same type and value. Use === except x == null to check null/undefined together.",
      "Promises have three states (pending, fulfilled, rejected) and are eager; async/await is syntactic sugar over promises. Promise.all rejects on first failure; allSettled waits for all; race settles with the first.",
      "For regular functions this is determined at call time: method call → receiver, standalone call → undefined in strict mode, new → new object; arrow functions inherit this lexically.",
      "Hoisting: var declarations are hoisted and initialized to undefined; let/const are hoisted but in the temporal dead zone until initialization; function declarations are fully hoisted.",
    ],
    formulas: [
      { label: "Event loop order", detail: "Call stack empties → drain all microtasks → render (if needed) → next macrotask → repeat. Microtasks scheduled inside microtasks also drain before the next macrotask." },
      { label: "Promise combinators", detail: "Promise.all → results or first rejection; allSettled → always fulfills with {status, value|reason}; race → first settled; any → first fulfilled or AggregateError." },
      { label: "Debounce vs throttle", detail: "Debounce runs after N ms of silence (search input); throttle runs at most once per N ms (scroll/mousemove)." },
    ],
    pitfalls: [
      "setTimeout(fn, 0) is a macrotask, so a resolved Promise .then queued after it still runs first.",
      "Passing a method as a callback loses this (arr.map(obj.method)); bind it or wrap it in an arrow function.",
      "typeof null === 'object' is a historical bug; check value === null explicitly.",
      "Floating point: 0.1 + 0.2 !== 0.3; compare with an epsilon or use integer cents for money.",
      "Mutating an array while iterating can skip elements; map/filter return new arrays, forEach returns undefined.",
    ],
    questions: [
      {
        prompt: "What logs first: setTimeout(() => console.log('timeout'), 0) or Promise.resolve().then(() => console.log('promise'))?",
        answer: "'promise' logs first, then 'timeout'. The resolved promise callback is a microtask and drains before the next macrotask (the timer callback).",
        explanation: "Even with a 0 ms delay, setTimeout queues a macrotask; microtasks always run immediately after the current synchronous script completes.",
      },
      {
        prompt: "Why does a closure inside a for loop with var print the final value each time, while let prints each iteration's value?",
        answer: "var is function-scoped, so all closures capture the same binding, which ends at the final value. let is block-scoped and creates a fresh binding per iteration, so each closure captures its own.",
        explanation: "Closures capture bindings (variables), not snapshots of values.",
      },
      {
        prompt: "How do you implement a reliable sleep(ms) in JavaScript?",
        answer: "const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)); then await sleep(1000) inside an async function.",
        explanation: "The promise resolves when the timer macrotask fires; while awaiting, the event loop remains free to process other tasks.",
      },
    ],
    links: [{ label: "JavaScript Visualizer", href: "/fullstack/jsviz" }],
  },
  {
    id: "typescript",
    slugs: ["tsviz", "typescript"],
    keywords: ["typescript", "type narrowing", "generics", "structural typing", "type inference", "discriminated union", "utility types"],
    title: "TypeScript: Structural Types, Narrowing & Generics",
    domain: "fullstack",
    concepts: [
      "TypeScript is structurally typed: compatibility depends on the shape (members) of types, not their names. any disables checking, unknown is the type-safe top type requiring narrowing before use, never is the bottom type.",
      "Narrowing with typeof, instanceof, in, equality checks, and user-defined type guards (x is T) refines union types within control-flow branches.",
      "Generics preserve relationships between input and output types (function first<T>(xs: T[]): T | undefined); constraints (T extends { id: string }) restrict allowed types.",
      "interface vs type: both describe object shapes; interfaces support declaration merging and suit public object contracts, while type aliases express unions, tuples, and mapped/conditional types.",
      "Utility types: Partial<T>, Required<T>, Readonly<T>, Pick<T,K>, Omit<T,K>, Record<K,V>, Exclude/Extract, ReturnType, Awaited. Discriminated unions with a literal tag enable exhaustive never checks.",
      "Types are erased at emit: no runtime validation comes from a type annotation. Validate external data (API/JSON) with a schema or manual guards.",
    ],
    formulas: [
      { label: "Type-safe unknown flow", detail: "unknown → narrow with typeof x === 'string' or a type guard → concrete type; any skips every check and propagates unsafety." },
      { label: "Exhaustiveness check", detail: "In a discriminated union switch, the default branch assigns const _exhaustive: never = value; so adding a variant becomes a compile error." },
      { label: "Structural assignability", detail: "{ a: number; b: string } is assignable to { a: number } (extra properties allowed for non-fresh values); object literals get excess property checks." },
      { label: "Mapped type", detail: "{ [K in keyof T]?: T[K] } ≡ Partial<T>; { readonly [K in keyof T]: T[K] } ≡ Readonly<T>." },
    ],
    pitfalls: [
      "Using any to silence errors removes type safety and hides bugs; prefer unknown at boundaries and narrow.",
      "as assertions do not perform runtime conversion — a wrong assertion compiles fine and fails at runtime.",
      "Optional properties (?) add undefined, so enable strictNullChecks; without it null/undefined are assignable to everything.",
      "JSON.parse returns any; annotate plus validate instead of trusting the parsed shape.",
      "Const enums and enum have runtime emit; union string literals often produce simpler, erasable code.",
    ],
    questions: [
      {
        prompt: "What is the difference between unknown and any?",
        answer: "Both can hold any value, but unknown cannot be used until narrowed to a more specific type; any opts out of type checking entirely and allows any operation. unknown is safe for external inputs; any propagates unsafety.",
        explanation: "function f(x: unknown) { x.toUpperCase(); } is a compile error until you check typeof x === 'string'; with any it compiles and can crash at runtime.",
      },
      {
        prompt: "How do discriminated unions make state modeling safer?",
        answer: "Give each variant a shared literal tag (e.g. { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string }). Narrowing on status gives access only to fields valid for that variant, and a never exhaustiveness check catches unhandled cases at compile time.",
        explanation: "Impossible states (like loading with data) become unrepresentable, eliminating whole classes of bugs.",
      },
      {
        prompt: "Why doesn't a TypeScript interface validate data at runtime?",
        answer: "Types are erased during compilation to JavaScript; at runtime nothing checks the shape. Data from fetch/JSON.parse must be validated with runtime code (manual type guards or a schema library like Zod).",
        explanation: "A type assertion like data as User is a promise to the compiler, not a runtime check.",
      },
    ],
    links: [{ label: "TypeScript Visualizer", href: "/fullstack/tsviz" }],
  },
  {
    id: "web-security",
    slugs: ["websecurity", "web-security"],
    keywords: ["web security", "xss", "csrf", "csp", "sql injection", "same-origin policy", "owasp", "content security policy", "cross-site scripting"],
    title: "Web Security: XSS, CSRF, CSP & CORS",
    domain: "security",
    concepts: [
      "Same-Origin Policy (SOP) is enforced by browsers: scripts on origin A can read responses from origin B only if scheme, host, and port all match, unless CORS headers allow it. SOP does not prevent requests from being sent, only reading responses.",
      "XSS injects attacker script into a trusted page: stored (persisted), reflected (echoed from the request), or DOM-based (client-side sink). Defenses: context-aware output encoding, sanitization (DOMPurify), CSP, and avoiding innerHTML/dangerouslySetInnerHTML.",
      "CSRF tricks a logged-in user's browser into sending an authenticated state-changing request. Defenses: SameSite cookies, CSRF tokens, Origin/Referer checks, and never using GET for state changes.",
      "CSP restricts resource loading and inline scripts via Content-Security-Policy (default-src, script-src, nonce/hash, 'strict-dynamic'). It is defense-in-depth against XSS, not a substitute for output encoding.",
      "SQL injection comes from concatenating untrusted input into queries; use parameterized queries/prepared statements. Command injection: avoid shell strings and use execFile/argument arrays.",
      "Passwords must be hashed with a slow, salted KDF (bcrypt, scrypt, Argon2), never MD5/SHA-256 alone; TLS protects data in transit; secrets belong in a vault/env, not client code.",
    ],
    formulas: [
      { label: "CORS preflight", detail: "Non-simple cross-origin request → browser sends OPTIONS with Origin + Access-Control-Request-Method/Headers; server must reply with matching Access-Control-Allow-* and 2xx before the real request is sent." },
      { label: "CSP baseline", detail: "default-src 'self'; script-src 'self' 'nonce-<random>'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'." },
      { label: "Password KDF cost", detail: "Argon2id/bcrypt tuned to ~100–300 ms per hash on the server; increasing cost slows offline brute force." },
      { label: "Cookie flags", detail: "Secure (HTTPS only) + HttpOnly (no JS access) + SameSite=Lax/Strict (CSRF mitigation) + Path/Domain scoping." },
    ],
    pitfalls: [
      "CORS is not API access control: non-browser clients ignore it, and simple cross-origin requests still execute server-side even when the browser blocks reading the response.",
      "Escaping only < and > is not enough across HTML attribute, URL, JS, and CSS contexts — encoding must match the sink context.",
      "Storing JWTs in localStorage exposes them to XSS; HttpOnly Secure SameSite cookies reduce token theft (but need CSRF protection).",
      "SameSite=Lax still sends cookies on top-level GET navigations; state-changing endpoints must never be GET.",
    ],
    questions: [
      {
        prompt: "Explain stored vs reflected vs DOM-based XSS with a defense for each.",
        answer: "Stored XSS persists malicious input (e.g. a comment) and serves it to every viewer; defend with output encoding, sanitization on render, and CSP. Reflected XSS echoes request input (e.g. a search query) immediately; defend with context-aware encoding and framework auto-escaping. DOM XSS comes from client-side sinks like innerHTML writing attacker-controlled data; defend with textContent/safe DOM APIs and sanitization.",
        explanation: "All three execute in the victim's origin, so they can steal tokens and act as the user; CSP with nonces limits script execution even if a sink is missed.",
      },
      {
        prompt: "How does a synchronizer CSRF token work?",
        answer: "The server embeds an unpredictable token tied to the user's session in forms or requests (e.g. a custom header). On state-changing requests it compares the submitted token with the session's expected token; an attacker's cross-site page cannot read the token due to Same-Origin Policy.",
        explanation: "Double-submit cookies are a stateless alternative: a random value in a cookie that must also appear in a request header or form field; the attacker cannot read or set it cross-origin.",
      },
      {
        prompt: "Does Access-Control-Allow-Origin: * work with credentials?",
        answer: "No. With credentials: 'include', the wildcard origin is rejected; the server must echo a specific allowed origin and send Access-Control-Allow-Credentials: true.",
        explanation: "Wildcard plus credentials would let any site make authenticated requests and read responses, so the CORS spec forbids that combination.",
      },
    ],
    links: [{ label: "Web Security topic", href: "/security/websecurity" }],
  },
  {
    id: "auth",
    slugs: ["authviz", "authentication", "authentication-authorization-jwt-oauth2"],
    keywords: ["authentication", "authorization", "jwt", "oauth", "oauth2", "oidc", "openid connect", "rbac", "passkeys", "session cookies"],
    title: "Authentication & Authorization: JWT, OAuth2 & Sessions",
    domain: "security",
    concepts: [
      "Authentication proves who you are (passwords, passkeys/WebAuthn, OTP, SSO); authorization decides what you may do (RBAC roles, ABAC attributes, ReBAC relationships).",
      "Session cookies store an opaque session ID server-side; JWTs are self-contained signed tokens (header.payload.signature). JWT signatures (HS256 shared secret or RS256/ES256 asymmetric) provide integrity and authenticity, not confidentiality — payloads are base64url and readable.",
      "OAuth 2.0 is a delegated authorization framework: Authorization Code + PKCE is the flow for web/native apps; client credentials for machine-to-machine; implicit and password flows are deprecated. OIDC adds an identity layer (ID token) on top of OAuth2.",
      "JWT validation must check the signature, alg (never accept none), iss, aud, exp, and nbf. Short-lived access tokens plus refresh token rotation limit theft; revocation is hard for stateless JWTs — use short TTLs or a denylist.",
      "Password storage uses salted slow hashes (Argon2id/bcrypt/scrypt); MFA/passkeys resist phishing. OAuth state + PKCE protect against CSRF and authorization-code interception.",
    ],
    formulas: [
      { label: "JWT structure", detail: "base64url(header) + '.' + base64url(payload) + '.' + base64url(signature); signature = Sign(header + '.' + payload, key)." },
      { label: "OAuth2 Authorization Code + PKCE", detail: "Client generates code_verifier, sends code_challenge = BASE64URL(SHA256(verifier)) → user authorizes → server redirects with code → client exchanges code + verifier for tokens." },
      { label: "Token lifetime trade-off", detail: "Access token TTL short (5–15 min) to limit blast radius; refresh token longer with rotation and reuse detection." },
      { label: "RBAC check", detail: "Allow if any role assigned to the subject grants the required permission on the resource; deny by default." },
    ],
    pitfalls: [
      "Putting secrets or PII in JWT payloads — they are signed, not encrypted (use JWE if confidentiality is needed).",
      "Accepting alg: none or trusting the token's alg header without an allowlist enables signature-bypass attacks.",
      "Storing JWTs in localStorage exposes them to XSS; HttpOnly cookies need CSRF protection (SameSite + token).",
      "OAuth is not authentication by itself; use OIDC's ID token or validate the access token with the userinfo endpoint.",
      "Using a fast hash (SHA-256) for passwords makes GPU cracking cheap; use a memory-hard KDF and per-user salt.",
    ],
    questions: [
      {
        prompt: "What is the difference between OAuth 2.0 and OpenID Connect?",
        answer: "OAuth 2.0 grants delegated access to resources (access tokens) — it is an authorization framework. OpenID Connect (OIDC) is an identity layer on top of OAuth 2.0 that adds an ID token (a JWT with user identity claims) and standard endpoints (discovery, userinfo) so clients can authenticate users.",
        explanation: "Using OAuth access tokens as proof of identity is a classic mistake; OIDC's ID token is intended for the client to verify who the user is.",
      },
      {
        prompt: "Why is Authorization Code + PKCE recommended for SPAs and mobile apps?",
        answer: "Public clients cannot keep a client secret. PKCE binds the authorization request to the token exchange with a one-time verifier/challenge, so an intercepted authorization code cannot be redeemed by an attacker. The authorization code is also never exposed in the browser URL fragment.",
        explanation: "Implicit flow returned tokens directly in the URL fragment, where they could leak via history or referrer and lacked client authentication; PKCE + code exchange fixes both.",
      },
      {
        prompt: "How do you revoke a JWT before it expires?",
        answer: "You generally cannot invalidate a stateless JWT without server state; practical options are short expirations (minutes), a server-side denylist keyed by jti until expiry, rotating signing keys, or session version claims checked against the user record.",
        explanation: "This is the core trade-off of stateless tokens: verification is fast and scalable, but revocation requires either waiting for expiry or adding a lookup.",
      },
    ],
    links: [{ label: "Auth Visualizer", href: "/security/authviz" }],
  },
] as const;

/* -------------------------------------------------------------------------- */
/*  Catalog matching & domain fallback templates                              */
/* -------------------------------------------------------------------------- */

const ACTIVE_TOPIC_OPTIONS: RevisionTopicOption[] = catalogTopics
  .filter((topic) => topic.status === "active")
  .map((topic) => ({
    slug: topic.slug,
    title: topic.name,
    domain: topic.domain,
    canonicalPath: topic.canonicalPath,
  }));

export function getActiveRevisionTopicOptions(
  allTopics: readonly Topic[] = catalogTopics
): RevisionTopicOption[] {
  return allTopics
    .filter((topic) => topic.status === "active")
    .map((topic) => ({
      slug: topic.slug,
      title: topic.name,
      domain: topic.domain,
      canonicalPath: topic.canonicalPath,
    }));
}

function normalizeMatchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+#/]+/g, " ")
    .replace(/\//g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function containsPhrase(haystack: string, phrase: string): boolean {
  if (!phrase) return false;
  return ` ${haystack} `.includes(` ${phrase} `);
}

/**
 * Resolve the curated catalog entry for a topic using, in order:
 * exact slug, slugified title, then keyword/phrase overlap scoring.
 * Returns null when no entry matches (callers fall back to a domain template).
 */
export function findCatalogEntry(
  topicMeta: Pick<RevisionTopicMeta, "slug" | "title">,
  catalog: readonly RevisionCatalogEntry[] = REVISION_CATALOG
): RevisionCatalogEntry | null {
  if (!Array.isArray(catalog) || catalog.length === 0) return null;
  const slug = typeof topicMeta?.slug === "string" ? topicMeta.slug.trim().toLowerCase() : "";
  const title = typeof topicMeta?.title === "string" ? topicMeta.title.trim() : "";
  const titleSlug = title ? slugifyTitle(title) : "";

  for (const entry of catalog) {
    if (!entry || !Array.isArray(entry.slugs)) continue;
    if (slug && entry.slugs.includes(slug)) return entry;
    if (titleSlug && entry.slugs.includes(titleSlug)) return entry;
  }

  const haystack = normalizeMatchText(`${slug} ${title}`);
  if (!haystack) return null;
  const tokens = new Set(haystack.split(" ").filter(Boolean));

  let best: RevisionCatalogEntry | null = null;
  let bestScore = 0;
  for (const entry of catalog) {
    if (!entry || !Array.isArray(entry.keywords)) continue;
    let score = 0;
    for (const keyword of entry.keywords) {
      if (typeof keyword !== "string") continue;
      const phrase = normalizeMatchText(keyword);
      if (!phrase) continue;
      if (phrase.includes(" ")) {
        if (containsPhrase(haystack, phrase)) score += 12;
      } else if (tokens.has(phrase)) {
        score += 10;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return best;
}

interface DomainFallbackTemplate {
  concepts: string[];
  formulas: RevisionFormula[];
  pitfalls: string[];
  questions: RevisionQuestion[];
}

function buildDomainFallback(title: string, domain: DomainKey, domainName: string): DomainFallbackTemplate {
  switch (domain) {
    case "dsa":
      return {
        concepts: [
          `Core model of ${title}: identify the data structure's invariant, the operation you must optimize, and the input-size variable n.`,
          "Reason about time and space complexity for best, average, and worst cases; state assumptions about ordering, uniqueness, and input distribution.",
          "Check edge cases early: empty input, one element, all equal keys, duplicates, negative values, and maximum-size inputs.",
        ],
        formulas: [
          { label: "Complexity notation", detail: "O(f(n)) upper bound, Ω(f(n)) lower bound, Θ(f(n)) tight bound; ignore constants but name every input dimension." },
          { label: "Recurrence shortcut", detail: "T(n) = a·T(n/b) + f(n) → compare f(n) with n^(log_b a) (Master Theorem) to read off the asymptotic class." },
        ],
        pitfalls: [
          "Jumping to code before stating the brute-force baseline and the invariant that improves it.",
          "Ignoring space complexity of recursion stacks, auxiliary arrays, and hash maps.",
          "Assuming average-case bounds hold for adversarial or already-sorted inputs.",
        ],
        questions: [
          {
            prompt: `How would you explain the core idea of ${title} in under a minute?`,
            answer: `State the problem in one sentence, describe the invariant or data structure ${title} relies on, then trace one small example step by step while stating the time and space complexity.`,
            explanation: "A strong explanation moves from problem → invariant → complexity → edge case; if you cannot state the invariant, you do not yet know the algorithm.",
          },
          {
            prompt: `What is the first edge case you would test for ${title}?`,
            answer: "Start with the empty input and a single-element input, then test duplicates, already-sorted or reverse-sorted order, and the largest input your constraints allow.",
            explanation: "Boundary inputs expose off-by-one errors and incorrect base cases fastest; adversarial orderings reveal worst-case behavior.",
          },
        ],
      };
    case "fullstack":
      return {
        concepts: [
          `Place ${title} on the request path: what runs in the browser, what runs on the server, and where state or cache lives.`,
          "Define the data contract (inputs, outputs, status codes or errors) and validate untrusted input at the trust boundary.",
          "Reason about failure modes: latency, partial failure, retries, authentication/authorization, and cache staleness.",
        ],
        formulas: [
          { label: "Latency budget", detail: "Total latency ≈ network + queueing + compute + storage + rendering; optimize the dominant term instead of guessing." },
          { label: "Cache average latency", detail: "avg = hitRatio × cacheLatency + (1 − hitRatio) × originLatency." },
        ],
        pitfalls: [
          "Leaking secrets or server-only logic into client bundles or public responses.",
          "Skipping loading, empty, and error states; happy-path-only implementations break under real networks.",
          "Unbounded payloads or N+1 queries that work in development and collapse at production scale.",
        ],
        questions: [
          {
            prompt: `Walk through ${title} end to end for one user request. What happens at each layer?`,
            answer: `Describe the client event, the request or state transition, the server or runtime work, any persistence or cache step, and how the result renders back to the user — naming the boundary where ${title} applies.`,
            explanation: "Tracing one request end to end exposes hidden coupling and shows where caching, validation, and error handling belong.",
          },
          {
            prompt: `What production failure would you monitor for ${title}?`,
            answer: "Track error rate, p95 latency, and saturation (CPU, memory, queue depth, connection pool) around the feature; log correlation IDs and alert on symptoms users feel.",
            explanation: "Symptoms (latency, errors) tell you something is wrong; saturation metrics and traces point to the bottleneck.",
          },
        ],
      };
    case "corecs":
      return {
        concepts: [
          `Build a layered mental model of ${title}: the abstraction each layer exposes, the state it stores, and the translation it performs.`,
          "Trace a concrete input from its representation at one layer to the next (bits → instructions → process → system) and note what metadata is added.",
          "Connect correctness (invariants, edge cases) with performance (latency, throughput, locality, and resource limits).",
        ],
        formulas: [
          { label: "Amdahl's law", detail: "Speedup = 1 / ((1 − p) + p / s) — the non-accelerated fraction caps overall improvement." },
          { label: "Little's law", detail: "L = λ · W: concurrency equals arrival rate times time in system; useful for queues, buffers, and pipelines." },
        ],
        pitfalls: [
          "Memorizing terminology without being able to trace a concrete example through the mechanism.",
          "Ignoring the cost of state transitions (context switches, page faults, pipeline flushes, copies).",
          "Mixing abstraction levels — e.g. describing a hardware timing detail as a software guarantee.",
        ],
        questions: [
          {
            prompt: `Trace a tiny concrete example through ${title}. What state changes at each step?`,
            answer: `Pick the smallest meaningful input, name the component that acts at each step, show what state it reads or writes, and finish with the observable result and its cost.`,
            explanation: "Concrete traces reveal whether you know the mechanism or only the vocabulary; state changes are the heart of systems questions.",
          },
          {
            prompt: `What is the main performance bottleneck ${title} tries to hide, and how is it measured?`,
            answer: "Identify the slow resource (memory access, disk I/O, CPU cycles, network round trips, lock contention) and measure it with counters, timing breakdowns, or profiling rather than intuition.",
            explanation: "Systems engineering is mostly about locality and batching; naming the bottleneck tells you which optimization actually matters.",
          },
        ],
      };
    case "devops":
      return {
        concepts: [
          `Treat ${title} as a desired-state and feedback loop: declare intent, reconcile reality, observe drift, and roll back safely.`,
          "Separate build, release, and run concerns; make every step repeatable and idempotent so retries are safe.",
          "Instrument the system with SLIs/SLOs and error budgets so reliability decisions are driven by measurements.",
        ],
        formulas: [
          { label: "Availability in series", detail: "A_series = A₁ × A₂ × … × Aₙ — every dependency multiplies the failure probability." },
          { label: "Error budget", detail: "Allowed downtime = (1 − SLO) × window; e.g. 99.9% over 30 days ≈ 43.2 minutes." },
        ],
        pitfalls: [
          "Making manual console changes that drift from version-controlled configuration.",
          "Deploying without health checks, rollback plans, or blast-radius limits (canary / progressive rollout).",
          "Alerting on every symptom instead of user-facing SLO burn and actionable signals.",
        ],
        questions: [
          {
            prompt: `How does ${title} fail, and what limits the blast radius?`,
            answer: "Identify the shared dependency or single point of failure, then describe isolation mechanisms: health checks, timeouts, retries with jitter, canary deployments, and automatic rollback.",
            explanation: "Designing for failure means assuming components will fail and containing the damage rather than trying to prevent all failures.",
          },
          {
            prompt: `Which metric tells you ${title} is healthy right now?`,
            answer: "Pick a user-facing SLI (availability, latency, error rate, freshness) with a clear threshold and pair it with saturation signals for the underlying resources.",
            explanation: "SLIs measure what users experience; saturation metrics give early warning before the SLO burns.",
          },
        ],
      };
    case "security":
      return {
        concepts: [
          `Start ${title} with a threat model: assets, actors, trust boundaries, entry points, and the worst realistic abuse path.`,
          "Apply defense in depth: validate and encode at trust boundaries, enforce least privilege, authenticate then authorize every request.",
          "Prefer secure defaults and fail closed; log security-relevant events without leaking secrets or personal data.",
        ],
        formulas: [
          { label: "Risk", detail: "Risk ≈ likelihood × impact; prioritize mitigations that reduce either factor for high-value assets." },
          { label: "Attack surface", detail: "Attack surface = exposed entry points × privileges reachable from each; minimize both." },
        ],
        pitfalls: [
          "Trusting client-side checks or hidden fields — all client input is attacker-controlled.",
          "Rolling custom cryptography or token formats instead of vetted libraries and standard protocols.",
          "Logging secrets, tokens, or full personal data during debugging.",
        ],
        questions: [
          {
            prompt: `Threat-model ${title}: what is the most likely abuse path and how do you block it?`,
            answer: "Name the asset, the attacker's entry point, and the trust boundary crossed; then describe the control (validation, encoding, authz check, rate limit, encryption) that stops the path and how you would test it.",
            explanation: "Threat modeling turns vague security advice into concrete controls tied to specific abuse paths.",
          },
          {
            prompt: `Which security control for ${title} is preventive, and which is detective?`,
            answer: "Preventive controls stop the attack before it succeeds (input validation, authorization checks, parameterized queries); detective controls reveal it afterwards (audit logs, anomaly alerts, intrusion detection).",
            explanation: "Mature systems layer both: prevention lowers likelihood, detection shortens attacker dwell time and limits impact.",
          },
        ],
      };
    case "web3":
      return {
        concepts: [
          `Map ${title} onto the blockchain trust model: what is public, what is immutable, and what economic incentive keeps participants honest.`,
          "Separate on-chain state and deterministic execution from off-chain data and wallets; every state write costs gas and is irreversible.",
          "Reason about keys and signatures: whoever controls a private key controls the assets; smart contracts must check inputs, access control, and reentrancy.",
        ],
        formulas: [
          { label: "Hash commitment", detail: "Commitment = H(value || nonce); revealing value later proves it was fixed before the commitment." },
          { label: "Finality", detail: "Probabilistic finality improves with confirmations; check the chain's reorg depth before treating a transaction as settled." },
        ],
        pitfalls: [
          "Treating on-chain data as private — all calldata and storage are public.",
          "Ignoring reentrancy, unchecked external calls, and integer precision issues in smart contracts.",
          "Confusing wallet addresses with identity and forgetting key-loss recovery.",
        ],
        questions: [
          {
            prompt: `What must be verified on-chain for ${title}, and by whom?`,
            answer: "Enumerate the state transitions, who is authorized to trigger them, what signatures or proofs are required, and what a light client or contract can verify without trusting an intermediary.",
            explanation: "Blockchain systems replace trusted intermediaries with verifiable state transitions; knowing who verifies what is the core design question.",
          },
          {
            prompt: `What economic or cryptographic assumption does ${title} rely on?`,
            answer: "Name whether security comes from cryptographic primitives (hashes, signatures), consensus incentives (honest majority/stake), or both, and describe what happens when that assumption weakens.",
            explanation: "Every blockchain mechanism has an explicit or implicit trust assumption; stating it exposes the failure mode.",
          },
        ],
      };
    case "ai":
      return {
        concepts: [
          `Frame ${title} as a learning problem: inputs/features, target or objective, model family, and the metric that defines success.`,
          "Separate training, validation, and test data; prevent leakage and distribution shift before tuning hyperparameters.",
          "Connect the objective (loss) to optimization (gradients/updates) and to generalization (regularization, early stopping, evaluation).",
        ],
        formulas: [
          { label: "Regularized objective", detail: "Total loss = data loss + λ · complexity penalty; λ controls the bias-variance trade-off." },
          { label: "Evaluation metrics", detail: "Precision = TP/(TP+FP); Recall = TP/(TP+FN); F1 = 2PR/(P+R); accuracy can mislead on imbalanced data." },
        ],
        pitfalls: [
          "Data leakage: scaling, feature selection, or target statistics computed using the test set.",
          "Optimizing a proxy metric that does not match the real user or business objective.",
          "Reporting a single aggregate number without slices, variance across seeds, or a baseline.",
        ],
        questions: [
          {
            prompt: `How would you detect overfitting in ${title}?`,
            answer: "Compare training and validation curves: a widening gap (training improves while validation stalls or degrades) indicates overfitting. Confirm with held-out test data and learning curves, then reduce model capacity or add regularization/data.",
            explanation: "Overfitting means memorizing noise; the train-vs-validation gap plus a final untouched test set is the standard evidence.",
          },
          {
            prompt: `What baseline would you compare ${title} against, and why?`,
            answer: "Use the simplest reasonable baseline (majority class, linear model, heuristic, or current production system) on the same split and metric; a complex model is only justified if it beats it meaningfully.",
            explanation: "Baselines catch leakage and bugs and make improvements quantitatively meaningful.",
          },
        ],
      };
    case "advanced":
    default:
      return {
        concepts: [
          `Identify the core trade-off in ${title}: what is being optimized (consistency, latency, throughput, cost, safety) and what is sacrificed.`,
          "Draw the data flow and failure domains: stateless vs stateful components, synchronization points, retries, and backpressure.",
          "State invariants and how they survive concurrency, partial failure, and scale-out; measure with latency percentiles and saturation signals.",
        ],
        formulas: [
          { label: "Amdahl's law", detail: "Speedup = 1 / ((1 − p) + p / s); serial bottlenecks and coordination cap parallel gains." },
          { label: "Little's law", detail: "L = λ · W — requests in system = arrival rate × time in system; use it to size queues, pools, and worker counts." },
        ],
        pitfalls: [
          "Choosing a complex distributed design before proving a simpler single-node approach cannot meet the requirement.",
          "Ignoring tail latency (p99), retries, and thundering-herd effects under partial failure.",
          "Adding caching or replication without defining invalidation, consistency, and failover behavior.",
        ],
        questions: [
          {
            prompt: `What is the key trade-off you would explain for ${title}?`,
            answer: "Name the two competing goals (for example consistency vs availability, latency vs throughput, flexibility vs simplicity), describe the mechanism that forces the trade-off, and state which side you would pick for a concrete workload.",
            explanation: "Senior engineering answers are trade-off driven: there is no best design without a workload, constraints, and failure assumptions.",
          },
          {
            prompt: `How would you validate that ${title} meets its goal under load?`,
            answer: "Define target SLIs (p95/p99 latency, throughput, error rate), run a representative load test with realistic data and failure injection, and watch saturation metrics to find the first bottleneck.",
            explanation: "Measure before optimizing and test at the limits; the first saturated resource is your real constraint.",
          },
        ],
      };
  }
}

/* -------------------------------------------------------------------------- */
/*  Small runtime-safe helpers                                                */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function emptyLearningState(): LearningState {
  return { bookmarks: [], completed: [], visited: {} };
}

function normalizeLearningState(input: unknown): LearningState {
  if (!isRecord(input)) return emptyLearningState();

  const cleanStringList = (value: unknown): string[] => {
    if (!Array.isArray(value)) return [];
    const unique = new Set<string>();
    for (const item of value) {
      if (typeof item === "string" && item.trim().length > 0) unique.add(item.trim());
    }
    return [...unique].sort(compareStrings);
  };

  const visited: Record<string, number> = {};
  if (isRecord(input.visited)) {
    for (const [slug, value] of Object.entries(input.visited)) {
      if (slug && typeof value === "number" && Number.isFinite(value) && value > 0) {
        visited[slug] = value;
      }
    }
  }

  return {
    bookmarks: cleanStringList(input.bookmarks),
    completed: cleanStringList(input.completed),
    visited,
  };
}

function normalizeReviewStore(input: unknown): ReviewStore {
  if (!isRecord(input)) return createEmptyReviewStore();
  try {
    return parseReviewStore(JSON.stringify(input));
  } catch {
    return createEmptyReviewStore();
  }
}

function normalizeTopicMeta(topic: unknown): RevisionTopicMeta | null {
  if (!isRecord(topic)) return null;
  const rawSlug = typeof topic.slug === "string" ? topic.slug.trim() : "";
  if (!rawSlug) return null;
  const slug = rawSlug;
  const title =
    typeof topic.title === "string" && topic.title.trim().length > 0
      ? topic.title.trim()
      : humanizeSlug(slug);
  const domain = normalizeDomain(topic.domain);
  const domainName =
    typeof topic.domainName === "string" && topic.domainName.trim().length > 0
      ? topic.domainName.trim()
      : getRevisionDomainLabel(domain);
  const canonicalPath =
    typeof topic.canonicalPath === "string" && topic.canonicalPath.trim().length > 0
      ? topic.canonicalPath.trim()
      : `/${domain}/${slug}`;
  const status =
    topic.status === "active" || topic.status === "coming-soon" ? topic.status : undefined;
  const tags = Array.isArray(topic.tags)
    ? topic.tags.filter((tag): tag is string => typeof tag === "string" && tag.trim().length > 0)
    : undefined;
  return { slug, title, domain, domainName, canonicalPath, status, tags };
}

function normalizeTopicList(
  topics: readonly RevisionTopicMeta[] | undefined
): RevisionTopicMeta[] {
  const source = Array.isArray(topics) ? topics : ACTIVE_TOPIC_OPTIONS;
  const seen = new Set<string>();
  const normalized: RevisionTopicMeta[] = [];
  for (const topic of source) {
    const meta = normalizeTopicMeta(topic);
    if (!meta || seen.has(meta.slug)) continue;
    seen.add(meta.slug);
    normalized.push(meta);
  }
  return normalized;
}

function safeNow(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : Date.now();
}

function normalizeLimit(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_REVISION_LIMIT;
  return Math.min(MAX_SELECTED_REVISION_SHEETS, Math.max(0, Math.floor(value)));
}

/* -------------------------------------------------------------------------- */
/*  Sheet construction                                                        */
/* -------------------------------------------------------------------------- */

interface TopicSignals {
  mastery: TopicMastery;
  hasNote: boolean;
  bookmarkUnfinished: boolean;
  isDue: boolean;
  overdueDays: number;
  isWeak: boolean;
  lowEase: boolean;
}

function evaluateTopicSignals(
  slug: string,
  learning: LearningState,
  store: ReviewStore,
  notes: Record<string, string>,
  now: number
): TopicSignals {
  const mastery = calculateTopicMastery(slug, learning, store, now);
  const noteText = notes[slug];
  const hasNote = typeof noteText === "string" && noteText.trim().length > 0;
  const bookmarkUnfinished = learning.bookmarks.includes(slug) && !mastery.completed;
  const engaged = mastery.visited || mastery.completed || mastery.reps > 0;
  const lowEase = mastery.ease !== null && mastery.ease < DEFAULT_EASE;
  const isWeak =
    engaged && (mastery.level !== "mastered" || mastery.lapses > 0 || lowEase);
  const isDue = mastery.reviewDue;
  const overdueDays =
    mastery.review && mastery.reviewOverdue
      ? Math.max(1, calendarDayDiff(mastery.review.dueAt, now))
      : 0;
  return {
    mastery,
    hasNote,
    bookmarkUnfinished,
    isDue,
    overdueDays,
    isWeak,
    lowEase,
  };
}

function pickReason(signals: TopicSignals, includeBookmarked: boolean): RevisionReason {
  if (signals.isDue) return "Due for review";
  if (signals.isWeak) return "Needs practice";
  if (includeBookmarked && signals.bookmarkUnfinished) return "Bookmarked";
  if (signals.hasNote) return "From your notes";
  return "Starter";
}

function scoreSignals(signals: TopicSignals, includeBookmarked: boolean): number {
  const gap = 100 - signals.mastery.score;
  if (signals.isDue) {
    return (
      1000 +
      signals.overdueDays * 30 +
      Math.min(50, signals.mastery.lapses * 10) +
      gap * 0.5
    );
  }
  if (signals.isWeak) {
    const visitedNotCompleted = signals.mastery.visited && !signals.mastery.completed ? 25 : 0;
    return (
      700 +
      gap +
      Math.min(60, signals.mastery.lapses * 20) +
      visitedNotCompleted +
      (signals.lowEase ? 10 : 0)
    );
  }
  if (includeBookmarked && signals.bookmarkUnfinished) {
    return 500 + gap;
  }
  if (signals.hasNote) {
    return 300 + gap + (includeBookmarked && signals.bookmarkUnfinished ? 5 : 0);
  }
  return 0;
}

function cleanStrings(values: readonly unknown[] | undefined): string[] {
  if (!Array.isArray(values)) return [];
  const result: string[] = [];
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) result.push(value.trim());
  }
  return result;
}

function cleanFormulas(values: readonly unknown[] | undefined): RevisionFormula[] {
  if (!Array.isArray(values)) return [];
  const result: RevisionFormula[] = [];
  for (const value of values) {
    if (!isRecord(value)) continue;
    const label = typeof value.label === "string" ? value.label.trim() : "";
    const detail = typeof value.detail === "string" ? value.detail.trim() : "";
    if (label && detail) result.push({ label, detail });
  }
  return result;
}

function cleanQuestions(values: readonly unknown[] | undefined): RevisionQuestion[] {
  if (!Array.isArray(values)) return [];
  const result: RevisionQuestion[] = [];
  for (const value of values) {
    if (!isRecord(value)) continue;
    const prompt = typeof value.prompt === "string" ? value.prompt.trim() : "";
    const answer = typeof value.answer === "string" ? value.answer.trim() : "";
    const explanation =
      typeof value.explanation === "string" ? value.explanation.trim() : "";
    if (prompt && answer && explanation) result.push({ prompt, answer, explanation });
  }
  return result;
}

function cleanLinks(values: readonly unknown[] | undefined): RevisionLink[] {
  if (!Array.isArray(values)) return [];
  const result: RevisionLink[] = [];
  for (const value of values) {
    if (!isRecord(value)) continue;
    const label = typeof value.label === "string" ? value.label.trim() : "";
    const href = typeof value.href === "string" ? value.href.trim() : "";
    if (label && href) result.push({ label, href });
  }
  return result;
}

/**
 * Build a complete revision sheet for any topic. Uses a curated catalog entry
 * when one matches (by slug, title slug, or keywords), otherwise falls back to
 * a domain-specific template personalized with the topic title. Never returns
 * empty concepts, formulas, pitfalls, links, or fewer than two questions.
 */
export function buildSheetForTopic(
  topicMeta: RevisionTopicMeta,
  catalog: readonly RevisionCatalogEntry[] = REVISION_CATALOG,
  notes: Record<string, string> = {},
  masteryStore: ReviewStore = createEmptyReviewStore(),
  options: BuildSheetOptions = {}
): TopicRevisionSheet {
  const meta =
    normalizeTopicMeta(topicMeta) ??
    normalizeTopicMeta({ slug: "topic", title: "Topic", domain: "corecs", canonicalPath: "/topics" })!;
  const safeCatalog = Array.isArray(catalog) ? catalog : REVISION_CATALOG;
  const entry = findCatalogEntry(meta, safeCatalog);
  const fallback = buildDomainFallback(meta.title, meta.domain, meta.domainName ?? getRevisionDomainLabel(meta.domain));

  const concepts = cleanStrings(entry?.concepts);
  const formulas = cleanFormulas(entry?.formulas);
  const pitfalls = cleanStrings(entry?.pitfalls);
  const entryQuestions = cleanQuestions(entry?.questions);

  const safeNotes = parseNotesRecord(notes);
  const rawNote = safeNotes[meta.slug];
  const notesExcerpt =
    typeof rawNote === "string" && rawNote.trim().length > 0
      ? formatNoteSnippet(rawNote, 260)
      : undefined;

  const learning = normalizeLearningState(options.learning);
  const store = normalizeReviewStore(masteryStore);
  const now = safeNow(options.now);
  const signals = evaluateTopicSignals(meta.slug, learning, store, safeNotes, now);
  const reason = options.reason ?? pickReason(signals, true);

  const links: RevisionLink[] = [];
  const seenHrefs = new Set<string>();
  const addLink = (label: string, href: string): void => {
    const cleanHref = href.trim();
    if (!cleanHref || seenHrefs.has(cleanHref)) return;
    seenHrefs.add(cleanHref);
    links.push({ label, href: cleanHref });
  };

  addLink("Open full lesson", meta.canonicalPath);
  for (const link of cleanLinks(entry?.links)) addLink(link.label, link.href);
  addLink("Mastery dashboard", "/mastery");
  addLink("Spaced-repetition review", "/review");

  const mastery = signals.mastery;

  return {
    topicSlug: meta.slug,
    title: meta.title,
    domain: meta.domain,
    domainName: meta.domainName ?? getRevisionDomainLabel(meta.domain),
    canonicalPath: meta.canonicalPath,
    reason,
    masteryScore: mastery.score,
    masteryLevel: mastery.level,
    masteryLevelLabel: MASTERY_LEVEL_LABELS[mastery.level],
    concepts: concepts.length > 0 ? concepts : fallback.concepts,
    formulas: formulas.length > 0 ? formulas : fallback.formulas,
    pitfalls: pitfalls.length > 0 ? pitfalls : fallback.pitfalls,
    questions: entryQuestions.length >= 2 ? entryQuestions : fallback.questions,
    ...(notesExcerpt ? { notesExcerpt } : {}),
    links,
  };
}

/* -------------------------------------------------------------------------- */
/*  Selection & ranking                                                       */
/* -------------------------------------------------------------------------- */

interface RankedCandidate {
  topic: RevisionTopicMeta;
  signals: TopicSignals;
  reason: RevisionReason;
  priority: number;
}

/**
 * Deterministically rank revision topics from local learning state:
 * due/overdue reviews → weak or lapsed topics that need practice →
 * bookmarked-but-unfinished → topics with notes. Dedupes, caps at 4, and
 * falls back to the curated starter set when no activity is eligible.
 */
export function selectRevisionTopics(input: SelectRevisionTopicsInput): TopicRevisionSheet[] {
  if (!isRecord(input)) return [];
  const limit = normalizeLimit(input.limit);
  if (limit === 0) return [];

  const learning = normalizeLearningState(input.learning);
  const store = normalizeReviewStore(input.masteryStore);
  const notes = parseNotesRecord(input.notes);
  const now = safeNow(input.now);
  const includeBookmarked = input.includeBookmarked !== false;
  const safeCatalog = Array.isArray(input.catalog) ? input.catalog : REVISION_CATALOG;
  const topicList = normalizeTopicList(input.topics);

  const ranked: RankedCandidate[] = [];
  for (const topic of topicList) {
    const signals = evaluateTopicSignals(topic.slug, learning, store, notes, now);
    const eligible =
      signals.isDue ||
      signals.isWeak ||
      (includeBookmarked && signals.bookmarkUnfinished) ||
      signals.hasNote;
    if (!eligible) continue;
    ranked.push({
      topic,
      signals,
      reason: pickReason(signals, includeBookmarked),
      priority: scoreSignals(signals, includeBookmarked),
    });
  }

  ranked.sort(
    (a, b) =>
      b.priority - a.priority ||
      a.signals.mastery.score - b.signals.mastery.score ||
      compareStrings(a.topic.slug, b.topic.slug)
  );

  if (ranked.length > 0) {
    return ranked.slice(0, limit).map((candidate) =>
      buildSheetForTopic(candidate.topic, safeCatalog, notes, store, {
        learning,
        now,
        reason: candidate.reason,
      })
    );
  }

  // No eligible activity: curated starter sheets.
  const bySlug = new Map(topicList.map((topic) => [topic.slug, topic]));
  const starters: RevisionTopicMeta[] = [];
  for (const starterSlug of STARTER_TOPIC_SLUGS) {
    const topic = bySlug.get(starterSlug);
    if (topic) starters.push(topic);
  }
  const starterPool = starters.length > 0 ? starters : topicList;
  return starterPool.slice(0, limit).map((topic) =>
    buildSheetForTopic(topic, safeCatalog, notes, store, {
      learning,
      now,
      reason: "Starter",
    })
  );
}

/* -------------------------------------------------------------------------- */
/*  Fingerprinting & Markdown export                                          */
/* -------------------------------------------------------------------------- */

function hashString(value: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (Math.imul(h2, 33) + code) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

/**
 * Stable 16-hex-character fingerprint of the revision inputs (reviews,
 * learning state, notes). Order-insensitive for sets/keys and resilient to
 * malformed runtime objects, so the UI can detect real local-state changes.
 */
export function createRevisionFingerprint(input: RevisionFingerprintInput): string {
  const source: unknown = input;
  const record = isRecord(source) ? source : {};
  const learning = normalizeLearningState(record.learning);
  const store = normalizeReviewStore(record.masteryStore);
  const notes = parseNotesRecord(record.notes);

  const reviewEntries = Object.keys(store.reviews)
    .sort(compareStrings)
    .map((slug) => {
      const review = store.reviews[slug];
      return [
        slug,
        review.reps,
        review.intervalDays,
        review.dueAt,
        review.lastReviewedAt,
        review.ease,
        review.lapses,
      ];
    });
  const visitedEntries = Object.keys(learning.visited)
    .sort(compareStrings)
    .map((slug) => [slug, learning.visited[slug]]);
  const noteEntries = Object.keys(notes)
    .sort(compareStrings)
    .map((key) => [key, notes[key]]);

  const payload = JSON.stringify({
    bookmarks: learning.bookmarks,
    completed: learning.completed,
    visited: visitedEntries,
    reviews: reviewEntries,
    notes: noteEntries,
  });
  return hashString(payload);
}

function cloneSheet(sheet: TopicRevisionSheet): TopicRevisionSheet {
  return {
    ...sheet,
    concepts: Array.isArray(sheet.concepts) ? [...sheet.concepts] : [],
    formulas: Array.isArray(sheet.formulas)
      ? sheet.formulas.map((formula) => ({ ...formula }))
      : [],
    pitfalls: Array.isArray(sheet.pitfalls) ? [...sheet.pitfalls] : [],
    questions: Array.isArray(sheet.questions)
      ? sheet.questions.map((question) => ({ ...question }))
      : [],
    links: Array.isArray(sheet.links) ? sheet.links.map((link) => ({ ...link })) : [],
  };
}

/** Pure wrapper that snapshots sheets into a fingerprintable document. */
export function createRevisionDocument(
  sheets: readonly TopicRevisionSheet[],
  options: CreateRevisionDocumentOptions = {}
): RevisionDocument {
  const safeSheets = (Array.isArray(sheets) ? sheets : [])
    .filter(
      (sheet): sheet is TopicRevisionSheet =>
        isRecord(sheet) && typeof sheet.topicSlug === "string" && sheet.topicSlug.length > 0
    )
    .map(cloneSheet);
  const title =
    typeof options.title === "string" && options.title.trim().length > 0
      ? options.title.trim()
      : "CSCosmos Revision Sheets";
  const generatedAt =
    typeof options.generatedAt === "string" ? options.generatedAt.trim() : "";

  const fingerprint = hashString(
    JSON.stringify({
      title,
      sheets: safeSheets.map((sheet) => ({
        topicSlug: sheet.topicSlug,
        title: sheet.title,
        domain: sheet.domain,
        reason: sheet.reason,
        masteryScore: sheet.masteryScore,
        masteryLevel: sheet.masteryLevel,
        concepts: sheet.concepts,
        formulas: sheet.formulas,
        pitfalls: sheet.pitfalls,
        questions: sheet.questions,
        notesExcerpt: sheet.notesExcerpt ?? null,
        links: sheet.links,
      })),
    })
  );

  return { title, generatedAt, fingerprint, sheets: safeSheets };
}

/** Escape text so it renders literally in Markdown (single- and multi-line). */
export function escapeRevisionMarkdown(text: string): string {
  const source = typeof text === "string" ? text : String(text ?? "");
  return source
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => {
      let escaped = line.replace(/([\\`*_{}\[\]<>#|])/g, "\\$1");
      if (/^\s*-{3,}\s*$/.test(escaped)) {
        escaped = escaped.replace("-", "\\-");
      }
      return escaped
        .replace(/^(\s*)([-+])(\s)/, "$1\\$2$3")
        .replace(/^(\s*)(\d+)([.)])(\s)/, "$1$2\\$3$4");
    })
    .join("\n");
}

function formatMarkdownBullet(text: string): string {
  const escaped = escapeRevisionMarkdown(text);
  const [first, ...rest] = escaped.split("\n");
  if (rest.length === 0) return `- ${first}`;
  return `- ${first}\n${rest.map((line) => `  ${line}`).join("\n")}`;
}

function sanitizeMarkdownHref(href: string): string {
  const trimmed = typeof href === "string" ? href.trim() : "";
  const isInternal = trimmed.startsWith("/") && !trimmed.startsWith("//");
  const isHttp = /^https?:\/\//i.test(trimmed);
  if (!isInternal && !isHttp) return "#";
  return trimmed
    .replace(/\s/g, "%20")
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
}

function formatMarkdownLink(label: string, href: string): string {
  const safeLabel = escapeRevisionMarkdown(label).replace(/\n+/g, " ").trim() || "Link";
  return `[${safeLabel}](${sanitizeMarkdownHref(href)})`;
}

function formatNotesBlock(text: string): string {
  return escapeRevisionMarkdown(text.trim())
    .split("\n")
    .map((line) => (line.length > 0 ? `> ${line}` : ">"))
    .join("\n");
}

/** Render a revision document as clean, escaped, sectioned Markdown. */
export function toRevisionMarkdown(document: RevisionDocument): string {
  const title =
    document && typeof document.title === "string" && document.title.trim().length > 0
      ? document.title.trim()
      : "CSCosmos Revision Sheets";
  const sheets = Array.isArray(document?.sheets) ? document.sheets : [];
  const lines: string[] = [];

  lines.push(`# ${escapeRevisionMarkdown(title).replace(/\n+/g, " ")}`);
  lines.push("");

  const metaParts: string[] = [
    `${sheets.length} ${sheets.length === 1 ? "sheet" : "sheets"}`,
  ];
  if (document?.generatedAt) metaParts.push(`Generated ${document.generatedAt}`);
  if (document?.fingerprint) metaParts.push(`Snapshot ${document.fingerprint}`);
  lines.push(`_${metaParts.join(" · ")}_`);
  lines.push("");

  sheets.forEach((sheet, index) => {
    lines.push("---");
    lines.push("");
    lines.push(
      `## ${index + 1}. ${escapeRevisionMarkdown(sheet.title || sheet.topicSlug).replace(/\n+/g, " ")}`
    );
    lines.push("");
    lines.push(`**Domain:** ${escapeRevisionMarkdown(sheet.domainName || getRevisionDomainLabel(sheet.domain))}`);
    lines.push(`**Reason:** ${escapeRevisionMarkdown(sheet.reason)}`);
    lines.push(
      `**Mastery:** ${Math.max(0, Math.min(100, Number.isFinite(sheet.masteryScore) ? sheet.masteryScore : 0))}/100 (${escapeRevisionMarkdown(sheet.masteryLevelLabel || MASTERY_LEVEL_LABELS[sheet.masteryLevel] || sheet.masteryLevel)})`
    );
    lines.push(
      `**Lesson:** ${formatMarkdownLink(sheet.title || "Open lesson", sheet.canonicalPath || "/topics")}`
    );
    lines.push("");

    if (sheet.concepts?.length) {
      lines.push("### Key Concepts");
      lines.push("");
      for (const concept of sheet.concepts) lines.push(formatMarkdownBullet(concept));
      lines.push("");
    }

    if (sheet.formulas?.length) {
      lines.push("### Formulas & Rules");
      lines.push("");
      for (const formula of sheet.formulas) {
        const label = escapeRevisionMarkdown(formula.label).replace(/\n+/g, " ");
        const detail = escapeRevisionMarkdown(formula.detail);
        const [first, ...rest] = detail.split("\n");
        lines.push(`- **${label}:** ${first}`);
        for (const line of rest) lines.push(`  ${line}`);
      }
      lines.push("");
    }

    if (sheet.pitfalls?.length) {
      lines.push("### Common Pitfalls");
      lines.push("");
      for (const pitfall of sheet.pitfalls) lines.push(formatMarkdownBullet(pitfall));
      lines.push("");
    }

    if (sheet.notesExcerpt && sheet.notesExcerpt.trim().length > 0) {
      lines.push("### Notes");
      lines.push("");
      lines.push(formatNotesBlock(sheet.notesExcerpt));
      lines.push("");
    }

    if (sheet.questions?.length) {
      lines.push("### Self-Check Questions");
      lines.push("");
      sheet.questions.forEach((question, questionIndex) => {
        lines.push(`**Q${questionIndex + 1}. ${escapeRevisionMarkdown(question.prompt).replace(/\n+/g, " ")}**`);
        lines.push("");
        lines.push(`**Answer:** ${escapeRevisionMarkdown(question.answer)}`);
        lines.push("");
        lines.push(`**Why it works:** ${escapeRevisionMarkdown(question.explanation)}`);
        lines.push("");
      });
    }

    if (sheet.links?.length) {
      lines.push("### Links");
      lines.push("");
      for (const link of sheet.links) {
        lines.push(`- ${formatMarkdownLink(link.label, link.href)}`);
      }
      lines.push("");
    }
  });

  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}
