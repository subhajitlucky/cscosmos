import type { JsvizQuizOption, JsvizQuizQuestion } from '../components/lessons/JsvizLessonChecks';

export interface PreparedJsvizQuizQuestion {
  key: string;
  category?: string;
  prompt: string;
  code?: string;
  options: JsvizQuizOption[];
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic Fisher–Yates shuffle so the answer order is stable per question but never always "A". */
export function shuffleOptions<T>(options: T[], seed: string): T[] {
  const next = [...options];
  if (next.length < 2) return next;
  const random = mulberry32(hashString(seed));
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

export function prepareJsvizQuestions(
  questions: JsvizQuizQuestion[],
  topicId: string,
): PreparedJsvizQuizQuestion[] {
  return questions.map((question, index) => {
    const key = question.id || `q-${index}`;
    const shuffled = shuffleOptions(question.options ?? [], `${topicId}:${key}:${index}`);
    return {
      key,
      category: question.category,
      prompt: question.title || question.question || `Question ${index + 1}`,
      code: question.code,
      options: shuffled.map((option, optionIndex) => ({
        ...option,
        letter: String.fromCharCode(65 + optionIndex),
      })),
    };
  });
}
