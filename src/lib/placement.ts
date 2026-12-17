import type { DomainKey } from '@/data/domains';
import { exercises } from '@/data/exercises';
import {
  DOMAIN_LABELS,
  composeAdaptivePath,
  type AdaptivePath,
  type CatalogItem,
} from './catalog';

export type PlacementDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface PlacementQuestion {
  id: string;
  domain: DomainKey;
  difficulty: PlacementDifficulty;
  prompt: string;
  code?: string;
  options: string[];
  answer: number;
  explanation: string;
  topicSlug?: string;
}

export interface PlacementAnswer {
  questionId: string;
  domain: DomainKey;
  difficulty: PlacementDifficulty;
  selected: number;
  correct: boolean;
}

export type PlacementLevel = 'Foundation' | 'Practitioner' | 'Systems-ready' | 'Advanced';

export interface PlacementDomainScore {
  domain: DomainKey;
  label: string;
  asked: number;
  correct: number;
  percent: number;
}

export interface PlacementResult {
  score: number;
  correct: number;
  asked: number;
  level: PlacementLevel;
  domains: PlacementDomainScore[];
  strengths: DomainKey[];
  gaps: DomainKey[];
  focusDomain: DomainKey | null;
  focusTopicSlug: string | null;
  recommendedPath: AdaptivePath;
  completedAt: number;
  version: 1;
}

export const PLACEMENT_LENGTH = 8;
export const PLACEMENT_STORAGE_KEY = 'cscosmos:placement:v1';
export const PLACEMENT_EVENT = 'cscosmos:placement-updated';

const DIFFICULTIES: readonly PlacementDifficulty[] = ['beginner', 'intermediate', 'advanced'];
const DIFFICULTY_WEIGHT: Record<PlacementDifficulty, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};
const DOMAIN_ORDER: readonly DomainKey[] = [
  'fullstack',
  'dsa',
  'corecs',
  'ai',
  'security',
  'web3',
  'devops',
  'advanced',
];

const EXERCISE_QUESTIONS: PlacementQuestion[] = exercises.map((exercise) => ({
  id: `exercise-${exercise.id}`,
  domain: exercise.domain,
  difficulty: exercise.difficulty,
  prompt: exercise.prompt,
  ...(exercise.code ? { code: exercise.code } : {}),
  options: exercise.options,
  answer: exercise.answer,
  explanation: exercise.explanation,
  ...(exercise.topicSlug ? { topicSlug: exercise.topicSlug } : {}),
}));

const DIAGNOSTIC_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'diag-event-loop-order',
    domain: 'fullstack',
    difficulty: 'advanced',
    prompt: 'In Node.js, which callback runs first after the current synchronous stack unwinds?',
    options: [
      'process.nextTick() and Promise microtasks',
      'A setTimeout(..., 0) timer',
      'A setImmediate() check callback',
      'The next I/O poll callback',
    ],
    answer: 0,
    explanation:
      'Microtasks — nextTick queue and Promise jobs — drain after each phase callback, before timers, immediates, or poll I/O run.',
    topicSlug: 'jsviz',
  },
  {
    id: 'diag-dijkstra',
    domain: 'dsa',
    difficulty: 'intermediate',
    prompt: 'Which shortest-path algorithm requires non-negative edge weights?',
    options: ['Dijkstra with a priority queue', 'Bellman-Ford', 'Floyd-Warshall', 'Breadth-first search on weighted graphs'],
    answer: 0,
    explanation:
      'Dijkstra greedily finalizes the closest unsettled vertex; a negative edge could later improve an already-finalized distance. Bellman-Ford handles negatives.',
  },
  {
    id: 'diag-belady',
    domain: 'corecs',
    difficulty: 'advanced',
    prompt: 'Which page-replacement policy can exhibit Belady’s anomaly — more frames causing more faults?',
    options: ['FIFO', 'LRU', 'Optimal (MIN)', 'Clock with reference bits'],
    answer: 0,
    explanation:
      'FIFO is not a stack algorithm, so adding frames can change eviction order and increase faults. LRU and Optimal are stack algorithms and cannot suffer Belady’s anomaly.',
    topicSlug: 'operating-systems',
  },
  {
    id: 'diag-transformer-scale',
    domain: 'ai',
    difficulty: 'intermediate',
    prompt: 'Why does scaled dot-product attention divide logits by √d_k before softmax?',
    options: [
      'To keep logit variance near 1 and avoid softmax saturation',
      'To reduce the number of parameters in the attention head',
      'To make attention weights sum to more than one',
      'To remove the need for key and value projections',
    ],
    answer: 0,
    explanation:
      'A dot product of d_k-dimensional vectors grows its variance with d_k. Scaling by √d_k keeps logits well-conditioned so softmax does not collapse to a one-hot vector with vanishing gradients.',
  },
  {
    id: 'diag-csp-inline',
    domain: 'security',
    difficulty: 'advanced',
    prompt: 'Which Content-Security-Policy approach best blocks injected inline scripts while still allowing your own?',
    options: [
      'Nonce- or hash-based script-src with strict-dynamic',
      'Adding unsafe-inline to script-src',
      'Only setting frame-ancestors to self',
      'Allowing blob: in default-src',
    ],
    answer: 0,
    explanation:
      'CSP nonces or hashes whitelist exact scripts, and strict-dynamic propagates trust to scripts they load. unsafe-inline and broad blob: allowances undermine inline-script protection.',
    topicSlug: 'websecurity',
  },
  {
    id: 'diag-merkle-proof',
    domain: 'web3',
    difficulty: 'advanced',
    prompt: 'A Merkle tree has 4,096 leaves. How many sibling hashes does a membership proof include?',
    options: ['12', '64', '2,048', '4,096'],
    answer: 0,
    explanation:
      'Each proof step climbs one tree level, hashing the current node with its sibling. log2(4096) = 12 hashes, which is why membership proofs are O(log n).',
    topicSlug: 'merkletreeviz',
  },
  {
    id: 'diag-readiness-probe',
    domain: 'devops',
    difficulty: 'intermediate',
    prompt: 'What happens when a Kubernetes readiness probe starts failing for a healthy-running Pod?',
    options: [
      'The Pod is removed from Service endpoints but keeps running',
      'The kubelet restarts the container immediately',
      'The Pod is evicted to another node',
      'The Deployment scales the ReplicaSet down',
    ],
    answer: 0,
    explanation:
      'Readiness controls traffic: failing readiness removes the Pod from Service endpoints. Liveness failures restart the container; readiness does not.',
    topicSlug: 'k8scosmos',
  },
  {
    id: 'diag-crdt',
    domain: 'advanced',
    difficulty: 'advanced',
    prompt: 'Why are CRDTs attractive for real-time collaborative editing?',
    options: [
      'Concurrent updates merge deterministically without a central lock',
      'They require a single leader to order every keystroke',
      'They prevent network partitions from occurring',
      'They only work when clients are strongly consistent online',
    ],
    answer: 0,
    explanation:
      'CRDT operations are designed to be commutative, associative, and idempotent, so replicas can apply updates in any order and converge without coordination.',
    topicSlug: 'synccosmos',
  },
  {
    id: 'diag-lru-cache',
    domain: 'advanced',
    difficulty: 'intermediate',
    prompt: 'A hot cache key expires and thousands of concurrent requests miss at once. What is this failure mode called?',
    options: ['Cache stampede', 'Cache coherence', 'Write skew', 'Read-your-writes violation'],
    answer: 0,
    explanation:
      'This is a cache stampede (or dogpile). Request coalescing, a per-key lock, or stale-while-revalidate prevents the thundering herd.',
    topicSlug: 'systemdesignviz',
  },
  {
    id: 'diag-type-narrowing',
    domain: 'fullstack',
    difficulty: 'intermediate',
    prompt: 'In TypeScript, what does a discriminated union enable inside a switch statement?',
    options: [
      'Exhaustive narrowing based on a shared literal tag property',
      'Runtime validation of JSON payloads',
      'Automatic conversion of interfaces to classes',
      'Removal of all type annotations at compile time',
    ],
    answer: 0,
    explanation:
      'A shared literal property (the discriminant) lets control-flow analysis narrow each branch to the matching member and flag missing cases with never.',
    topicSlug: 'tsviz',
  },
  {
    id: 'diag-react-key',
    domain: 'fullstack',
    difficulty: 'intermediate',
    prompt: 'What breaks when a list uses array indexes as React keys and items are inserted at the front?',
    options: [
      'Component state and DOM nodes can be reused for the wrong item',
      'React refuses to render the list',
      'The virtual DOM is bypassed entirely',
      'Server components stop hydrating',
    ],
    answer: 0,
    explanation:
      'Index keys shift when items move, so React matches old nodes and state to different list entries. Stable IDs preserve component identity.',
    topicSlug: 'reactcosmos',
  },
  {
    id: 'diag-mvcc',
    domain: 'corecs',
    difficulty: 'advanced',
    prompt: 'How does MVCC let readers avoid blocking writers in a database?',
    options: [
      'Each transaction reads a consistent snapshot of row versions',
      'Readers acquire a global write lock for the whole query',
      'Writers roll back whenever a reader is active',
      'All queries are serialized through one queue',
    ],
    answer: 0,
    explanation:
      'Multi-version concurrency control keeps row versions so readers use a snapshot while writers create newer versions. Conflicts are resolved at commit or write time, not by read locks.',
    topicSlug: 'dbms',
  },
  {
    id: 'diag-rag-chunking',
    domain: 'ai',
    difficulty: 'advanced',
    prompt: 'Why does chunk overlap help retrieval-augmented generation?',
    options: [
      'It preserves context when a relevant passage crosses a chunk boundary',
      'It guarantees the LLM will not hallucinate',
      'It removes the need for embeddings',
      'It lowers the dimensionality of the vector index',
    ],
    answer: 0,
    explanation:
      'Overlap keeps sentences and concepts intact across neighboring chunks, improving recall. It reduces boundary loss but does not eliminate hallucination or embeddings.',
    topicSlug: 'aicosmos',
  },
];

export const PLACEMENT_BANK: readonly PlacementQuestion[] = [
  ...EXERCISE_QUESTIONS,
  ...DIAGNOSTIC_QUESTIONS,
];

function adjacentDifficulties(target: PlacementDifficulty): PlacementDifficulty[] {
  const index = DIFFICULTIES.indexOf(target);
  const order = [target, DIFFICULTIES[Math.max(0, index - 1)], DIFFICULTIES[Math.min(2, index + 1)]];
  return [...new Set(order)];
}

export function nextPlacementQuestion(
  answers: readonly PlacementAnswer[],
  bank: readonly PlacementQuestion[] = PLACEMENT_BANK,
): PlacementQuestion | null {
  if (answers.length >= PLACEMENT_LENGTH) return null;
  const used = new Set(answers.map((answer) => answer.questionId));
  const remaining = bank.filter((question) => !used.has(question.id));
  if (remaining.length === 0) return null;

  const last = answers[answers.length - 1];
  let targetDifficulty: PlacementDifficulty = 'beginner';
  if (last) {
    const currentIndex = DIFFICULTIES.indexOf(last.difficulty);
    const step = last.correct ? 1 : -1;
    const nextIndex = Math.max(0, Math.min(DIFFICULTIES.length - 1, currentIndex + step));
    targetDifficulty = DIFFICULTIES[nextIndex];
  }

  const domainCounts = new Map<DomainKey, number>();
  for (const answer of answers) {
    domainCounts.set(answer.domain, (domainCounts.get(answer.domain) ?? 0) + 1);
  }
  const orderedDomains = [...DOMAIN_ORDER].sort((a, b) => {
    const diff = (domainCounts.get(a) ?? 0) - (domainCounts.get(b) ?? 0);
    if (diff !== 0) return diff;
    return DOMAIN_ORDER.indexOf(a) - DOMAIN_ORDER.indexOf(b);
  });

  for (const difficulty of adjacentDifficulties(targetDifficulty)) {
    for (const domain of orderedDomains) {
      const found = remaining.find(
        (question) => question.difficulty === difficulty && question.domain === domain,
      );
      if (found) return found;
    }
  }
  return remaining[0] ?? null;
}

export function scorePlacementAnswers(answers: readonly PlacementAnswer[]): {
  score: number;
  correct: number;
  level: PlacementLevel;
  domains: PlacementDomainScore[];
  strengths: DomainKey[];
  gaps: DomainKey[];
  focusDomain: DomainKey | null;
} {
  const weightTotal = answers.reduce((sum, answer) => sum + DIFFICULTY_WEIGHT[answer.difficulty], 0);
  const weightEarned = answers.reduce(
    (sum, answer) => sum + (answer.correct ? DIFFICULTY_WEIGHT[answer.difficulty] : 0),
    0,
  );
  const score = weightTotal > 0 ? Math.round((weightEarned / weightTotal) * 100) : 0;
  const correct = answers.filter((answer) => answer.correct).length;

  let level: PlacementLevel = 'Foundation';
  if (score >= 80 && answers.some((answer) => answer.correct && answer.difficulty === 'advanced')) {
    level = 'Advanced';
  } else if (score >= 58) {
    level = 'Systems-ready';
  } else if (score >= 30) {
    level = 'Practitioner';
  }

  const byDomain = new Map<DomainKey, { asked: number; correct: number }>();
  for (const answer of answers) {
    const entry = byDomain.get(answer.domain) ?? { asked: 0, correct: 0 };
    entry.asked += 1;
    if (answer.correct) entry.correct += 1;
    byDomain.set(answer.domain, entry);
  }

  const domains: PlacementDomainScore[] = DOMAIN_ORDER.filter((domain) => byDomain.has(domain)).map(
    (domain) => {
      const entry = byDomain.get(domain)!;
      return {
        domain,
        label: DOMAIN_LABELS[domain],
        asked: entry.asked,
        correct: entry.correct,
        percent: Math.round((entry.correct / entry.asked) * 100),
      };
    },
  );

  const strengths = domains.filter((entry) => entry.percent >= 67).map((entry) => entry.domain);
  const gaps = domains.filter((entry) => entry.percent < 50).map((entry) => entry.domain);
  const focusCandidate = [...domains].sort((a, b) => {
    if (a.percent !== b.percent) return a.percent - b.percent;
    return DOMAIN_ORDER.indexOf(a.domain) - DOMAIN_ORDER.indexOf(b.domain);
  })[0];

  return {
    score,
    correct,
    level,
    domains,
    strengths,
    gaps,
    focusDomain: focusCandidate?.domain ?? null,
  };
}

function pickFocusTopic(
  focusDomain: DomainKey | null,
  level: PlacementLevel,
  catalog: readonly CatalogItem[],
): CatalogItem | null {
  const active = catalog.filter((item) => item.status === 'active');
  const pool = focusDomain ? active.filter((item) => item.domain === focusDomain) : active;
  const targetDifficulty: PlacementDifficulty =
    level === 'Foundation' ? 'beginner' : level === 'Advanced' ? 'advanced' : 'intermediate';
  return (
    pool.find((item) => item.difficulty === targetDifficulty) ??
    pool.find((item) => item.difficulty !== 'advanced') ??
    pool[0] ??
    active[0] ??
    null
  );
}

export function buildPlacementResult(
  answers: readonly PlacementAnswer[],
  catalog: readonly CatalogItem[],
  now: number = Date.now(),
): PlacementResult {
  const summary = scorePlacementAnswers(answers);
  const focusTopic = pickFocusTopic(summary.focusDomain, summary.level, catalog);
  const recommendedPath = focusTopic
    ? composeAdaptivePath(catalog, { query: focusTopic.name, seedSlug: focusTopic.slug })
    : composeAdaptivePath(catalog, { query: 'technical interview', intent: 'interview' });

  return {
    version: 1,
    completedAt: now,
    asked: answers.length,
    ...summary,
    focusTopicSlug: focusTopic?.slug ?? null,
    recommendedPath,
  };
}

function isPlacementResult(value: unknown): value is PlacementResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PlacementResult>;
  return (
    candidate.version === 1 &&
    typeof candidate.score === 'number' &&
    typeof candidate.level === 'string' &&
    typeof candidate.asked === 'number' &&
    Array.isArray(candidate.domains) &&
    Boolean(candidate.recommendedPath) &&
    Array.isArray(candidate.recommendedPath?.steps)
  );
}

export function readPlacementResult(): PlacementResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PLACEMENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPlacementResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writePlacementResult(result: PlacementResult): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLACEMENT_STORAGE_KEY, JSON.stringify(result));
    window.dispatchEvent(new Event(PLACEMENT_EVENT));
  } catch {
    // Storage can be unavailable; calibration still renders for this session.
  }
}

export function clearPlacementResult(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PLACEMENT_STORAGE_KEY);
    window.dispatchEvent(new Event(PLACEMENT_EVENT));
  } catch {
    // Best-effort cleanup.
  }
}
