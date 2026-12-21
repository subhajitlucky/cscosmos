'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  BookMarked,
  CheckCircle2,
  Compass,
  FlaskConical,
  Menu,
  Moon,
  PackageCheck,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '@/context/useTheme';

const NAV_ITEMS = [
  { href: '/supplychain/learn', label: 'Learn', icon: Compass },
  { href: '/supplychain/concepts', label: 'Concepts', icon: BookOpen },
  { href: '/supplychain/lab', label: 'Lab', icon: FlaskConical },
  { href: '/supplychain/problems', label: 'Problems', icon: CheckCircle2 },
  { href: '/supplychain/cheatsheet', label: 'Recipes', icon: BookMarked },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === '/supplychain') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isDark = resolvedTheme === 'dark';

  return (
    <header className="sc-nav">
      <div className="sc-nav-inner">
        <div className="sc-nav-left">
          <Link href="/topics" className="sc-back-link" aria-label="Back to CSCosmos topics">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sc-back-label">CSCosmos</span>
          </Link>

          <Link href="/supplychain" className="sc-brand">
            <span className="sc-brand-mark" aria-hidden="true">
              <PackageCheck className="h-5 w-5" />
            </span>
            <span className="sc-brand-text">
              <span className="sc-brand-title">Supply Chain</span>
              <span className="sc-brand-sub">Security · provenance seal</span>
            </span>
            <span className="sc-visually-hidden"> home</span>
          </Link>
        </div>

        <nav className="sc-nav-links" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="sc-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sc-nav-right">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="sc-icon-button"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={isDark}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="sc-mobile-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="supplychain-mobile-nav"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="supplychain-mobile-nav" className="sc-mobile-panel">
          <nav aria-label="Mobile primary">
            <Link href="/supplychain" className="sc-mobile-link" aria-current={pathname === '/supplychain' ? 'page' : undefined}>
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
              <span>Overview</span>
            </Link>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="sc-mobile-link"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
