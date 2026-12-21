'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Container, Menu, Moon, Sun, Terminal, X } from 'lucide-react';
import { useTheme } from '@/context/useTheme';

const BASE = '/devops/dockercosmos';

const NAV = [
  { href: `${BASE}/learn`, label: 'Manual', code: '01' },
  { href: `${BASE}/concepts`, label: 'Parts index', code: '02' },
  { href: `${BASE}/labs`, label: 'Test bays', code: '03' },
  { href: `${BASE}/problems`, label: 'Breakdowns', code: '04' },
  { href: `${BASE}/cheatsheet`, label: 'Recipes', code: '05' },
] as const;

function active(pathname: string | null, href: string) {
  return Boolean(pathname && (pathname === href || pathname.startsWith(`${href}/`)));
}

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="dd-nav">
      <div className="dd-nav-stripe" aria-hidden="true" />
      <div className="dd-nav-inner">
        <Link href={BASE} className="dd-brand">
          <span className="dd-brand-mark" aria-hidden="true"><Container className="h-5 w-5" /></span>
          <span className="dd-brand-copy">
            <strong>DockerCosmos</strong>
            <small>Container engineering manual</small>
          </span>
        </Link>

        <nav className="dd-nav-tabs" aria-label="DockerCosmos manual sections">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`dd-nav-tab${active(pathname, item.href) ? ' is-active' : ''}`}
              aria-current={active(pathname, item.href) ? 'page' : undefined}
            >
              <span>{item.code}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="dd-nav-right">
          <Link href={`${BASE}/playground`} className="dd-nav-cli">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CLI</span>
          </Link>
          <button
            type="button"
            className="dd-icon-btn"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={isDark}
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="dd-mobile-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="dockercosmos-mobile-nav"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="dockercosmos-mobile-nav" className="dd-mobile-panel">
          <nav aria-label="DockerCosmos mobile">
            <Link href={BASE} className="dd-mobile-link" onClick={() => setOpen(false)}>
              <span>00</span> Cover
            </Link>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="dd-mobile-link"
                aria-current={active(pathname, item.href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                <span>{item.code}</span> {item.label}
              </Link>
            ))}
            <Link href={`${BASE}/playground`} className="dd-mobile-link" onClick={() => setOpen(false)}>
              <span>06</span> Docker CLI bench
            </Link>
            <Link href={`${BASE}/flashcards`} className="dd-mobile-link" onClick={() => setOpen(false)}>
              <span>07</span> Cargo tag cards
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
