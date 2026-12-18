'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme as useCSCosmosTheme } from '@/context/useTheme';
import { Moon, Sun, Menu, X, Braces, ArrowLeft } from 'lucide-react';
import { getJsvizBase } from '../constants';

const Navbar = () => {
  const { theme, setTheme } = useCSCosmosTheme();
  const pathname = usePathname() || '';
  const base = getJsvizBase(pathname);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  const effectiveTheme = mounted
    ? theme === 'system'
      ? (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : theme
    : 'dark';

  const isDark = effectiveTheme === 'dark';
  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  const navLinks = [
    { name: 'Home', path: base, match: (p) => p === base || p === '/jsviz' },
    { name: 'Learn', path: `${base}/learn`, match: (p) => p.startsWith(`${base}/learn`) || p.startsWith('/jsviz/learn') },
    { name: 'Practice', path: `${base}/practice`, match: (p) => p.startsWith(`${base}/practice`) || p.startsWith('/jsviz/practice') },
    { name: 'Playground', path: `${base}/playground`, match: (p) => p.startsWith(`${base}/playground`) || p.startsWith('/jsviz/playground') },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/topics"
            className="hidden items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>CSCosmos</span>
          </Link>
          <Link
            href={base}
            className="flex items-center gap-2.5 rounded-xl text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-lime-300">
              <Braces className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 jsviz-mono">
              <span className="block text-lg font-bold leading-tight tracking-tight sm:text-xl">
                JS<span className="text-primary">Viz</span>
              </span>
              <span className="-mt-0.5 hidden text-[10px] font-medium text-muted-foreground sm:block">
                // javascript runtime
              </span>
            </span>
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-lg border border-border bg-card p-1 text-sm md:flex"
        >
          {navLinks.map((link) => {
            const isActive = link.match(pathname);
            return (
              <Link
                key={link.name}
                href={link.path}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-primary font-bold text-primary-foreground'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full border border-border bg-card p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="rounded-full border border-border bg-muted p-2.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="jsviz-mobile-nav"
          >
            {isMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <nav
          id="jsviz-mobile-nav"
          aria-label="Mobile primary"
          className="border-b border-border bg-background px-4 py-4 md:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {navLinks.map((link) => {
              const isActive = link.match(pathname);
              return (
                <Link
                  key={link.name}
                  href={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
