'use client';

import type { Topic } from "../data/topics"
import type { Domain, DomainKey } from "../data/domains"
import { ArrowRight, Lock } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { getTopicCardCopy } from "@/lib/topic-copy"

interface TopicCardProps {
    topic: Topic;
    onClick?: () => void;
    /** Set when the card surfaces via an alias tag; names the topic's home domain. */
    alsoInDomain?: Domain;
}

interface DomainAccent {
    monogram: string;
    label: string;
    tile: string;
    bar: string;
    /** Literal Tailwind classes so the JIT compiler emits them. */
    hoverBorder: string;
}

const DOMAIN_ACCENTS: Record<DomainKey, DomainAccent> = {
    fullstack: {
        monogram: "FS",
        label: "Full Stack",
        tile: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:border-blue-400/25 dark:bg-blue-400/10 dark:text-blue-300",
        bar: "bg-blue-500 dark:bg-blue-400",
        hoverBorder: "group-hover:border-blue-500/45 dark:group-hover:border-blue-400/40",
    },
    dsa: {
        monogram: "DS",
        label: "Algorithms",
        tile: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300",
        bar: "bg-emerald-500 dark:bg-emerald-400",
        hoverBorder: "group-hover:border-emerald-500/45 dark:group-hover:border-emerald-400/40",
    },
    web3: {
        monogram: "W3",
        label: "Web3",
        tile: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:border-violet-400/25 dark:bg-violet-400/10 dark:text-violet-300",
        bar: "bg-violet-500 dark:bg-violet-400",
        hoverBorder: "group-hover:border-violet-500/45 dark:group-hover:border-violet-400/40",
    },
    security: {
        monogram: "SE",
        label: "Security",
        tile: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300",
        bar: "bg-rose-500 dark:bg-rose-400",
        hoverBorder: "group-hover:border-rose-500/45 dark:group-hover:border-rose-400/40",
    },
    ai: {
        monogram: "AI",
        label: "AI",
        tile: "border-red-500/25 bg-red-500/10 text-red-700 dark:border-red-400/25 dark:bg-red-400/10 dark:text-red-300",
        bar: "bg-red-500 dark:bg-red-400",
        hoverBorder: "group-hover:border-red-500/45 dark:group-hover:border-red-400/40",
    },
    corecs: {
        monogram: "CS",
        label: "Core CS",
        tile: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300",
        bar: "bg-amber-500 dark:bg-amber-400",
        hoverBorder: "group-hover:border-amber-500/45 dark:group-hover:border-amber-400/40",
    },
    devops: {
        monogram: "DO",
        label: "DevOps",
        tile: "border-orange-500/25 bg-orange-500/10 text-orange-700 dark:border-orange-400/25 dark:bg-orange-400/10 dark:text-orange-300",
        bar: "bg-orange-500 dark:bg-orange-400",
        hoverBorder: "group-hover:border-orange-500/45 dark:group-hover:border-orange-400/40",
    },
    advanced: {
        monogram: "AD",
        label: "Advanced",
        tile: "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-400/10 dark:text-indigo-300",
        bar: "bg-indigo-500 dark:bg-indigo-400",
        hoverBorder: "group-hover:border-indigo-500/45 dark:group-hover:border-indigo-400/40",
    },
};

export function TopicCard({ topic, onClick, alsoInDomain }: TopicCardProps) {
    const isLive = topic.status === 'active';
    const targetUrl = topic.canonicalPath;
    const accent = DOMAIN_ACCENTS[topic.domain];
    const { summary } = getTopicCardCopy(topic);

    const CardContent = (
        <div
            role={onClick ? undefined : "article"}
            className={cn(
                "relative flex h-full min-h-[236px] flex-col overflow-hidden rounded-2xl border bg-card p-5 transition-[transform,border-color,box-shadow] duration-200",
                isLive
                    ? "border-border group-hover:-translate-y-0.5 group-hover:shadow-lg group-focus-visible:-translate-y-0.5 group-focus-visible:shadow-lg"
                    : "border-dashed border-border group-hover:-translate-y-0.5 group-hover:shadow-md group-focus-visible:-translate-y-0.5 group-focus-visible:shadow-md",
                accent.hoverBorder,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    "absolute inset-x-0 top-0 h-0.5",
                    isLive ? accent.bar : "bg-border",
                )}
            />

            <div className="flex items-start gap-3">
                <span
                    aria-hidden="true"
                    className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-[10px] font-bold tracking-wide",
                        accent.tile,
                    )}
                >
                    {accent.monogram}
                </span>

                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/75">
                        {accent.label}
                    </p>
                    {alsoInDomain && (
                        <span
                            className="inline-flex max-w-full items-center rounded-full border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-foreground/75"
                            title={"Cross-listed from " + alsoInDomain.name}
                        >
                            <span className="truncate">Also in {alsoInDomain.name}</span>
                        </span>
                    )}
                </div>

                {isLive ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        LIVE
                    </span>
                ) : (
                    <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-secondary/70 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground/75">
                        PLANNED
                    </span>
                )}
            </div>

            <h4 className="mt-3.5 line-clamp-2 min-h-[50px] pr-1 text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                {topic.name}
            </h4>

            <p className="mt-2 line-clamp-2 min-h-[46px] text-sm leading-relaxed text-muted-foreground">
                {summary}
            </p>

            <div className="mt-auto pt-4">
                <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3.5">
                    <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        <span>{topic.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{topic.estimatedMinutes} min</span>
                    </div>

                    {isLive ? (
                        <span
                            aria-hidden="true"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors group-hover:border-foreground/30 group-hover:bg-foreground group-hover:text-background group-focus-visible:border-foreground/30 group-focus-visible:bg-foreground group-focus-visible:text-background"
                        >
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5" />
                        </span>
                    ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-foreground/70">
                            <Lock aria-hidden="true" className="h-3 w-3" />
                            In development
                        </span>
                    )}
                </div>
            </div>
        </div>
    );

    if (onClick) {
        return (
            <div
                role="button"
                tabIndex={0}
                onClick={onClick}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onClick();
                    }
                }}
                className="group block h-full cursor-pointer rounded-2xl focus-ring"
            >
                {CardContent}
            </div>
        );
    }

    return (
        <Link href={targetUrl} className="group block h-full rounded-2xl focus-ring">
            {CardContent}
        </Link>
    );
}
