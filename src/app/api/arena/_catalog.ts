// Server-side unified MCQ catalog for the Adaptive Problem Arena.
//
// This module imports the full question banks (including answer keys and
// explanations) and must never be imported by client components. Routes and
// the server page use it to derive sessions and public-only metadata.

import { itProblems } from "@/components/visualizers/fundamentalsviz/data/problems";
import { digitalProblems } from "@/components/visualizers/digitalviz/data/problems";
import { archProblems } from "@/components/visualizers/archviz/data/problems";
import { memProblems } from "@/components/visualizers/memviz/data/problems";
import { osProblems } from "@/components/visualizers/osviz/data/problems";
import { CHALLENGES } from "@/components/visualizers/networkcosmos/data/scenarios";
import { PROGRAM_PROBLEMS } from "@/components/visualizers/programviz/data/problems";
import { cProblems } from "@/components/visualizers/cviz/data/problems";
import { dbmsProblems } from "@/components/visualizers/dbmsviz/data/problems";
import { SECURITY_PROBLEMS } from "@/components/visualizers/websecureviz/data/problems";
import { WEB_PROTOCOL_PROBLEMS } from "@/components/visualizers/webprotocolsviz/data/problems";
import { AUTH_PROBLEMS } from "@/components/visualizers/authviz/data/problems";
import { NODE_PROBLEMS } from "@/components/visualizers/nodecosmos/data/problems";
import { crossPlatformTopics } from "@/components/visualizers/crossplatformviz/data/topics";
import { MONGO_TOPICS } from "@/components/visualizers/mongocosmos/data/topics";
import { REDIS_TOPICS } from "@/components/visualizers/redisviz/data/topics";
import { SQL_TOPICS } from "@/components/visualizers/sqlcosmos/data/topics";
import { pythonAiQuizQuestions } from "@/components/visualizers/aicosmos/data/python-ai";
import { allConcepts } from "@/components/visualizers/golangviz/data/concepts-data";
import {
  buildArenaCatalog,
  buildArenaCatalogMeta,
  type ArenaCatalogMeta,
  type ArenaCatalogSource,
  type ArenaDifficulty,
  type ArenaQuestion,
} from "@/lib/arena";

const CROSS_PLATFORM_DIFFICULTY: Record<string, ArenaDifficulty> = {
  starter: "easy",
  intermediate: "medium",
  advanced: "hard",
  expert: "hard",
};

function goDifficulty(levelId: string): ArenaDifficulty {
  const level = Number.parseInt(levelId.replace(/[^0-9]/g, ""), 10);
  if (!Number.isFinite(level)) return "medium";
  if (level <= 2) return "easy";
  if (level <= 7) return "medium";
  return "hard";
}

function createSources(): ArenaCatalogSource[] {
  return [
    {
      source: "fundamentals-of-it",
      engine: "fundamentalsviz",
      topicSlug: "fundamentals-of-it",
      questions: itProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        context: problem.context,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "digital-logic",
      engine: "digitalviz",
      topicSlug: "digital-logic",
      questions: digitalProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        context: problem.context,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "computer-architecture",
      engine: "archviz",
      topicSlug: "computer-architecture",
      questions: archProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        context: problem.context,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "memory-allocators",
      engine: "memviz",
      topicSlug: "memory-allocators",
      questions: memProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        context: problem.context,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "operating-systems",
      engine: "osviz",
      topicSlug: "operating-systems",
      questions: osProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        context: problem.context,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "networking",
      engine: "networkcosmos",
      topicSlug: "computer-networks-internals-tcpip",
      questions: CHALLENGES.map((challenge) => ({
        id: challenge.slug,
        prompt: challenge.question,
        options: challenge.options,
        answer: challenge.answer,
        explanation: challenge.explanation,
        category: "Networking",
      })),
    },
    {
      source: "program-cosmos",
      engine: "programviz",
      topicSlug: "program-cosmos",
      questions: PROGRAM_PROBLEMS.map((problem) => ({
        id: problem.id,
        prompt: problem.question,
        options: problem.options,
        correctIndex: problem.correctIndex,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.category,
      })),
    },
    {
      source: "c-programming",
      engine: "cviz",
      topicSlug: "c-programming",
      questions: cProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        code: problem.code,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "dbms",
      engine: "dbmsviz",
      topicSlug: "dbms",
      questions: dbmsProblems.map((problem) => ({
        id: problem.id,
        prompt: problem.prompt,
        context: problem.context,
        options: problem.options,
        answer: problem.answer,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.chapterId,
      })),
    },
    {
      source: "web-security",
      engine: "websecureviz",
      topicSlug: "websecurity",
      questions: SECURITY_PROBLEMS.map((problem) => ({
        id: problem.id,
        prompt: problem.question,
        options: problem.options,
        correctIndex: problem.correctIndex,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.category,
      })),
    },
    {
      source: "web-protocols",
      engine: "webprotocolsviz",
      topicSlug: "webprotocols",
      questions: WEB_PROTOCOL_PROBLEMS.map((problem) => ({
        id: problem.id,
        prompt: problem.question,
        options: problem.options,
        correctIndex: problem.correctIndex,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.category,
      })),
    },
    {
      source: "authviz",
      engine: "authviz",
      topicSlug: "authviz",
      questions: AUTH_PROBLEMS.map((problem) => ({
        id: problem.id,
        prompt: problem.question,
        options: problem.options,
        correctIndex: problem.correctIndex,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.category,
      })),
    },
    {
      source: "nodecosmos",
      engine: "nodecosmos",
      topicSlug: "nodecosmos",
      questions: NODE_PROBLEMS.map((problem) => ({
        id: problem.id,
        prompt: problem.question,
        code: problem.code,
        options: problem.options,
        correctIndex: problem.correctIndex,
        explanation: problem.explanation,
        difficulty: problem.difficulty,
        category: problem.category,
      })),
    },
    {
      source: "crossplatformviz",
      engine: "crossplatformviz",
      topicSlug: "crossplatformviz",
      questions: crossPlatformTopics.map((topic) => ({
        id: topic.id,
        prompt: topic.quiz.question,
        options: topic.quiz.options,
        correctIndex: topic.quiz.correctIndex,
        explanation: topic.quiz.explanation,
        difficulty: CROSS_PLATFORM_DIFFICULTY[topic.difficulty] ?? "medium",
        category: topic.group,
      })),
    },
    {
      source: "mongocosmos",
      engine: "mongocosmos",
      topicSlug: "mongocosmos",
      questions: MONGO_TOPICS.map((topic) => ({
        id: topic.id,
        prompt: topic.quickTest.question,
        options: topic.quickTest.options,
        correctAnswer: topic.quickTest.correctAnswer,
        explanation: topic.quickTest.explanation,
        difficulty: topic.difficulty,
        category: topic.category,
      })),
    },
    {
      source: "redisviz",
      engine: "redisviz",
      topicSlug: "redisviz",
      questions: REDIS_TOPICS.map((topic) => ({
        id: topic.id,
        prompt: topic.quickTest.question,
        code: topic.quickTest.codeBlock,
        options: topic.quickTest.options,
        correctAnswer: topic.quickTest.correctAnswer,
        explanation: topic.quickTest.explanation,
        difficulty: topic.difficulty,
        category: topic.category,
      })),
    },
    {
      source: "sqlcosmos",
      engine: "sqlcosmos",
      topicSlug: "sqlcosmos",
      questions: SQL_TOPICS.map((topic) => ({
        id: topic.id,
        prompt: topic.quickTest.question,
        code: topic.quickTest.codeBlock,
        options: topic.quickTest.options,
        correctAnswer: topic.quickTest.correctAnswer,
        explanation: topic.quickTest.explanation,
        difficulty: topic.difficulty,
        category: topic.category,
      })),
    },
    {
      source: "python-ai",
      engine: "aicosmos",
      topicSlug: "python-for-ai-engineering",
      questions: pythonAiQuizQuestions.map((question) => ({
        id: question.id,
        prompt: question.question,
        options: question.options,
        correctIndex: question.correctIndex,
        explanation: question.explanation,
        difficulty: question.difficulty,
        category: question.subtopicId,
      })),
    },
    {
      source: "golangviz",
      engine: "golangviz",
      topicSlug: "golangviz",
      questions: allConcepts.flatMap((concept) =>
        concept.quizzes.map((quiz) => ({
          id: `${concept.slug}-${quiz.id}`,
          prompt: quiz.question,
          options: quiz.choices,
          answer: quiz.answer,
          explanation: quiz.explanation,
          difficulty: goDifficulty(concept.levelId),
          category: concept.category,
        }))
      ),
    },
  ];
}

let cachedCatalog: ArenaQuestion[] | null = null;
let cachedMeta: ArenaCatalogMeta | null = null;

export function getArenaCatalog(): readonly ArenaQuestion[] {
  if (!cachedCatalog) cachedCatalog = buildArenaCatalog(createSources());
  return cachedCatalog;
}

export function getArenaCatalogMeta(): ArenaCatalogMeta {
  if (!cachedMeta) cachedMeta = buildArenaCatalogMeta(getArenaCatalog());
  return cachedMeta;
}
