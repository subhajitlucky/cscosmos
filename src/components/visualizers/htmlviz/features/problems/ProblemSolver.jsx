'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, XCircle, Play, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { problems } from '../../data/problems';
import CodeEditor from '../compiler/CodeEditor';
import LivePreview from '../compiler/LivePreview';
import { BASE } from '../../constants';

function difficultyBadgeClass(difficulty) {
    switch (difficulty) {
        case 'Easy':
            return 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border-emerald-600/30';
        case 'Medium':
            return 'text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-600/30';
        case 'Hard':
            return 'text-red-800 dark:text-red-300 bg-red-500/10 border-red-600/30';
        default:
            return 'text-muted-foreground bg-muted border-border';
    }
}

export default function ProblemSolver({ problemId: propProblemId }) {
    const params = useParams();
    const problemId = propProblemId || (Array.isArray(params?.slug) ? params.slug[1] : params?.id);
    const problem = problems.find((item) => item.id === parseInt(problemId, 10));

    const [code, setCode] = useState('');
    const [status, setStatus] = useState('idle');
    const [feedback, setFeedback] = useState('');

    useEffect(() => {
        if (problem) {
            setCode(problem.initialCode || '');
            setStatus('idle');
            setFeedback('');
        }
    }, [problem]);

    if (!problem) {
        return (
            <div className="mx-auto max-w-xl py-20 text-center">
                <h1 className="text-3xl font-bold text-foreground">Challenge not found</h1>
                <p className="mt-3 text-muted-foreground">That challenge does not exist. Browse the full list to pick another.</p>
                <Link
                    href={`${BASE}/problems`}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
                >
                    <ArrowLeft size={16} aria-hidden="true" />
                    All challenges
                </Link>
            </div>
        );
    }

    const checkSolution = () => {
        let passed = false;
        const { validation } = problem;

        if (validation.type === 'includes') {
            passed = validation.value.every((value) => code.includes(value));
        } else if (validation.type === 'regex') {
            passed = validation.value.test(code);
        }

        if (passed) {
            setStatus('success');
            setFeedback('Correct — your markup meets the requirements for this challenge.');
            const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!reduceMotion) {
                confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
            }
        } else {
            setStatus('error');
            setFeedback('Not quite yet. Re-read each requirement, check your spelling and closing tags, then try again.');
        }
    };

    const resetCode = () => {
        setCode(problem.initialCode || '');
        setStatus('idle');
        setFeedback('');
    };

    return (
        <div className="mx-auto max-w-6xl py-4 pb-16">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Link
                    href={`${BASE}/problems`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                >
                    <ArrowLeft size={16} aria-hidden="true" /> Back to challenges
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={resetCode}
                        className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <RotateCcw size={15} aria-hidden="true" /> Reset starter
                    </button>
                    <button
                        type="button"
                        onClick={checkSolution}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <Play size={15} fill="currentColor" aria-hidden="true" /> Submit solution
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="flex flex-col gap-4">
                    <section aria-labelledby="challenge-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                                Challenge #{problem.id}
                            </span>
                            <span className={difficultyBadgeClass(problem.difficulty) + ' px-2.5 py-0.5 rounded-full text-xs font-semibold border'}>
                                {problem.difficulty}
                            </span>
                            <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                {problem.category}
                            </span>
                        </div>
                        <h1 id="challenge-heading" className="mt-3 text-2xl font-extrabold tracking-tight text-foreground">
                            {problem.title}
                        </h1>
                        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-foreground">
                            {problem.description}
                        </p>
                        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                            The preview updates as you type. When you are ready, press Submit solution to run the checker.
                        </p>
                        {feedback && (
                            <div
                                role="status"
                                aria-live="polite"
                                className={`mt-4 flex items-start gap-2.5 rounded-xl border p-4 text-sm font-medium leading-relaxed ${
                                    status === 'success'
                                        ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-600/30'
                                        : 'bg-red-500/10 text-red-800 dark:text-red-300 border-red-600/30'
                                }`}
                            >
                                {status === 'success' ? (
                                    <CheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                                ) : (
                                    <XCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                                )}
                                <span>{feedback}</span>
                            </div>
                        )}
                    </section>

                    <div className="h-[360px] overflow-hidden rounded-xl border border-slate-700 lg:h-[460px]">
                        <CodeEditor code={code} onChange={setCode} />
                    </div>
                </div>

                <div className="h-[360px] overflow-hidden rounded-xl lg:h-[460px]">
                    <LivePreview code={code} title="Live preview" />
                </div>
            </div>
        </div>
    );
}
