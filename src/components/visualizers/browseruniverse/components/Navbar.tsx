'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Rocket, ArrowLeft, Menu, X } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { cn } from '../utils/cn';

const links = [
  { href: '/browseruniverse', label: 'Home' },
  { href: '/browseruniverse/learn', label: 'Learn' },
  { href: '/browseruniverse/topics', label: 'Topics' },
  { href: '/browseruniverse/tour', label: 'Tour' },
  { href: '/browseruniverse/sandbox', label: 'Sandbox' },
  { href: '/browseruniverse/problems', label: 'Practice' },
  { href: '/browseruniverse/about', label: 'About' },
];

function NavItem({
  href,
  label,
  pathname,
  onNavigate,
}: {
  href: string;
  label: string;
  pathname: string;
  onNavigate?: () => void;
}) {
  const isActive =
    href === '/browseruniverse'
      ? pathname === '/browseruniverse' || pathname === '/fullstack/browseruniverse'
      : pathname.startsWith(href) || pathname.includes(href.replace('/browseruniverse', '/fullstack/browseruniverse'));
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
        isActive
          ? 'bu-bg-accent-20 text-[var(--bu-accent-soft)]'
          : 'text-[var(--bu-text-secondary)] hover:text-[var(--bu-text)]',
      )}
    >
      {label}
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname() || '';
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--bu-border)] bg-[var(--bu-base-80)] backdrop-blur">
      <div className="page-container flex items-center justify-between gap-3 py-3 sm:py-4">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Link
            href="/topics"
            className="flex items-center gap-1.5 rounded-full border border-[var(--bu-border)] bg-[var(--bu-surface)] px-2.5 py-1 text-xs font-medium text-[var(--bu-text-secondary)] transition-colors hover:text-[var(--bu-text)]"
            title="Return to CSCosmos Hub"
          >
            <ArrowLeft size={13} />
            <span className="hidden sm:inline">CSCosmos</span>
          </Link>

          <Link
            href="/browseruniverse"
            className="flex items-center gap-2 rounded-full border border-[var(--bu-border-subtle)] bg-[var(--bu-surface)] px-3 py-1"
          >
            <Rocket className="text-[var(--bu-accent-blue)]" size={18} />
            <span className="truncate text-sm font-semibold text-[var(--bu-text)]">BrowserUniverse</span>
          </Link>
          <span className="hidden text-[11px] uppercase tracking-[0.2rem] text-[var(--bu-text-muted)] xl:inline">
            DOM &amp; Internals
          </span>
        </div>

        <nav aria-label="Primary" className="hidden items-center gap-1 rounded-full border border-[var(--bu-border)] bg-[var(--bu-surface)] px-2 py-1 lg:flex">
          {links.map((link) => (
            <NavItem key={link.href} {...link} pathname={pathname} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="browseruniverse-mobile-nav"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--bu-border)] bg-[var(--bu-surface)] text-[var(--bu-text)] transition-colors hover:border-[var(--bu-accent-blue)] lg:hidden"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="browseruniverse-mobile-nav"
          className="border-t border-[var(--bu-border)] bg-[var(--bu-surface)] lg:hidden"
        >
          <nav aria-label="Mobile" className="page-container grid grid-cols-2 gap-2 py-3">
            {links.map((link) => {
              const isActive =
                link.href === '/browseruniverse'
                  ? pathname === '/browseruniverse'
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-10 items-center rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-[var(--bu-accent-blue)] bu-bg-blue-10 text-[var(--bu-text)]'
                      : 'border-[var(--bu-border)] text-[var(--bu-text-secondary)] hover:text-[var(--bu-text)]',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
