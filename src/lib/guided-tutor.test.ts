import { describe, expect, it } from 'vitest';
import { answerGuidedTutor, detectGuidedIntent } from './guided-tutor';

describe('guided tutor engine', () => {
  it('detects guided intents from natural prompts', () => {
    expect(detectGuidedIntent('Quiz me on SQL indexes')).toBe('quiz');
    expect(detectGuidedIntent('Give me a hint without spoiling it')).toBe('hint');
    expect(detectGuidedIntent('What are common pitfalls with React effects?')).toBe('pitfalls');
    expect(detectGuidedIntent('Real-world example of caching')).toBe('example');
    expect(detectGuidedIntent('What should I learn next?')).toBe('next');
    expect(detectGuidedIntent('Explain how arrays are laid out in memory')).toBe('explain');
  });

  it('answers from the curated revision catalog without any API key', () => {
    const reply = answerGuidedTutor({ message: 'Explain arrays and Big-O' });
    expect(reply.mode).toBe('guided');
    expect(reply.intent).toBe('explain');
    expect(reply.heading.toLowerCase()).toContain('array');
    expect(reply.answer.length).toBeGreaterThan(80);
    expect(reply.keyPoints.length).toBeGreaterThan(1);
    expect(reply.resources.some((resource) => resource.href === '/dsa/arrayviz')).toBe(true);
    expect(reply.followUps.length).toBeGreaterThan(1);
  });

  it('returns an interactive quiz for quiz intent', () => {
    const reply = answerGuidedTutor({ message: 'Quiz me on binary search' });
    expect(reply.intent).toBe('quiz');
    expect(reply.heading).toContain('Quick check');
    expect(reply.quiz).not.toBeNull();
    expect(reply.quiz!.options.length).toBeGreaterThanOrEqual(3);
    expect(reply.quiz!.answerIndex).toBeGreaterThanOrEqual(0);
    expect(reply.quiz!.explanation.length).toBeGreaterThan(10);
  });

  it('uses page context for follow-up prompts like hint and pitfalls', () => {
    const hint = answerGuidedTutor({
      message: 'Give me a hint',
      topicSlug: 'sqlcosmos',
      pathname: '/fullstack/sqlcosmos',
    });
    expect(hint.intent).toBe('hint');
    expect(hint.heading.toLowerCase()).toContain('sql');
    expect(hint.resources.some((resource) => resource.href.includes('sqlcosmos'))).toBe(true);

    const pitfalls = answerGuidedTutor({ message: 'Common pitfalls', topicSlug: 'websecurity' });
    expect(pitfalls.intent).toBe('pitfalls');
    expect(pitfalls.keyPoints.length).toBeGreaterThan(0);
  });

  it('grounds interview questions and links their deep dive', () => {
    const reply = answerGuidedTutor({
      message: 'Why does attention scale the logits by sqrt d_k?',
    });
    expect(reply.answer.toLowerCase()).toContain('softmax');
    expect(reply.resources.some((resource) => resource.href.startsWith('/interview/'))).toBe(true);
    expect(reply.keyPoints.length).toBeGreaterThan(1);
  });

  it('suggests a concrete next module', () => {
    const reply = answerGuidedTutor({ message: 'What should I learn next after react hooks?', topicSlug: 'reactcosmos' });
    expect(reply.intent).toBe('next');
    expect(reply.resources.length).toBeGreaterThan(0);
    expect(reply.matchedTopicSlug).toBeTruthy();
  });

  it('answers generic dock prompts with a starter topic', () => {
    const reply = answerGuidedTutor({ message: 'Explain this simply', pathname: '/' });
    expect(reply.matchedTopicSlug).toBeTruthy();
    expect(reply.heading).not.toBe('Guided Tutor');
    expect(reply.answer.length).toBeGreaterThan(40);
    const quiz = answerGuidedTutor({ message: 'Quiz me', pathname: '/' });
    expect(quiz.quiz).not.toBeNull();
  });

  it('is honest when nothing matches', () => {
    const reply = answerGuidedTutor({ message: 'Explain underwater basket weaving' });
    expect(reply.mode).toBe('guided');
    expect(reply.answer.length).toBeGreaterThan(30);
    expect(reply.resources.length).toBeGreaterThan(0);
  });
});
