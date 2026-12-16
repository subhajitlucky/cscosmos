'use client';

import { useMemo, useState } from "react";
import { SearchX, X } from "lucide-react";
import { SearchBar } from "@/components/SearchBar";
import { TopicCard } from "@/components/TopicCard";
import { topics } from "@/data/topics";
import { domains, type DomainKey } from "@/data/domains";
import type { TopicDifficulty } from "@/data/topic-meta";
import { cn } from "@/lib/utils";

const allOption = "all" as const;
type DifficultyFilter = TopicDifficulty | typeof allOption;
type TimeFilter = "all" | "30" | "60" | "90";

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
    { value: allOption, label: "All" },
    { value: "beginner", label: "Beginner" },
    { value: "intermediate", label: "Intermediate" },
    { value: "advanced", label: "Advanced" },
];

const CHIP_BASE = "focus-ring inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium leading-tight transition-colors";
const CHIP_ACTIVE = "border-primary bg-primary text-primary-foreground shadow-sm";
const CHIP_IDLE = "border-border bg-background text-foreground hover:border-foreground/25 hover:bg-secondary";

export default function AllTopicsPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedDomain, setSelectedDomain] = useState<DomainKey | typeof allOption>(allOption);
    const [difficulty, setDifficulty] = useState<DifficultyFilter>(allOption);
    const [maxMinutes, setMaxMinutes] = useState<TimeFilter>("all");

    const filteredTopics = useMemo(() => {
        return topics.filter((topic) => {
            const matchesDomain =
                selectedDomain === allOption ||
                topic.domain === selectedDomain ||
                topic.crossListedDomains?.includes(selectedDomain);
            const matchesQuery =
                topic.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                topic.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
            const matchesDifficulty = difficulty === allOption || topic.difficulty === difficulty;
            const matchesTime = maxMinutes === "all" || topic.estimatedMinutes <= Number(maxMinutes);
            return matchesDomain && matchesQuery && matchesDifficulty && matchesTime;
        });
    }, [searchQuery, selectedDomain, difficulty, maxMinutes]);

    const hasActiveFilters =
        searchQuery.length > 0 ||
        selectedDomain !== allOption ||
        difficulty !== allOption ||
        maxMinutes !== "all";

    const clearFilters = () => {
        setSearchQuery("");
        setSelectedDomain(allOption);
        setDifficulty(allOption);
        setMaxMinutes("all");
    };

    return (
        <div className="py-10 md:py-14">
            <div className="page-container space-y-8">
                <div className="space-y-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Explore
                    </p>
                    <div className="flex flex-col gap-3">
                        <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-foreground md:text-5xl">
                            All Topics
                        </h1>
                        <p className="max-w-2xl text-muted-foreground">
                            Browse the full catalog of {topics.length} interactive modules. Filter by domain and search to
                            jump straight to what you need.
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                                <span className="font-semibold text-foreground">{LIVE_TOPIC_COUNT}</span> live
                            </span>
                            <span aria-hidden="true" className="h-3 w-px bg-border" />
                            <span>
                                <span className="font-semibold text-foreground">{topics.length - LIVE_TOPIC_COUNT}</span> planned
                            </span>
                            <span aria-hidden="true" className="h-3 w-px bg-border" />
                            <span>
                                <span className="font-semibold text-foreground">{domains.length}</span> domains
                            </span>
                        </div>
                    </div>
                </div>

                <section
                    aria-label="Topic filters"
                    className="rounded-2xl border border-border bg-card"
                >
                    <div className="space-y-4 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
                            <div className="min-w-0 flex-1">
                                <SearchBar
                                    className="w-full"
                                    placeholder="Search topics by name or tag..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    aria-label="Search all topics"
                                />
                            </div>
                            <label className="flex items-center justify-between gap-3 sm:justify-start">
                                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                    Max time
                                </span>
                                <select
                                    value={maxMinutes}
                                    onChange={(event) => setMaxMinutes(event.target.value as TimeFilter)}
                                    className="focus-ring h-12 w-36 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                                >
                                    <option value="all">Any</option>
                                    <option value="30">30 min</option>
                                    <option value="60">60 min</option>
                                    <option value="90">90 min</option>
                                </select>
                            </label>
                        </div>

                        <div className="space-y-4 border-t border-border/70 pt-4">
                            <div
                                role="group"
                                aria-labelledby="domain-filter-label"
                                className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4"
                            >
                                <span
                                    id="domain-filter-label"
                                    className="shrink-0 pt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:w-20"
                                >
                                    Domain
                                </span>
                                <div className="flex min-w-0 flex-wrap gap-2">
                                    <button
                                        type="button"
                                        aria-pressed={selectedDomain === allOption}
                                        onClick={() => setSelectedDomain(allOption)}
                                        className={cn(
                                            CHIP_BASE,
                                            selectedDomain === allOption ? CHIP_ACTIVE : CHIP_IDLE,
                                        )}
                                    >
                                        <span>All</span>{" "}
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                "font-mono text-[10px] tabular-nums",
                                                selectedDomain === allOption
                                                    ? "text-primary-foreground/80"
                                                    : "text-foreground/70",
                                            )}
                                        >
                                            {topics.length}
                                        </span>
                                        <span className="sr-only">({topics.length} topics)</span>
                                    </button>
                                    {domains.map((domain) => {
                                        const isSelected = selectedDomain === domain.domainKey;
                                        return (
                                            <button
                                                key={domain.domainKey}
                                                type="button"
                                                aria-pressed={isSelected}
                                                onClick={() => setSelectedDomain(domain.domainKey)}
                                                className={cn(CHIP_BASE, isSelected ? CHIP_ACTIVE : CHIP_IDLE)}
                                            >
                                                <span className="text-left">{domain.name}</span>{" "}
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        "font-mono text-[10px] tabular-nums",
                                                        isSelected
                                                            ? "text-primary-foreground/80"
                                                            : "text-foreground/70",
                                                    )}
                                                >
                                                    {DOMAIN_COUNTS[domain.domainKey]}
                                                </span>
                                                <span className="sr-only">
                                                    ({DOMAIN_COUNTS[domain.domainKey]} topics)
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div
                                role="group"
                                aria-labelledby="difficulty-filter-label"
                                className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4"
                            >
                                <span
                                    id="difficulty-filter-label"
                                    className="shrink-0 pt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:w-20"
                                >
                                    Difficulty
                                </span>
                                <div className="flex min-w-0 flex-wrap gap-2">
                                    {DIFFICULTY_OPTIONS.map((option) => {
                                        const isSelected = difficulty === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                aria-pressed={isSelected}
                                                onClick={() => setDifficulty(option.value)}
                                                className={cn(CHIP_BASE, isSelected ? CHIP_ACTIVE : CHIP_IDLE)}
                                            >
                                                {option.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <p className="text-sm text-muted-foreground" aria-live="polite">
                            Showing {filteredTopics.length} of {topics.length} topics
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary sm:self-auto"
                            >
                                <X aria-hidden="true" className="h-3.5 w-3.5" />
                                Clear filters
                            </button>
                        )}
                    </div>
                </section>

                {filteredTopics.length > 0 ? (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                        {filteredTopics.map((topic) => {
                            const matchedViaAlias =
                                selectedDomain !== allOption &&
                                topic.domain !== selectedDomain &&
                                Boolean(topic.crossListedDomains?.includes(selectedDomain));
                            return (
                                <TopicCard
                                    key={topic.catalogId}
                                    topic={topic}
                                    alsoInDomain={
                                        matchedViaAlias
                                            ? domains.find((d) => d.domainKey === topic.domain)
                                            : undefined
                                    }
                                />
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
                        <div
                            aria-hidden="true"
                            className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-secondary/60 text-foreground/75"
                        >
                            <SearchX className="h-5 w-5" />
                        </div>
                        <p className="text-base font-semibold text-foreground">Nothing matches those filters</p>
                        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                            No topics found. Try a different search or domain filter.
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="focus-ring mt-6 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary"
                            >
                                <X aria-hidden="true" className="h-4 w-4" />
                                Clear filters
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
