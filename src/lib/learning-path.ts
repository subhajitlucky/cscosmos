export interface LearningPathStep {
  kicker: string;
  title: string;
  meta: string;
  href: string;
}

export interface LearningPathGoal {
  id: string;
  label: string;
  prompt: string;
  summary: string;
  totalMinutes: number;
  steps: readonly LearningPathStep[];
}

export const PATH_GOALS: readonly LearningPathGoal[] = [
  {
    id: 'arrays',
    label: 'Understand arrays',
    prompt: 'Explain how arrays work in memory',
    summary: 'See the idea, try it, then lock it in.',
    totalMinutes: 18,
    steps: [
      { kicker: 'Watch', title: 'Array Visualizer', meta: '4 min · interactive memory view', href: '/dsa/arrayviz' },
      { kicker: 'Practice', title: 'Adaptive Arena', meta: '8 min · 5 mixed questions', href: '/arena' },
      { kicker: 'Lock in', title: 'Revision Sheet', meta: '6 min · print or markdown', href: '/revision' },
    ],
  },
  {
    id: 'interviews',
    label: 'Crack interviews',
    prompt: 'Prepare me for a backend interview',
    summary: 'Rehearse under pressure, find weak spots, prove your level.',
    totalMinutes: 42,
    steps: [
      { kicker: 'Rehearse', title: 'Interview Studio', meta: '25 min · timed role round', href: '/mock-interview/studio' },
      { kicker: 'Sharpen', title: 'Adaptive Arena', meta: '10 min · weak-spot questions', href: '/arena' },
      { kicker: 'Prove', title: 'Verified Assessment', meta: '7 min · shareable credential', href: '/assessments' },
    ],
  },
  {
    id: 'systems',
    label: 'Learn systems',
    prompt: 'Show me how memory and CPUs really work',
    summary: 'Follow the machine from heap blocks to pipeline registers.',
    totalMinutes: 24,
    steps: [
      { kicker: 'Explore', title: 'Memory Allocators', meta: '8 min · live heap simulation', href: '/corecs/memory-allocators' },
      { kicker: 'Trace', title: 'CPU Pipeline', meta: '8 min · registers and cycles', href: '/corecs/program-cosmos' },
      { kicker: 'Focus', title: 'Study Rooms', meta: '8 min · synced timer with friends', href: '/rooms' },
    ],
  },
  {
    id: 'ai',
    label: 'Try AI',
    prompt: 'Teach me AI foundations from scratch',
    summary: 'Build intuition for models, vectors, and neural networks.',
    totalMinutes: 27,
    steps: [
      { kicker: 'Foundations', title: 'AI Engineering', meta: '12 min · full curriculum', href: '/ai/ai-engineering-foundations' },
      { kicker: 'See it', title: 'AI Math Visualizer', meta: '8 min · vectors and loss surfaces', href: '/ai/aimathviz' },
      { kicker: 'Practice', title: 'Adaptive Arena', meta: '7 min · AI and CS questions', href: '/arena' },
    ],
  },
  {
    id: 'web',
    label: 'Build for the web',
    prompt: 'How does JavaScript actually run?',
    summary: 'From the event loop to browser security boundaries.',
    totalMinutes: 23,
    steps: [
      { kicker: 'Visualize', title: 'JavaScript Runtime', meta: '8 min · stack, queues, timers', href: '/fullstack/jsviz' },
      { kicker: 'Defend', title: 'Web Security', meta: '8 min · origin, CORS, CSP', href: '/security/websecurity' },
      { kicker: 'Check', title: 'Adaptive Arena', meta: '7 min · web protocol questions', href: '/arena' },
    ],
  },
  {
    id: 'data',
    label: 'Work with data',
    prompt: 'Teach me SQL and databases',
    summary: 'Learn schemas, indexes, and query engines visually.',
    totalMinutes: 26,
    steps: [
      { kicker: 'Foundations', title: 'DBMS Visualizer', meta: '10 min · ERD, normalization, locking', href: '/corecs/dbms' },
      { kicker: 'Query', title: 'SQL Cosmos', meta: '8 min · B+ tree index lab', href: '/fullstack/sqlcosmos' },
      { kicker: 'Practice', title: 'Adaptive Arena', meta: '8 min · database questions', href: '/arena' },
    ],
  },
] as const;

const KEYWORD_RULES: ReadonlyArray<{ id: string; pattern: RegExp }> = [
  { id: 'interviews', pattern: /interview|job|faang|career|resume|hire/i },
  { id: 'ai', pattern: /\bai\b|machine learning|\bml\b|neural|llm|model|agent/i },
  { id: 'systems', pattern: /memory|cpu|processor|operating|system|kernel|compil|network|tcp|docker/i },
  { id: 'web', pattern: /web|javascript|\bjs\b|browser|react|css|html|frontend/i },
  { id: 'data', pattern: /sql|database|\bdb\b|data|query|backend/i },
  { id: 'arrays', pattern: /array|algorithm|data structure|\bdsa\b|pointer|sort|search/i },
];

const GOALS_BY_ID = new Map(PATH_GOALS.map((goal) => [goal.id, goal]));

export function matchPathGoal(query: string, preferredId?: string): LearningPathGoal {
  const byId = preferredId ? GOALS_BY_ID.get(preferredId) : undefined;
  if (byId) return byId;

  const trimmed = query.trim();
  if (trimmed.length > 0) {
    const rule = KEYWORD_RULES.find((item) => item.pattern.test(trimmed));
    const matched = rule ? GOALS_BY_ID.get(rule.id) : undefined;
    if (matched) return matched;
  }

  return PATH_GOALS[0];
}
