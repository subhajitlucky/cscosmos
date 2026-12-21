'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  BookOpen,
  CircleCheck,
  Compass,
  FlaskConical,
  Menu,
  Moon,
  Radar,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useTheme } from '@/context/useTheme';

const BASE = '/devops/k8scosmos';

const NAV_ITEMS = [
  { href: `${BASE}/learn`, label: 'Path', icon: Compass },
  { href: `${BASE}/concepts`, label: 'Dossiers', icon: BookOpen },
  { href: `${BASE}/labs`, label: 'Labs', icon: FlaskConical },
  { href: `${BASE}/problems`, label: 'Incidents', icon: CircleCheck },
  { href: `${BASE}/cheatsheet`, label: 'Runbook', icon: Terminal },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === BASE) return pathname === BASE;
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
    <header className="k8-nav">
      <div className="k8-nav-inner">
        <Link href={BASE} className="k8-brand">
          <span className="k8-brand-mark" aria-hidden="true">
            <Radar className="h-5 w-5" />
          </span>
          <span className="k8-brand-copy">
            <strong>K8sCosmos</strong>
            <span>Cluster Control</span>
          </span>
        </Link>

        <nav className="k8-nav-links" aria-label="K8sCosmos primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`k8-nav-link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="k8-nav-right">
          <Link href={`${BASE}/playground`} className="k8-nav-terminal">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>kubectl</span>
          </Link>
          <button
            type="button"
            className="k8-icon-btn"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={isDark}
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="k8-mobile-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="k8-mobile-nav"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="k8-mobile-nav" className="k8-mobile-panel">
          <nav aria-label="K8sCosmos mobile">
            <Link href={BASE} className="k8-mobile-link" onClick={() => setMenuOpen(false)}>
              <Radar className="h-4 w-4" aria-hidden="true" />
              Control room
            </Link>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="k8-mobile-link"
                  aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            <Link href={`${BASE}/playground`} className="k8-mobile-link" onClick={() => setMenuOpen(false)}>
              <Terminal className="h-4 w-4" aria-hidden="true" />
              kubectl sandbox
            </Link>
            <Link href={`${BASE}/flashcards`} className="k8-mobile-link" onClick={() => setMenuOpen(false)}>
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              Flash cards
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
