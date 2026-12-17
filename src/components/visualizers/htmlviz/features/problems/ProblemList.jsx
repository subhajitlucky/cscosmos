'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, Trophy, X } from 'lucide-react';
import clsx from 'clsx';
import { problems } from '../../data/problems';
import { BASE } from '../../constants';

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];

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

export default function ProblemList() {
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');

    const normalizedSearch = search.trim().toLowerCase();

    const counts = useMemo(() => {
        const result = { All: problems.length, Easy: 0, Medium: 0, Hard: 0 };
        problems.forEach((problem) => {
            result[problem.difficulty] = (result[problem.difficulty] ?? 0) + 1;
        });
        return result;
    }, []);

    const filteredProblems = useMemo(() => {
        return problems.filter((problem) => {
            const matchesDifficulty = filter === 'All' || problem.difficulty === filter;
            const matchesSearch =
                !normalizedSearch ||
                [problem.title, problem.description, problem.category]
                    .join(' ')
                    .toLowerCase()
                    .includes(normalizedSearch);
            return matchesDifficulty && matchesSearch;
        });
    }, [filter, normalizedSearch]);

    return (
        <div className="mx-auto max-w-5xl py-6 pb-16">
            <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-[62ch]">
                    <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Practice arena</p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                        HTML challenges
                    </h1>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                        Write markup to satisfy each brief, preview it live, and submit to check it. There are {problems.length} challenges across {Object.keys(counts).filter((key) => key !== 'All').join(', ')} levels.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative">
                        <label htmlFor="challenge-search" className="sr-only">Search challenges</label>
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={17} aria-hidden="true" />
                        <input
                            id="challenge-search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search challenges"
                            className="w-full sm:w-60 rounded-xl border border-border bg-card pl-9 pr-8 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear challenge search"
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <X size={14} aria-hidden="true" />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-1" role="group" aria-label="Filter by difficulty">
                        {DIFFICULTIES.map((difficulty) => (
                            <button
                                key={difficulty}
                                type="button"
                                onClick={() => setFilter(difficulty)}
                                aria-pressed={filter === difficulty}
                                className={clsx(
                                    'px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                    filter === difficulty
                                        ? 'bg-primary text-primary-foreground font-bold'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                                )}
                            >
                                {difficulty} ({counts[difficulty]})
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <p className="mb-4 text-sm font-semibold text-muted-foreground" role="status" aria-live="polite">
                Showing {filteredProblems.length} of {problems.length} challenges
                {filter !== 'All' ? ` · ${filter}` : ''}
                {normalizedSearch ? ` · matching “${search.trim()}”` : ''}
            </p>

            {filteredProblems.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-10 text-center">
                    <h2 className="text-xl font-bold text-foreground">No challenges match those filters</h2>
                    <p className="mt-2 text-sm text-muted-foreground">Try another difficulty or clear the search.</p>
                    <button
                        type="button"
                        onClick={() => { setFilter('All'); setSearch(''); }}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
                    >
                        Clear filters
                    </button>
                </div>
            ) : (
                <ul className="space-y-3">
                    {filteredProblems.map((problem, index) => (
                        <li key={problem.id}>
                            <Link
                                href={`${BASE}/problems/${problem.id}`}
                                className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex min-w-0 items-start gap-4">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                        <Trophy size={18} aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-[11px] font-bold text-muted-foreground">
                                                #{index + 1}
                                            </span>
                                            <h2 className="text-base font-bold text-foreground transition-colors group-hover:text-primary">
                                                {problem.title}
                                            </h2>
                                            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                                {problem.category}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                            {problem.description}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-3 pl-14 sm:pl-0">
                                    <span className={clsx('px-2.5 py-1 rounded-full text-xs font-semibold border', difficultyBadgeClass(problem.difficulty))}>
                                        {problem.difficulty}
                                    </span>
                                    <ArrowRight size={16} className="text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
