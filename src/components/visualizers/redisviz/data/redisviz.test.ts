import { describe, it, expect } from 'vitest';
import { REDIS_TOPICS } from './topics';
import { REDIS_FLASHCARDS } from './flashcards';
import { REDIS_CHEATSHEET } from './cheatsheet';
import { REDIS_PROBLEMS } from './problems';
import {
  executeCommand,
  emptyStore,
  getLiveEntry,
  parseCommandLine,
  runScript,
} from '../lib/redisStore';

const NOW = 1_718_000_000_000;

describe('redisviz data integrity', () => {
  it('defines 15 lessons across all 6 categories with the full template', () => {
    expect(REDIS_TOPICS).toHaveLength(15);
    const validCategories = new Set([
      'architecture',
      'strings-ttl',
      'hashes-lists',
      'sets-sorted',
      'messaging',
      'caching',
    ]);
    const seenIds = new Set<string>();
    for (const topic of REDIS_TOPICS) {
      expect(seenIds.has(topic.id)).toBe(false);
      seenIds.add(topic.id);
      expect(validCategories.has(topic.category)).toBe(true);
      expect(topic.title.length).toBeGreaterThan(10);
      expect(topic.summary.length).toBeGreaterThan(40);
      expect(topic.definition.length).toBeGreaterThan(80);
      expect(topic.eli5.length).toBeGreaterThan(30);
      expect(topic.syntaxSteps.length).toBeGreaterThanOrEqual(3);
      expect(topic.rulesTable.length).toBeGreaterThanOrEqual(3);
      expect(topic.deepDive.title.length).toBeGreaterThan(5);
      expect(topic.interviewQuestions.length).toBeGreaterThanOrEqual(2);
      expect(topic.quickTest.options).toHaveLength(4);
      expect(topic.takeaways.length).toBeGreaterThanOrEqual(3);
      // prev/next wiring is derived in the barrel
      const idx = REDIS_TOPICS.indexOf(topic);
      expect(topic.prevTopicId).toBe(idx > 0 ? REDIS_TOPICS[idx - 1].id : undefined);
      expect(topic.nextTopicId).toBe(
        idx < REDIS_TOPICS.length - 1 ? REDIS_TOPICS[idx + 1].id : undefined,
      );
      // every lesson's real-world setup must actually run cleanly
      const setup = topic.realWorldExample.setupCommands ?? [];
      const { results } = runScript(emptyStore(), setup, NOW);
      expect(results.every((r) => !r.isError)).toBe(true);
    }
  });

  it('defines 24 flashcards with valid categories and difficulties', () => {
    expect(REDIS_FLASHCARDS).toHaveLength(24);
    const validCategories = new Set([
      'Core Engine',
      'Strings & TTL',
      'Hashes, Lists & Sets',
      'Sorted Sets',
      'Persistence & Eviction',
      'Cache Patterns',
    ]);
    const validDifficulties = new Set(['Junior', 'Mid', 'Senior', 'Staff']);
    const seenIds = new Set<string>();
    for (const card of REDIS_FLASHCARDS) {
      expect(seenIds.has(card.id)).toBe(false);
      seenIds.add(card.id);
      expect(validCategories.has(card.category)).toBe(true);
      expect(validDifficulties.has(card.difficulty)).toBe(true);
      expect(card.question.length).toBeGreaterThan(15);
      expect(card.answer.length).toBeGreaterThan(40);
      expect(card.tip.length).toBeGreaterThan(10);
    }
  });

  it('defines 6 cheatsheet sections with recipes', () => {
    expect(REDIS_CHEATSHEET).toHaveLength(6);
    for (const sec of REDIS_CHEATSHEET) {
      expect(sec.id).toBeTruthy();
      expect(sec.title).toBeTruthy();
      expect(sec.recipes.length).toBeGreaterThanOrEqual(4);
      for (const recipe of sec.recipes) {
        expect(recipe.title).toBeTruthy();
        expect(recipe.code).toBeTruthy();
      }
    }
  });

  it('defines 18 problems whose solutions validate against the store', () => {
    expect(REDIS_PROBLEMS).toHaveLength(18);
    const seenIds = new Set<string>();
    for (const prob of REDIS_PROBLEMS) {
      expect(seenIds.has(prob.id)).toBe(false);
      seenIds.add(prob.id);
      expect(prob.solution.trim().length).toBeGreaterThan(0);
      expect(prob.hint.length).toBeGreaterThan(10);
      // setup must execute cleanly, then the solution must satisfy validate()
      const afterSetup = runScript(emptyStore(), prob.setup, NOW);
      expect(afterSetup.results.every((r) => !r.isError)).toBe(true);
      const afterSolution = runScript(afterSetup.state, prob.solution.split('\n'), NOW);
      expect(afterSolution.results.every((r) => !r.isError)).toBe(true);
      const validation = prob.validate(afterSolution.state, NOW);
      expect(validation.valid, `${prob.id} failed: ${validation.message ?? ''}`).toBe(true);
    }
  });
});

describe('redisStore command engine', () => {
  it('tokenizes quoted arguments and rejects unbalanced quotes', () => {
    expect(parseCommandLine('SET k "hello world"')).toEqual(['SET', 'k', 'hello world']);
    expect(parseCommandLine("SET k 'it works'")).toEqual(['SET', 'k', 'it works']);
    expect(parseCommandLine('SET k "unterminated')).toBeNull();
  });

  it('enforces WRONGTYPE and integer errors like real Redis', () => {
    const { state } = runScript(emptyStore(), ['HSET h f v'], NOW);
    const wrong = executeCommand(state, 'GET h', NOW);
    expect(wrong.result.isError).toBe(true);
    expect(wrong.result.lines[0]).toContain('WRONGTYPE');

    const { state: s2 } = runScript(emptyStore(), ['SET s abc'], NOW);
    const notInt = executeCommand(s2, 'INCR s', NOW);
    expect(notInt.result.lines[0]).toContain('not an integer');
  });

  it('expires keys lazily and reports TTL protocol', () => {
    const { state } = runScript(emptyStore(), ['SET otp:1 1234 EX 60'], NOW);
    expect(getLiveEntry(state, 'otp:1', NOW + 59_000)).toBeDefined();
    expect(getLiveEntry(state, 'otp:1', NOW + 61_000)).toBeUndefined();
    const ttl = executeCommand(state, 'TTL otp:1', NOW + 59_000);
    expect(ttl.result.lines[0]).toBe('(integer) 1');
    const missing = executeCommand(state, 'TTL nope', NOW);
    expect(missing.result.lines[0]).toBe('(integer) -2');
  });

  it('SET NX does not overwrite, SET without KEEPTTL clears expiry', () => {
    const { state } = runScript(emptyStore(), ['SET lock:1 owner-a EX 60'], NOW);
    const nx = executeCommand(state, 'SET lock:1 owner-b NX EX 60', NOW);
    expect(nx.result.lines[0]).toBe('(nil)');
    expect(getLiveEntry(nx.state, 'lock:1', NOW)?.value).toMatchObject({ type: 'string', value: 'owner-a' });

    const overwrite = executeCommand(state, 'SET lock:1 rotated', NOW);
    expect(getLiveEntry(overwrite.state, 'lock:1', NOW)?.expiresAt).toBeNull();
    const keep = executeCommand(state, 'SET lock:1 rotated KEEPTTL', NOW);
    expect(getLiveEntry(keep.state, 'lock:1', NOW)?.expiresAt).toBe(NOW + 60_000);
  });

  it('orders sorted sets by (score, member) and ranks correctly', () => {
    const { state } = runScript(
      emptyStore(),
      ['ZADD lb 100 bob 100 alice 50 carol'],
      NOW,
    );
    const range = executeCommand(state, 'ZRANGE lb 0 -1', NOW);
    expect(range.result.lines).toEqual(['1) "carol"', '2) "alice"', '3) "bob"']);
    const rank = executeCommand(state, 'ZRANK lb bob', NOW);
    expect(rank.result.lines[0]).toBe('(integer) 2');
  });

  it('treats empty collections as deleted keys', () => {
    const { state } = runScript(emptyStore(), ['SADD s only-member', 'SREM s only-member'], NOW);
    expect(state.has('s')).toBe(false);
    const exists = executeCommand(state, 'EXISTS s', NOW);
    expect(exists.result.lines[0]).toBe('(integer) 0');
  });
});
