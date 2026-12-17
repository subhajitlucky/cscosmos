import type { DomainKey } from '@/data/domains';
import type { TopicDifficulty } from '@/data/topic-meta';

export interface CatalogItem {
  slug: string;
  name: string;
  domain: DomainKey;
  status: 'active' | 'coming-soon';
  difficulty: TopicDifficulty;
  estimatedMinutes: number;
  tags: string[];
  prerequisites: string[];
  related: string[];
  canonicalPath: string;
  shortDescription: string;
}

export interface PathStep {
  kicker: string;
  title: string;
  meta: string;
  href: string;
}

export type PathIntent = 'learn' | 'practice' | 'interview';

export interface AdaptivePath {
  id: string;
  label: string;
  prompt: string;
  summary: string;
  totalMinutes: number;
  steps: PathStep[];
  matchedSlug?: string;
  matchedName?: string;
  matchedStatus?: 'active' | 'coming-soon';
  domain?: DomainKey;
  fallback?: boolean;
}

export interface PathPreset {
  id: string;
  label: string;
  query: string;
  prompt?: string;
  seedSlug?: string;
  intent?: PathIntent;
}

export interface PathRequest {
  query?: string;
  seedSlug?: string;
  intent?: PathIntent;
  promptOverride?: string;
}

export interface TopicBlueprint {
  topic: CatalogItem;
  foundation: CatalogItem | null;
  liveStarters: { item: CatalogItem; reason: string }[];
  related: CatalogItem[];
  stages: { index: string; title: string; detail: string }[];
}

export const DOMAIN_LABELS: Record<DomainKey, string> = {
  fullstack: 'Full Stack Development',
  dsa: 'Data Structures & Algorithms',
  web3: 'Web3 & Blockchain',
  security: 'Cybersecurity & Ethical Hacking',
  ai: 'Artificial Intelligence',
  corecs: 'Core Computer Science',
  devops: 'DevOps / Cloud / Engineering',
  advanced: 'Advanced Engineering & Systems',
};

export const PATH_PRESETS: readonly PathPreset[] = [
  { id: 'arrays', label: 'Understand arrays', query: 'arrays memory indexing', prompt: 'Explain how arrays work in memory', seedSlug: 'arrayviz' },
  { id: 'interviews', label: 'Crack interviews', query: 'technical interview', prompt: 'Prepare me for a technical interview', intent: 'interview' },
  { id: 'systems', label: 'Learn systems', query: 'computer architecture cpu memory', prompt: 'Show me how CPUs and memory really work', seedSlug: 'computer-architecture' },
  { id: 'ai', label: 'Try AI', query: 'ai engineering transformers llm', prompt: 'Teach me AI from first principles', seedSlug: 'ai-engineering-foundations' },
  { id: 'web', label: 'Build for the web', query: 'javascript runtime browser', prompt: 'How does JavaScript actually run?', seedSlug: 'jsviz' },
  { id: 'data', label: 'Work with data', query: 'sql queries indexes', prompt: 'Teach me SQL, indexes, and databases', seedSlug: 'sqlcosmos' },
];

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'can', 'do', 'does',
  'for', 'from', 'get', 'help', 'how', 'i', 'in', 'into', 'is', 'it', 'learn',
  'me', 'my', 'of', 'on', 'or', 'should', 'so', 'that', 'the', 'this', 'to',
  'understand', 'want', 'what', 'with', 'you', 'your', 'teach', 'explain',
  'about', 'basics', 'scratch', 'start', 'need', 'know', 'study', 'master',
]);

const SYNONYMS: Record<string, readonly string[]> = {
  js: ['javascript'],
  ts: ['typescript'],
  k8s: ['kubernetes'],
  db: ['database', 'sql'],
  os: ['operating', 'systems'],
  ml: ['ai', 'machine', 'learning'],
  llm: ['ai', 'transformers', 'attention'],
  llms: ['ai', 'transformers', 'attention'],
  ai: ['machine', 'learning', 'neural'],
  algorithms: ['algorithm', 'dsa', 'sorting', 'search'],
  algorithm: ['algorithms', 'dsa', 'sorting', 'search'],
  dsa: ['arrays', 'structures', 'algorithms'],
  arrays: ['array', 'indexing'],
  indexing: ['index', 'indexes'],
  indexes: ['index', 'indexing', 'sql'],
  sql: ['database', 'queries', 'sqlcosmos'],
  database: ['sql', 'dbms', 'mongodb'],
  databases: ['sql', 'dbms', 'mongodb'],
  react: ['reactcosmos', 'hooks', 'reconciliation'],
  node: ['nodecosmos', 'nodejs'],
  nodejs: ['node', 'event', 'libuv'],
  browser: ['dom', 'rendering', 'browseruniverse'],
  security: ['xss', 'csrf', 'csp', 'cors', 'auth'],
  auth: ['authentication', 'jwt', 'oauth'],
  blockchain: ['blockchainviz', 'web3', 'evm'],
  crypto: ['cryptography'],
  container: ['docker', 'kubernetes'],
  containers: ['docker', 'kubernetes'],
  docker: ['containers', 'dockercosmos'],
  kubernetes: ['k8s', 'k8scosmos', 'pods'],
  network: ['networking', 'tcp', 'ip', 'protocols'],
  networks: ['networking', 'tcp', 'protocols'],
  networking: ['tcp', 'protocols', 'network'],
  memory: ['heap', 'malloc', 'allocators', 'stack'],
  cpu: ['processor', 'architecture', 'registers'],
  system: ['architecture', 'operating', 'systems'],
  design: ['architecture', 'system', 'patterns'],
  distributed: ['microservices', 'consensus', 'replication'],
  cache: ['caching', 'redis'],
  caching: ['cache', 'redis'],
  event: ['eventloop', 'async'],
  async: ['event', 'promises'],
  interview: ['interviews', 'mock', 'studio'],
};

const DOMAIN_HINTS: Record<DomainKey, readonly string[]> = {
  fullstack: ['fullstack', 'full stack', 'web dev', 'frontend', 'front end', 'backend', 'back end', 'react', 'javascript', 'typescript', 'html', 'css', 'api', 'node', 'nextjs', 'sql'],
  dsa: ['dsa', 'algorithm', 'algorithms', 'data structure', 'data structures', 'array', 'arrays', 'sorting', 'binary search', 'tree', 'trees', 'graph', 'graphs', 'dynamic programming', 'stack', 'queue', 'linked list'],
  web3: ['web3', 'blockchain', 'solidity', 'evm', 'merkle', 'ethereum', 'smart contract', 'zero knowledge'],
  security: ['security', 'cybersecurity', 'ethical hacking', 'xss', 'csrf', 'oauth', 'jwt', 'authentication', 'penetration'],
  ai: ['ai', 'artificial intelligence', 'machine learning', 'ml', 'neural', 'llm', 'llms', 'transformer', 'transformers', 'rag', 'agents'],
  corecs: ['core cs', 'operating system', 'operating systems', 'os', 'cpu', 'memory', 'networking', 'tcp', 'database', 'compiler', 'computer architecture', 'digital logic'],
  devops: ['devops', 'docker', 'kubernetes', 'k8s', 'cloud', 'git', 'load balancing', 'ci/cd', 'containers'],
  advanced: ['system design', 'distributed', 'microservices', 'wasm', 'webassembly', 'crdt', 'message queue', 'message queues', 'spatial computing'],
};

const DIFFICULTY_LABEL: Record<TopicDifficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export function tokenizeQuery(query: string): string[] {
  const lower = query.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ');
  return lower
    .split(/[\s./-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function expandTerms(tokens: string[]): string[] {
  const terms = new Set<string>();
  for (const token of tokens) {
    terms.add(token);
    const stem = token.endsWith('ies') ? `${token.slice(0, -3)}y` : token.endsWith('s') ? token.slice(0, -1) : token;
    if (stem.length > 1) terms.add(stem);
    for (const synonym of SYNONYMS[token] ?? []) terms.add(synonym);
  }
  return [...terms];
}

function tokenMatches(word: string, term: string): boolean {
  if (word === term) return true;
  if (word.length >= 4 && term.length >= 4) {
    return word.startsWith(term) || term.startsWith(word);
  }
  return false;
}

function fieldWordScore(field: string, terms: string[], weight: number): number {
  if (!field) return 0;
  const words = field.toLowerCase().split(/[^a-z0-9+#]+/).filter(Boolean);
  let score = 0;
  for (const term of terms) {
    if (field.toLowerCase().includes(term)) score += weight;
    else if (words.some((word) => tokenMatches(word, term))) score += weight;
  }
  return score;
}

export function scoreCatalogItem(item: CatalogItem, query: string): number {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return 0;
  const terms = expandTerms(tokens);
  const haystack = `${item.name} ${item.slug} ${item.shortDescription} ${item.tags.join(' ')}`.toLowerCase();
  const matchedTokens = tokens.filter((token) => {
    const expanded = [token, ...(SYNONYMS[token] ?? [])];
    return expanded.some((value) => haystack.includes(value));
  });
  if (matchedTokens.length === 0) return 0;

  let score = 0;
  const normalizedQuery = query.toLowerCase().trim();
  if (normalizedQuery.length >= 3 && item.name.toLowerCase().includes(normalizedQuery)) {
    score += 26;
  }
  score += fieldWordScore(item.name, terms, 9);
  score += fieldWordScore(item.tags.join(' '), terms, 6);
  score += fieldWordScore(item.slug.replace(/-/g, ' '), terms, 5);
  score += fieldWordScore(item.shortDescription, terms, 2);
  score += fieldWordScore(DOMAIN_LABELS[item.domain], terms, 3);
  score += matchedTokens.length * 3;
  if (item.status === 'active') score += 1.5;
  return score;
}

export function matchCatalogTopic(
  query: string,
  catalog: readonly CatalogItem[],
  options: { seedSlug?: string; minScore?: number } = {},
): { item: CatalogItem; score: number } | null {
  if (options.seedSlug) {
    const seeded = catalog.find((item) => item.slug === options.seedSlug);
    if (seeded) return { item: seeded, score: 100 };
  }

  let best: { item: CatalogItem; score: number } | null = null;
  for (const item of catalog) {
    const score = scoreCatalogItem(item, query);
    if (score <= 0) continue;
    if (!best || score > best.score || (score === best.score && item.status === 'active' && best.item.status !== 'active')) {
      best = { item, score };
    }
  }
  const minScore = options.minScore ?? 5;
  return best && best.score >= minScore ? best : null;
}

export function detectPathIntent(query: string): PathIntent {
  const lower = query.toLowerCase();
  if (/\b(interview|interviews|mock|faang|job|career|hiring)\b/.test(lower)) return 'interview';
  if (/\b(practice|quiz|test|exam|drill|questions)\b/.test(lower)) return 'practice';
  return 'learn';
}

export function matchDomain(query: string): DomainKey | null {
  const lower = query.toLowerCase();
  let best: { domain: DomainKey; length: number } | null = null;
  for (const [domain, hints] of Object.entries(DOMAIN_HINTS) as [DomainKey, readonly string[]][]) {
    for (const hint of hints) {
      const pattern = new RegExp(`(^|[^a-z0-9])${hint.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
      if (pattern.test(lower) && (!best || hint.length > best.length)) {
        best = { domain, length: hint.length };
      }
    }
  }
  return best?.domain ?? null;
}

function bySlug(catalog: readonly CatalogItem[], slug: string): CatalogItem | undefined {
  return catalog.find((item) => item.slug === slug);
}

function activeItems(catalog: readonly CatalogItem[]): CatalogItem[] {
  return catalog.filter((item) => item.status === 'active');
}

function pickFoundation(
  target: CatalogItem,
  catalog: readonly CatalogItem[],
): CatalogItem | null {
  for (const slug of target.prerequisites) {
    const item = bySlug(catalog, slug);
    if (item?.status === 'active' && item.slug !== target.slug) return item;
  }
  for (const slug of target.related) {
    const item = bySlug(catalog, slug);
    if (item?.status === 'active' && item.slug !== target.slug) return item;
  }
  const sameDomain = activeItems(catalog)
    .filter((item) => item.domain === target.domain && item.slug !== target.slug)
    .sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
  return sameDomain[0] ?? null;
}

function studyMeta(item: CatalogItem): string {
  return `${DIFFICULTY_LABEL[item.difficulty]} · ${item.estimatedMinutes} min`;
}

function shortName(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').trim();
}

function practiceStep(intent: PathIntent): PathStep {
  if (intent === 'interview') {
    return {
      kicker: 'Rehearse',
      title: 'Interview Studio',
      meta: '25 min · timed role round',
      href: '/mock-interview/studio',
    };
  }
  return {
    kicker: 'Practice',
    title: 'Adaptive Arena',
    meta: '8 min · adaptive questions',
    href: '/arena',
  };
}

function finalStep(intent: PathIntent): PathStep {
  if (intent === 'interview') {
    return {
      kicker: 'Prove',
      title: 'Verified Assessment',
      meta: '10 min · shareable credential',
      href: '/assessments',
    };
  }
  return {
    kicker: 'Lock in',
    title: 'Revision Sheet',
    meta: '6 min · print or markdown',
    href: '/revision',
  };
}

function stepMinutes(step: PathStep): number {
  const match = step.meta.match(/(\d+)\s*min/);
  return match ? Number(match[1]) : 10;
}

function buildPathForTopic(
  target: CatalogItem,
  catalog: readonly CatalogItem[],
  query: string,
  intent: PathIntent,
  promptOverride?: string,
): AdaptivePath {
  const label = DOMAIN_LABELS[target.domain];
  const cleanQuery = query.trim();
  const displayPrompt = promptOverride
    ? promptOverride
    : cleanQuery
      ? `Build a path for “${cleanQuery}”`
      : `Build a path for ${shortName(target.name)}`;

  if (target.status === 'coming-soon') {
    const foundation = pickFoundation(target, catalog);
    const baseSteps: PathStep[] = foundation
      ? [
          {
            kicker: 'Start here',
            title: foundation.name,
            meta: `Foundation · ${studyMeta(foundation)}`,
            href: foundation.canonicalPath,
          },
          {
            kicker: 'Preview blueprint',
            title: target.name,
            meta: 'In development · live fast-track',
            href: target.canonicalPath,
          },
        ]
      : [
          {
            kicker: 'Preview blueprint',
            title: target.name,
            meta: 'In development · live fast-track',
            href: target.canonicalPath,
          },
          {
            kicker: 'Ask tutor',
            title: 'Guided Tutor preview',
            meta: '5 min · mental model & quiz',
            href: `/tutor?topic=${target.slug}`,
          },
        ];
    const steps = [...baseSteps, practiceStep(intent)].slice(0, 3);
    return {
      id: target.slug,
      label: target.name,
      prompt: displayPrompt,
      summary: `${target.name} is in active development. Start with the closest live foundation, preview its blueprint, and keep skills warm with practice.`,
      totalMinutes: steps.reduce((sum, step) => sum + stepMinutes(step), 0),
      steps,
      matchedSlug: target.slug,
      matchedName: target.name,
      matchedStatus: target.status,
      domain: target.domain,
    };
  }

  const foundation = target.difficulty === 'beginner' && target.prerequisites.length === 0
    ? null
    : pickFoundation(target, catalog);
  const steps: PathStep[] = [];
  if (foundation) {
    steps.push({
      kicker: 'Foundation',
      title: foundation.name,
      meta: studyMeta(foundation),
      href: foundation.canonicalPath,
    });
  }
  steps.push({
    kicker: foundation ? 'Go deeper' : 'Study',
    title: target.name,
    meta: studyMeta(target),
    href: target.canonicalPath,
  });
  steps.push(practiceStep(intent));
  if (!foundation) steps.push(finalStep(intent));
  const trimmedSteps = steps.slice(0, 3);

  return {
    id: target.slug,
    label: target.name,
    prompt: displayPrompt,
    summary: foundation
      ? `Start with ${foundation.name}, then go deep on ${target.name} in ${label}.`
      : `Learn ${shortName(target.name)} in ${label}, then prove it with adaptive practice.`,
    totalMinutes: trimmedSteps.reduce((sum, step) => sum + stepMinutes(step), 0),
    steps: trimmedSteps,
    matchedSlug: target.slug,
    matchedName: target.name,
    matchedStatus: target.status,
    domain: target.domain,
  };
}

const INTERVIEW_PATH: AdaptivePath = {
  id: 'interviews',
  label: 'Interview track',
  prompt: 'Prepare me for a technical interview',
  summary: 'Rehearse under pressure, find weak spots, prove your level.',
  totalMinutes: 42,
  steps: [
    { kicker: 'Rehearse', title: 'Interview Studio', meta: '25 min · timed role round', href: '/mock-interview/studio' },
    { kicker: 'Sharpen', title: 'Adaptive Arena', meta: '10 min · weak-spot questions', href: '/arena' },
    { kicker: 'Prove', title: 'Verified Assessment', meta: '7 min · shareable credential', href: '/assessments' },
  ],
};

export function composeAdaptivePath(
  catalog: readonly CatalogItem[],
  request: PathRequest | string,
): AdaptivePath {
  const req: PathRequest = typeof request === 'string' ? { query: request } : request;
  const rawQuery = (req.query ?? '').trim();
  const intent = req.intent ?? detectPathIntent(rawQuery);

  const seededMatch = req.seedSlug
    ? catalog.find((item) => item.slug === req.seedSlug)
    : undefined;

  if (!seededMatch && intent === 'interview') {
    const lower = rawQuery.toLowerCase();
    const specificTerms = tokenizeQuery(lower).filter(
      (token) => !['interview', 'interviews', 'technical', 'crack', 'mock', 'job', 'faang', 'career', 'hiring'].includes(token),
    );
    if (specificTerms.length === 0) {
      return { ...INTERVIEW_PATH, prompt: req.promptOverride ?? (rawQuery ? `Build a path for “${rawQuery}”` : INTERVIEW_PATH.prompt) };
    }
  }

  const match = matchCatalogTopic(rawQuery, catalog, { seedSlug: req.seedSlug });
  if (match) {
    return buildPathForTopic(match.item, catalog, rawQuery, intent, req.promptOverride);
  }

  if (intent === 'interview') {
    const topicMatch = matchCatalogTopic(
      tokenizeQuery(rawQuery)
        .filter((token) => !['interview', 'interviews', 'technical', 'crack', 'mock', 'job', 'faang', 'career', 'hiring'].includes(token))
        .join(' '),
      catalog,
      { minScore: 5 },
    );
    if (topicMatch) {
      return buildPathForTopic(topicMatch.item, catalog, rawQuery, 'interview', req.promptOverride);
    }
    return { ...INTERVIEW_PATH, prompt: req.promptOverride ?? (rawQuery ? `Build a path for “${rawQuery}”` : INTERVIEW_PATH.prompt) };
  }

  const domain = matchDomain(rawQuery);
  if (domain) {
    const starter =
      activeItems(catalog).find((item) => item.domain === domain && item.difficulty === 'beginner') ??
      activeItems(catalog).find((item) => item.domain === domain);
    if (starter) {
      return {
        ...buildPathForTopic(starter, catalog, rawQuery, intent, req.promptOverride),
        summary: `No exact module match, so this path starts in ${DOMAIN_LABELS[domain]} with ${starter.name}.`,
      };
    }
  }

  // Graceful fallback: the core arrays path, clearly labelled as a starter.
  const fallback =
    (req.seedSlug ? bySlug(catalog, req.seedSlug) : undefined) ??
    activeItems(catalog).find((item) => item.slug === 'arrayviz') ??
    activeItems(catalog)[0];
  if (!fallback) {
    return { ...INTERVIEW_PATH, id: 'starter', label: 'Starter path', fallback: true };
  }
  const fallbackPath = buildPathForTopic(fallback, catalog, rawQuery, intent, req.promptOverride);
  return {
    ...fallbackPath,
    id: rawQuery ? `fallback-${fallback.slug}` : fallback.slug,
    label: rawQuery ? 'Starter path' : fallback.name,
    prompt: rawQuery ? `No exact match for “${rawQuery}” — here is a starter path` : fallbackPath.prompt,
    summary: rawQuery
      ? `Try naming a language, system, or concept. Starting with ${fallback.name} instead.`
      : fallbackPath.summary,
    matchedSlug: undefined,
    matchedName: undefined,
    matchedStatus: undefined,
    fallback: Boolean(rawQuery),
  };
}

export function findLiveNeighbors(
  slug: string,
  catalog: readonly CatalogItem[],
  limit = 3,
): CatalogItem[] {
  const topic = bySlug(catalog, slug);
  if (!topic) return [];
  const active = activeItems(catalog);
  const ordered: CatalogItem[] = [];
  const seen = new Set<string>([slug]);
  for (const neighborSlug of [...topic.prerequisites, ...topic.related]) {
    const item = active.find((candidate) => candidate.slug === neighborSlug);
    if (item && !seen.has(item.slug)) {
      seen.add(item.slug);
      ordered.push(item);
    }
  }
  for (const item of active) {
    if (ordered.length >= limit) break;
    if (item.domain === topic.domain && !seen.has(item.slug)) {
      seen.add(item.slug);
      ordered.push(item);
    }
  }
  return ordered.slice(0, limit);
}

export function buildTopicBlueprint(
  slug: string,
  catalog: readonly CatalogItem[],
): TopicBlueprint | null {
  const topic = bySlug(catalog, slug);
  if (!topic) return null;
  const active = activeItems(catalog);
  const liveStarters: { item: CatalogItem; reason: string }[] = [];
  const seen = new Set<string>([slug]);
  const add = (item: CatalogItem | undefined, reason: string) => {
    if (!item || seen.has(item.slug) || liveStarters.length >= 3) return;
    seen.add(item.slug);
    liveStarters.push({ item, reason });
  };
  for (const neighborSlug of topic.prerequisites) add(active.find((item) => item.slug === neighborSlug), 'Prerequisite');
  for (const neighborSlug of topic.related) add(active.find((item) => item.slug === neighborSlug), 'Related live module');
  for (const item of active.filter((candidate) => candidate.domain === topic.domain)) add(item, 'Same-domain starter');

  const related = liveStarters.slice(1).map((entry) => entry.item);
  const tags = topic.tags.slice(0, 3).join(', ') || 'core mechanics';
  const domainLabel = DOMAIN_LABELS[topic.domain];
  return {
    topic,
    foundation: liveStarters[0]?.item ?? null,
    liveStarters,
    related,
    stages: [
      {
        index: '01',
        title: 'Mental model',
        detail: `What ${topic.name} is for, where it shows up in ${domainLabel}, and the vocabulary you need before touching code.`,
      },
      {
        index: '02',
        title: 'Interactive walkthrough',
        detail: `A step-by-step visual lab covering ${tags} while this module is being built.`,
      },
      {
        index: '03',
        title: 'Checkpoint',
        detail: 'Adaptive questions and a short verification so you can prove the concept stuck.',
      },
    ],
  };
}
