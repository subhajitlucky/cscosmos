// Verified assessment tracks built from the existing CSCosmos question banks.
//
// This module is server-side only for runtime data: it imports full question
// banks (including answer keys and explanations) and must never be bundled into
// a client component. Client UI imports `import type` only and receives the
// sanitized payload from `/api/assessments/[slug]`.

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

export type AssessmentSourceId =
  | "fundamentals-of-it"
  | "digital-logic"
  | "computer-architecture"
  | "memory-allocators"
  | "operating-systems"
  | "networkcosmos"
  | "program-cosmos"
  | "c-programming"
  | "dbms"
  | "web-security"
  | "web-protocols";

export interface PublicAssessmentTrack {
  slug: string;
  title: string;
  description: string;
  timeLimitSeconds: number;
  passPercent: number;
  questionCount: number;
  topics: string[];
}

export interface AssessmentTrack extends PublicAssessmentTrack {
  sources: AssessmentSourceId[];
}

export interface NormalizedQuestion {
  id: string;
  source: AssessmentSourceId;
  prompt: string;
  context?: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/** A question as rendered for a session: options and correctIndex are shuffled. */
export interface AssessmentQuestion {
  id: string;
  source: AssessmentSourceId;
  prompt: string;
  context?: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/** An answer-free question payload safe to send to the browser. */
export interface PublicAssessmentQuestion {
  id: string;
  prompt: string;
  context?: string;
  code?: string;
  options: string[];
}

export interface AssessmentInstance {
  slug: string;
  seed: string;
  track: PublicAssessmentTrack;
  questions: AssessmentQuestion[];
}

export interface PublicAssessmentSession {
  slug: string;
  seed: string;
  track: PublicAssessmentTrack;
  questions: PublicAssessmentQuestion[];
}

export interface AssessmentAnswer {
  questionId: string;
  selectedIndex: number | null;
}

export interface AssessmentReviewItem {
  questionId: string;
  selectedIndex: number | null;
  correct: boolean;
  correctIndex: number;
  explanation: string;
}

export interface AssessmentScore {
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  passPercent: number;
  review: AssessmentReviewItem[];
}

export type SubmissionParseResult =
  | { ok: true; seed: string; answers: AssessmentAnswer[] }
  | { ok: false; error: string };

const MAX_ANSWERS = 50;
const MAX_SELECTED_INDEX = 20;
const SEED_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

export const ASSESSMENT_TRACKS: readonly AssessmentTrack[] = [
  {
    slug: "core-cs-foundations",
    title: "Core CS Foundations",
    description:
      "Computer organization, number systems, digital logic, CPU architecture, and memory layout — the bedrock every systems course and technical interview assumes.",
    timeLimitSeconds: 600,
    passPercent: 70,
    questionCount: 10,
    topics: [
      "Fundamentals of IT",
      "Digital Logic",
      "Computer Architecture",
      "Memory Allocators",
    ],
    sources: [
      "fundamentals-of-it",
      "digital-logic",
      "computer-architecture",
      "memory-allocators",
    ],
  },
  {
    slug: "operating-systems-networks",
    title: "Operating Systems & Networks",
    description:
      "Processes, CPU scheduling, virtual memory, file systems, subnetting, longest-prefix routing, and transport behavior in one systems-focused assessment.",
    timeLimitSeconds: 600,
    passPercent: 70,
    questionCount: 10,
    topics: ["Operating Systems", "Networking", "Subnets & Routing"],
    sources: ["operating-systems", "networkcosmos"],
  },
  {
    slug: "programming-databases",
    title: "Programming, C & Databases",
    description:
      "How programs execute, C semantics and memory safety, relational modeling, normalization, transactions, and concurrency control.",
    timeLimitSeconds: 720,
    passPercent: 70,
    questionCount: 10,
    topics: ["Program Cosmos", "C Programming", "DBMS"],
    sources: ["program-cosmos", "c-programming", "dbms"],
  },
  {
    slug: "web-security-protocols",
    title: "Web Security & Protocols",
    description:
      "HTTP semantics, caching, TLS, CORS, same-origin policy, XSS, CSRF, CSP, and modern browser defenses — a harder track with an 80% pass mark.",
    timeLimitSeconds: 480,
    passPercent: 80,
    questionCount: 10,
    topics: ["HTTP & Web Protocols", "Web Security", "Browser Defenses"],
    sources: ["web-protocols", "web-security"],
  },
] as const;

export function toPublicTrack(track: AssessmentTrack): PublicAssessmentTrack {
  return {
    slug: track.slug,
    title: track.title,
    description: track.description,
    timeLimitSeconds: track.timeLimitSeconds,
    passPercent: track.passPercent,
    questionCount: track.questionCount,
    topics: [...track.topics],
  };
}

export function listAssessmentTracks(): AssessmentTrack[] {
  return ASSESSMENT_TRACKS.map((track) => ({ ...track, topics: [...track.topics], sources: [...track.sources] }));
}

export function getPublicAssessmentTracks(): PublicAssessmentTrack[] {
  return ASSESSMENT_TRACKS.map(toPublicTrack);
}

export function getAssessmentTrack(slug: string): AssessmentTrack | undefined {
  return ASSESSMENT_TRACKS.find((track) => track.slug === slug);
}

export function assessmentCertificateTitle(track: Pick<PublicAssessmentTrack, "title">): string {
  return `${track.title} — Assessment`;
}

interface RawQuestion {
  id: string | number;
  prompt?: unknown;
  question?: unknown;
  context?: unknown;
  code?: unknown;
  options?: unknown;
  answer?: unknown;
  correctIndex?: unknown;
  explanation?: unknown;
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeQuestion(
  source: AssessmentSourceId,
  raw: RawQuestion,
  index: number
): NormalizedQuestion | null {
  const rawId = String(raw.id ?? "").trim();
  const id = rawId ? `${source}:${rawId}` : `${source}:q-${index + 1}`;
  const prompt = cleanText(raw.prompt) || cleanText(raw.question);
  const explanation = cleanText(raw.explanation);
  const context = cleanText(raw.context);
  const code = typeof raw.code === "string" ? raw.code.trim() : "";

  if (!prompt || !explanation) return null;

  if (!Array.isArray(raw.options)) return null;
  const options = raw.options.map(cleanText);
  if (options.length < 2 || options.some((option) => option.length === 0)) return null;

  const rawCorrect =
    typeof raw.answer === "number"
      ? raw.answer
      : typeof raw.correctIndex === "number"
        ? raw.correctIndex
        : Number.NaN;
  if (!Number.isInteger(rawCorrect) || rawCorrect < 0 || rawCorrect >= options.length) {
    return null;
  }

  return {
    id,
    source,
    prompt,
    ...(context ? { context } : {}),
    ...(code ? { code } : {}),
    options,
    correctIndex: rawCorrect,
    explanation,
  };
}

function toRawQuestions(items: ReadonlyArray<Record<string, unknown>>): RawQuestion[] {
  return items.map((item) => ({
    id: item.id as string | number,
    prompt: item.prompt,
    question: item.question,
    context: item.context,
    code: item.code,
    options: item.options,
    answer: item.answer,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
  }));
}

function toChallengeQuestions(): RawQuestion[] {
  return CHALLENGES.map((challenge) => ({
    id: challenge.slug,
    question: challenge.question,
    options: challenge.options,
    answer: challenge.answer,
    explanation: challenge.explanation,
  }));
}

const SOURCE_DEFINITIONS: Record<AssessmentSourceId, () => RawQuestion[]> = {
  "fundamentals-of-it": () =>
    toRawQuestions(itProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      context: problem.context,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  "digital-logic": () =>
    toRawQuestions(digitalProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      context: problem.context,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  "computer-architecture": () =>
    toRawQuestions(archProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      context: problem.context,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  "memory-allocators": () =>
    toRawQuestions(memProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      context: problem.context,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  "operating-systems": () =>
    toRawQuestions(osProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      context: problem.context,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  networkcosmos: () => toChallengeQuestions(),
  "program-cosmos": () =>
    toRawQuestions(PROGRAM_PROBLEMS.map((problem) => ({
      id: problem.id,
      question: problem.question,
      options: problem.options,
      correctIndex: problem.correctIndex,
      explanation: problem.explanation,
    }))),
  "c-programming": () =>
    toRawQuestions(cProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      code: problem.code,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  dbms: () =>
    toRawQuestions(dbmsProblems.map((problem) => ({
      id: problem.id,
      prompt: problem.prompt,
      context: problem.context,
      options: problem.options,
      answer: problem.answer,
      explanation: problem.explanation,
    }))),
  "web-security": () =>
    toRawQuestions(SECURITY_PROBLEMS.map((problem) => ({
      id: problem.id,
      question: problem.question,
      options: problem.options,
      correctIndex: problem.correctIndex,
      explanation: problem.explanation,
    }))),
  "web-protocols": () =>
    toRawQuestions(WEB_PROTOCOL_PROBLEMS.map((problem) => ({
      id: problem.id,
      question: problem.question,
      options: problem.options,
      correctIndex: problem.correctIndex,
      explanation: problem.explanation,
    }))),
};

const sourcePoolCache = new Map<AssessmentSourceId, NormalizedQuestion[]>();

export function getSourceQuestions(source: AssessmentSourceId): NormalizedQuestion[] {
  const cached = sourcePoolCache.get(source);
  if (cached) return cached;

  const seen = new Set<string>();
  const normalized: NormalizedQuestion[] = [];
  SOURCE_DEFINITIONS[source]().forEach((raw, index) => {
    const question = normalizeQuestion(source, raw, index);
    if (!question || seen.has(question.id)) return;
    seen.add(question.id);
    normalized.push(question);
  });

  sourcePoolCache.set(source, normalized);
  return normalized;
}

export function isValidSeed(seed: unknown): seed is string {
  return typeof seed === "string" && SEED_PATTERN.test(seed);
}

function hashSeed(seedText: string): number {
  let h = 1779033703 ^ seedText.length;
  for (let index = 0; index < seedText.length; index += 1) {
    h = Math.imul(h ^ seedText.charCodeAt(index), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededRng(seedText: string): () => number {
  return mulberry32(hashSeed(seedText));
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function shuffleOptions<T>(
  options: readonly T[],
  correctIndex: number,
  rng: () => number
): { options: T[]; correctIndex: number } {
  const indexed = options.map((option, index) => ({ option, originalIndex: index }));
  const shuffled = shuffleWithRng(indexed, rng);
  const mappedCorrect = shuffled.findIndex((entry) => entry.originalIndex === correctIndex);
  return {
    options: shuffled.map((entry) => entry.option),
    correctIndex: mappedCorrect,
  };
}

export function buildAssessmentSession(slug: string, seed: string): AssessmentInstance | null {
  const track = getAssessmentTrack(slug);
  if (!track || !isValidSeed(seed)) return null;

  const rng = createSeededRng(`${track.slug}:${seed}`);

  const sourcePools = track.sources.map((source) => ({
    source,
    items: shuffleWithRng(getSourceQuestions(source), rng),
    cursor: 0,
  }));

  const selected: NormalizedQuestion[] = [];
  const startOffset = sourcePools.length > 0 ? Math.floor(rng() * sourcePools.length) : 0;

  while (selected.length < track.questionCount) {
    let progressed = false;
    for (let step = 0; step < sourcePools.length && selected.length < track.questionCount; step += 1) {
      const pool = sourcePools[(startOffset + step) % sourcePools.length];
      const nextQuestion = pool.items[pool.cursor];
      pool.cursor += 1;
      if (nextQuestion) {
        selected.push(nextQuestion);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  const ordered = shuffleWithRng(selected, rng);
  const questions: AssessmentQuestion[] = ordered.map((question) => {
    const shuffled = shuffleOptions(question.options, question.correctIndex, rng);
    return {
      ...question,
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
    };
  });

  return {
    slug: track.slug,
    seed,
    track: toPublicTrack(track),
    questions,
  };
}

export function toPublicSession(instance: AssessmentInstance): PublicAssessmentSession {
  return {
    slug: instance.slug,
    seed: instance.seed,
    track: instance.track,
    questions: instance.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      ...(question.context ? { context: question.context } : {}),
      ...(question.code ? { code: question.code } : {}),
      options: [...question.options],
    })),
  };
}

export function percentScore(score: number, total: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.round((score / total) * 100);
}

export function isPassing(score: number, total: number, passPercent: number): boolean {
  if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) return false;
  if (!Number.isFinite(passPercent) || passPercent <= 0) return false;
  // Integer comparison avoids floating-point surprises at the exact threshold.
  return score * 100 >= passPercent * total;
}

export function scoreAssessment(
  slug: string,
  seed: string,
  answers: readonly AssessmentAnswer[]
): AssessmentScore | null {
  const instance = buildAssessmentSession(slug, seed);
  if (!instance) return null;

  const answerMap = new Map<string, number | null>();
  for (const answer of answers) {
    if (!answerMap.has(answer.questionId)) {
      answerMap.set(answer.questionId, answer.selectedIndex);
    }
  }

  const review: AssessmentReviewItem[] = instance.questions.map((question) => {
    const rawSelected = answerMap.get(question.id);
    const selectedIndex =
      typeof rawSelected === "number" &&
      Number.isInteger(rawSelected) &&
      rawSelected >= 0 &&
      rawSelected < question.options.length
        ? rawSelected
        : null;
    return {
      questionId: question.id,
      selectedIndex,
      correct: selectedIndex !== null && selectedIndex === question.correctIndex,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
    };
  });

  const total = instance.questions.length;
  const score = review.reduce((count, item) => count + (item.correct ? 1 : 0), 0);
  return {
    score,
    total,
    percent: percentScore(score, total),
    passed: isPassing(score, total, instance.track.passPercent),
    passPercent: instance.track.passPercent,
    review,
  };
}

export function parseSubmissionBody(body: unknown): SubmissionParseResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  if (!isValidSeed(record.seed)) {
    return { ok: false, error: "A valid assessment seed is required." };
  }

  const rawAnswers = record.answers;
  if (!Array.isArray(rawAnswers)) {
    return { ok: false, error: "answers must be an array." };
  }
  if (rawAnswers.length > MAX_ANSWERS) {
    return { ok: false, error: "Too many answers were submitted." };
  }

  const answers: AssessmentAnswer[] = [];
  const seen = new Set<string>();

  for (const item of rawAnswers) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, error: "Each answer must be an object." };
    }
    const entry = item as Record<string, unknown>;
    if (
      typeof entry.questionId !== "string" ||
      entry.questionId.trim().length === 0 ||
      entry.questionId.length > 200
    ) {
      return { ok: false, error: "Each answer requires a valid questionId." };
    }
    const questionId = entry.questionId.trim();
    if (seen.has(questionId)) {
      return { ok: false, error: "Duplicate questionId in answers." };
    }
    seen.add(questionId);

    if (!("selectedIndex" in entry)) {
      return { ok: false, error: "Each answer requires a selectedIndex (number or null)." };
    }
    const selectedIndex = entry.selectedIndex;
    const validIndex =
      selectedIndex === null ||
      (typeof selectedIndex === "number" &&
        Number.isInteger(selectedIndex) &&
        selectedIndex >= 0 &&
        selectedIndex <= MAX_SELECTED_INDEX);
    if (!validIndex) {
      return {
        ok: false,
        error: `selectedIndex must be an integer between 0 and ${MAX_SELECTED_INDEX}, or null.`,
      };
    }

    answers.push({ questionId, selectedIndex: selectedIndex as number | null });
  }

  return { ok: true, seed: record.seed, answers };
}
