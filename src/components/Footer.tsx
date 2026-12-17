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
        ],
    },
    {
        title: "Practice",
        links: [
            { href: "/mock-interview/studio", label: "Interview Studio" },
            { href: "/mock-interview", label: "Mock interview" },
            { href: "/tutor", label: "AI tutor" },
            { href: "/rooms", label: "Study Rooms" },
            { href: "/workspaces", label: "Workspaces" },
            { href: "/leaderboard", label: "Leaderboard" },
        ],
    },
    {
        title: "You",
        links: [
            { href: "/progress", label: "Progress" },
            { href: "/portfolio", label: "Skill Portfolio" },
            { href: "/roadmap", label: "Roadmap" },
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
        <footer className="relative mt-16 overflow-hidden border-t border-[var(--csc-line)]">
            <div className="mx-auto w-full max-w-[1400px] px-5 pt-14 sm:px-8 sm:pt-16">
                <div className="grid gap-12 lg:grid-cols-[1.05fr_1.8fr] lg:gap-16">
                    <div className="max-w-sm">
                        <Link
                            href="/"
                            aria-label="CSCosmos home"
                            className="inline-flex rounded-full focus-ring"
                        >
                            <Logo markClassName="h-9 w-9" wordmarkClassName="text-[19px] tracking-[-0.05em]" />
                        </Link>
                        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                            Visual, interactive deep-dives into the core of computing — for
                            engineers who want to see how the machine actually works.
                        </p>
                        <p className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--csc-accent)]" aria-hidden="true" />
                            Free &amp; open source · No paywalls
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-4">
                        {COLUMNS.map((column) => (
                            <div key={column.title}>
                                <h2 className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                                    {column.title}
                                </h2>
                                <ul className="mt-3.5 space-y-0.5">
                                    {column.links.map((link) =>
                                        link.external ? (
                                            <li key={link.href}>
                                                <a
                                                    href={link.href}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="csc-footer-link gap-1 focus-ring"
                                                >
                                                    {link.label}
                                                    <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                                                </a>
                                            </li>
                                        ) : (
                                            <li key={link.href}>
                                                <Link href={link.href} className="csc-footer-link focus-ring">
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

                <div className="mt-12 flex flex-col gap-3 border-t border-[var(--csc-line)] py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-center gap-1.5">
                        Built with
                        <Heart className="h-3 w-3 fill-[var(--csc-accent)] text-[var(--csc-accent)]" aria-hidden="true" />
                        <span className="sr-only">love</span>
                        for curious CS explorers.
                    </p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <a
                            href={siteConfig.links.github}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground focus-ring"
                        >
                            <Github className="h-3.5 w-3.5" aria-hidden="true" />
                            GitHub
                        </a>
                        <a
                            href={`${siteConfig.links.github}/blob/main/LICENSE`}
                            target="_blank"
                            rel="noreferrer"
                            className="transition-colors hover:text-foreground focus-ring"
                        >
                            MIT License
                        </a>
                        <span suppressHydrationWarning>
                            &copy; {new Date().getFullYear()} {siteConfig.name}
                        </span>
                    </div>
                </div>
            </div>

            <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden leading-[0.68]">
                <p className="display -mb-[0.18em] whitespace-nowrap text-center text-[19vw] font-extrabold tracking-[-0.09em] text-[color-mix(in_srgb,var(--csc-ink)_5%,transparent)]">
                    CSCosmos
                </p>
            </div>
        </footer>
    )
}
