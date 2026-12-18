import { INTERNALS_LESSONS } from './internals';
import { LAYOUT_LESSONS } from './layout';
import { MOTION_LESSONS } from './motion';
import { RESPONSIVE_LESSONS } from './responsive';
import { SELECTOR_LESSONS } from './selectors';
import { TYPOGRAPHY_LESSONS } from './typography';
import { VALUE_LESSONS } from './values';
import { VISUAL_LESSONS } from './visual';
import type { CssLesson } from './types';

export type { CssLesson, CssLessonCheck, CssLessonDemo, CssLessonSection } from './types';

export const CSS_LESSONS: Record<string, CssLesson> = {
  ...SELECTOR_LESSONS,
  ...LAYOUT_LESSONS,
  ...VALUE_LESSONS,
  ...VISUAL_LESSONS,
  ...TYPOGRAPHY_LESSONS,
  ...RESPONSIVE_LESSONS,
  ...MOTION_LESSONS,
  ...INTERNALS_LESSONS,
};

export function getCssLesson(path: string): CssLesson | undefined {
  return CSS_LESSONS[path];
}
