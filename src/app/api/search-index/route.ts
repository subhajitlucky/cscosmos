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
