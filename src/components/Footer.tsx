import Link from "next/link"
import { ArrowUpRight, Github, Heart } from "lucide-react"
import { Logo } from "./Logo"
import { siteConfig } from "../config/site"

const COLUMNS: {
    title: string
    links: { href: string; label: string; external?: boolean }[]
}[] = [
    {
        title: "Learn",
        links: [
            { href: "/topics", label: "Topics" },
            { href: "/arena", label: "Problem Arena" },
            { href: "/mastery", label: "Mastery" },
            { href: "/assessments", label: "Assessments" },
            { href: "/revision", label: "Revision Sheets" },
            { href: "/notes", label: "Notes" },
            { href: "/interview", label: "Interview" },
            { href: "/roadmap", label: "Roadmap" },
            { href: "/review", label: "Review" },
            { href: "/exercises", label: "Exercises" },
        ],
    },
    {
        title: "Practice",
        links: [
            { href: "/mock-interview/studio", label: "Interview Studio" },
            { href: "/mock-interview", label: "Mock interview" },
            { href: "/tutor", label: "AI tutor" },
            { href: "/rooms", label: "Study Rooms" },
            { href: "/leaderboard", label: "Leaderboard" },
        ],
    },
    {
        title: "Account",
        links: [
            { href: "/progress", label: "Progress" },
            { href: "/workspaces", label: "Workspaces" },
            { href: "/portfolio", label: "Skill Portfolio" },
            { href: "/bookmarks", label: "Bookmarks" },
            { href: "/login", label: "Sign in" },
        ],
    },
    {
        title: "Project",
        links: [
            { href: "/about", label: "About" },
            { href: "/developers", label: "API" },
            { href: "/support", label: "Support" },
            { href: siteConfig.links.github, label: "GitHub", external: true },
        ],
    },
]

export function Footer() {
    return (
        <footer className="site-footer relative mt-auto border-t border-border/70">
            <div
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border to-transparent"
                aria-hidden="true"
            />
            <div className="page-container py-14 sm:py-16">
                <div className="grid gap-12 lg:grid-cols-[1.15fr_2fr] lg:gap-16">
                    <div className="max-w-sm space-y-5">
                        <Link
                            href="/"
                            className="inline-flex rounded-xl focus-ring"
                        >
                            <Logo markClassName="h-8 w-8" />
                        </Link>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            {siteConfig.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-800 dark:text-emerald-300">
                                <span
                                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                                    aria-hidden="true"
                                />
                                Free &amp; open source
                            </span>
                            <span className="inline-flex items-center rounded-full border border-border/70 bg-secondary/40 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                MIT licensed
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
                        {COLUMNS.map((column) => (
                            <div key={column.title}>
                                <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                                    {column.title}
                                </h2>
                                <ul className="mt-4 space-y-1.5">
                                    {column.links.map((link) =>
                                        link.external ? (
                                            <li key={link.href}>
                                                <a
                                                    href={link.href}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex min-h-[32px] items-center gap-1 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-ring"
                                                >
                                                    {link.label}
                                                    <ArrowUpRight
                                                        className="h-3 w-3 opacity-70"
                                                        aria-hidden="true"
                                                    />
                                                </a>
                                            </li>
                                        ) : (
                                            <li key={link.href}>
                                                <Link
                                                    href={link.href}
                                                    className="inline-flex min-h-[32px] items-center rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-ring"
                                                >
                                                    {link.label}
                                                </Link>
                                            </li>
                                        )
                                    )}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-14 flex flex-col gap-4 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-center gap-1.5">
                        Built with
                        <Heart
                            className="h-3 w-3 fill-red-500 text-red-500"
                            aria-hidden="true"
                        />
                        <span className="sr-only">love</span>
                        for curious CS explorers.
                    </p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <a
                            href={siteConfig.links.github}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-ring"
                        >
                            <Github className="h-3.5 w-3.5" aria-hidden="true" />
                            GitHub
                            <ArrowUpRight
                                className="h-3 w-3 opacity-70"
                                aria-hidden="true"
                            />
                        </a>
                        <a
                            href={`${siteConfig.links.github}/blob/main/LICENSE`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-ring"
                        >
                            MIT License
                        </a>
                        <span suppressHydrationWarning>
                            &copy; {new Date().getFullYear()} {siteConfig.name}
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    )
}
