'use client';

import React from 'react';
import { BookOpen, CheckCircle2, Code2, Globe, ShieldCheck } from 'lucide-react';
import { htmlTags } from '../../data/html-tags';
import { problems } from '../../data/problems';

export default function About() {
    return (
        <div className="mx-auto max-w-4xl py-10 pb-20">
            <div className="mb-12 max-w-[62ch]">
                <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">About this engine</p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                    About HTMLCosmos
                </h1>
                <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
                    A guided, interactive way to learn semantic HTML and accessibility. Each concept explains the idea in plain English, lets you try the markup, and checks your understanding before moving on.
                </p>
            </div>

            <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-2">
                <section className="rounded-2xl border border-border bg-card p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Globe size={20} aria-hidden="true" />
                    </span>
                    <h2 className="mt-4 text-xl font-bold text-foreground">Why it exists</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Reference docs are thorough but dense. HTMLCosmos breaks HTML into {htmlTags.length} focused lessons, each starting with the big idea and an everyday analogy before showing syntax. You can read a lesson in a few minutes and immediately test the markup in the browser.
                    </p>
                </section>

                <section className="rounded-2xl border border-border bg-card p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <ShieldCheck size={20} aria-hidden="true" />
                    </span>
                    <h2 className="mt-4 text-xl font-bold text-foreground">Honest accessibility checks</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        The playground runs six starter checks: doctype, page language, document title, image alt attributes, form labels, and an h1 heading. These catch common mistakes quickly, but they are not a full WCAG audit. Real testing still means using a keyboard and, where possible, a screen reader.
                    </p>
                </section>
            </div>

            <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">What is inside</h2>
                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                    <li className="flex items-start gap-3">
                        <BookOpen size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                            <h3 className="text-sm font-bold text-foreground">{htmlTags.length} guided concept pages</h3>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Objectives, plain-English summary, analogy, examples, common mistakes, key terms, and two quick-check questions each.</p>
                        </div>
                    </li>
                    <li className="flex items-start gap-3">
                        <Code2 size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                            <h3 className="text-sm font-bold text-foreground">Live sandbox on every lesson</h3>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Edit the markup and run the preview right on the page, or continue the same code in the full playground.</p>
                        </div>
                    </li>
                    <li className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                            <h3 className="text-sm font-bold text-foreground">Box model visualizer</h3>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Move margin, border, and padding sliders to see how each layer changes the rendered width and height.</p>
                        </div>
                    </li>
                    <li className="flex items-start gap-3">
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                            <h3 className="text-sm font-bold text-foreground">{problems.length} practice challenges</h3>
                            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Filter by difficulty, write HTML against a concrete brief, preview it live, and submit to check your solution.</p>
                        </div>
                    </li>
                </ul>
            </section>
        </div>
    );
}
