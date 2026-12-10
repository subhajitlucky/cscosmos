export type RedisTopicCategory =
  | 'architecture'
  | 'strings-ttl'
  | 'hashes-lists'
  | 'sets-sorted'
  | 'messaging'
  | 'caching';

export interface RedisTopicInterviewQuestion {
  question: string;
  answer: string;
  codeBlock?: string;
  comparisonTable?: { headers: string[]; rows: (string | number)[][] };
}

export interface RedisTopicQuickTest {
  question: string;
  codeBlock?: string;
  options: { key: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface RedisTopic {
  id: string;
  topicNumber: number;
  title: string;
  category: RedisTopicCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  summary: string;

  // 1. Definition
  definition: string;

  // 2. Explain Like I'm 5
  eli5: string;

  // 3. Real-World Architecture Example (setupCommands are runnable in the playground)
  realWorldExample: {
    description: string;
    setupCommands?: string[];
    explanation: string;
  };

  // 4. Command Syntax Steps
  syntaxSteps: {
    step: string;
    code: string;
    note?: string;
  }[];

  // 5. Critical Engineering Rules
  rulesTable: {
    rule: string;
    explanation: string;
  }[];

  // 6. Deep Dive
  deepDive: {
    title: string;
    description: string;
    codeSnippet?: string;
    warning?: string;
  };

  // 7. Trade-offs
  advantages: string[];
  disadvantages: string[];

  // 8. Technical Interview Questions
  interviewQuestions: RedisTopicInterviewQuestion[];

  // 9. Staff-Level Ready Answer
  interviewReadyAnswer: string;

  // 10. Quick Knowledge Check
  quickTest: RedisTopicQuickTest;

  // Summary & navigation
  mentalModel: string;
  codeSnippet: string;
  takeaways: string[];
  commonPitfall: { mistake: string; fix: string };
  prevTopicId?: string;
  nextTopicId?: string;
}
