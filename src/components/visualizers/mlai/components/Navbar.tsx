'use client';

import { useEffect, useRef, useState } from 'react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  FlaskConical,
  GraduationCap,
  Home,
  Menu,
  Moon,
  NotebookPen,
  ShieldAlert,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useTheme } from '@/context/useTheme';
import { cn } from '@/lib/utils';
import { MLAI_BASE as BASE_PATH } from '../lib/routes';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/learn', label: 'Path', icon: GraduationCap },
  { href: '/concepts', label: 'Curriculum', icon: BookOpen },
  { href: '/labs', label: 'Labs', icon: FlaskConical },
  { href: '/problems', label: 'Incidents', icon: ShieldAlert },
  { href: '/flashcards', label: 'Recall', icon: NotebookPen },
  { href: '/cheatsheet', label: 'Recipes', icon: Terminal },
] as const;

function relativePath(pathname: string | null): string {
  if (!pathname) return '/';
  if (pathname.startsWith(BASE_PATH)) {
    return pathname.slice(BASE_PATH.length) || '/';
  }
  return pathname;
}

function isActive(pathname: string | null, href: string): boolean {
  const rel = relativePath(pathname);
  if (href === '/') return rel === '/' || rel === '';
  return rel === href || rel.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="ml-nav">
      <nav className="ml-container ml-nav-inner" aria-label="MLAI Works primary">
        <NextLink href={BASE_PATH} className="ml-brand">
          <span className="ml-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
              <path
                d="M4 5v15h16"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M6.5 8.2c3.8-.4 6.8 1 8.8 3.8 1.5 2 2.5 4.2 3 5.6"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <circle cx="19" cy="18.4" r="1.8" fill="currentColor" />
            </svg>
          </span>
          <span className="ml-brand-copy">
            <strong>MLAI Works</strong>
            <span>ML / AI Engineering</span>
          </span>
        </NextLink>

        <div className="ml-nav-links">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <NextLink
                key={item.href}
                href={`${BASE_PATH}${item.href === '/' ? '' : item.href}`}
                className={cn('ml-nav-link', active && 'is-active')}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </NextLink>
            );
          })}
        </div>

        <div className="ml-nav-right">
          <button
            type="button"
            className="ml-icon-btn"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            ref={toggleRef}
            type="button"
            className="ml-icon-btn ml-mobile-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="mlai-mobile-nav"
          >
            {open ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mlai-mobile-nav" className="ml-mobile-menu">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <NextLink
                key={item.href}
                href={`${BASE_PATH}${item.href === '/' ? '' : item.href}`}
                className={cn(active && 'is-active')}
                onClick={() => setOpen(false)}
                aria-current={active ? 'page' : undefined}
              >
                <span className="ml-mobile-link-main">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </span>
                {active && <span className="ml-mobile-link-mark" aria-hidden="true" />}
              </NextLink>
            );
          })}
        </div>
      )}
    </header>
  );
}
