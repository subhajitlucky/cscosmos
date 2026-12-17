'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Grid, Map as MapIcon, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { htmlTags } from '../../data/html-tags';
import { HTML_LESSONS } from '../../data/lessons';
import { BASE } from '../../constants';
import { useConceptProgress } from '../../hooks/useConceptProgress';

const TRACKS = [
    {
        key: 'Core Concept',
        number: '00',
        label: 'Core ideas',
        description: 'Start here: how HTML documents and layout boxes fit together.',
    },
    {
        key: '1. Foundation',
        number: '01',
        label: 'Document foundation',
        description: 'The skeleton every page needs: html, head, title, and body.',
    },
    {
        key: '2. Content',
        number: '02',
        label: 'Text content',
        description: 'Headings, paragraphs, and inline elements that give writing meaning.',
    },
    {
        key: '3. Layout',
        number: '03',
        label: 'Structure & landmarks',
        description: 'Regions such as header, nav, main, article, section, and aside.',
    },
    {
        key: '4. Lists & Tables',
        number: '04',
        label: 'Lists & tables',
        description: 'Group related items and present row-and-column data clearly.',
    },
    {
        key: '5. Media',
        number: '05',
        label: 'Links & media',
        description: 'Anchors, images, video, and responsive picture sources.',
    },
    {
        key: '6. Forms',
        number: '06',
        label: 'Forms & controls',
        description: 'Inputs, labels, buttons, and pickers people can actually use.',
    },
    {
        key: '6. Interactive',
        number: '07',
        label: 'Interactive widgets',
        description: 'Native details and summary disclosures that work without JavaScript.',
    },
];

export default function ConceptsGrid() {
    const [search, setSearch] = useState('');
    const [viewMode, setViewMode] = useState('path');
    const { mounted, isComplete, completedCount } = useConceptProgress();

    const normalizedSearch = search.trim().toLowerCase();

    const filteredTags = useMemo(() => {
        if (!normalizedSearch) return htmlTags;
        return htmlTags.filter((tag) =>
            [tag.tag, tag.description, tag.category, tag.id, tag.explanation]
                .filter(Boolean)
                .some((value) => value.toLowerCase().includes(normalizedSearch)),
        );
    }, [normalizedSearch]);

    const grouped = useMemo(() => {
        const map = new Map(TRACKS.map((track) => [track.key, []]));
        filteredTags.forEach((tag) => {
            const key = map.has(tag.level) ? tag.level : 'Core Concept';
            map.get(key).push(tag);
        });
        return map;
    }, [filteredTags]);

    const clearSearch = () => setSearch('');

    return (
        <div className="min-h-screen pt-6 pb-20">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-[62ch]">
                        <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Concept library</p>
                        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                            HTML &amp; Accessibility concepts
                        </h1>
                        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                            {htmlTags.length} individual lessons organised from foundations to forms. Each one has a big idea, a live sandbox, and a quick check.
                            {mounted && completedCount > 0 ? ` You have completed ${completedCount} of ${htmlTags.length}.` : ''}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1" role="group" aria-label="Browse view">
                            <button
                                type="button"
                                onClick={() => setViewMode('path')}
                                aria-pressed={viewMode === 'path'}
                                className={clsx(
                                    'px-3 py-1.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                    viewMode === 'path' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <MapIcon size={16} aria-hidden="true" /> Path
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                aria-pressed={viewMode === 'grid'}
                                className={clsx(
                                    'px-3 py-1.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                    viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <Grid size={16} aria-hidden="true" /> Grid
                            </button>
                        </div>

                        <div className="relative">
                            <label htmlFor="concept-search" className="sr-only">Search concepts</label>
                            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} aria-hidden="true" />
                            <input
                                id="concept-search"
                                type="search"
                                placeholder="Search concepts or tags"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                className="w-full sm:w-72 bg-card border border-border rounded-xl pl-10 pr-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={clearSearch}
                                    aria-label="Clear search"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    <X size={15} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <p className="sr-only" role="status" aria-live="polite">
                    {filteredTags.length} of {htmlTags.length} concepts shown.
                </p>

                {filteredTags.length === 0 ? (
                    <div className="rounded-2xl border border-border bg-card p-10 text-center">
                        <h2 className="text-xl font-bold text-foreground">No concepts match “{search.trim()}”</h2>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                            Try a tag name like “form”, a category like “tables”, or a plain-English word like “accessible”.
                        </p>
                        <button
                            type="button"
                            onClick={clearSearch}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            Clear search and show all
                        </button>
                    </div>
                ) : viewMode === 'path' ? (
                    <div className="space-y-10">
                        {TRACKS.map((track) => {
                            const tags = grouped.get(track.key) ?? [];
                            if (tags.length === 0) return null;
                            const headingId = `track-${track.number}`;
                            return (
                                <section key={track.key} aria-labelledby={headingId} className="rounded-3xl border border-border bg-card/50 p-4 sm:p-6">
                                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                                        <span
                                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/10 font-mono text-sm font-bold text-primary"
                                            aria-hidden="true"
                                        >
                                            {track.number}
                                        </span>
                                        <div>
                                            <h2 id={headingId} className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                                {track.label}
                                            </h2>
                                            <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
                                                {track.description}
                                            </p>
                                        </div>
                                        <span className="sm:ml-auto shrink-0 font-mono text-xs font-semibold text-muted-foreground">
                                            {tags.length} {tags.length === 1 ? 'concept' : 'concepts'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {tags.map((tag) => (
                                            <TagCard key={tag.id} tag={tag} done={mounted && isComplete(tag.id)} />
                                        ))}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {filteredTags.map((tag) => (
                            <TagCard key={tag.id} tag={tag} done={mounted && isComplete(tag.id)} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function TagCard({ tag, done }) {
    const Icon = tag.icon;
    const lesson = HTML_LESSONS[tag.id];

    return (
        <Link
            href={`${BASE}/learn/${tag.id}`}
            className="group relative flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
            <div className="mb-4 flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    {Icon ? <Icon size={20} aria-hidden="true" /> : null}
                </span>
                <span className="flex items-center gap-1.5">
                    {done && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 size={11} aria-hidden="true" /> Done
                        </span>
                    )}
                    <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {tag.category}
                    </span>
                </span>
            </div>

            <h3 className="text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                {tag.tag}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {tag.description}
            </p>
            <span className="mt-4 flex items-center gap-2 text-sm font-bold text-primary">
                {lesson ? `${lesson.minutes} min lesson` : 'Open lesson'}
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
        </Link>
    );
}
