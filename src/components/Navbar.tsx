'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { GlobalSearchTrigger } from "./GlobalSearch";
import { Logo } from "./Logo";
import {
    BookOpen,
    Github,
    HeartHandshake,
    Info,
    LineChart,
    Map,
    Menu,
    MessageSquare,
    X,
    type LucideIcon,
} from "lucide-react";
import { cn } from "../lib/utils";
import { siteConfig } from "../config/site";

type PrimaryLink = {
    href: string;
    label: string;
    icon: LucideIcon;
};

const PRIMARY_LINKS: PrimaryLink[] = [
    { href: "/topics", label: "Topics", icon: BookOpen },
    { href: "/interview", label: "Interview", icon: MessageSquare },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/progress", label: "Progress", icon: LineChart },
    { href: "/about", label: "About", icon: Info },
    { href: "/support", label: "Support", icon: HeartHandshake },
];

export function Navbar() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [open]);

    const isActive = (path: string) =>
        pathname === path || (pathname?.startsWith(`${path}/`) ?? false);

    return (
        <>
            {open && (
                <div
                    className="fixed inset-0 z-40 bg-background/65 backdrop-blur-sm animate-in fade-in-0 duration-200 motion-reduce:animate-none lg:hidden"
                    aria-hidden="true"
                    onClick={() => setOpen(false)}
                />
            )}
            <nav
                aria-label="Primary"
                className="site-navbar sticky top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70"
            >
            <div className="page-container relative flex h-16 items-center justify-between gap-2 lg:h-[4.25rem] lg:gap-3">
                <Link
                    href="/"
                    onClick={() => setOpen(false)}
                    className="group inline-flex shrink-0 items-center rounded-xl py-1 pr-1 focus-ring sm:pr-2"
                >
                    <Logo markClassName="h-8 w-8 transition-transform duration-300 group-hover:-rotate-6" />
                </Link>

                <div className="hidden flex-1 items-center justify-center lg:flex">
                    <div className="flex items-center gap-0.5 rounded-full border border-border/70 bg-secondary/35 p-1 shadow-inner">
                        {PRIMARY_LINKS.map((link) => {
                            const active = isActive(link.href);
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        "relative inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium tracking-[-0.005em] transition-all duration-200 focus-ring",
                                        active
                                            ? "bg-background text-foreground shadow-sm ring-1 ring-border/80"
                                            : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                                    )}
                                >
                                    {link.label}
                                    {active && (
                                        <span
                                            className="h-1 w-1 rounded-full bg-emerald-500"
                                            aria-hidden="true"
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <div className="site-search-trigger flex items-center">
                        <GlobalSearchTrigger onOpen={() => setOpen(false)} />
                    </div>
                    <a
                        href={siteConfig.links.github}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="CSCosmos on GitHub (opens in a new tab)"
                        className="hidden h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-secondary/30 text-muted-foreground transition-colors hover:border-border hover:bg-secondary/70 hover:text-foreground focus-ring sm:inline-flex"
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
                            "inline-flex h-11 w-11 items-center justify-center rounded-full border text-foreground transition-colors focus-ring lg:hidden",
                            open
                                ? "border-foreground/20 bg-secondary"
                                : "border-border/70 bg-secondary/30 hover:bg-secondary/70"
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
                    <div
                        id="mobile-nav"
                        className="absolute inset-x-3 top-full z-10 mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-border/80 bg-card/95 p-2.5 shadow-2xl backdrop-blur-xl animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none sm:inset-x-4 lg:hidden"
                    >
                        <p className="px-2.5 pb-2 pt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Explore CSCosmos
                        </p>
                        <div className="grid gap-1 sm:grid-cols-2">
                            {PRIMARY_LINKS.map((link) => {
                                const active = isActive(link.href);
                                const Icon = link.icon;
                                return (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        onClick={() => setOpen(false)}
                                        aria-current={active ? "page" : undefined}
                                        className={cn(
                                            "flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors focus-ring",
                                            active
                                                ? "bg-secondary/80 text-foreground"
                                                : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                                        )}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Icon className="h-4 w-4" aria-hidden="true" />
                                            {link.label}
                                        </span>
                                        {active && (
                                            <span
                                                className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300"
                                                aria-hidden="true"
                                            >
                                                Here
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                            <a
                                href={siteConfig.links.github}
                                target="_blank"
                                rel="noreferrer"
                                className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground focus-ring sm:col-span-2"
                            >
                                <span className="flex items-center gap-2.5">
                                    <Github className="h-4 w-4" aria-hidden="true" />
                                    GitHub
                                </span>
                                <span
                                    className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/80"
                                    aria-hidden="true"
                                >
                                    Open source
                                </span>
                            </a>
                        </div>
                    </div>
                </>
            )}
            </nav>
        </>
    );
}
