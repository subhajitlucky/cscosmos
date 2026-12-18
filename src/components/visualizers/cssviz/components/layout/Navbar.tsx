'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Menu, X } from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';
import { cn } from '../../utils/cn';

const BASE = '/fullstack/css-cosmos';

const links = [
  { href: `${BASE}`, label: 'Home' },
  { href: `${BASE}/concepts`, label: 'Concepts' },
  { href: `${BASE}/lab`, label: 'CSS Lab' },
  { href: `${BASE}/problems`, label: 'Challenges (100 Qs)' },
];

const Navbar = () => {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isLinkActive = (href: string) => {
    const normPath = (pathname || '').replace(/^\/fullstack/, '');
    const normHref = href.replace(/^\/fullstack/, '');
    return normHref === '/css-cosmos' ? normPath === '/css-cosmos' : normPath.startsWith(normHref);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur-xl transition-colors duration-300">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/topics"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>CSCosmos</span>
          </Link>
          <Link
            href={BASE}
            className="group flex items-center gap-2.5 rounded-xl text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="grid h-10 w-10 shrink-0 grid-cols-2 gap-0.5 rounded-2xl bg-slate-950 p-1.5" aria-hidden="true">
              <span className="rounded-sm bg-amber-300" />
              <span className="rounded-sm bg-rose-500" />
              <span className="rounded-sm bg-emerald-400" />
              <span className="rounded-sm bg-indigo-400" />
            </span>
            <span className="min-w-0">
              <span className="csscosmos-display block text-lg font-extrabold leading-tight tracking-tight sm:text-xl">
                CSS<span className="text-primary">Cosmos</span>
              </span>
              <span className="hidden text-[10px] font-bold uppercase tracking-widest text-muted-foreground -mt-0.5 sm:block">
                CSS Universe
              </span>
            </span>
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-2xl border border-border bg-muted/60 p-1.5 text-sm lg:flex"
        >
          {links.map((link) => {
            const isActive = isLinkActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isActive
                    ? 'bg-primary font-bold text-primary-foreground'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground',
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href={`${BASE}/lab`}
            className="hidden items-center rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
          >
            Open Lab
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-full border border-border bg-muted p-2.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="csscosmos-mobile-nav"
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="csscosmos-mobile-nav"
          aria-label="Mobile primary"
          className="border-b border-border bg-background px-4 py-4 lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {links.map((link) => {
              const isActive = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {link.label}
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
