'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Code2, BookOpen, Terminal, Trophy, Sun, Moon, Menu, X, ArrowLeft } from 'lucide-react';
import clsx from 'clsx';
import { useTheme as useCSCosmosTheme } from '@/context/useTheme';
import { BASE } from '../../constants';

const NavLink = ({ href, icon: Icon, children, onClick }) => {
    const pathname = usePathname();
    const isActive = href === BASE
        ? (pathname === BASE || pathname === '/html-cosmos')
        : (pathname.startsWith(href) || pathname.startsWith(href.replace(BASE, '/html-cosmos')));

    return (
        <Link
            href={href}
            onClick={onClick}
            aria-current={isActive ? 'page' : undefined}
            className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-card'
            )}
        >
            <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>{children}</span>
        </Link>
    );
};

export default function Navbar() {
    const pathname = usePathname();
    const [isMenuOpen, setIsMenuOpen] = React.useState(false);
    const [mounted, setMounted] = React.useState(false);
    const { theme, setTheme } = useCSCosmosTheme();

    React.useEffect(() => {
        setMounted(true);
    }, []);

    React.useEffect(() => {
        setIsMenuOpen(false);
    }, [pathname]);

    const isDark = mounted
        ? (theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches))
        : false;

    const toggleTheme = () => {
        setTheme(isDark ? 'light' : 'dark');
    };

    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        href="/topics"
                        className="hidden sm:inline-flex text-xs font-semibold text-muted-foreground hover:text-foreground items-center gap-1.5 bg-muted border border-border px-3 py-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        <ArrowLeft size={14} aria-hidden="true" />
                        <span>CSCosmos</span>
                    </Link>
                    <Link
                        href={BASE}
                        className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                    >
                        <span className="w-10 h-10 rounded-xl bg-[#C2410C] flex items-center justify-center shrink-0">
                            <Code2 className="text-white" size={22} strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                            <span className="block font-extrabold text-lg sm:text-xl tracking-tight leading-tight text-foreground">
                                HTML<span className="text-primary">Cosmos</span>
                            </span>
                            <span className="hidden sm:block text-[10px] uppercase font-bold tracking-widest text-muted-foreground -mt-0.5">
                                Accessibility &amp; Semantics
                            </span>
                        </span>
                    </Link>
                </div>

                <nav aria-label="Primary" className="hidden md:flex items-center gap-1 bg-muted/60 p-1.5 rounded-full border border-border">
                    <NavLink href={`${BASE}/learn`} icon={BookOpen}>Learn</NavLink>
                    <NavLink href={`${BASE}/playground`} icon={Terminal}>Playground</NavLink>
                    <NavLink href={`${BASE}/problems`} icon={Trophy}>Problems</NavLink>
                </nav>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="p-2.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                        title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                    >
                        {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => setIsMenuOpen((open) => !open)}
                        className="md:hidden p-2.5 rounded-full text-muted-foreground hover:text-foreground bg-muted border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={isMenuOpen}
                        aria-controls="htmlcosmos-mobile-nav"
                    >
                        {isMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {isMenuOpen && (
                <nav
                    id="htmlcosmos-mobile-nav"
                    aria-label="Mobile primary"
                    className="md:hidden bg-background border-b border-border px-4 py-4 flex flex-col gap-2"
                >
                    <NavLink href={`${BASE}/learn`} icon={BookOpen} onClick={() => setIsMenuOpen(false)}>Learn</NavLink>
                    <NavLink href={`${BASE}/playground`} icon={Terminal} onClick={() => setIsMenuOpen(false)}>Playground</NavLink>
                    <NavLink href={`${BASE}/problems`} icon={Trophy} onClick={() => setIsMenuOpen(false)}>Problems</NavLink>
                </nav>
            )}
        </header>
    );
}
