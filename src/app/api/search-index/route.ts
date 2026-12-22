import { NextResponse } from 'next/server';
import { domains } from '@/data/domains';
import {
  categories as interviewCategories,
  interviewQuestions,
} from '@/data/interview';
import { topics, type Topic } from '@/data/topics';
import { getAllModules } from '@/lib/module-registry';
import {
  buildSearchIndex,
  type SearchItem,
  type SearchItemKind,
} from '@/lib/search';

import { foundationSubtopics } from '@/components/visualizers/aicosmos/data/foundations';
import { pythonAiSubtopics } from '@/components/visualizers/aicosmos/data/python-ai';
import { CONCEPTS as networkConcepts } from '@/components/visualizers/networkcosmos/data/concepts';

import { itChapters } from '@/components/visualizers/fundamentalsviz/data/curriculum';
import { itProblems } from '@/components/visualizers/fundamentalsviz/data/problems';
import { osChapters } from '@/components/visualizers/osviz/data/curriculum';
import { osProblems } from '@/components/visualizers/osviz/data/problems';
import { digitalChapters } from '@/components/visualizers/digitalviz/data/curriculum';
import { digitalProblems } from '@/components/visualizers/digitalviz/data/problems';
import { archChapters } from '@/components/visualizers/archviz/data/curriculum';
import { archProblems } from '@/components/visualizers/archviz/data/problems';
import { memChapters } from '@/components/visualizers/memviz/data/curriculum';
import { memProblems } from '@/components/visualizers/memviz/data/problems';
import { cChapters } from '@/components/visualizers/cviz/data/curriculum';
import { cProblems } from '@/components/visualizers/cviz/data/problems';
import { dbmsChapters } from '@/components/visualizers/dbmsviz/data/curriculum';
import { dbmsProblems } from '@/components/visualizers/dbmsviz/data/problems';
import { steps as programSteps } from '@/components/visualizers/programviz/data/learningPath';
import { K8S_TOPICS } from '@/components/visualizers/k8scosmos/data/topics';
import { K8S_PROBLEMS } from '@/components/visualizers/k8scosmos/data/problems';
import { DOCKER_TOPICS } from '@/components/visualizers/dockercosmos/data/topics';
import { DOCKER_PROBLEMS } from '@/components/visualizers/dockercosmos/data/problems';
import { SUPPLY_CONCEPTS } from '@/components/visualizers/supplychainviz/data/concepts';
import { SUPPLY_PROBLEMS } from '@/components/visualizers/supplychainviz/data/problems';
import { concepts as CLOUD_CONCEPTS } from '@/components/visualizers/cloudcosmos/data/concepts';
import { CONCEPTS as MLAI_CONCEPTS } from '@/components/visualizers/mlai/data/concepts';
import { MLAI_PROBLEMS } from '@/components/visualizers/mlai/data/problems';

export const dynamic = 'force-static';

interface ChapterEntry {
  id: string;
  title: string;
  summary: string;
  category?: string;
  difficulty?: string;
}

interface ProblemEntry {
  id: string;
  title: string;
  prompt: string;
  chapterId?: string;
  difficulty?: string;
  type?: string;
}

interface EngineIndexConfig {
  topicSlug: string;
  label: string;
  chapters: readonly ChapterEntry[];
  problems: readonly ProblemEntry[];
}

const CORE_ENGINE_CONFIGS: EngineIndexConfig[] = [
  {
    topicSlug: 'fundamentals-of-it',
    label: 'IT Fundamentals',
    chapters: itChapters,
    problems: itProblems,
  },
  {
    topicSlug: 'operating-systems',
    label: 'Operating Systems',
    chapters: osChapters,
    problems: osProblems,
  },
  {
    topicSlug: 'digital-logic',
    label: 'Digital Logic',
    chapters: digitalChapters,
    problems: digitalProblems,
  },
  {
    topicSlug: 'computer-architecture',
    label: 'Computer Architecture',
    chapters: archChapters,
    problems: archProblems,
  },
  {
    topicSlug: 'memory-allocators',
    label: 'Memory Allocators',
    chapters: memChapters,
    problems: memProblems,
  },
  {
    topicSlug: 'c-programming',
    label: 'C Programming',
    chapters: cChapters,
    problems: cProblems,
  },
  {
    topicSlug: 'dbms',
    label: 'DBMS',
    chapters: dbmsChapters,
    problems: dbmsProblems,
  },
];

const domainNames = new Map(
  domains.map((domain) => [domain.domainKey, domain.name]),
);

const foundationDescriptions = new Map(
  foundationSubtopics.map((subtopic) => [subtopic.id, subtopic.definition]),
);
const pythonAiDescriptions = new Map(
  pythonAiSubtopics.map((subtopic) => [subtopic.id, subtopic.definition]),
);
const networkDescriptions = new Map(
  networkConcepts.map((concept) => [concept.slug, concept.why]),
);

function compactKeywords(
  values: (string | undefined | null | false)[],
): string[] {
  return values.filter(
    (value): value is string =>
      typeof value === 'string' && value.trim().length > 0,
  );
}

function getSubtopicDescription(
  moduleTopicSlug: string,
  subtopicSlug: string,
  fallback: string,
): string {
  if (moduleTopicSlug === 'ai-engineering-foundations') {
    return foundationDescriptions.get(subtopicSlug) ?? fallback;
  }
  if (moduleTopicSlug === 'python-for-ai-engineering') {
    return pythonAiDescriptions.get(subtopicSlug) ?? fallback;
  }
  if (moduleTopicSlug === 'computer-networks-internals-tcpip') {
    return networkDescriptions.get(subtopicSlug) ?? fallback;
  }
  return fallback;
}

const modules = getAllModules();
const registeredModuleSlugs = new Set(
  modules.map((module) => module.topicSlug),
);

function topicToSearchItem(topic: Topic): SearchItem {
  const isRegisteredModule = registeredModuleSlugs.has(topic.slug);
  const kind: SearchItemKind = isRegisteredModule ? 'module' : 'topic';
  const domainName = domainNames.get(topic.domain) ?? topic.domain;

  return {
    id: `topic:${topic.slug}`,
    title: topic.name,
    description: topic.shortDescription,
    url: topic.canonicalPath || `/${topic.domain}/${topic.slug}`,
    category: domainName,
    kind,
    keywords: [
      ...topic.tags,
      topic.domain,
      topic.difficulty,
      ...(topic.curriculumTags ?? []),
      ...(topic.crossListedDomains ?? []),
      topic.status === 'coming-soon' ? 'coming soon' : topic.status,
    ],
  };
}

function buildModuleSubtopicItems(): SearchItem[] {
  const items: SearchItem[] = [];

  for (const registeredModule of modules) {
    const domainName =
      domainNames.get(registeredModule.domain) ?? registeredModule.domain;
    const isNetworkConcepts =
      registeredModule.topicSlug === 'computer-networks-internals-tcpip';

    for (const subtopic of registeredModule.subtopics) {
      const fallback = `${subtopic.title} — ${registeredModule.title} curriculum module.`;
      items.push({
        id: `module:${registeredModule.topicSlug}:${subtopic.slug}`,
        title: subtopic.title,
        description: getSubtopicDescription(
          registeredModule.topicSlug,
          subtopic.slug,
          fallback,
        ),
        url: `/${registeredModule.domain}/${registeredModule.topicSlug}/learn/${subtopic.slug}`,
        category: registeredModule.title,
        kind: isNetworkConcepts ? 'concept' : 'lesson',
        keywords: compactKeywords([
          registeredModule.topicSlug,
          registeredModule.domain,
          subtopic.slug,
          subtopic.category,
          domainName,
        ]),
      });
    }
  }

  return items;
}

function buildCoreEngineItems(): SearchItem[] {
  const items: SearchItem[] = [];

  for (const config of CORE_ENGINE_CONFIGS) {
    const basePath = `/corecs/${config.topicSlug}`;

    for (const chapter of config.chapters) {
      items.push({
        id: `lesson:${config.topicSlug}:${chapter.id}`,
        title: chapter.title,
        description:
          chapter.summary || `${chapter.title} lesson in ${config.label}.`,
        url: `${basePath}/learn/${chapter.id}`,
        category: config.label,
        kind: 'lesson',
        keywords: compactKeywords([
          config.topicSlug,
          chapter.id,
          chapter.category,
          chapter.difficulty,
          'corecs',
        ]),
      });
    }

    for (const problem of config.problems) {
      items.push({
        id: `problem:${config.topicSlug}:${problem.id}`,
        title: problem.title || problem.prompt.slice(0, 80),
        description: problem.prompt,
        url: `${basePath}/problems/${problem.id}`,
        category: config.label,
        kind: 'problem',
        keywords: compactKeywords([
          config.topicSlug,
          problem.chapterId,
          problem.difficulty,
          problem.type,
          'corecs',
        ]),
      });
    }
  }

  // Program Cosmos lessons live at one top-level step route each; individual
  // problems are local-state drills on the problems page rather than routed pages.
  for (const step of programSteps) {
    items.push({
      id: `lesson:program-cosmos:${step.step}`,
      title: step.title,
      description: step.masteryGoal,
      url: step.path,
      category: 'Program Cosmos',
      kind: 'lesson',
      keywords: [
        'program-cosmos',
        'corecs',
        `step ${step.step}`,
        'execution',
      ],
    });
  }

  items.push({
    id: 'problem:program-cosmos:practice',
    title: 'Program Cosmos Practice Problems',
    description:
      '100 practice questions covering program execution, CPU, memory, and I/O.',
    url: '/corecs/program-cosmos/problems',
    category: 'Program Cosmos',
    kind: 'problem',
    keywords: ['program-cosmos', 'corecs', 'practice', 'mcq'],
  });

  return items;
}

function buildK8sCosmosItems(): SearchItem[] {
  const base = '/devops/k8scosmos';
  const items: SearchItem[] = [
    {
      id: 'k8scosmos:learn',
      title: 'K8sCosmos Guided Path — Kubernetes Control Tower',
      description:
        'Four Kubernetes sectors, 28 dossiers, a local review log, and sector clearance gates.',
      url: `${base}/learn`,
      category: 'K8sCosmos',
      kind: 'lesson',
      keywords: ['k8scosmos', 'kubernetes', 'guided path', 'learn', 'scheduling'],
    },
    {
      id: 'k8scosmos:lab',
      title: 'K8sCosmos Scheduler Flight Deck',
      description:
        'Run kube-scheduler filter and score plugins against live nodes, trigger preemption, and inspect every rejection reason.',
      url: `${base}/lab`,
      category: 'K8sCosmos',
      kind: 'lesson',
      keywords: ['k8scosmos', 'kubernetes', 'scheduler', 'lab', 'preemption', 'taints', 'affinity'],
    },
    {
      id: 'k8scosmos:playground',
      title: 'K8sCosmos kubectl Field Terminal',
      description:
        'Practice guided kubectl commands against a simulated cluster with realistic output and explanations.',
      url: `${base}/playground`,
      category: 'K8sCosmos',
      kind: 'lesson',
      keywords: ['k8scosmos', 'kubernetes', 'kubectl', 'terminal', 'sandbox'],
    },
    {
      id: 'k8scosmos:cheatsheet',
      title: 'K8sCosmos kubectl Runbook',
      description:
        'Copy-ready kubectl recipes for inspection, placement, triage, drains, rollouts, and autoscaling.',
      url: `${base}/cheatsheet`,
      category: 'K8sCosmos',
      kind: 'lesson',
      keywords: ['k8scosmos', 'kubernetes', 'kubectl', 'cheatsheet', 'runbook'],
    },
    {
      id: 'k8scosmos:flashcards',
      title: 'K8sCosmos Flight Cards',
      description: '16 keyboard-driven Kubernetes recall cards for scheduling and operations.',
      url: `${base}/flashcards`,
      category: 'K8sCosmos',
      kind: 'lesson',
      keywords: ['k8scosmos', 'kubernetes', 'flashcards', 'recall', 'interview'],
    },
  ];

  for (const topic of K8S_TOPICS) {
    items.push({
      id: `k8scosmos:concept:${topic.id}`,
      title: `${topic.title} — K8sCosmos`,
      description: topic.summary,
      url: `${base}/concepts/${topic.id}`,
      category: 'K8sCosmos',
      kind: 'concept',
      keywords: ['k8scosmos', 'kubernetes', topic.phase, topic.difficulty, ...topic.tags],
    });
  }

  for (const problem of K8S_PROBLEMS) {
    items.push({
      id: `k8scosmos:problem:${problem.id}`,
      title: problem.title,
      description: problem.situation,
      url: `${base}/problems/${problem.id}`,
      category: 'K8sCosmos',
      kind: 'problem',
      keywords: ['k8scosmos', 'kubernetes', problem.category, problem.difficulty, 'incident'],
    });
  }

  return items;
}

function buildDockerCosmosItems(): SearchItem[] {
  const base = '/devops/dockercosmos';
  const items: SearchItem[] = [
    {
      id: 'dockercosmos:learn',
      title: 'DockerCosmos Manual — Container Engineering Work Order',
      description: 'Four chapters, twelve teardown plates, a local review log, and QA sign-off gates.',
      url: `${base}/learn`,
      category: 'DockerCosmos',
      kind: 'lesson',
      keywords: ['dockercosmos', 'docker', 'containers', 'manual', 'learn', 'namespaces', 'cgroups'],
    },
    {
      id: 'dockercosmos:labs',
      title: 'DockerCosmos Test Bays',
      description: 'Five interactive labs: namespaces, OverlayFS copy-up, cgroups/OOM, BuildKit cache, and Docker CLI.',
      url: `${base}/labs`,
      category: 'DockerCosmos',
      kind: 'lesson',
      keywords: ['dockercosmos', 'docker', 'labs', 'overlayfs', 'oom', 'buildkit', 'cli'],
    },
    {
      id: 'dockercosmos:cheatsheet',
      title: 'DockerCosmos Ops Recipe Wall',
      description: '13 copy-ready Docker commands for limits, inspection, volumes, networks, hardening, and cleanup.',
      url: `${base}/cheatsheet`,
      category: 'DockerCosmos',
      kind: 'lesson',
      keywords: ['dockercosmos', 'docker', 'recipes', 'cheatsheet', 'dockerfile', 'cli'],
    },
    {
      id: 'dockercosmos:flashcards',
      title: 'DockerCosmos Cargo Tag Cards',
      description: '12 keyboard-flip container recall cards covering isolation, layers, networking, and operations.',
      url: `${base}/flashcards`,
      category: 'DockerCosmos',
      kind: 'lesson',
      keywords: ['dockercosmos', 'docker', 'flashcards', 'recall', 'interview'],
    },
  ];
  for (const topic of DOCKER_TOPICS) {
    items.push({
      id: `dockercosmos:concept:${topic.id}`,
      title: `${topic.title} — DockerCosmos`,
      description: topic.summary,
      url: `${base}/concepts/${topic.id}`,
      category: 'DockerCosmos',
      kind: 'concept',
      keywords: ['dockercosmos', 'docker', topic.category, topic.difficulty, topic.kicker, topic.phase],
    });
  }
  for (const problem of DOCKER_PROBLEMS) {
    items.push({
      id: `dockercosmos:problem:${problem.id}`,
      title: problem.title,
      description: problem.situation,
      url: `${base}/problems/${problem.id}`,
      category: 'DockerCosmos',
      kind: 'problem',
      keywords: ['dockercosmos', 'docker', problem.category, problem.difficulty, 'incident'],
    });
  }
  return items;
}

function buildSupplyChainItems(): SearchItem[] {
  const base = '/security/supplychain';
  const items: SearchItem[] = [
    {
      id: 'supplychain:learn',
      title: 'Supply Chain Security Custody Path',
      description: 'Four evidence chapters, twelve dossiers, a local review ledger, and cross-examination gates.',
      url: `${base}/learn`,
      category: 'Supply Chain Security',
      kind: 'lesson',
      keywords: ['supplychain', 'sbom', 'slsa', 'sigstore', 'custody', 'learn'],
    },
    {
      id: 'supplychain:lab',
      title: 'Supply Chain Security Provenance Forge',
      description: 'Build, sign, tamper with, and verify a fictional artifact against SLSA and admission policy.',
      url: `${base}/lab`,
      category: 'Supply Chain Security',
      kind: 'lesson',
      keywords: ['supplychain', 'slsa', 'sigstore', 'rekor', 'provenance', 'lab'],
    },
    {
      id: 'supplychain:cheatsheet',
      title: 'Supply Chain Security Verification Recipes',
      description: '14 copy-ready commands for SBOMs, signing, verification, and hardened builds.',
      url: `${base}/cheatsheet`,
      category: 'Supply Chain Security',
      kind: 'lesson',
      keywords: ['supplychain', 'sbom', 'cosign', 'slsa', 'recipes'],
    },
  ];
  for (const concept of SUPPLY_CONCEPTS) {
    items.push({
      id: `supplychain:concept:${concept.id}`,
      title: `${concept.title} — Supply Chain Security`,
      description: concept.summary,
      url: `${base}/concepts/${concept.id}`,
      category: 'Supply Chain Security',
      kind: 'concept',
      keywords: ['supplychain', concept.phase, concept.difficulty, 'evidence'],
    });
  }
  for (const problem of SUPPLY_PROBLEMS) {
    items.push({
      id: `supplychain:problem:${problem.id}`,
      title: problem.title,
      description: problem.situation,
      url: `${base}/problems/${problem.id}`,
      category: 'Supply Chain Security',
      kind: 'problem',
      keywords: ['supplychain', problem.category, problem.difficulty, 'incident'],
    });
  }
  return items;
}

function buildCloudCosmosItems(): SearchItem[] {
  const base = '/devops/cloudcosmos';
  const items: SearchItem[] = [
    {
      id: 'cloudcosmos:home',
      title: 'CloudCosmos — Interactive Cloud Control Plane',
      description:
        'Visual-first cloud architecture learning with 29 concepts, a guided path, and a live Cloud Lab.',
      url: base,
      category: 'CloudCosmos',
      kind: 'topic',
      keywords: ['cloudcosmos', 'cloud', 'aws', 'architecture', 'autoscaling', 'vpc'],
    },
    {
      id: 'cloudcosmos:learn',
      title: 'CloudCosmos Guided Learning Path',
      description:
        'Six chapters from cloud foundations through resilience and cost, with local progress and chapter checkpoints.',
      url: `${base}/learn`,
      category: 'CloudCosmos',
      kind: 'lesson',
      keywords: ['cloudcosmos', 'cloud', 'learning path', 'learn', 'aws', 'checkpoints'],
    },
    {
      id: 'cloudcosmos:concepts',
      title: 'CloudCosmos Architecture Library',
      description:
        'Searchable library of 29 cloud architecture primitives with mental models, failure modes, and AWS snippets.',
      url: `${base}/concepts`,
      category: 'CloudCosmos',
      kind: 'lesson',
      keywords: ['cloudcosmos', 'cloud', 'concepts', 'library', 'aws', 'architecture'],
    },
    {
      id: 'cloudcosmos:lab',
      title: 'CloudCosmos Cloud Lab',
      description:
        'Drive traffic, fail AZs, enable Auto Scaling, cache, and read replicas to watch latency, errors, and cost react live.',
      url: `${base}/lab`,
      category: 'CloudCosmos',
      kind: 'lesson',
      keywords: ['cloudcosmos', 'cloud', 'lab', 'simulation', 'autoscaling', 'resilience'],
    },
  ];
  for (const concept of CLOUD_CONCEPTS) {
    items.push({
      id: `cloudcosmos:concept:${concept.id}`,
      title: `${concept.title} — CloudCosmos`,
      description: concept.shortDefinition,
      url: `${base}/concepts/${concept.id}`,
      category: 'CloudCosmos',
      kind: 'concept',
      keywords: [
        'cloudcosmos',
        'cloud',
        concept.category,
        concept.difficulty,
        concept.awsService,
        ...concept.tags,
      ],
    });
  }
  return items;
}

function buildMlAiEngineeringItems(): SearchItem[] {
  const base = '/ai/ml-ai-engineering';
  const items: SearchItem[] = [
    {
      id: 'mlai:learn',
      title: 'ML/AI Engineering Guided Path',
      description:
        'Five chapters, 30 dossiers, local review progress, and chapter checkpoints from problem framing to ML system design.',
      url: `${base}/learn`,
      category: 'ML/AI Engineering',
      kind: 'lesson',
      keywords: ['ml', 'ai', 'machine learning', 'engineering', 'learn', 'mlops'],
    },
    {
      id: 'mlai:concepts',
      title: 'ML/AI Engineering Curriculum Library',
      description:
        'Search 30 dossiers across data, classical ML, deep learning, LLMs/RAG/agents, and production MLOps.',
      url: `${base}/concepts`,
      category: 'ML/AI Engineering',
      kind: 'lesson',
      keywords: ['ml', 'ai', 'curriculum', 'concepts', 'deep learning', 'llm'],
    },
    {
      id: 'mlai:labs',
      title: 'ML/AI Engineering Interactive Labs',
      description:
        'Train a real neural network, explore thresholds and ROC/PR curves, run local RAG retrieval, and plan GPU serving cost.',
      url: `${base}/labs`,
      category: 'ML/AI Engineering',
      kind: 'lesson',
      keywords: ['ml', 'ai', 'labs', 'neural network', 'rag', 'serving', 'gpu'],
    },
    {
      id: 'mlai:problems',
      title: 'ML/AI Engineering Incident Desk',
      description:
        'Diagnose 12 realistic ML/AI failures: leakage, skew, imbalance, NaNs, broken RAG, runaway agents, drift, and cost spikes.',
      url: `${base}/problems`,
      category: 'ML/AI Engineering',
      kind: 'problem',
      keywords: ['ml', 'ai', 'debugging', 'incident', 'mlops', 'evaluation'],
    },
    {
      id: 'mlai:flashcards',
      title: 'ML/AI Engineering Recall Cards',
      description: '18 recall cards covering data, evaluation, deep learning, LLMs, and production ML.',
      url: `${base}/flashcards`,
      category: 'ML/AI Engineering',
      kind: 'lesson',
      keywords: ['ml', 'ai', 'flashcards', 'interview', 'recall'],
    },
    {
      id: 'mlai:cheatsheet',
      title: 'ML/AI Engineering Recipe Book',
      description:
        '18 copy-ready snippets for training, evaluation, RAG/LLM engineering, serving, drift, and rollouts.',
      url: `${base}/cheatsheet`,
      category: 'ML/AI Engineering',
      kind: 'lesson',
      keywords: ['ml', 'ai', 'cheatsheet', 'recipes', 'pytorch', 'vllm', 'lora'],
    },
  ];
  for (const concept of MLAI_CONCEPTS) {
    items.push({
      id: `mlai:concept:${concept.id}`,
      title: `${concept.title} — ML/AI Engineering`,
      description: concept.summary,
      url: `${base}/concepts/${concept.id}`,
      category: 'ML/AI Engineering',
      kind: 'concept',
      keywords: ['ml', 'ai', concept.chapter, concept.difficulty, ...concept.tags],
    });
  }
  for (const problem of MLAI_PROBLEMS) {
    items.push({
      id: `mlai:problem:${problem.id}`,
      title: `${problem.title} — ML/AI Engineering`,
      description: problem.situation,
      url: `${base}/problems/${problem.id}`,
      category: 'ML/AI Engineering',
      kind: 'problem',
      keywords: ['ml', 'ai', problem.category, problem.difficulty, 'incident'],
    });
  }
  return items;
}

function buildInterviewItems(): SearchItem[] {
  const categoryByKey = new Map(
    interviewCategories.map((category) => [category.key, category]),
  );
  const items: SearchItem[] = [];

  for (const category of interviewCategories) {
    items.push({
      id: `interview:${category.key}`,
      title: category.title,
      description: category.description,
      url: `/interview/${category.key}`,
      category: 'Interview Prep',
      kind: 'interview',
      keywords: compactKeywords([
        category.shortTitle,
        ...category.topics,
        'interview',
        'questions',
      ]),
    });
  }

  for (const question of interviewQuestions) {
    const category = categoryByKey.get(question.category);
    const shortTitle = category?.shortTitle ?? question.category;
    items.push({
      id: `interview:${question.category}:${question.slug}`,
      title: question.title,
      description: question.oneLiner,
      url: `/interview/${question.category}/${question.slug}`,
      category: `Interview · ${shortTitle}`,
      kind: 'interview',
      keywords: compactKeywords([
        question.topic,
        question.difficulty,
        question.frequency,
        question.round,
        question.type,
        ...question.tags,
        ...(question.companies ?? []).slice(0, 2),
      ]),
    });
  }

  return items;
}

const SEARCH_INDEX: SearchItem[] = buildSearchIndex([
  ...topics.filter((topic) => topic.status === 'active').map(topicToSearchItem),
  ...buildModuleSubtopicItems(),
  ...buildCoreEngineItems(),
  ...buildK8sCosmosItems(),
  ...buildDockerCosmosItems(),
  ...buildSupplyChainItems(),
  ...buildCloudCosmosItems(),
  ...buildMlAiEngineeringItems(),
  ...buildInterviewItems(),
  ...topics
    .filter((topic) => topic.status !== 'active')
    .map(topicToSearchItem),
]);

export function GET() {
  return NextResponse.json(SEARCH_INDEX, {
    headers: {
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
