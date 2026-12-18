export interface CssLessonCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CssLessonSection {
  title: string;
  body: string;
  code?: string;
}

export interface CssLessonDemo {
  html: string;
  css: string;
}

export interface CssLesson {
  /** One or two plain-English sentences explaining the idea without jargon. */
  bigIdea: string;
  /** A short everyday comparison that makes the concept easier to picture. */
  analogy: string;
  /** What the learner should try in the sandbox. */
  tryIt: string;
  keyTerms: { term: string; plain: string }[];
  objectives: string[];
  sections: CssLessonSection[];
  pitfalls: string[];
  checks: CssLessonCheck[];
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  minutes: number;
  docs: { label: string; href: string }[];
  /** Starter HTML and CSS shown in the lesson sandbox. */
  demo: CssLessonDemo;
}

export function mdn(path: string, label: string) {
  return {
    label: `MDN · ${label}`,
    href: `https://developer.mozilla.org/en-US/docs/${path}`,
  };
}

export function spec(href: string, label: string) {
  return { label, href };
}

export const MDN_CSS = 'Web/CSS/';
