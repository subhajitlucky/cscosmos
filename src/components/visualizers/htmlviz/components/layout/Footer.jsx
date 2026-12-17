'use client';

import React from 'react';
import Link from 'next/link';
import { Code2, ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { BASE } from '../../constants';
import { htmlTags } from '../../data/html-tags';
import { problems } from '../../data/problems';

export default function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="border-t border-border bg-card text-foreground mt-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center gap-3">
                            <span className="w-10 h-10 rounded-xl bg-[#C2410C] flex items-center justify-center">
                                <Code2 className="text-white" size={22} strokeWidth={2.5} aria-hidden="true" />
                            </span>
                            <span>
                                <span className="block font-extrabold text-xl tracking-tight text-foreground">
                                    HTML<span className="text-primary">Cosmos</span>
                                </span>
                                <span className="block text-[10px] uppercase font-bold tracking-widest text-muted-foreground -mt-0.5">
                                    Accessibility &amp; Semantics Engine
                                </span>
                            </span>
                        </div>

                        <p className="text-sm leading-relaxed text-muted-foreground max-w-sm">
                            Learn semantic document structure, forms, media, and accessibility step by step with plain-English lessons, live sandboxes, and hands-on challenges. Free and natively part of CSCosmos.
                        </p>

                        <div className="pt-2 flex flex-wrap items-center gap-2">
                            <Link
                                href="/topics"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-muted text-foreground border border-border hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                <ArrowLeft size={12} aria-hidden="true" />
                                <span>Back to Topics Catalog</span>
                            </Link>
                            <Link
                                href="/fullstack"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-muted text-foreground border border-border hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                <span>Full Stack Hub</span>
                            </Link>
                        </div>
                    </div>

                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-foreground mb-4">
                            Curriculum
                        </h2>
                        <ul className="space-y-2.5 text-sm text-muted-foreground">
                            <li><Link href={`${BASE}/learn/box-model`} className="hover:text-foreground transition-colors">Box Model Geometry</Link></li>
                            <li><Link href={`${BASE}/learn/semantics`} className="hover:text-foreground transition-colors">Semantic Architecture</Link></li>
                            <li><Link href={`${BASE}/learn/accessibility`} className="hover:text-foreground transition-colors">Accessibility Foundations</Link></li>
                            <li><Link href={`${BASE}/learn/header`} className="hover:text-foreground transition-colors">Landmarks &amp; Layout</Link></li>
                            <li><Link href={`${BASE}/learn/form`} className="hover:text-foreground transition-colors">Accessible Forms</Link></li>
                            <li><Link href={`${BASE}/learn/dialog`} className="hover:text-foreground transition-colors">Native Modal Dialogs</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-foreground mb-4">
                            Interactive Tools
                        </h2>
                        <ul className="space-y-2.5 text-sm text-muted-foreground">
                            <li><Link href={`${BASE}/learn`} className="hover:text-foreground transition-colors">Concept Library ({htmlTags.length} concepts)</Link></li>
                            <li><Link href={`${BASE}/playground`} className="hover:text-foreground transition-colors">Live Sandbox Editor</Link></li>
                            <li>
                                <Link href={`${BASE}/playground`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                                    <ShieldCheck size={14} className="text-primary" aria-hidden="true" />
                                    <span>Starter Accessibility Checks</span>
                                </Link>
                            </li>
                            <li><Link href={`${BASE}/problems`} className="hover:text-foreground transition-colors">{problems.length} Practice Challenges</Link></li>
                            <li><Link href={`${BASE}/about`} className="hover:text-foreground transition-colors">About This Engine</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-foreground mb-4">
                            Standards
                        </h2>
                        <ul className="space-y-2.5 text-sm text-muted-foreground">
                            <li>
                                <a href="https://www.w3.org/WAI/standards-guidelines/wcag/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-flex items-center gap-1.5">
                                    <span>W3C WCAG 2.2 Guidelines</span>
                                    <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
                                </a>
                            </li>
                            <li>
                                <a href="https://html.spec.whatwg.org/multipage/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-flex items-center gap-1.5">
                                    <span>WHATWG HTML Living Standard</span>
                                    <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
                                </a>
                            </li>
                            <li>
                                <a href="https://developer.mozilla.org/en-US/docs/Web/HTML" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-flex items-center gap-1.5">
                                    <span>MDN HTML Documentation</span>
                                    <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
                                </a>
                            </li>
                            <li><Link href="/fullstack/css-cosmos" className="hover:text-foreground transition-colors">CSS Cosmos Visualizer</Link></li>
                            <li><Link href="/fullstack/jsviz" className="hover:text-foreground transition-colors">JavaScript Runtime Engine</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
                    <div>
                        © {currentYear} <span className="font-semibold text-foreground">CSCosmos</span>. Free computer science education.
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                        <span className="font-mono text-[11px]">{htmlTags.length} Concepts · {problems.length} Challenges · Free</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
