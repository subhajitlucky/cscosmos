"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Play, RotateCcw } from "lucide-react";
import {
  categories,
  interviewQuestions,
  type Difficulty,
  type InterviewCategoryKey,
  type InterviewQuestion,
} from "@/data/interview";

type Phase = "setup" | "active" | "done";
type CategoryFilter = "all" | InterviewCategoryKey;
type DifficultyFilter = "all" | Difficulty;

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const FIELD_CLASS =
  "mt-2 h-11 w-full rounded-xl border border-[var(--csc-line-strong)] bg-transparent px-3 text-sm text-foreground focus:border-[var(--csc-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function MockInterview() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [count, setCount] = useState(3);
  const [minutes, setMinutes] = useState(15);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [scores, setScores] = useState<number[]>([]);

  const pool = useMemo(() => {
    return interviewQuestions.filter((question) => {
      if (category !== "all" && question.category !== category) return false;
      if (difficulty !== "all" && question.difficulty !== difficulty) return false;
      return true;
    });
  }, [category, difficulty]);

  useEffect(() => {
    if (phase !== "active") return;
    const timer = window.setInterval(() => {
      setTimeLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const start = () => {
    setQuestions(shuffle(pool).slice(0, Math.min(count, pool.length)));
    setIndex(0);
    setRevealed(false);
    setTimeLeft(minutes * 60);
    setScores([]);
    setPhase("active");
  };

  const current = questions[index];

  const score = (value: number) => {
    const next = [...scores, value];
    setScores(next);
    if (index + 1 >= questions.length) {
      setPhase("done");
      return;
    }
    setIndex(index + 1);
    setRevealed(false);
    setTimeLeft(minutes * 60);
  };

  const reset = () => {
    setPhase("setup");
    setQuestions([]);
    setScores([]);
    setIndex(0);
    setRevealed(false);
  };

  if (phase === "setup") {
    return (
      <div className="border-t border-[var(--csc-line)] pt-7 sm:pt-9">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
          <div className="min-w-0 space-y-8">
            <div>
              <p id="classic-category-label" className="text-sm font-semibold text-foreground">
                Category
              </p>
              <div
                role="group"
                aria-labelledby="classic-category-label"
                className="mt-3 flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  aria-pressed={category === "all"}
                  className={`inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                    category === "all"
                      ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                      : "border-[var(--csc-line)] text-muted-foreground hover:border-[var(--csc-line-strong)] hover:text-foreground"
                  }`}
                >
                  All
                </button>
                {categories.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCategory(item.key)}
                    aria-pressed={category === item.key}
                    className={`inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      category === item.key
                        ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                        : "border-[var(--csc-line)] text-muted-foreground hover:border-[var(--csc-line-strong)] hover:text-foreground"
                    }`}
                  >
                    {item.shortTitle}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div className="min-w-0">
                <label
                  htmlFor="classic-difficulty"
                  className="text-sm font-semibold text-foreground"
                >
                  Difficulty
                </label>
                <select
                  id="classic-difficulty"
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value as DifficultyFilter)}
                  className={FIELD_CLASS}
                >
                  <option value="all">All levels</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor="classic-count" className="text-sm font-semibold text-foreground">
                  Questions
                </label>
                <select
                  id="classic-count"
                  value={count}
                  onChange={(event) => setCount(Number(event.target.value))}
                  className={FIELD_CLASS}
                >
                  {[3, 5].map((value) => (
                    <option key={value} value={value}>
                      {value} questions
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor="classic-minutes" className="text-sm font-semibold text-foreground">
                  Time per question
                </label>
                <select
                  id="classic-minutes"
                  value={minutes}
                  onChange={(event) => setMinutes(Number(event.target.value))}
                  className={FIELD_CLASS}
                >
                  {[10, 15, 20, 30].map((value) => (
                    <option key={value} value={value}>
                      {value} minutes
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <aside
            aria-label="Session summary"
            className="min-w-0 rounded-3xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_72%,transparent)] p-5 lg:self-start lg:p-6"
          >
            <p className="text-xs font-medium text-[var(--csc-muted)]">Available pool</p>
            <p className="csc-display mt-2 text-4xl tabular-nums">{pool.length}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {pool.length === 1 ? "question" : "questions"} in this selection
            </p>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              {Math.min(count, pool.length)} questions · {minutes} min each · self-scored
            </p>
            <button
              type="button"
              onClick={start}
              disabled={pool.length === 0}
              className="csc-btn csc-btn-primary mt-5 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Start mock interview
            </button>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {pool.length} questions available
            </p>
          </aside>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const average = scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : 0;
    return (
      <div className="space-y-7 border-t border-[var(--csc-line)] pt-7 sm:pt-9">
        <div>
          <p className="csc-kicker">Session complete</p>
          <h2 className="csc-display mt-4 text-[clamp(2rem,4.6vw,3.2rem)]">
            Average score: {average.toFixed(1)} / 5
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {questions.length} questions · {scores.length} scored
          </p>
        </div>

        <div className="divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)]">
          {questions.map((question, questionIndex) => (
            <div
              key={question.slug}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-foreground">
                  {question.title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {question.category} · {question.difficulty}
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {scores[questionIndex] ?? "—"}/5
              </span>
              <Link
                href={`/interview/${question.category}/${question.slug}`}
                className="shrink-0 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Review
              </Link>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="csc-btn csc-btn-primary h-10 min-h-0 px-4 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New session
          </button>
          <Link
            href="/interview"
            className="csc-btn csc-btn-ghost h-10 min-h-0 px-4 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Interview bank
          </Link>
        </div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="space-y-6 border-t border-[var(--csc-line)] pt-7 sm:pt-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">
          Question {index + 1} / {questions.length}
        </span>
        <span
          className={`font-mono text-xl font-bold tabular-nums ${
            timeLeft <= 60 ? "text-rose-600 dark:text-rose-300" : "text-foreground"
          }`}
        >
          {formatTime(timeLeft)}
        </span>
      </div>

      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{current.category}</span>
          <span aria-hidden="true">·</span>
          <span>{current.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{current.frequency}</span>
        </p>
        <h2 className="mt-3 text-[clamp(1.7rem,3.4vw,2.4rem)] font-bold leading-[1.08] tracking-[-0.04em] text-foreground">
          {current.title}
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {current.oneLiner}
        </p>

        {revealed ? (
          <div className="mt-7 space-y-6 border-t border-[var(--csc-line)] pt-6">
            <div>
              <p className="text-xs font-medium text-[var(--csc-muted)]">Mental model</p>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {current.mentalModel}
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">Score yourself</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => score(value)}
                    className="h-11 w-11 rounded-full border border-[var(--csc-line-strong)] text-sm font-bold text-foreground transition-colors hover:border-[var(--csc-accent)] hover:bg-[var(--csc-accent)] hover:text-[var(--csc-accent-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="csc-btn csc-btn-primary mt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Reveal model answer
          </button>
        )}
      </div>
    </div>
  );
}
