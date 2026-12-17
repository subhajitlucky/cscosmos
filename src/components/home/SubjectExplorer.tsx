'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Boxes,
  BrainCircuit,
  Code2,
  Cpu,
  HardDrive,
  Layers,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { domains, domainPath, type Domain, type DomainKey } from '@/data/domains';
import { topics } from '@/data/topics';
import { SubjectDoodle } from './SubjectDoodle';

const DOMAIN_ICONS: Record<DomainKey, LucideIcon> = {
  fullstack: Code2,
  dsa: HardDrive,
  web3: Blocks,
  security: ShieldCheck,
  ai: BrainCircuit,
  corecs: Cpu,
  devops: Boxes,
  advanced: Layers,
};

const PALETTES: Record<DomainKey, { accent: string }> = {
  fullstack: { accent: '#8ea2ff' },
  dsa: { accent: '#63e6be' },
  web3: { accent: '#c4a6ff' },
  security: { accent: '#ff9ab3' },
  ai: { accent: '#ffd166' },
  corecs: { accent: '#7de3ff' },
  devops: { accent: '#ffb38a' },
  advanced: { accent: '#d9ff7a' },
};

function domainTopics(domain: Domain) {
  return topics.filter(
    (topic) =>
      topic.domain === domain.domainKey ||
      topic.crossListedDomains?.includes(domain.domainKey)
  );
}

export function SubjectExplorer() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = domains[selectedIndex] ?? domains[0];
  const palette = PALETTES[selected.domainKey];
  const Icon = DOMAIN_ICONS[selected.domainKey];
  const allTopics = domainTopics(selected);
  const liveTopics = allTopics.filter((topic) => topic.status === 'active');
  const previewTopics = (liveTopics.length > 0 ? liveTopics : allTopics).slice(0, 3);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.04fr] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-1" role="group" aria-label="Browse subjects">
        {domains.map((domain, index) => {
          const active = index === selectedIndex;
          const domainPalette = PALETTES[domain.domainKey];
          const live = domainTopics(domain).filter((topic) => topic.status === 'active').length;
          return (
            <button
              key={domain.domainKey}
              type="button"
              aria-pressed={active}
              aria-controls="subject-preview"
              onClick={() => setSelectedIndex(index)}
              onMouseEnter={() => setSelectedIndex(index)}
              onFocus={() => setSelectedIndex(index)}
              className={`group flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-200 sm:gap-4 sm:px-5 sm:py-3.5 ${
                active
                  ? 'border-[var(--csc-line-strong)] bg-[var(--csc-glass-hover)]'
                  : 'border-transparent hover:border-[var(--csc-line)] hover:bg-[var(--csc-glass-hover)]'
              }`}
            >
              <span className="w-5 shrink-0 font-mono text-[10px] font-bold text-[var(--csc-muted)]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span
                className={`display min-w-0 flex-1 text-left text-[clamp(1.35rem,2.35vw,2.05rem)] leading-none tracking-[-0.04em] transition-all duration-200 ${
                  active
                    ? 'text-[var(--csc-accent-2)]'
                    : 'text-[var(--csc-ink)] opacity-60 group-hover:opacity-100'
                }`}
              >
                {domain.name}
              </span>
              <span className="hidden shrink-0 items-center gap-2 text-[11px] font-bold text-[var(--csc-muted)] sm:flex">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: active ? domainPalette.accent : 'var(--csc-line-strong)' }}
                  aria-hidden="true"
                />
                {live} live
              </span>
              <ArrowUpRight
                className={`h-4 w-4 shrink-0 transition-all duration-200 ${
                  active
                    ? 'text-[var(--csc-highlight)]'
                    : 'text-[var(--csc-muted)] opacity-40 group-hover:opacity-100'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <div
        id="subject-preview"
        key={selected.domainKey}
        className="csc-glass csc-rise relative flex min-h-[26rem] flex-col overflow-hidden rounded-[28px] p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -right-3 h-40 w-52 origin-bottom-right scale-[1.7] text-[var(--csc-ink)] opacity-[0.09]"
          style={{ color: palette.accent }}
        >
          <SubjectDoodle kind={selected.domainKey} />
        </div>

        <div className="relative flex items-center justify-between gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 shadow-[0_12px_32px_-12px_var(--csc-accent)]"
            style={{ backgroundColor: `${palette.accent}26`, color: palette.accent }}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--csc-muted)]">
            Track {String(selectedIndex + 1).padStart(2, '0')} / 08 · {liveTopics.length} live
          </span>
        </div>

        <h3 className="display relative mt-6 max-w-[15ch] text-[clamp(2rem,4.1vw,3.25rem)] leading-[0.98] tracking-[-0.045em] text-[var(--csc-ink)]">
          {selected.name}
        </h3>
        <p className="relative mt-3 max-w-md text-sm leading-relaxed text-[var(--csc-muted)]">
          {selected.description}
        </p>

        <div className="relative mt-7 border-t border-[var(--csc-line)]">
          {previewTopics.map((topic) => (
            <Link
              key={topic.slug}
              href={topic.canonicalPath}
              className="group flex items-center justify-between gap-3 border-b border-[var(--csc-line)] py-3 text-sm font-bold text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]"
            >
              <span className="min-w-0 truncate">{topic.name}</span>
              <span className="flex shrink-0 items-center gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
                {topic.status === 'active' ? (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: palette.accent }} aria-hidden="true" />
                    Live
                  </>
                ) : (
                  'Planned'
                )}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <Link
          href={domainPath(selected.domainKey)}
          className="csc-btn csc-btn-primary relative mt-7 w-fit"
        >
          Explore {selected.name.split(' ')[0]}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
