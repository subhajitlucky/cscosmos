'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Github, Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { GlobalSearchTrigger } from "./GlobalSearch";
import { Logo } from "./Logo";
import { cn } from "../lib/utils";
import { siteConfig } from "../config/site";

type PrimaryLink = {
    href: string;
    label: string;
};

const PRIMARY_LINKS: PrimaryLink[] = [
    { href: "/topics", label: "Topics" },
    { href: "/atlas", label: "Atlas" },
    { href: "/arena", label: "Arena" },
    { href: "/mastery", label: "Mastery" },
    { href: "/assessments", label: "Assessments" },
    { href: "/revision", label: "Revision" },
    { href: "/notes", label: "Notes" },
    { href: "/progress", label: "Progress" },
];

const SECONDARY_LINKS: PrimaryLink[] = [
    { href: "/calibrate", label: "Calibration" },
    { href: "/mock-interview/studio", label: "Interview Studio" },
    { href: "/rooms", label: "Study Rooms" },
    { href: "/portfolio", label: "Skill Portfolio" },
    { href: "/workspaces", label: "Workspaces" },
    { href: "/interview", label: "Interview Prep" },
    { href: "/about", label: "About" },
    { href: "/support", label: "Support" },
];

export function Navbar() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    const isActive = (path: string) =>
        pathname === path || (pathname?.startsWith(`${path}/`) ?? false);

    return (
        <>
            <nav
                aria-label="Primary"
                className="site-navbar sticky top-0 z-50 w-full"
            >
                <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-3 px-5 sm:px-8 xl:h-[72px]">
                    <Link
                        href="/"
                        onClick={() => setOpen(false)}
                        aria-label="CSCosmos home"
                        className="group inline-flex shrink-0 items-center rounded-full focus-ring"
                    >
                        <Logo
                            markClassName="h-9 w-9 transition-transform duration-500 group-hover:rotate-[-18deg]"
                            wordmarkClassName="text-[19px] tracking-[-0.05em]"
                        />
                    </Link>

                    <div className="hidden flex-1 items-center justify-center xl:flex">
                        {PRIMARY_LINKS.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                aria-current={isActive(link.href) ? "page" : undefined}
                                className="csc-nav-link"
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <div className="site-search-trigger flex items-center">
                            <GlobalSearchTrigger onOpen={() => setOpen(false)} />
                        </div>
                        <a
                            href={siteConfig.links.github}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="CSCosmos on GitHub (opens in a new tab)"
                            className="hidden h-10 w-10 items-center justify-center rounded-full border border-[var(--csc-line)] text-[var(--csc-muted)] transition-colors hover:border-[var(--csc-line-strong)] hover:text-[var(--csc-ink)] focus-ring sm:inline-flex"
                        >
                            <Github className="h-4 w-4" aria-hidden="true" />
                        </a>
                        <div className="site-theme-toggle flex items-center">
                            <ThemeToggle />
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen((value) => !value)}
                            className={cn(
                                "inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors focus-ring xl:hidden",
                                open
                                    ? "border-[var(--csc-accent)] bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                                    : "border-[var(--csc-line)] text-[var(--csc-ink)] hover:border-[var(--csc-line-strong)]"
                            )}
                            aria-expanded={open}
                            aria-controls="mobile-nav"
                            aria-label={open ? "Close menu" : "Open menu"}
                        >
                            {open ? (
                                <X className="h-5 w-5" aria-hidden="true" />
                            ) : (
                                <Menu className="h-5 w-5" aria-hidden="true" />
                            )}
                        </button>
                    </div>
                </div>

                {open && (
                    <>
                        <button
                            type="button"
                            tabIndex={-1}
                            aria-hidden="true"
                            onClick={() => setOpen(false)}
                            className="fixed inset-0 top-16 z-30 cursor-default bg-black/45 backdrop-blur-sm motion-safe:animate-[csc-fade_180ms_ease-out] xl:hidden"
                        />
                        <div
                            id="mobile-nav"
                            className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto border-t border-[var(--csc-line)] bg-[var(--csc-bg)]/95 px-5 py-6 backdrop-blur-2xl motion-safe:animate-[csc-rise_320ms_cubic-bezier(0.16,1,0.3,1)] sm:px-8 xl:hidden"
                        >
                            <div className="mx-auto w-full max-w-3xl pb-10">
                                <p className="csc-kicker">Explore CSCosmos</p>
                                <div className="mt-5 divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)]">
                                    {PRIMARY_LINKS.map((link, index) => {
                                        const active = isActive(link.href);
                                        return (
                                            <Link
                                                key={link.href}
                                                href={link.href}
                                                onClick={() => setOpen(false)}
                                                aria-current={active ? "page" : undefined}
                                                className="group flex items-center justify-between gap-4 py-4 focus-ring"
                                            >
                                                <span className="flex min-w-0 items-baseline gap-4">
                                                    <span
                                                        aria-hidden="true"
                                                        className="w-6 shrink-0 font-mono text-[10px] text-[var(--csc-muted)]"
                                                    >
                                                        {String(index + 1).padStart(2, "0")}
                                                    </span>
                                                    <span
                                                        className={cn(
                                                            "display text-[1.8rem] font-bold leading-none transition-colors sm:text-4xl",
                                                            active
                                                                ? "text-[var(--csc-accent)]"
                                                                : "text-[var(--csc-ink)] group-hover:text-[var(--csc-accent)]"
                                                        )}
                                                    >
                                                        {link.label}
                                                    </span>
                                                </span>
                                                <ArrowUpRight
                                                    className="h-5 w-5 shrink-0 text-[var(--csc-muted)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--csc-accent)]"
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        );
                                    })}
                                </div>
                                <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
                                    {SECONDARY_LINKS.map((link) => (
                                        <Link
                                            key={link.href}
                                            href={link.href}
                                            onClick={() => setOpen(false)}
                                            className="text-sm font-medium text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)] focus-ring"
                                        >
                                            {link.label}
                                        </Link>
                                    ))}
                                    <a
                                        href={siteConfig.links.github}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-sm font-medium text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)]"
                                    >
                                        GitHub
                                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </nav>
        </>
    );
}
