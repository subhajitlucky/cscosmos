'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FlaskConical, Menu, Moon, BadgeCheck, Sun, X } from 'lucide-react';
import { useTheme } from '@/context/useTheme';

const BASE = '/security/supplychain';

const NAV = [
  { href: `${BASE}/learn`, label: 'Custody path' },
  { href: `${BASE}/concepts`, label: 'Dossiers' },
  { href: `${BASE}/lab`, label: 'Provenance Forge' },
  { href: `${BASE}/problems`, label: 'Incident files' },
  { href: `${BASE}/cheatsheet`, label: 'Recipes' },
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
    <header className="ev-masthead">
      <div className="ev-masthead-inner">
        <div className="ev-masthead-top">
          <span>THE EVIDENCE LEDGER</span>
          <span>VOL. 04 · SBOM · SIGSTORE · SLSA</span>
          <span>FREE FOREVER · LOCAL-FIRST</span>
        </div>
        <div className="ev-masthead-main">
          <Link href={BASE} className="ev-brand">
            <span className="ev-brand-mark" aria-hidden="true"><BadgeCheck className="h-5 w-5" /></span>
            <span className="ev-brand-copy">
              <strong>Supply Chain Security</strong>
              <small>Provenance, attestations &amp; deploy-time proof</small>
            </span>
          </Link>

          <nav className="ev-nav-links" aria-label="Supply Chain Security primary">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={active(pathname, item.href) ? 'is-active' : ''}
                aria-current={active(pathname, item.href) ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ev-nav-right">
            <Link href={`${BASE}/lab`} className="ev-nav-forge">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Forge</span>
            </Link>
            <button
              type="button"
              className="ev-icon-btn"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-pressed={isDark}
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="ev-mobile-toggle"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
              aria-controls="supplychain-mobile-nav"
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div id="supplychain-mobile-nav" className="ev-mobile-panel">
          <nav aria-label="Supply Chain Security mobile">
            <Link href={BASE} className="ev-mobile-link" onClick={() => setOpen(false)}>
              <span>00</span> Front page
            </Link>
            {NAV.map((item, index) => (
              <Link
                key={item.href}
                href={item.href}
                className="ev-mobile-link"
                aria-current={active(pathname, item.href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                <span>0{index + 1}</span> {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
