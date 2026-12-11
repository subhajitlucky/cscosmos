export interface ArchLessonSection {
  title: string;
  body: string;
  code?: string;
}

export interface ArchLessonQuiz {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface ArchLesson {
  chapterId: string;
  hook: string;
  plainEnglish: string;
  objectives: string[];
  sections: ArchLessonSection[];
  keyTakeaways: string[];
  pitfalls: string[];
  focusPoints: string[];
  quiz: ArchLessonQuiz[];
}
