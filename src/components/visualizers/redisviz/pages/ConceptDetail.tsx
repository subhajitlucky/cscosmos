'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  HelpCircle,
  Lightbulb,
  ListOrdered,
  MessageSquare,
  Scale,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import { REDIS_TOPICS } from '../data/topics';
import { emptyStore, runScript, type RedisStoreState } from '../lib/redisStore';
import { StructureVisualizer } from '../components/StructureVisualizer';

interface ConceptDetailProps {
  topicId: string;
}

export default function ConceptDetail({ topicId }: ConceptDetailProps) {
  const topic = REDIS_TOPICS.find((t) => t.id === topicId);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [demoReady, setDemoReady] = useState(false);

  useEffect(() => {
    setDemoReady(true);
  }, []);

  const demo = useMemo(() => {
    if (!topic) return null;
    const setup = topic.realWorldExample.setupCommands ?? [];
    if (setup.length === 0) return null;
    const now = Date.now();
    const { state, results } = runScript(emptyStore(), setup, now);
    let focusKey: string | null = null;
    for (const r of results) {
      if (r.touchedKey) focusKey = r.touchedKey;
    }
    return { state: state as RedisStoreState, now, focusKey };
  }, [topicId]);

  if (!topic) {
    notFound();
  }

  const prevTopic = topic.prevTopicId ? REDIS_TOPICS.find((t) => t.id === topic.prevTopicId) : null;
  const nextTopic = topic.nextTopicId ? REDIS_TOPICS.find((t) => t.id === topic.nextTopicId) : null;
  const total = REDIS_TOPICS.length;

  return (
    <div className="space-y-12 pb-24 max-w-5xl mx-auto px-4 sm:px-6 pt-8 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4 text-xs">
        <Link
          href="/redisviz/concepts"
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All {total} Concepts</span>
        </Link>

        <div className="flex items-center gap-3">
          {prevTopic && (
            <Link
              href={`/redisviz/concepts/${prevTopic.id}`}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Topic {prevTopic.topicNumber}</span>
            </Link>
          )}
          {nextTopic && (
            <Link
              href={`/redisviz/concepts/${nextTopic.id}`}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium transition-colors"
            >
              <span>Topic {nextTopic.topicNumber}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
            LESSON {topic.topicNumber.toString().padStart(2, '0')} / {total}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
            {topic.difficulty}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono capitalize bg-muted/60 text-muted-foreground">
            {topic.category.replace('-', ' ')}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
          {topic.title}
        </h1>

        <p className="text-base text-muted-foreground leading-relaxed">{topic.summary}</p>
      </div>

      {demo && demoReady && (
        <section className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>Live store from this lesson&apos;s commands</span>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <StructureVisualizer
              keyName={demo.focusKey}
              entry={demo.focusKey ? demo.state.get(demo.focusKey) : undefined}
              now={demo.now}
            />
          </div>
        </section>
      )}

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          <span>1. Formal Definition &amp; Architecture Intent</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{topic.definition}</p>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <span>2. Explain Like I&apos;m 5 (Mental Model)</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{topic.eli5}</p>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Code2 className="w-4 h-4 text-blue-500" />
          <span>3. Real-World Architecture Example</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {topic.realWorldExample.description}
        </p>
        {topic.realWorldExample.setupCommands && topic.realWorldExample.setupCommands.length > 0 && (
          <div className="space-y-2 pt-2">
            <span className="text-xs font-mono font-semibold text-muted-foreground">Runnable setup commands (try them in the Playground):</span>
            <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
              {topic.realWorldExample.setupCommands.join('\n')}
            </pre>
          </div>
        )}
        <p className="text-xs text-muted-foreground italic pt-1">{topic.realWorldExample.explanation}</p>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-purple-500" />
          <span>4. Command Syntax Steps</span>
        </h2>
        <div className="space-y-4 pt-2">
          {topic.syntaxSteps.map((step, idx) => (
            <div key={idx} className="space-y-2 border-l-2 border-border pl-4">
              <div className="text-xs font-bold text-foreground">
                Step {idx + 1}: {step.step}
              </div>
              <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
                {step.code}
              </pre>
              {step.note && <div className="text-xs text-muted-foreground">{step.note}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          <span>5. Critical Engineering Rules</span>
        </h2>
        <div className="border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 border-b border-border text-foreground font-semibold">
              <tr>
                <th className="p-3 w-1/3">Rule / Constraint</th>
                <th className="p-3">Underlying Reason &amp; Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {topic.rulesTable.map((r, idx) => (
                <tr key={idx} className="hover:bg-muted/20 transition-colors">
                  <td className="p-3 font-semibold text-foreground align-top">{r.rule}</td>
                  <td className="p-3 text-muted-foreground leading-relaxed align-top">{r.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Brain className="w-4 h-4 text-amber-500" />
          <span>6. Deep Dive: {topic.deepDive.title}</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{topic.deepDive.description}</p>
        {topic.deepDive.codeSnippet && (
          <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
            {topic.deepDive.codeSnippet}
          </pre>
        )}
        {topic.deepDive.warning && (
          <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Production Warning: </span>
              {topic.deepDive.warning}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Scale className="w-4 h-4 text-sky-500" />
          <span>7. Trade-offs &amp; Engineering Judgment</span>
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Advantages</h3>
            <ul className="space-y-1.5">
              {topic.advantages.map((a, i) => (
                <li key={i} className="flex gap-2 text-sm text-muted-foreground leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" /> <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Disadvantages</h3>
            <ul className="space-y-1.5">
              {topic.disadvantages.map((d, i) => (
                <li key={i} className="flex gap-2 text-sm text-muted-foreground leading-relaxed">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" /> <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-violet-500" />
          <span>8. Technical Interview Questions</span>
        </h2>
        <div className="space-y-5 pt-2">
          {topic.interviewQuestions.map((q, idx) => (
            <div key={idx} className="space-y-2">
              <div className="text-sm font-bold text-foreground">
                Q{idx + 1}: {q.question}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{q.answer}</p>
              {q.codeBlock && (
                <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
                  {q.codeBlock}
                </pre>
              )}
              {q.comparisonTable && (
                <div className="border border-border rounded-lg overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 border-b border-border text-foreground font-semibold">
                      <tr>
                        {q.comparisonTable.headers.map((h, hi) => (
                          <th key={hi} className="p-2.5">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {q.comparisonTable.rows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((cell, ci) => (
                            <td key={ci} className="p-2.5 text-muted-foreground">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-rose-500/20 bg-rose-500/5">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          <span>9. Staff-Level Ready Answer</span>
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{topic.interviewReadyAnswer}</p>
      </section>

      <section className="space-y-3 p-5 rounded-xl border border-border bg-card">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>10. Quick Knowledge Check</span>
        </h2>
        <p className="text-sm font-semibold text-foreground">{topic.quickTest.question}</p>
        {topic.quickTest.codeBlock && (
          <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
            {topic.quickTest.codeBlock}
          </pre>
        )}
        <div className="space-y-2 pt-1">
          {topic.quickTest.options.map((opt) => {
            const isSelected = selectedQuizAnswer === opt.key;
            const isCorrect = quizSubmitted && opt.key === topic.quickTest.correctAnswer;
            const isWrong = quizSubmitted && isSelected && opt.key !== topic.quickTest.correctAnswer;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={quizSubmitted}
                onClick={() => setSelectedQuizAnswer(opt.key)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors flex items-start gap-2.5 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/10 text-foreground'
                    : isWrong
                      ? 'border-rose-500 bg-rose-500/10 text-foreground'
                      : isSelected
                        ? 'border-rose-500 bg-rose-500/5 text-foreground'
                        : 'border-border bg-muted/20 text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <span className="font-mono font-bold text-xs mt-0.5 shrink-0">{opt.key}.</span>
                <span>{opt.text}</span>
              </button>
            );
          })}
        </div>
        {!quizSubmitted ? (
          <button
            type="button"
            disabled={!selectedQuizAnswer}
            onClick={() => setQuizSubmitted(true)}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
          >
            Submit Answer
          </button>
        ) : (
          <div
            className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
              selectedQuizAnswer === topic.quickTest.correctAnswer
                ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/5 text-rose-700 dark:text-rose-300'
            }`}
          >
            <span className="font-bold">
              {selectedQuizAnswer === topic.quickTest.correctAnswer ? 'Correct. ' : 'Not quite. '}
            </span>
            {topic.quickTest.explanation}
          </div>
        )}
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2 p-5 rounded-xl border border-border bg-card">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mental model</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{topic.mentalModel}</p>
          <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
            {topic.codeSnippet}
          </pre>
        </div>
        <div className="space-y-2 p-5 rounded-xl border border-border bg-card">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Key takeaways</h3>
          <ul className="space-y-1.5">
            {topic.takeaways.map((t, i) => (
              <li key={i} className="flex gap-2 text-sm text-muted-foreground leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" /> <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-sm text-amber-700 dark:text-amber-300 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Common pitfall: </span>
          {topic.commonPitfall.mistake}
          <span className="font-bold"> Fix: </span>
          {topic.commonPitfall.fix}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/redisviz/playground"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
        >
          <Terminal className="w-3.5 h-3.5" /> Try it in the Command Playground
        </Link>
        <div className="flex items-center gap-3 text-xs">
          {prevTopic && (
            <Link href={`/redisviz/concepts/${prevTopic.id}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium">
              <ChevronLeft className="w-3.5 h-3.5" /> {prevTopic.title}
            </Link>
          )}
          {nextTopic && (
            <Link href={`/redisviz/concepts/${nextTopic.id}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium">
              {nextTopic.title} <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
