import type { MemLesson } from './lessons/types';
import { binsLesson, heapAnatomyLesson } from './lessons/foundations';
import { fragmentationLesson, splitCoalesceLesson } from './lessons/mechanics';
import { arenasLesson, mmapLesson } from './lessons/growth';
import { memChapters } from './curriculum';

export type { MemLesson, MemLessonSection, MemLessonQuiz } from './lessons/types';

const ALL_LESSONS: MemLesson[] = [
  heapAnatomyLesson,
  binsLesson,
  fragmentationLesson,
  splitCoalesceLesson,
  mmapLesson,
  arenasLesson,
];

export const memLessons: Record<string, MemLesson> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.chapterId, lesson]),
);

export const memLessonByChapter = (chapterId: string): MemLesson | undefined =>
  memLessons[chapterId];

export const memLessonChapterIds: string[] = memChapters.map((c) => c.id);
