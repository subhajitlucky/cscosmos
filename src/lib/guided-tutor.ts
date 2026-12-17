import type { DomainKey } from '@/data/domains';
import { exercises, type Exercise } from '@/data/exercises';
import { interviewQuestions, type InterviewQuestion } from '@/data/interview';
import {
  DOMAIN_LABELS,
  findLiveNeighbors,
  matchCatalogTopic,
  matchDomain,
  tokenizeQuery,
  type CatalogItem,
} from './catalog';
import { getCatalog } from './catalog-server';
import {
  REVISION_CATALOG,
  findCatalogEntry,
  type RevisionCatalogEntry,
} from './revision';

export type GuidedIntent = 'explain' | 'hint' | 'quiz' | 'example' | 'pitfalls' | 'next';

export interface GuidedResource {
  title: string;
  href: string;
  kind: 'topic' | 'blueprint' | 'interview' | 'practice' | 'revision' | 'tutor';
  meta: string;
}

export interface GuidedQuiz {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface GuidedReply {
  mode: 'guided';
  intent: GuidedIntent;
  heading: string;
  answer: string;
  keyPoints: string[];
  resources: GuidedResource[];
  quiz: GuidedQuiz | null;
  followUps: string[];
  matchedTopicSlug: string | null;
}

export interface GuidedTutorRequest {
  message: string;
  topicSlug?: string;
  pathname?: string;
}

const DOMAIN_EXAMPLES: Record<DomainKey, string> = {
  fullstack: 'debugging a slow page load, designing an API contract, or fixing a hydration mismatch',
  dsa: 'choosing the right data structure under an interview time limit or optimizing a hot loop',
  web3: 'auditing a smart contract flow or reasoning about on-chain state and proofs',
  security: 'threat-modeling a login flow, reviewing headers, or tracing an injection bug',
  ai: 'evaluating a RAG pipeline, reading a model failure, or reasoning about training dynamics',
  corecs: 'profiling a cache-heavy server, tracing a syscall, or explaining memory behavior',
  devops: 'debugging a rollout, sizing a cluster, or tracing traffic through a load balancer',
  advanced: 'whiteboarding a scalable system or tracing concurrency bugs in distributed state',
};

const DOMAIN_PITFALLS: Record<DomainKey, string[]> = {
  fullstack: [
    'Treating client-side validation as security — always re-validate on the server.',
    'Ignoring async ordering: microtasks, effects, and network races change the outcome.',
  ],
  dsa: [
    'Jumping to code before naming the invariant and the brute-force baseline.',
    'Quoting average-case bounds as if adversarial inputs cannot occur.',
  ],
  web3: [
    'Trusting off-chain data inside a contract without verifying a proof or signature.',
    'Forgetting that every storage write and external call costs gas and reentrancy risk.',
  ],
  security: [
    'Blocking one attack string instead of fixing the trust boundary or output encoding.',
    'Confusing authentication (who you are) with authorization (what you may do).',
  ],
  ai: [
    'Evaluating on the training distribution and calling it generalization.',
    'Adding complexity before measuring a simple baseline and error analysis.',
  ],
  corecs: [
    'Memorizing definitions without tracing the actual memory, cache, or syscall path.',
    'Confusing average latency with tail latency under contention.',
  ],
  devops: [
    'Scaling the app while the database or queue is the real bottleneck.',
    'Deploying without health probes, rollback plans, or observable limits.',
  ],
  advanced: [
    'Adding microservices before defining ownership, failure modes, and consistency needs.',
    'Ignoring idempotency and retries — distributed failures always create duplicates.',
  ],
};

export function detectGuidedIntent(message: string): GuidedIntent {
  const lower = message.toLowerCase();
  if (/\b(quiz|test me|ask me|check me|practice question|mcq|mini.?quiz)\b/.test(lower)) return 'quiz';
  if (/\b(hint|nudge|stuck|without giving|don.?t give.*answer)\b/.test(lower)) return 'hint';
  if (/\b(pitfall|pitfalls|mistake|mistakes|confuse|gotcha|trap|wrong)\b/.test(lower)) return 'pitfalls';
  if (/\b(example|examples|analogy|real.?world|where.*used|use case)\b/.test(lower)) return 'example';
  if (/\b(what should i learn next|what next|next topic|where do i go|learn next)\b/.test(lower)) return 'next';
  return 'explain';
}

const GENERIC_ASK_WORDS = new Set([
  'simply', 'simple', 'hint', 'nudge', 'quiz', 'test', 'ask', 'example', 'examples',
  'real', 'world', 'realworld', 'analogy', 'pitfall', 'pitfalls', 'mistake', 'mistakes',
  'common', 'next', 'topic', 'question', 'questions', 'practice', 'check', 'explain',
  'this', 'that', 'give', 'show', 'tell', 'more', 'again', 'stuck', 'using', 'used',
  'where', 'learn', 'after', 'like', 'never', 'seen', 'have', 'does', 'work', 'works',
]);

function isGenericAsk(message: string): boolean {
  const tokens = tokenizeQuery(message).filter((token) => !GENERIC_ASK_WORDS.has(token));
  return tokens.length === 0;
}

function findTopicForPath(pathname: string | undefined, catalog: readonly CatalogItem[]): CatalogItem | null {
  if (!pathname) return null;
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, '');
  if (!path) return null;
  const exact = catalog.find(
    (item) => path === item.canonicalPath || path.startsWith(`${item.canonicalPath}/`),
  );
  if (exact) return exact;
  const segments = path.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  return catalog.find((item) => item.slug === last) ?? null;
}

function matchRevisionFromText(text: string): RevisionCatalogEntry | null {
  const lower = text.toLowerCase();
  const tokens = tokenizeQuery(text);
  if (tokens.length === 0) return null;
  let best: { entry: RevisionCatalogEntry; score: number } | null = null;
  for (const entry of REVISION_CATALOG) {
    let score = 0;
    const keywords = [...entry.keywords, ...entry.slugs.map((slug) => slug.replace(/-/g, ' '))];
    for (const keyword of keywords) {
      const phrase = keyword.toLowerCase();
      if (phrase.includes(' ')) {
        if (lower.includes(phrase)) score += 6;
      } else if (tokens.includes(phrase)) {
        score += 4;
      }
    }
    if (best === null || score > best.score) best = { entry, score };
  }
  return best && best.score >= 4 ? best.entry : null;
}

function scoreInterviewQuestion(question: InterviewQuestion, message: string, topic: CatalogItem | null): number {
  const lower = message.toLowerCase();
  const tokens = tokenizeQuery(message);
  let score = 0;
  if (lower.includes(question.title.toLowerCase())) score += 18;
  for (const token of tokens) {
    if (question.title.toLowerCase().includes(token)) score += 6;
    if (question.tags.some((tag) => tag.toLowerCase().includes(token))) score += 5;
    if (question.topic.toLowerCase().includes(token)) score += 4;
  }
  if (topic) {
    const topicWords = `${topic.name} ${topic.slug.replace(/-/g, ' ')} ${topic.tags.join(' ')}`.toLowerCase();
    if (question.relatedEngine?.href.includes(topic.slug)) score += 8;
    for (const tag of question.tags) {
      if (topicWords.includes(tag.toLowerCase())) score += 3;
    }
    if (question.topic.toLowerCase().split(/\s+/).some((word) => topicWords.includes(word) && word.length > 2)) score += 4;
  }
  return score;
}

function bestInterviewQuestion(
  message: string,
  topic: CatalogItem | null,
  explicit: boolean,
): InterviewQuestion | null {
  let best: { question: InterviewQuestion; score: number } | null = null;
  for (const question of interviewQuestions) {
    const score = scoreInterviewQuestion(question, message, topic);
    if (!best || score > best.score) best = { question, score };
  }
  const threshold = explicit ? 4 : 6;
  return best && best.score >= threshold ? best.question : null;
}

function matchRevisionEntryForQuery(
  message: string,
  topic: CatalogItem | null,
): RevisionCatalogEntry | null {
  const direct = matchRevisionFromText(message);
  if (direct) return direct;
  if (topic) {
    const byTopic = findCatalogEntry({ slug: topic.slug, title: topic.name });
    if (byTopic) return byTopic;
  }
  return null;
}

function pickExercise(
  message: string,
  topic: CatalogItem | null,
  intent: GuidedIntent,
): Exercise | null {
  const tokens = tokenizeQuery(message);
  const scored = exercises.map((exercise) => {
    let score = 0;
    if (topic) {
      if (exercise.topicSlug === topic.slug) score += 12;
      if (exercise.domain === topic.domain) score += 4;
      if (exercise.topicSlug && topic.slug.includes(exercise.topicSlug)) score += 6;
    }
    const text = `${exercise.prompt} ${exercise.explanation} ${exercise.topicSlug ?? ''}`.toLowerCase();
    for (const token of tokens) {
      if (token.length >= 3 && text.includes(token)) score += 3;
    }
    return { exercise, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  if (intent === 'quiz') {
    if (top && top.score > 0) return top.exercise;
    const domainFallback = topic ? exercises.find((exercise) => exercise.domain === topic.domain) : undefined;
    return domainFallback ?? exercises[0] ?? null;
  }
  return null;
}

function toQuiz(exercise: Exercise | null): GuidedQuiz | null {
  if (!exercise) return null;
  return {
    id: exercise.id,
    prompt: exercise.prompt,
    ...(exercise.code ? { code: exercise.code } : {}),
    options: exercise.options,
    answerIndex: exercise.answer,
    explanation: exercise.explanation,
  };
}

function resourceForTopic(topic: CatalogItem): GuidedResource {
  return {
    title: topic.name,
    href: topic.canonicalPath,
    kind: topic.status === 'active' ? 'topic' : 'blueprint',
    meta: topic.status === 'active'
      ? `${topic.difficulty} · ${topic.estimatedMinutes} min`
      : 'Blueprint · in development',
  };
}

function buildResources(options: {
  topic: CatalogItem | null;
  revision: RevisionCatalogEntry | null;
  interview: InterviewQuestion | null;
  catalog: readonly CatalogItem[];
  intent: GuidedIntent;
}): GuidedResource[] {
  const { topic, revision, interview, catalog, intent } = options;
  const resources: GuidedResource[] = [];
  const seen = new Set<string>();
  const add = (resource: GuidedResource) => {
    if (seen.has(resource.href) || resources.length >= 4) return;
    seen.add(resource.href);
    resources.push(resource);
  };

  if (topic) add(resourceForTopic(topic));
  if (interview) {
    add({
      title: interview.title,
      href: `/interview/${interview.category}/${interview.slug}`,
      kind: 'interview',
      meta: `${interview.topic} · ${interview.difficulty}`,
    });
    if (interview.relatedEngine) {
      add({
        title: interview.relatedEngine.label,
        href: interview.relatedEngine.href,
        kind: 'topic',
        meta: 'Interactive walkthrough',
      });
    }
  }
  if (revision) {
    for (const link of revision.links ?? []) {
      add({ title: link.label, href: link.href, kind: 'revision', meta: 'Curated walkthrough' });
    }
  }
  if (topic) {
    for (const neighbor of findLiveNeighbors(topic.slug, catalog, 2)) {
      if (neighbor.slug !== topic.slug) {
        add({
          title: neighbor.name,
          href: neighbor.canonicalPath,
          kind: 'topic',
          meta: `${neighbor.difficulty} · ${neighbor.estimatedMinutes} min`,
        });
      }
    }
  }
  if (intent === 'quiz' || resources.length === 0) {
    add({ title: 'Adaptive Arena', href: '/arena', kind: 'practice', meta: 'Adaptive practice set' });
  }
  return resources.slice(0, 4);
}

function firstSentence(text: string): string {
  const match = text.match(/^[^.!?]+[.!?]/);
  return (match ? match[0] : text).trim();
}

function buildFollowUps(topic: CatalogItem | null, intent: GuidedIntent): string[] {
  const focus = topic?.name.replace(/\s*\([^)]*\)/g, '').trim();
  const prompts =
    intent === 'quiz'
      ? ['Explain this simply', 'Give me a hint', 'What should I learn next?']
      : intent === 'next'
        ? ['Explain this simply', 'Quiz me on this', 'Common pitfalls']
        : intent === 'hint'
          ? ['Explain it fully', 'Quiz me on this', 'Real-world example']
          : [
              focus ? `Explain ${focus} simply` : 'Explain this simply',
              'Quiz me on this',
              'Real-world example',
              'Common pitfalls',
            ];
  return [...new Set(prompts)].slice(0, 4);
}

function fallbackTopic(catalog: readonly CatalogItem[], domain: DomainKey | null): CatalogItem | null {
  const active = catalog.filter((item) => item.status === 'active');
  if (domain) {
    const inDomain = active.find((item) => item.domain === domain);
    if (inDomain) return inDomain;
  }
  return active.find((item) => item.slug === 'arrayviz') ?? active[0] ?? null;
}

function answerForTarget(options: {
  message: string;
  intent: GuidedIntent;
  topic: CatalogItem | null;
  revision: RevisionCatalogEntry | null;
  interview: InterviewQuestion | null;
}): { heading: string; answer: string; keyPoints: string[] } {
  const { message, intent, topic, revision, interview } = options;

  if (revision) {
    const lead = revision.concepts[0];
    if (intent === 'pitfalls') {
      return {
        heading: `Pitfalls · ${revision.title}`,
        answer: `These are the traps that most often break ${revision.title.toLowerCase()} in practice. Read each one against your own mental model before moving on.`,
        keyPoints: revision.pitfalls.slice(0, 4),
      };
    }
    if (intent === 'hint') {
      return {
        heading: `Hint · ${revision.title}`,
        answer: `Start from the core invariant, not the syntax: ${firstSentence(lead)} Ask yourself which operation breaks that invariant and what the smallest counterexample would look like.`,
        keyPoints: revision.concepts.slice(1, 3).map((concept) => firstSentence(concept)),
      };
    }
    if (intent === 'example') {
      const formula = revision.formulas[0];
      return {
        heading: `Where it shows up · ${revision.title}`,
        answer: `${firstSentence(lead)} In practice you will meet it while ${DOMAIN_EXAMPLES[revision.domain]}. The useful question is always the same: what changes when the input doubles, and which resource becomes the bottleneck?`,
        keyPoints: [
          formula ? `${formula.label}: ${formula.detail}` : firstSentence(lead),
          ...revision.concepts.slice(1, 3).map((concept) => firstSentence(concept)),
        ].slice(0, 4),
      };
    }
    if (intent === 'next') {
      const neighbor = topic ? findLiveNeighbors(topic.slug, getCatalog(), 1)[0] : undefined;
      return {
        heading: `Next step · ${revision.title}`,
        answer: neighbor
          ? `You have the core model for ${revision.title}. Move next into ${neighbor.name}: it is the closest live module in the catalog and will turn the idea into a working mental picture.`
          : `You have the core model for ${revision.title}. Lock it in with a short Adaptive Arena set, then revisit the pitfalls in a revision sheet.`,
        keyPoints: revision.concepts.slice(0, 3).map((concept) => firstSentence(concept)),
      };
    }
    return {
      heading: `Mental model · ${revision.title}`,
      answer: `${firstSentence(lead)} ${revision.concepts[1] ? firstSentence(revision.concepts[1]) : ''} Think of it as a set of invariants to protect rather than a list of definitions to memorize.`.trim(),
      keyPoints: [
        ...revision.concepts.slice(1, 4).map((concept) => firstSentence(concept)),
        ...(revision.formulas[0] ? [`${revision.formulas[0].label}: ${revision.formulas[0].detail}`] : []),
      ].slice(0, 4),
    };
  }

  if (interview) {
    if (intent === 'pitfalls') {
      return {
        heading: `Pitfalls · ${interview.title}`,
        answer: `This question is testing whether your mental model survives edge cases. Here are the mistakes that most often expose a shallow answer.`,
        keyPoints: interview.edgeCases.slice(0, 4),
      };
    }
    if (intent === 'hint') {
      return {
        heading: `Hint · ${interview.title}`,
        answer: `Think about the mechanism first: ${firstSentence(interview.mentalModel)} Before giving a full answer, ask which assumption would make that mechanism fail.`,
        keyPoints: interview.steps.slice(0, 3).map((step) => step.title),
      };
    }
    if (intent === 'example') {
      return {
        heading: `Walkthrough · ${interview.title}`,
        answer: `${interview.oneLiner} ${interview.whyAsked.split(/(?<=\.)\s/)[0] ?? ''}`.trim(),
        keyPoints: interview.steps.slice(0, 4).map((step) => step.title),
      };
    }
    return {
      heading: `Explain · ${interview.title}`,
      answer: `${interview.oneLiner}\n\n${interview.mentalModel}`,
      keyPoints: interview.steps.slice(0, 4).map((step) => step.title),
    };
  }

  if (topic) {
    const domainLabel = DOMAIN_LABELS[topic.domain];
    const tags = topic.tags.slice(0, 4);
    if (intent === 'pitfalls') {
      return {
        heading: `Pitfalls · ${topic.name}`,
        answer: `When studying ${topic.name}, watch for these failure modes in ${domainLabel}.`,
        keyPoints: DOMAIN_PITFALLS[topic.domain].slice(0, 4),
      };
    }
    if (intent === 'hint') {
      return {
        heading: `Hint · ${topic.name}`,
        answer: `Try to explain ${topic.name} in one sentence: what problem does it solve, and what would break without it? Then test that sentence against a tiny example.`,
        keyPoints: [
          `Domain: ${domainLabel}`,
          `Focus points: ${tags.join(', ') || 'core mechanics'}`,
          `Level: ${topic.difficulty} · ${topic.estimatedMinutes} min`,
        ],
      };
    }
    if (intent === 'example') {
      return {
        heading: `Where it shows up · ${topic.name}`,
        answer: `${topic.name} shows up in real work like ${DOMAIN_EXAMPLES[topic.domain]}. Your goal is not to memorize ${tags.join(', ') || 'the definition'}, but to predict what changes when scale, ordering, or failures enter the picture.`,
        keyPoints: [
          `${topic.difficulty} module · about ${topic.estimatedMinutes} minutes`,
          tags.length ? `Key ideas: ${tags.join(', ')}` : 'Start with the interactive walkthrough',
          topic.status === 'active' ? 'Live interactive module available' : 'Blueprint with a live fast-track is available',
        ],
      };
    }
    if (intent === 'next') {
      const neighbor = findLiveNeighbors(topic.slug, getCatalog(), 1)[0];
      return {
        heading: `Next step · ${topic.name}`,
        answer: neighbor
          ? `After ${topic.name}, move to ${neighbor.name}. It is the closest live neighbor in the catalog and reuses the same mental model.`
          : `After ${topic.name}, run a short Adaptive Arena set to expose weak spots, then generate a revision sheet.`,
        keyPoints: [
          `Next module: ${neighbor?.name ?? 'Adaptive Arena'}`,
          `Domain: ${domainLabel}`,
          `Path target: ${topic.slug}`,
        ],
      };
    }
    return {
      heading: `Overview · ${topic.name}`,
      answer: `${topic.name} is a ${topic.difficulty} ${domainLabel} topic, estimated at ${topic.estimatedMinutes} minutes. ${topic.shortDescription} Treat the interactive module as the place to build the mental model, then prove it with practice.`,
      keyPoints: [
        `Domain: ${domainLabel}`,
        tags.length ? `Core ideas: ${tags.join(', ')}` : 'Build the mental model first',
        topic.status === 'active'
          ? 'Live module ready in the catalog'
          : 'Blueprint available with a live fast-track while the module is in development',
      ],
    };
  }

  return { heading: 'Guided Tutor', answer: '', keyPoints: [] };
}

export function answerGuidedTutor(request: GuidedTutorRequest): GuidedReply {
  const message = request.message.trim();
  const catalog = getCatalog();
  const intent = detectGuidedIntent(message);
  const tokens = tokenizeQuery(message);
  const explicitTopic = request.topicSlug
    ? catalog.find((item) => item.slug === request.topicSlug) ?? null
    : null;
  const pathTopic = findTopicForPath(request.pathname, catalog);
  const messageMatch = matchCatalogTopic(message, catalog, { minScore: 6 });
  const topic = messageMatch?.item ?? explicitTopic ?? pathTopic ?? null;
  const domainHint = matchDomain(message);

  const revision = matchRevisionEntryForQuery(message, topic);
  const interview = bestInterviewQuestion(message, topic, Boolean(explicitTopic || pathTopic));
  const quizExercise = intent === 'quiz' ? pickExercise(message, topic, intent) : null;

  if (intent === 'next') {
    const neighbor = topic
      ? findLiveNeighbors(topic.slug, catalog, 3).find((item) => item.slug !== topic.slug) ?? null
      : fallbackTopic(catalog, domainHint);
    const nextTopic = neighbor ?? fallbackTopic(catalog, domainHint);
    if (nextTopic) {
      const nextReply = answerForTarget({
        message,
        intent,
        topic: nextTopic,
        revision: findCatalogEntry({ slug: nextTopic.slug, title: nextTopic.name }),
        interview: null,
      });
      const resources = buildResources({
        topic: nextTopic,
        revision: null,
        interview: null,
        catalog,
        intent,
      });
      return {
        mode: 'guided',
        intent,
        heading: `Next step · ${nextTopic.name}`,
        answer: nextReply.answer,
        keyPoints: nextReply.keyPoints,
        resources,
        quiz: null,
        followUps: buildFollowUps(nextTopic, intent),
        matchedTopicSlug: nextTopic.slug,
      };
    }
  }

  if (!revision && !interview && !topic) {
    if (domainHint || isGenericAsk(message)) {
      const starter = fallbackTopic(catalog, domainHint);
      if (starter) {
        return answerTargetWithFallback(starter, message, intent);
      }
    }
    const fallback = fallbackTopic(catalog, domainHint);
    const resources = buildResources({
      topic: fallback,
      revision: null,
      interview: null,
      catalog,
      intent,
    });
    return {
      mode: 'guided',
      intent,
      heading: 'Guided Tutor',
      answer: tokens.length === 0
        ? 'Guided mode is grounded in the CSCosmos catalog. Ask about a language, system, algorithm, or concept — for example “explain binary search”, “give me a hint on React hooks”, or “quiz me on SQL indexes”.'
        : `I could not find an exact map for “${message}” in the catalog yet. Try naming a language, system, or concept — for example JavaScript, operating systems, SQL, or system design.`,
      keyPoints: [
        'Explanations are grounded in CSCosmos modules and curated notes.',
        'Ask for a hint, real-world example, pitfalls, or a quiz.',
      ],
      resources,
      quiz: intent === 'quiz' ? toQuiz(pickExercise(message, fallback, 'quiz')) : null,
      followUps: ['Explain binary search', 'Explain SQL indexes', 'What should I learn next?'],
      matchedTopicSlug: fallback?.slug ?? null,
    };
  }

  const core = answerForTarget({ message, intent, topic, revision, interview });
  const resources = buildResources({ topic, revision, interview, catalog, intent });
  const quiz =
    intent === 'quiz'
      ? toQuiz(quizExercise ?? pickExercise(message, topic, 'quiz'))
      : null;
  const heading =
    intent === 'quiz'
      ? `Quick check · ${topic?.name ?? revision?.title ?? interview?.topic ?? 'CS'}`
      : core.heading;

  return {
    mode: 'guided',
    intent,
    heading,
    answer: core.answer || `Ask me to explain, give a hint, share an example, or quiz you on ${topic?.name ?? 'a topic'}.`,
    keyPoints: core.keyPoints,
    resources,
    quiz,
    followUps: buildFollowUps(topic, intent),
    matchedTopicSlug: topic?.slug ?? null,
  };
}

function answerTargetWithFallback(topic: CatalogItem, message: string, intent: GuidedIntent): GuidedReply {
  const catalog = getCatalog();
  const revision = findCatalogEntry({ slug: topic.slug, title: topic.name });
  const core = answerForTarget({ message, intent, topic, revision, interview: null });
  const resources = buildResources({ topic, revision, interview: null, catalog, intent });
  const quiz = intent === 'quiz' ? toQuiz(pickExercise(message, topic, 'quiz')) : null;
  return {
    mode: 'guided',
    intent,
    heading: intent === 'quiz' ? `Quick check · ${topic.name}` : core.heading,
    answer: core.answer,
    keyPoints: core.keyPoints,
    resources,
    quiz,
    followUps: buildFollowUps(topic, intent),
    matchedTopicSlug: topic.slug,
  };
}
