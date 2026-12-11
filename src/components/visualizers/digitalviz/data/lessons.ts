import type { DigitalLesson } from './lessons/types';
import { booleanAlgebraLesson, gatesLesson } from './lessons/foundations';
import { combinationalLesson, karnaughLesson } from './lessons/combinational';
import { countersLesson, latchesLesson } from './lessons/sequential';
import { datapathLesson, fsmLesson } from './lessons/systems';
import { digitalChapters } from './curriculum';

export type { DigitalLesson, DigitalLessonSection, DigitalLessonQuiz } from './lessons/types';

const ALL_LESSONS: DigitalLesson[] = [
  gatesLesson,
  booleanAlgebraLesson,
  combinationalLesson,
  karnaughLesson,
  latchesLesson,
  countersLesson,
  fsmLesson,
  datapathLesson,
];

export const digitalLessons: Record<string, DigitalLesson> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.chapterId, lesson]),
);

export const digitalLessonByChapter = (chapterId: string): DigitalLesson | undefined =>
  digitalLessons[chapterId];

// Chapter order + lesson completeness guard (mirrors the osviz pattern).
export const digitalLessonChapterIds: string[] = digitalChapters.map((c) => c.id);
