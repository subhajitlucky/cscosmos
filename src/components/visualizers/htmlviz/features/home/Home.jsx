'use client';

import React from 'react';
import Link from 'next/link';
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Layers,
    Lightbulb,
    ShieldCheck,
    Terminal,
    Trophy,
} from 'lucide-react';
import { htmlTags } from '../../data/html-tags';
import { problems } from '../../data/problems';
import { BASE } from '../../constants';

export default function Home() {
    const totalConcepts = htmlTags.length;
    const totalProblems = problems.length;
    const easyCount = problems.filter((problem) => problem.difficulty === 'Easy').length;
    const mediumCount = problems.filter((problem) => problem.difficulty === 'Medium').length;
    const hardCount = problems.filter((problem) => problem.difficulty === 'Hard').length;

    return (
        <div className="w-full space-y-14 py-4 pb-16">
            <section className="rounded-3xl border border-border bg-card p-6 sm:p-10 lg:p-14">
                <div className="mx-auto max-w-4xl text-center space-y-6">
                    <div className="flex justify-center">
                        <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-mono font-semibold text-primary bg-primary/10 border border-primary/30">
                            <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                            <span>HTMLCosmos · Semantic HTML &amp; Accessibility</span>
                        </span>
                    </div>

                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.05]">
                        Learn HTML by understanding{' '}
                        <span className="text-[#C2410C] dark:text-orange-400">what each tag means</span>
                    </h1>

                    <p className="mx-auto max-w-[62ch] text-lg leading-relaxed text-muted-foreground">
                        Every element gets a plain-English explanation, an interactive sandbox, and a quick check so you know you understood it. Start with the big idea, try the markup, then practise in {totalProblems} hands-on challenges.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                        <Link
                            href={`${BASE}/learn`}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <BookOpen size={17} aria-hidden="true" />
                            <span>Explore all {totalConcepts} concepts</span>
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        <Link
                            href={`${BASE}/playground`}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <Terminal size={16} aria-hidden="true" />
                            <span>Open playground</span>
                        </Link>
                        <Link
                            href={`${BASE}/problems`}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <Trophy size={16} className="text-amber-700 dark:text-amber-400" aria-hidden="true" />
                            <span>Practise challenges</span>
                        </Link>
                    </div>
                </div>
            </section>

            <section aria-label="Engine facts" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                    <div className="text-3xl font-extrabold text-foreground">{totalConcepts}</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Guided concepts</div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Every tag and core idea has its own lesson page with examples and checks.
                    </p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                    <div className="text-3xl font-extrabold text-foreground">{totalProblems}</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Practice challenges</div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {easyCount} easy, {mediumCount} medium, and {hardCount} hard tasks with live preview.
                    </p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                    <div className="text-3xl font-extrabold text-foreground">6</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Starter checks</div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Catch missing doctype, language, title, alt text, labels, and headings.
                    </p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                    <div className="text-3xl font-extrabold text-foreground">Free</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">No account needed</div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Progress stays in your browser. Light and dark themes are both supported.
                    </p>
                </div>
            </section>

            <section className="space-y-6">
                <div className="max-w-[62ch]">
                    <p className="font-mono text-xs uppercase tracking-widest text-primary font-bold">How a concept page works</p>
                    <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                        Read, try, check, then move on
                    </h2>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                        Each lesson is structured the same way, so you always know what to do next.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-2xl border border-border bg-card p-6">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Lightbulb size={20} aria-hidden="true" />
                            </span>
                            <h3 className="text-lg font-bold text-foreground">1. Start with the big idea</h3>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                            A plain-English summary explains the concept before any syntax, followed by a simple analogy and the vocabulary you need.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-6">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Terminal size={20} aria-hidden="true" />
                            </span>
                            <h3 className="text-lg font-bold text-foreground">2. Try it in a live sandbox</h3>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                            Edit real markup, run the preview, and see the result immediately. The box model also has sliders that show how each layer changes the size.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-6">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <CheckCircle2 size={20} aria-hidden="true" />
                            </span>
                            <h3 className="text-lg font-bold text-foreground">3. Check your understanding</h3>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                            Two quick questions give instant feedback and explain the answer. Answer both correctly to mark the concept complete.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-6">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Layers size={20} aria-hidden="true" />
                            </span>
                            <h3 className="text-lg font-bold text-foreground">4. Avoid the common traps</h3>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                            Each page lists the mistakes people actually make and links to primary docs when you want to go deeper.
                        </p>
                    </div>
                </div>
            </section>

            <section className="rounded-3xl border border-border bg-card p-6 sm:p-10">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                    <div className="max-w-2xl space-y-3">
                        <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-primary">
                            <Trophy size={14} aria-hidden="true" />
                            Practice arena
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                            Ready to write some markup?
                        </h2>
                        <p className="text-base leading-relaxed text-muted-foreground">
                            Work through {totalProblems} hands-on problems with an editor, a live preview, and a checker for each task. Start with headings and paragraphs, then move on to tables, forms, and accessible widgets.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 font-semibold">
                                {easyCount} Easy
                            </span>
                            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-600/30 font-semibold">
                                {mediumCount} Medium
                            </span>
                            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-red-500/10 text-red-800 dark:text-red-300 border border-red-600/30 font-semibold">
                                {hardCount} Hard
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                        <Link
                            href={`${BASE}/learn`}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <span>Start with concept 1</span>
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        <Link
                            href={`${BASE}/playground`}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3 text-sm font-semibold text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <ShieldCheck size={16} aria-hidden="true" />
                            <span>Test HTML in the playground</span>
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
