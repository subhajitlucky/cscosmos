import type { ArchLesson } from './lessons/types';
import {
  branchLesson,
  hazardsLesson,
  pipelineBasicsLesson,
  superscalarLesson,
} from './lessons/pipelining';
import { cachesLesson, coherenceLesson, hierarchyLesson } from './lessons/memory';
import { riscvLesson } from './lessons/systems';
import { archChapters } from './curriculum';

export type { ArchLesson, ArchLessonSection, ArchLessonQuiz } from './lessons/types';

const ALL_LESSONS: ArchLesson[] = [
  pipelineBasicsLesson,
  hazardsLesson,
  branchLesson,
  superscalarLesson,
  cachesLesson,
  hierarchyLesson,
  coherenceLesson,
  riscvLesson,
];

export const archLessons: Record<string, ArchLesson> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.chapterId, lesson]),
);

export const archLessonByChapter = (chapterId: string): ArchLesson | undefined =>
  archLessons[chapterId];

export const archLessonChapterIds: string[] = archChapters.map((c) => c.id);
