export interface MemLessonSection {
  title: string;
  body: string;
  code?: string;
}

export interface MemLessonQuiz {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface MemLesson {
  chapterId: string;
  hook: string;
  plainEnglish: string;
  objectives: string[];
  sections: MemLessonSection[];
  keyTakeaways: string[];
  pitfalls: string[];
  focusPoints: string[];
  quiz: MemLessonQuiz[];
}
