'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, BookOpen, Code2, Cpu, FlaskConical, Home } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import '../styles.css';

const NAV = [
  { label: 'Overview', segment: '', icon: Home },
  { label: 'Learn', segment: '/learn', icon: BookOpen },
  { label: 'Lab', segment: '/lab', icon: FlaskConical },
  { label: 'Problems', segment: '/problems', icon: Code2 },
] as const;

export function useArchBasePath(): string {
  const pathname = usePathname() || '';
  return pathname.startsWith('/corecs/computer-architecture')
    ? '/corecs/computer-architecture'
    : '/computer-architecture';
}

export function ArchShell({ children }: { children: React.ReactNode }) {
  const basePath = useArchBasePath();
  const pathname = usePathname() || '';

  const isActive = (segment: string) => {
    if (segment === '') return pathname === basePath || pathname === '/computer-architecture';
    return pathname.includes(segment);
  };

  return (
    <div className="archviz-root flex min-h-screen flex-col">
      <header
        className="arch-shell-header sticky top-0 z-40 border-b backdrop-blur"
        style={{
          borderColor: 'var(--arch-border)',
          backgroundColor: 'color-mix(in srgb, var(--arch-bg) 88%, transparent)',
        }}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/topics"
              className="mobile-touch-square inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold"
              style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-muted)' }}
              title="Back to CSCosmos catalog"
              aria-label="Back to CSCosmos catalog"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSCosmos</span>
            </Link>

            <Link href={basePath} className="flex items-center gap-2">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg border"
                style={{
                  borderColor: 'var(--arch-primary)',
                  color: 'var(--arch-primary)',
                  backgroundColor: 'var(--arch-primary-soft)',
                }}
              >
                <Cpu className="h-4 w-4" />
              </span>
              <span className="leading-tight">
                <span className="block font-mono text-sm font-bold tracking-tight">ARCH // COSMOS</span>
                <span
                  className="block font-mono text-[10px] uppercase tracking-[0.18em]"
                  style={{ color: 'var(--arch-muted)' }}
                >
                  Pipelines to Silicon
                </span>
              </span>
            </Link>
          </div>

          <nav className="flex items-center gap-1.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.segment);
              return (
                <Link
                  key={item.segment || 'home'}
                  href={`${basePath}${item.segment}`}
                  className="mobile-touch-square inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
                  style={{
                    borderColor: active ? 'var(--arch-primary)' : 'var(--arch-border)',
                    color: active ? 'var(--arch-primary)' : 'var(--arch-muted)',
                    backgroundColor: active ? 'var(--arch-primary-soft)' : 'transparent',
                  }}
                  aria-label={item.label}
                  title={item.label}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
