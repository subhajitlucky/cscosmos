export interface DigitalLessonSection {
  title: string;
  body: string;
  code?: string;
}

export interface DigitalLessonQuiz {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface DigitalLesson {
  chapterId: string;
  hook: string;
  plainEnglish: string;
  objectives: string[];
  sections: DigitalLessonSection[];
  keyTakeaways: string[];
  pitfalls: string[];
  focusPoints: string[];
  quiz: DigitalLessonQuiz[];
}
