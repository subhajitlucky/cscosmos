'use client';

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Search, SearchX, X } from "lucide-react";
import { topics } from "@/data/topics";
import { domains, type DomainKey } from "@/data/domains";
import type { TopicDifficulty } from "@/data/topic-meta";
import { cn } from "@/lib/utils";

const allOption = "all" as const;
type DifficultyFilter = TopicDifficulty | typeof allOption;
type TimeFilter = "all" | "30" | "60" | "90";
type SortOption = "catalog" | "name" | "time";

const DOMAIN_BY_KEY = new Map(domains.map((domain) => [domain.domainKey, domain]));

const DOMAIN_COUNTS: Record<DomainKey, number> = domains.reduce(
    (counts, domain) => {
        counts[domain.domainKey] = topics.filter(
            (topic) =>
                topic.domain === domain.domainKey ||
                topic.crossListedDomains?.includes(domain.domainKey),
        ).length;
        return counts;
    },
    {} as Record<DomainKey, number>,
);

const LIVE_TOPIC_COUNT = topics.filter((topic) => topic.status === "active").length;

const DIFFICULTY_OPTIONS: { value: DifficultyFilter; label: string }[] = [
    { value: allOption, label: "All difficulties" },
    { value: "beginner", label: "Beginner" },
    { value: "intermediate", label: "Intermediate" },
    { value: "advanced", label: "Advanced" },
];

const TIME_OPTIONS: { value: TimeFilter; label: string }[] = [
    { value: "all", label: "Any length" },
    { value: "30", label: "Up to 30 min" },
    { value: "60", label: "Up to 60 min" },
    { value: "90", label: "Up to 90 min" },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
    { value: "catalog", label: "Catalog order" },
    { value: "name", label: "Name A–Z" },
    { value: "time", label: "Shortest first" },
];

const SELECT_CLASS =
    "focus-ring h-11 w-full appearance-none rounded-xl border border-[var(--csc-line-strong)] bg-[var(--csc-bg)] pl-3.5 pr-9 text-sm font-medium text-foreground transition-colors hover:border-[color-mix(in_srgb,var(--csc-ink)_40%,transparent)]";

export function TopicsCatalog() {
    const [liveOnly, setLiveOnly] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedDomain, setSelectedDomain] = useState<DomainKey | typeof allOption>(allOption);
    const [difficulty, setDifficulty] = useState<DifficultyFilter>(allOption);
    const [maxMinutes, setMaxMinutes] = useState<TimeFilter>("all");
    const [sort, setSort] = useState<SortOption>("catalog");

    const filteredTopics = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        const filtered = topics.filter((topic) => {
            if (liveOnly && topic.status !== "active") return false;
            const matchesDomain =
                selectedDomain === allOption ||
                topic.domain === selectedDomain ||
                topic.crossListedDomains?.includes(selectedDomain);
            const matchesQuery =
                query.length === 0 ||
                (topic.status === "active" && topic.shortDescription.toLowerCase().includes(query)) ||
                topic.name.toLowerCase().includes(query) ||
                topic.tags.some((tag) => tag.toLowerCase().includes(query));
            const matchesDifficulty = difficulty === allOption || topic.difficulty === difficulty;
            const matchesTime = maxMinutes === "all" || topic.estimatedMinutes <= Number(maxMinutes);
            return matchesDomain && matchesQuery && matchesDifficulty && matchesTime;
        });

        if (sort === "name") {
            return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
        }
        if (sort === "time") {
            return [...filtered].sort(
                (a, b) => a.estimatedMinutes - b.estimatedMinutes || a.name.localeCompare(b.name),
            );
        }
        return filtered;
    }, [liveOnly, searchQuery, selectedDomain, difficulty, maxMinutes, sort]);

    const hasActiveFilters =
        liveOnly ||
        searchQuery.length > 0 ||
        selectedDomain !== allOption ||
        difficulty !== allOption ||
        maxMinutes !== "all" ||
        sort !== "catalog";

    const clearFilters = () => {
        setLiveOnly(false);
        setSearchQuery("");
        setSelectedDomain(allOption);
        setDifficulty(allOption);
        setMaxMinutes("all");
        setSort("catalog");
    };

    return (
        <div className="csc-page">
            <header className="max-w-4xl">
                <p className="csc-kicker csc-rise">Explore the catalog</p>
                <h1 className="csc-page-title csc-rise csc-rise-1 mt-5">All Topics</h1>
                <p className="csc-lede csc-rise csc-rise-2 mt-5 text-base">
                    Every interactive module, across eight disciplines. Search or filter to find
                    your next topic.
                </p>
                <p className="csc-rise csc-rise-3 mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--csc-muted)]">
                    <span>
                        <span className="font-semibold text-foreground tabular-nums">
                            {LIVE_TOPIC_COUNT}
                        </span>{" "}
                        live
                    </span>
                    <span aria-hidden="true" className="h-3 w-px bg-[var(--csc-line-strong)]" />
                    <span>
                        <span className="font-semibold text-foreground tabular-nums">
                            {topics.length - LIVE_TOPIC_COUNT}
                        </span>{" "}
                        planned
                    </span>
                    <span aria-hidden="true" className="h-3 w-px bg-[var(--csc-line-strong)]" />
                    <span>
                        <span className="font-semibold text-foreground tabular-nums">
                            {domains.length}
                        </span>{" "}
                        domains
                    </span>
                </p>
            </header>

            <section
                aria-label="Topic filters"
                className="csc-surface csc-rise csc-rise-3 mt-9 space-y-5 p-4 sm:p-6 md:mt-11 md:p-7"
            >
                <div className="relative">
                    <Search
                        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[var(--csc-muted)]"
                        aria-hidden="true"
                    />
                    <input
                        type="search"
                        aria-label="Search all topics"
                        placeholder="Search topics"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        className="focus-ring h-14 w-full rounded-full border border-[var(--csc-line-strong)] bg-[var(--csc-bg)] pl-11 pr-12 text-base text-foreground placeholder:text-[var(--csc-muted)] transition-colors hover:border-[color-mix(in_srgb,var(--csc-ink)_40%,transparent)] focus:border-[var(--csc-ink)] [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {searchQuery.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            aria-label="Clear search"
                            className="focus-ring absolute right-2.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--csc-muted)] transition-colors hover:bg-[var(--csc-surface-2)] hover:text-foreground"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>

                <div className="border-t border-[var(--csc-line)] pt-4">
                    <div
                        role="group"
                        aria-labelledby="domain-filter-label"
                        className="flex flex-col gap-2 lg:flex-row lg:items-start lg:gap-6"
                    >
                        <span
                            id="domain-filter-label"
                            className="shrink-0 pt-2.5 text-xs font-semibold text-[var(--csc-muted)] lg:w-16"
                        >
                            Domain
                        </span>
                        <div className="-mx-1 flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 lg:mx-0">
                            <DomainTab
                                label="All"
                                count={topics.length}
                                selected={selectedDomain === allOption}
                                onSelect={() => setSelectedDomain(allOption)}
                            />
                            {domains.map((domain) => (
                                <DomainTab
                                    key={domain.domainKey}
                                    label={domain.name}
                                    count={DOMAIN_COUNTS[domain.domainKey]}
                                    selected={selectedDomain === domain.domainKey}
                                    onSelect={() => setSelectedDomain(domain.domainKey)}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-[var(--csc-line)] pt-5 sm:grid-cols-3">
                    <label className="flex min-w-0 flex-col gap-1.5">
                        <span className="text-xs font-semibold text-[var(--csc-muted)]">
                            Difficulty
                        </span>
                        <span className="relative block">
                            <select
                                value={difficulty}
                                onChange={(event) =>
                                    setDifficulty(event.target.value as DifficultyFilter)
                                }
                                className={SELECT_CLASS}
                            >
                                {DIFFICULTY_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--csc-muted)]"
                                aria-hidden="true"
                            />
                        </span>
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                        <span className="text-xs font-semibold text-[var(--csc-muted)]">
                            Max time
                        </span>
                        <span className="relative block">
                            <select
                                value={maxMinutes}
                                onChange={(event) =>
                                    setMaxMinutes(event.target.value as TimeFilter)
                                }
                                className={SELECT_CLASS}
                            >
                                {TIME_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--csc-muted)]"
                                aria-hidden="true"
                            />
                        </span>
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                        <span className="text-xs font-semibold text-[var(--csc-muted)]">Sort</span>
                        <span className="relative block">
                            <select
                                value={sort}
                                onChange={(event) => setSort(event.target.value as SortOption)}
                                className={SELECT_CLASS}
                            >
                                {SORT_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--csc-muted)]"
                                aria-hidden="true"
                            />
                        </span>
                    </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--csc-line)] pt-4">
                    <p className="text-sm text-[var(--csc-muted)]" aria-live="polite">
                        Showing{" "}
                        <span className="font-semibold text-foreground tabular-nums">
                            {filteredTopics.length}
                        </span>{" "}
                        of {topics.length} topics
                    </p>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                        <input
                            type="checkbox"
                            checked={liveOnly}
                            onChange={event => setLiveOnly(event.target.checked)}
                            className="focus-ring size-4 accent-[var(--csc-accent)]"
                        />
                        Live topics only
                    </label>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="focus-ring inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md text-sm font-semibold text-foreground underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-accent)]"
                        >
                            <X aria-hidden="true" className="h-3.5 w-3.5" />
                            Clear filters
                        </button>
                    )}
                </div>
            </section>

            {filteredTopics.length > 0 ? (
                <ul aria-label="Topics" className="mt-8 border-t border-[var(--csc-line)] md:mt-10">
                    {filteredTopics.map((topic) => {
                        const isLive = topic.status === "active";
                        const domain = DOMAIN_BY_KEY.get(topic.domain);
                        const matchedViaAlias =
                            selectedDomain !== allOption &&
                            topic.domain !== selectedDomain &&
                            Boolean(topic.crossListedDomains?.includes(selectedDomain));
                        const crossListedInDomain = matchedViaAlias
                            ? DOMAIN_BY_KEY.get(selectedDomain)
                            : undefined;

                        return (
                            <li key={topic.catalogId} className="border-b border-[var(--csc-line)]">
                                <Link
                                    href={topic.canonicalPath}
                                    className="focus-ring group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-sm py-4 sm:gap-x-6 sm:py-5"
                                >
                                    <div className="min-w-0">
                                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--csc-muted)]">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                                        domain?.color ?? "bg-[var(--csc-muted)]",
                                                    )}
                                                />
                                                {domain?.name ?? topic.domain}
                                            </span>
                                            {crossListedInDomain && (
                                                <span>
                                                    · cross-listed in {crossListedInDomain.name}
                                                </span>
                                            )}
                                        </p>
                                        <h2 className="mt-1.5 break-words text-[1.12rem] font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-[1.32rem]">
                                            {topic.name}
                                        </h2>
                                        {isLive && (
                                            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[var(--csc-muted)]">
                                                {topic.shortDescription}
                                            </p>
                                        )}
                                        <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--csc-muted)]">
                                            <span className="capitalize">{topic.difficulty}</span>
                                            <span aria-hidden="true">·</span>
                                            <span>{topic.estimatedMinutes} min</span>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        "h-1.5 w-1.5 rounded-full",
                                                        isLive
                                                            ? "bg-emerald-600 dark:bg-emerald-400"
                                                            : "bg-[var(--csc-line-strong)]",
                                                    )}
                                                />
                                                {isLive ? "Live" : "Planned"}
                                            </span>
                                        </p>
                                    </div>
                                    <span
                                        aria-hidden="true"
                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] text-[var(--csc-muted)] transition-all duration-300 group-hover:border-transparent group-hover:bg-[var(--csc-accent)] group-hover:text-[var(--csc-accent-ink)] group-focus-visible:border-transparent group-focus-visible:bg-[var(--csc-accent)] group-focus-visible:text-[var(--csc-accent-ink)]"
                                    >
                                        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <div className="mt-8 flex flex-col items-center justify-center py-16 text-center sm:py-24 md:mt-10">
                    <span
                        aria-hidden="true"
                        className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--csc-line)] text-[var(--csc-muted)]"
                    >
                        <SearchX className="h-5 w-5" />
                    </span>
                    <p className="display mt-5 text-2xl font-extrabold tracking-[-0.04em] text-foreground">
                        Nothing matches those filters
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-[var(--csc-muted)]">
                        No topics found. Try a different search or domain filter.
                    </p>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="csc-btn csc-btn-ghost mt-6 h-11 min-h-0 px-5 text-xs"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                            Clear filters
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

function DomainTab({
    label,
    count,
    selected,
    onSelect,
}: {
    label: string;
    count: number;
    selected: boolean;
    onSelect: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className={cn(
                "focus-ring relative inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-md px-2.5 py-2 text-left text-sm leading-tight transition-colors",
                selected
                    ? "font-semibold text-foreground"
                    : "font-medium text-[var(--csc-muted)] hover:text-foreground",
            )}
        >
            <span>{label}</span>
            <span
                aria-hidden="true"
                className="font-mono text-[10px] tabular-nums text-[var(--csc-muted)]"
            >
                {count}
            </span>
            <span className="sr-only">({count} topics)</span>
            {selected && (
                <span
                    aria-hidden="true"
                    className="absolute inset-x-2.5 -bottom-[5px] h-[2px] rounded-full bg-primary"
                />
            )}
        </button>
    );
}
