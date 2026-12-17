import { FOUNDATION_LESSONS } from './foundation';
import { FORMS_LESSONS } from './forms';
import { INTERACTIVE_LESSONS } from './interactive';
import { LISTS_TABLES_LESSONS } from './listsTables';
import { MEDIA_LESSONS } from './media';
import { STRUCTURE_LESSONS } from './structure';
import { TEXT_LESSONS } from './text';
import type { HtmlLesson } from './types';

export type { HtmlLesson, HtmlLessonCheck, HtmlLessonSection } from './types';

export const HTML_LESSONS: Record<string, HtmlLesson> = {
  ...FOUNDATION_LESSONS,
  ...TEXT_LESSONS,
  ...STRUCTURE_LESSONS,
  ...INTERACTIVE_LESSONS,
  ...LISTS_TABLES_LESSONS,
  ...MEDIA_LESSONS,
  ...FORMS_LESSONS,
};

export function getHtmlLesson(id: string): HtmlLesson | undefined {
  return HTML_LESSONS[id];
}
