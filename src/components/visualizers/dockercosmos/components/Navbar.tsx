'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  CircleCheck,
  Compass,
  Container,
  FlaskConical,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '@/context/useTheme';

const NAV_ITEMS = [
  { href: '/dockercosmos/learn', label: 'Learn', icon: Compass },
  { href: '/dockercosmos/concepts', label: 'Concepts', icon: BookOpen },
  { href: '/dockercosmos/labs', label: 'Labs', icon: FlaskConical },
  { href: '/dockercosmos/problems', label: 'Problems', icon: CircleCheck },
  { href: '/dockercosmos/cheatsheet', label: 'Recipes', icon: BookMarked },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === '/dockercosmos') return pathname === href;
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
    <header className="dc-nav">
      <div className="dc-nav-inner">
        <div className="dc-nav-left">
          <Link href="/topics" className="dc-back-link" aria-label="Back to CSCosmos topics">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="dc-back-label">CSCosmos</span>
          </Link>

          <Link href="/dockercosmos" className="dc-brand">
            <span className="dc-brand-mark" aria-hidden="true">
              <Container className="h-5 w-5" />
            </span>
            <span className="dc-brand-text">
              <span className="dc-brand-title">DockerCosmos</span>
              <span className="dc-brand-sub">Containers · images · OCI</span>
            </span>
            <span className="dc-visually-hidden"> home</span>
          </Link>
        </div>

        <nav className="dc-nav-links" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="dc-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="dc-nav-right">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="dc-icon-btn"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={isDark}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="dc-mobile-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="dockercosmos-mobile-nav"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="dockercosmos-mobile-nav" className="dc-mobile-panel">
          <nav aria-label="Mobile primary">
            <Link
              href="/dockercosmos"
              className="dc-mobile-link"
              aria-current={pathname === '/dockercosmos' ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Container className="h-4 w-4" aria-hidden="true" />
              <span>Overview</span>
            </Link>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="dc-mobile-link"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/dockercosmos/flashcards"
              className="dc-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              <span>Flashcards</span>
            </Link>
            <Link
              href="/dockercosmos/k8s-lab"
              className="dc-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              <Container className="h-4 w-4" aria-hidden="true" />
              <span>K8s bridge</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
