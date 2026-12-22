import type { DomainKey } from './domains';

export type TopicDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface TopicMeta {
  difficulty: TopicDifficulty;
  estimatedMinutes: number;
  tags: string[];
  prerequisites: string[];
  related: string[];
}

export const DOMAIN_DEFAULT_META: Record<DomainKey, Omit<TopicMeta, 'tags'>> = {
  fullstack: { difficulty: 'intermediate', estimatedMinutes: 45, prerequisites: [], related: [] },
  dsa: { difficulty: 'intermediate', estimatedMinutes: 40, prerequisites: [], related: [] },
  web3: { difficulty: 'advanced', estimatedMinutes: 60, prerequisites: [], related: [] },
  ai: { difficulty: 'advanced', estimatedMinutes: 60, prerequisites: [], related: [] },
  corecs: { difficulty: 'advanced', estimatedMinutes: 60, prerequisites: [], related: [] },
  devops: { difficulty: 'intermediate', estimatedMinutes: 50, prerequisites: [], related: [] },
  security: { difficulty: 'advanced', estimatedMinutes: 60, prerequisites: [], related: [] },
  advanced: { difficulty: 'advanced', estimatedMinutes: 70, prerequisites: [], related: [] },
};

const TOPIC_OVERRIDES: Record<string, Partial<TopicMeta>> = {
  'program-cosmos': {
    difficulty: 'beginner',
    estimatedMinutes: 55,
    tags: ['cpu', 'memory', 'execution', 'binary', 'architecture'],
    related: ['computer-architecture', 'operating-systems', 'compilers-runtimes'],
  },
  'html-cosmos': {
    difficulty: 'beginner',
    estimatedMinutes: 30,
    tags: ['html', 'accessibility', 'semantics', 'forms', 'validation'],
    related: ['css-cosmos', 'browseruniverse', 'webprotocols'],
  },
  'css-cosmos': {
    difficulty: 'beginner',
    estimatedMinutes: 35,
    tags: ['css', 'layout', 'flexbox', 'grid'],
    prerequisites: ['html-cosmos'],
    related: ['tailwindcosmos', 'browseruniverse', 'reactcosmos'],
  },
  'webprotocols': {
    difficulty: 'beginner',
    estimatedMinutes: 72,
    tags: ['http', 'dns', 'tcp', 'networking'],
    prerequisites: ['program-cosmos'],
    related: ['websecurity', 'browseruniverse', 'apiviz'],
  },
  websecurity: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['xss', 'csrf', 'csp', 'cors'],
    prerequisites: ['webprotocols'],
    related: ['authviz', 'browseruniverse', 'zero-trust-architecture-and-iam'],
  },
  jsviz: {
    difficulty: 'beginner',
    estimatedMinutes: 40,
    tags: ['javascript', 'event-loop', 'memory'],
    related: ['tsviz', 'nodecosmos', 'browseruniverse'],
  },
  tsviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['typescript', 'types', 'compiler'],
    prerequisites: ['jsviz'],
    related: ['jsviz', 'reactcosmos', 'nextjscosmos'],
  },
  browseruniverse: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['browser', 'rendering', 'dom'],
    prerequisites: ['html-cosmos', 'css-cosmos'],
    related: ['jsviz', 'webprotocols', 'reactcosmos'],
  },
  reactcosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['react', 'fiber', 'hooks', 'state-management', 'redux', 'tanstack-query'],
    prerequisites: ['jsviz'],
    related: ['nextjscosmos', 'sveltecosmos', 'vuecosmos'],
  },
  nextjscosmos: {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['nextjs', 'rsc', 'ssr', 'routing'],
    prerequisites: ['reactcosmos'],
    related: ['reactcosmos', 'nodecosmos', 'browseruniverse'],
  },
  nodecosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['nodejs', 'event-loop', 'streams'],
    prerequisites: ['jsviz'],
    related: ['fastapicosmos', 'microservicesviz', 'apiviz'],
  },
  apiviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['api', 'rest', 'graphql', 'grpc'],
    prerequisites: ['webprotocols'],
    related: ['authviz', 'microservicesviz', 'systemdesignviz'],
  },
  sqlcosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['sql', 'indexes', 'mvcc'],
    related: ['dbms', 'mongocosmos', 'systemdesignviz'],
  },
  mongocosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['mongodb', 'bson', 'replication'],
    prerequisites: ['sqlcosmos'],
    related: ['sqlcosmos', 'dbms', 'systemdesignviz'],
  },
  redisviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['redis', 'cache', 'eviction'],
    related: ['systemdesignviz', 'loadbalancing', 'sqlcosmos'],
  },
  dockercosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 60,
    tags: ['docker', 'containers', 'namespaces', 'cgroups', 'overlayfs', 'oci', 'networking'],
    prerequisites: ['operating-systems'],
    related: ['k8scosmos', 'cloudcosmos', 'loadbalancing'],
  },
  k8scosmos: {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['kubernetes', 'pods', 'control-plane'],
    prerequisites: ['dockercosmos'],
    related: ['cloudcosmos', 'loadbalancing', 'microservicesviz'],
  },
  cloudcosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['cloud', 'regions', 'autoscaling', 'cdn'],
    related: ['k8scosmos', 'loadbalancing', 'systemdesignviz'],
  },
  loadbalancing: {
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    tags: ['load-balancing', 'hashing', 'scaling'],
    related: ['systemdesignviz', 'cloudcosmos', 'microservicesviz'],
  },
  systemdesignviz: {
    difficulty: 'advanced',
    estimatedMinutes: 70,
    tags: ['system-design', 'raft', 'sharding', 'cap'],
    prerequisites: ['loadbalancing', 'sqlcosmos'],
    related: ['microservicesviz', 'mqviz', 'redisviz'],
  },
  microservicesviz: {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['microservices', 'saga', 'circuit-breaker'],
    prerequisites: ['apiviz'],
    related: ['mqviz', 'systemdesignviz', 'k8scosmos'],
  },
  mqviz: {
    difficulty: 'advanced',
    estimatedMinutes: 55,
    tags: ['kafka', 'queues', 'streaming', 'background-jobs', 'cron', 'scheduling'],
    related: ['microservicesviz', 'systemdesignviz', 'synccosmos'],
  },
  authviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['auth', 'oauth', 'jwt', 'rbac'],
    prerequisites: ['websecurity'],
    related: ['websecurity', 'apiviz', 'zero-trust-architecture-and-iam'],
  },
  supplychain: {
    difficulty: 'advanced',
    estimatedMinutes: 65,
    tags: ['supply-chain', 'sbom', 'sigstore', 'slsa', 'provenance', 'ci-cd'],
    prerequisites: ['websecurity'],
    related: ['websecurity', 'dockercosmos', 'systemdesignviz', 'authviz'],
  },
  rustviz: {
    difficulty: 'advanced',
    estimatedMinutes: 70,
    tags: ['rust', 'ownership', 'borrowing'],
    related: ['memory-allocators', 'golangviz', 'compilers-runtimes'],
  },
  golangviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['go', 'scheduler', 'channels'],
    related: ['rustviz', 'nodecosmos', 'microservicesviz'],
  },
  'ml-ai-engineering': {
    difficulty: 'advanced',
    estimatedMinutes: 80,
    tags: ['machine-learning', 'mlops', 'deep-learning', 'llm', 'rag', 'evaluation'],
    prerequisites: ['python-for-ai-engineering'],
    related: ['aicosmos', 'ai-engineering-foundations', 'aimathviz', 'python-for-ai-engineering'],
  },
  aicosmos: {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['ai', 'transformers', 'backprop'],
    related: ['aimathviz', 'ai-engineering-foundations', 'ml-ai-engineering'],
  },
  aimathviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['math', 'linear-algebra', 'calculus'],
    related: ['aicosmos', 'arrayviz'],
  },
  blockchainviz: {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['blockchain', 'merkle', 'evm'],
    prerequisites: ['cryptviz'],
    related: ['merkletreeviz', 'patriciatrie', 'evminternals'],
  },
  cryptviz: {
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    tags: ['cryptography', 'hashing', 'signatures'],
    related: ['blockchainviz', 'authviz', 'merkletreeviz'],
  },
  arrayviz: {
    difficulty: 'beginner',
    estimatedMinutes: 35,
    tags: ['arrays', 'cache', 'sliding-window'],
    related: ['stringalgoviz', 'computer-architecture'],
  },
  stringalgoviz: {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['strings', 'kmp', 'trie', 'suffix-array'],
    prerequisites: ['arrayviz'],
    related: ['arrayviz', 'compilers-runtimes'],
  },
  lldcosmos: {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['solid', 'design-patterns', 'lld'],
    related: ['systemdesignviz', 'microservicesviz', 'apiviz'],
  },
  'computer-architecture': {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['cpu', 'cache', 'architecture'],
    related: ['program-cosmos', 'memory-allocators', 'compilers-runtimes'],
  },
  'operating-systems': {
    difficulty: 'advanced',
    estimatedMinutes: 65,
    tags: ['os', 'processes', 'virtual-memory'],
    prerequisites: ['program-cosmos'],
    related: ['memory-allocators', 'computer-architecture', 'dockercosmos'],
  },
  'dbms': {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['database', 'btree', 'transactions'],
    prerequisites: [],
    related: ['sqlcosmos', 'systemdesignviz', 'mongocosmos'],
  },
  'digital-logic': {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['logic gates', 'boolean circuits', 'adders', 'flip-flops', 'fsm'],
    prerequisites: ['fundamentals-of-it'],
    related: ['fundamentals-of-it', 'computer-architecture'],
  },
  'discrete-mathematics': {
    difficulty: 'intermediate',
    estimatedMinutes: 55,
    tags: ['logic', 'sets', 'graphs', 'combinatorics', 'recurrence'],
    prerequisites: [],
    related: ['theory-of-computation', 'formal-methods'],
  },
  'probability-statistics': {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['probability', 'distributions', 'bayes', 'expectation'],
    prerequisites: ['discrete-mathematics'],
    related: ['discrete-mathematics'],
  },
  'computer-networks': {
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    tags: ['networks', 'osi', 'tcp-ip model', 'addressing', 'routing'],
    prerequisites: ['fundamentals-of-it'],
    related: ['computer-networks-internals-tcpip', 'webprotocols'],
  },
  'computer-networks-internals-tcpip': {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['tcp', 'ip', 'congestion', 'handshake', 'routing'],
    prerequisites: ['computer-networks'],
    related: ['computer-networks', 'webprotocols'],
  },
  'compilers-runtimes': {
    difficulty: 'advanced',
    estimatedMinutes: 65,
    tags: ['compilers', 'ast', 'linkers', 'elf', 'jvm', 'garbage collection'],
    prerequisites: ['program-cosmos', 'c-programming'],
    related: ['program-cosmos', 'operating-systems'],
  },
  'memory-allocators': {
    difficulty: 'advanced',
    estimatedMinutes: 55,
    tags: ['malloc', 'heap', 'fragmentation', 'bins'],
    prerequisites: ['c-programming', 'operating-systems'],
    related: ['operating-systems', 'computer-architecture'],
  },
  'theory-of-computation': {
    difficulty: 'advanced',
    estimatedMinutes: 60,
    tags: ['automata', 'languages', 'complexity', 'turing machines'],
    prerequisites: ['discrete-mathematics'],
    related: ['discrete-mathematics', 'formal-methods'],
  },
  'gpu-architecture': {
    difficulty: 'advanced',
    estimatedMinutes: 55,
    tags: ['gpu', 'cuda', 'simd', 'warps'],
    prerequisites: ['computer-architecture'],
    related: ['computer-architecture'],
  },
  'quantum-computing': {
    difficulty: 'advanced',
    estimatedMinutes: 50,
    tags: ['qubits', 'gates', 'circuits', 'superposition'],
    prerequisites: ['discrete-mathematics'],
    related: ['discrete-mathematics', 'theory-of-computation'],
  },
  'computational-biology': {
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    tags: ['bioinformatics', 'alphafold', 'crispr', 'dna storage'],
    prerequisites: ['discrete-mathematics'],
    related: ['discrete-mathematics'],
  },
  'formal-methods': {
    difficulty: 'advanced',
    estimatedMinutes: 55,
    tags: ['formal methods', 'tla+', 'verification', 'specification'],
    prerequisites: ['discrete-mathematics'],
    related: ['theory-of-computation', 'discrete-mathematics'],
  },
  'c-programming': {
    difficulty: 'intermediate',
    estimatedMinutes: 50,
    tags: ['c', 'pointers', 'memory', 'files'],
    prerequisites: ['program-cosmos'],
    related: ['operating-systems', 'memory-allocators'],
  },
  'fundamentals-of-it': {
    difficulty: 'beginner',
    estimatedMinutes: 56,
    tags: ['it fundamentals', 'computer organization', 'number systems', 'boolean algebra', '8086', 'ms office'],
    related: ['program-cosmos', 'operating-systems', 'dbms'],
  },
};

const STOP_WORDS = new Set(['with', 'from', 'into', 'your', 'that', 'this', 'and', 'the', 'for']);

function fallbackTags(name: string, domain: DomainKey): string[] {
  const words = name
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    .slice(0, 3);
  return [...new Set([domain, ...words])];
}

export function getTopicMeta(slug: string, domain: DomainKey, name: string): TopicMeta {
  const base = DOMAIN_DEFAULT_META[domain];
  const override = TOPIC_OVERRIDES[slug] ?? {};
  return {
    difficulty: override.difficulty ?? base.difficulty,
    estimatedMinutes: override.estimatedMinutes ?? base.estimatedMinutes,
    tags: override.tags ?? fallbackTags(name, domain),
    prerequisites: override.prerequisites ?? base.prerequisites,
    related: override.related ?? base.related,
  };
}
