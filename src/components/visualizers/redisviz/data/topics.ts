import { PART1_TOPICS } from './topics/part1';
import { PART2_TOPICS } from './topics/part2';
import { PART3_TOPICS } from './topics/part3';
import type { RedisTopic } from './topics/types';

export * from './topics/types';

const ALL: RedisTopic[] = [...PART1_TOPICS, ...PART2_TOPICS, ...PART3_TOPICS];

// Wire prev/next from syllabus order so part files stay free of navigation bookkeeping.
export const REDIS_TOPICS: RedisTopic[] = ALL.map((topic, idx) => ({
  ...topic,
  prevTopicId: idx > 0 ? ALL[idx - 1].id : undefined,
  nextTopicId: idx < ALL.length - 1 ? ALL[idx + 1].id : undefined,
}));

export function getRedisTopicById(id: string): RedisTopic | undefined {
  return REDIS_TOPICS.find((t) => t.id === id);
}
