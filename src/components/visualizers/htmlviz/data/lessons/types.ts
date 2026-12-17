export interface HtmlLessonCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface HtmlLessonSection {
  title: string;
  body: string;
  code?: string;
}

export interface HtmlLesson {
  /** One or two plain-English sentences that explain the idea without jargon. */
  bigIdea: string;
  /** A short everyday comparison that makes the concept easier to picture. */
  analogy: string;
  /** What the learner should try in the sandbox or visualizer. */
  tryIt: string;
  keyTerms: { term: string; plain: string }[];
  objectives: string[];
  sections: HtmlLessonSection[];
  pitfalls: string[];
  checks: HtmlLessonCheck[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  minutes: number;
  docs: { label: string; href: string }[];
}

export const HTML_STANDARD = {
  label: 'WHATWG HTML Living Standard',
  href: 'https://html.spec.whatwg.org/multipage/',
};

export const WCAG_22 = {
  label: 'W3C WCAG 2.2',
  href: 'https://www.w3.org/TR/WCAG22/',
};

export const WAI_TUTORIALS = {
  label: 'W3C WAI Tutorials',
  href: 'https://www.w3.org/WAI/tutorials/',
};

export function mdnHtml(path: string, label: string) {
  return {
    label: `MDN · ${label}`,
    href: `https://developer.mozilla.org/en-US/docs/Web/HTML/${path}`,
  };
}

export function mdnCss(path: string, label: string) {
  return {
    label: `MDN · ${label}`,
    href: `https://developer.mozilla.org/en-US/docs/Web/CSS/${path}`,
  };
}

export function mdnGuide(path: string, label: string) {
  return {
    label: `MDN · ${label}`,
    href: `https://developer.mozilla.org/en-US/docs/${path}`,
  };
}
