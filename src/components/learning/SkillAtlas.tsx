'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  GitBranch,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import { domains, type DomainKey } from '@/data/domains';
import {
  DOMAIN_LABELS,
  composeAdaptivePath,
  type CatalogItem,
} from '@/lib/catalog';
import {
  LEARNING_EVENT,
  LEARNING_STORAGE_KEY,
  readLearningState,
  type LearningState,
} from '@/lib/local-learning';

const DOMAIN_ACCENTS: Record<DomainKey, string> = {
  fullstack: '#8ea2ff',
  dsa: '#63e6be',
  web3: '#c4a6ff',
  security: '#ff9ab3',
  ai: '#ffd166',
  corecs: '#7de3ff',
  devops: '#ffb38a',
  advanced: '#d9ff7a',
};

const DOMAIN_SHORT: Record<DomainKey, string> = {
  fullstack: 'Full Stack',
  dsa: 'DSA',
  web3: 'Web3',
  security: 'Security',
  ai: 'AI',
  corecs: 'Core CS',
  devops: 'DevOps',
  advanced: 'Advanced',
};

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 680;
const CENTER_X = VIEW_WIDTH / 2;
const CENTER_Y = VIEW_HEIGHT / 2;
const ELLIPSE_RX = 372;
const ELLIPSE_RY = 238;

const DOMAIN_ORDER: DomainKey[] = [
  'fullstack',
  'dsa',
  'corecs',
  'ai',
  'security',
  'web3',
  'devops',
  'advanced',
];

interface PositionedNode {
  item: CatalogItem;
  x: number;
  y: number;
  radius: number;
}

interface ClusterInfo {
  domain: DomainKey;
  cx: number;
  cy: number;
  total: number;
  live: number;
  spread: number;
}

function buildLayout(
  catalog: readonly CatalogItem[],
  includePlanned: boolean,
): { nodes: Map<string, PositionedNode>; clusters: ClusterInfo[] } {
  const nodes = new Map<string, PositionedNode>();
  const clusters: ClusterInfo[] = [];

  DOMAIN_ORDER.forEach((domain, domainIndex) => {
    const all = catalog.filter((item) => item.domain === domain);
    const visible = includePlanned ? all : all.filter((item) => item.status === 'active');
    const angle = -Math.PI / 2 + domainIndex * (Math.PI / 4);
    const cx = CENTER_X + Math.cos(angle) * ELLIPSE_RX;
    const cy = CENTER_Y + Math.sin(angle) * ELLIPSE_RY;
    const orderVisible = [...visible].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    const count = orderVisible.length;
    const maxSpread = count > 24 ? 78 : 62;
    const spread = count <= 1 ? 22 : Math.min(maxSpread, 32 + 8.8 * Math.sqrt(count));
    clusters.push({
      domain,
      cx,
      cy,
      total: all.length,
      live: all.filter((item) => item.status === 'active').length,
      spread,
    });

    orderVisible.forEach((item, index) => {
      const golden = 2.399963229728653;
      const nodeAngle = index * golden + domainIndex * 0.9;
      const radius = count === 1 ? 0 : Math.min(maxSpread - 4, 16 + 9.1 * Math.sqrt(index + 1));
      const x = Math.max(34, Math.min(VIEW_WIDTH - 34, cx + Math.cos(nodeAngle) * radius));
      const y = Math.max(46, Math.min(VIEW_HEIGHT - 46, cy + Math.sin(nodeAngle) * radius * 0.82));
      const size = item.status === 'active'
        ? 4.3 + Math.min(2.2, item.estimatedMinutes / 50)
        : 3;
      nodes.set(item.slug, { item, x, y, radius: size });
    });
  });

  return { nodes, clusters };
}

export function SkillAtlas({ catalog }: { catalog: CatalogItem[] }) {
  const [includePlanned, setIncludePlanned] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(() => {
    return (
      catalog.find((item) => item.slug === 'arrayviz' && item.status === 'active')?.slug ??
      catalog.find((item) => item.status === 'active')?.slug ??
      catalog[0]?.slug ??
      ''
    );
  });
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [learning, setLearning] = useState<LearningState>({ bookmarks: [], completed: [], visited: {} });
  const [mounted, setMounted] = useState(false);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const sync = () => setLearning(readLearningState());
    sync();
    setMounted(true);
    window.addEventListener(LEARNING_EVENT, sync);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === LEARNING_STORAGE_KEY) sync();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(LEARNING_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const layout = useMemo(() => buildLayout(catalog, includePlanned), [catalog, includePlanned]);
  const selected = layout.nodes.get(selectedSlug)?.item ?? catalog.find((item) => item.slug === selectedSlug) ?? null;

  const edges = useMemo(() => {
    const seen = new Set<string>();
    const visibleEdges: { from: PositionedNode; to: PositionedNode; selected: boolean }[] = [];
    for (const node of layout.nodes.values()) {
      const linkedSlugs = [...node.item.prerequisites, ...node.item.related];
      for (const neighborSlug of linkedSlugs) {
        const neighbor = layout.nodes.get(neighborSlug);
        if (!neighbor) continue;
        const key = [node.item.slug, neighborSlug].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        const touchesSelected = node.item.slug === selectedSlug || neighborSlug === selectedSlug;
        const bothLive = node.item.status === 'active' && neighbor.item.status === 'active';
        if (!bothLive && !touchesSelected) continue;
        visibleEdges.push({ from: node, to: neighbor, selected: touchesSelected });
      }
    }
    return visibleEdges;
  }, [layout, selectedSlug, catalog]);

  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    return catalog
      .map((item) => {
        const haystack = `${item.name} ${item.tags.join(' ')} ${item.shortDescription} ${DOMAIN_LABELS[item.domain]}`.toLowerCase();
        let score = 0;
        for (const token of tokens) {
          if (item.name.toLowerCase().includes(token)) score += 6;
          else if (haystack.includes(token)) score += 2;
        }
        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((entry) => entry.item);
  }, [catalog, query]);

  const liveCount = useMemo(() => catalog.filter((item) => item.status === 'active').length, [catalog]);
  const completedCount = useMemo(
    () => catalog.filter((item) => learning.completed.includes(item.slug)).length,
    [catalog, learning.completed],
  );
  const selectedMastery = selected
    ? learning.completed.includes(selected.slug)
      ? 'Completed'
      : learning.visited[selected.slug]
        ? 'Visited'
        : learning.bookmarks.includes(selected.slug)
          ? 'Bookmarked'
          : 'Not started'
    : 'Not started';

  const selectTopic = (slug: string) => {
    const item = catalog.find((candidate) => candidate.slug === slug);
    if (!item) return;
    if (item.status === 'coming-soon') setIncludePlanned(true);
    setSelectedSlug(slug);
    setQuery('');
  };

  const previewPath = useMemo(() => {
    if (!selected) return null;
    return composeAdaptivePath(catalog, {
      query: selected.name,
      seedSlug: selected.slug,
    });
  }, [catalog, selected]);

  const handleNodeKeyDown = (event: KeyboardEvent<SVGGElement>, slug: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectTopic(slug);
    }
  };

  const neighborTopics = selected
    ? [...new Set([...selected.prerequisites, ...selected.related])]
        .map((slug) => catalog.find((item) => item.slug === slug))
        .filter((item): item is CatalogItem => Boolean(item))
        .slice(0, 6)
    : [];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="csc-surface rounded-2xl p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            Live modules
          </p>
          <p className="display mt-2 text-3xl font-bold tracking-[-0.04em] text-[var(--csc-ink)]">
            {liveCount}
          </p>
          <p className="mt-1 text-xs text-[var(--csc-muted)]">Interactive visualizers ready now</p>
        </div>
        <div className="csc-surface rounded-2xl p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            Catalog nodes
          </p>
          <p className="display mt-2 text-3xl font-bold tracking-[-0.04em] text-[var(--csc-ink)]">
            {catalog.length}
          </p>
          <p className="mt-1 text-xs text-[var(--csc-muted)]">Across 8 computer science disciplines</p>
        </div>
        <div className="csc-surface rounded-2xl p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            Your completed
          </p>
          <p className="display mt-2 text-3xl font-bold tracking-[-0.04em] text-[var(--csc-accent-2)]">
            {mounted ? completedCount : '—'}
          </p>
          <p className="mt-1 text-xs text-[var(--csc-muted)]">Overlaid from this device&apos;s progress</p>
        </div>
      </div>

      <div className="csc-glass-strong overflow-hidden rounded-[28px] p-4 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--csc-muted)]" aria-hidden="true" />
            <label htmlFor="atlas-search" className="sr-only">
              Search catalog nodes
            </label>
            <input
              ref={searchRef}
              id="atlas-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Jump to a node — React, B-tree, TCP…"
              className="h-11 w-full rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] pl-10 pr-3.5 text-sm text-[var(--csc-ink)] placeholder:text-[var(--csc-muted)] focus:border-[color-mix(in_srgb,var(--csc-accent-2)_60%,var(--csc-line))] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--csc-line)] p-0.5" role="group" aria-label="Node visibility">
              <button
                type="button"
                onClick={() => setIncludePlanned(false)}
                aria-pressed={!includePlanned}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  !includePlanned
                    ? 'bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)]'
                    : 'text-[var(--csc-muted)] hover:text-[var(--csc-ink)]'
                }`}
              >
                Live only
              </button>
              <button
                type="button"
                onClick={() => setIncludePlanned(true)}
                aria-pressed={includePlanned}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  includePlanned
                    ? 'bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)]'
                    : 'text-[var(--csc-muted)] hover:text-[var(--csc-ink)]'
                }`}
              >
                All {catalog.length}
              </button>
            </div>
            <div className="hidden items-center gap-3 text-[10px] font-semibold text-[var(--csc-muted)] sm:flex">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--csc-accent-2)]" aria-hidden="true" />
                Live
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-[var(--csc-line-strong)]" aria-hidden="true" />
                Planned
              </span>
            </div>
          </div>
        </div>

        {query.trim().length > 0 && (
          <div className="relative z-10 mt-3 rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-surface-solid)] p-2 shadow-xl">
            {searchResults.length > 0 ? (
              <ul className="space-y-0.5">
                {searchResults.map((item) => (
                  <li key={item.slug}>
                    <button
                      type="button"
                      onClick={() => selectTopic(item.slug)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--csc-surface-2)]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-[var(--csc-ink)]">{item.name}</span>
                        <span className="block text-[10px] text-[var(--csc-muted)]">
                          {DOMAIN_LABELS[item.domain]} · {item.status === 'active' ? 'Live' : 'Blueprint'}
                        </span>
                      </span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: DOMAIN_ACCENTS[item.domain] }}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-2 text-xs text-[var(--csc-muted)]">
                No catalog node matches “{query.trim()}”.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
          <div className="min-w-0 overflow-hidden rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)]">
            <div className="min-w-0 overflow-x-auto sm:overflow-x-hidden">
              <div className="min-w-[720px] sm:min-w-0">
            <svg
              viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
              role="group"
              aria-label="Interactive curriculum skill atlas"
              className="block h-auto w-full"
            >
              <defs>
                <pattern id="atlas-dots" width="28" height="28" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="1" fill="var(--csc-line)" />
                </pattern>
              </defs>
              <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="url(#atlas-dots)" aria-hidden="true" />

              <g aria-hidden="true">
                <ellipse
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  rx={ELLIPSE_RX * 0.55}
                  ry={ELLIPSE_RY * 0.55}
                  fill="none"
                  stroke="var(--csc-line)"
                  strokeWidth="1"
                  strokeDasharray="3 9"
                />
                <ellipse
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  rx={ELLIPSE_RX}
                  ry={ELLIPSE_RY}
                  fill="none"
                  stroke="var(--csc-line)"
                  strokeWidth="1"
                  strokeDasharray="2 10"
                  opacity="0.8"
                />
                {layout.clusters.map((cluster) => (
                  <line
                    key={`spoke-${cluster.domain}`}
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={cluster.cx}
                    y2={cluster.cy}
                    stroke="var(--csc-line)"
                    strokeWidth="0.8"
                    opacity="0.55"
                  />
                ))}
                <text
                  x={CENTER_X}
                  y={CENTER_Y - 8}
                  textAnchor="middle"
                  fill="var(--csc-ink)"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="0.16em"
                  opacity="0.55"
                >
                  COSMOS CORE
                </text>
                <text
                  x={CENTER_X}
                  y={CENTER_Y + 9}
                  textAnchor="middle"
                  fill="var(--csc-muted)"
                  fontSize="9.5"
                  fontWeight="600"
                  letterSpacing="0.06em"
                >
                  {includePlanned ? catalog.length : liveCount} nodes · 8 disciplines
                </text>
              </g>

              {layout.clusters.map((cluster) => {
                const visibleCount = includePlanned ? cluster.total : cluster.live;
                if (visibleCount === 0) return null;
                const labelX = Math.max(54, Math.min(VIEW_WIDTH - 54, cluster.cx));
                const labelY = Math.max(22, cluster.cy - cluster.spread - 24);
                return (
                  <g key={cluster.domain} aria-hidden="true">
                    <circle
                      cx={cluster.cx}
                      cy={cluster.cy}
                      r={cluster.spread}
                      fill="none"
                      stroke="var(--csc-line)"
                      strokeWidth="0.8"
                      strokeDasharray="3 7"
                      opacity="0.75"
                    />
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor="middle"
                      fill="var(--csc-ink)"
                      fontSize="10.5"
                      fontWeight="800"
                      letterSpacing="0.12em"
                      opacity="0.8"
                    >
                      {DOMAIN_SHORT[cluster.domain].toUpperCase()}
                    </text>
                    <text
                      x={labelX}
                      y={labelY + 13}
                      textAnchor="middle"
                      fill="var(--csc-muted)"
                      fontSize="9"
                    >
                      {visibleCount} {visibleCount === 1 ? 'node' : 'nodes'}
                    </text>
                  </g>
                );
              })}

              {edges.map(({ from, to, selected: touchesSelected }) => (
                <line
                  key={`${from.item.slug}-${to.item.slug}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={touchesSelected ? 'var(--csc-accent-2)' : 'var(--csc-line-strong)'}
                  strokeWidth={touchesSelected ? 1.2 : 0.7}
                  strokeOpacity={touchesSelected ? 0.55 : 0.22}
                  strokeDasharray={!touchesSelected ? '3 5' : undefined}
                  aria-hidden="true"
                />
              ))}

              {[...layout.nodes.values()].map((node) => {
                const { item, x, y, radius } = node;
                const isSelected = item.slug === selectedSlug;
                const isHovered = item.slug === hoveredSlug;
                const completed = learning.completed.includes(item.slug);
                const visited = Boolean(learning.visited[item.slug]);
                const accent = DOMAIN_ACCENTS[item.domain];
                const labelVisible = isSelected || isHovered;
                const shortLabel = item.name.replace(/\s*\([^)]*\)/g, '').trim();
                const displayLabel = shortLabel.length > 30 ? `${shortLabel.slice(0, 29)}…` : shortLabel;
                const ariaLabel = `${displayLabel === item.name ? '' : `${displayLabel} — `}${item.name} — ${DOMAIN_SHORT[item.domain]} — ${item.status === 'active' ? 'live module' : 'planned blueprint'}${completed ? ' — completed' : ''}`;
                return (
                  <g
                    key={item.slug}
                    role="button"
                    tabIndex={0}
                    aria-label={ariaLabel}
                    aria-pressed={isSelected}
                    onClick={() => selectTopic(item.slug)}
                    onKeyDown={(event) => handleNodeKeyDown(event, item.slug)}
                    onMouseEnter={() => setHoveredSlug(item.slug)}
                    onMouseLeave={() => setHoveredSlug((current) => (current === item.slug ? null : current))}
                    onFocus={() => setHoveredSlug(item.slug)}
                    onBlur={() => setHoveredSlug((current) => (current === item.slug ? null : current))}
                    className="cursor-pointer outline-none"
                  >
                    {(isSelected || isHovered) && (
                      <circle
                        cx={x}
                        cy={y}
                        r={radius + 6}
                        fill={accent}
                        fillOpacity={isSelected ? 0.16 : 0.08}
                      />
                    )}
                    {mounted && completed && (
                      <circle cx={x} cy={y} r={radius + 3} fill="none" stroke="var(--csc-highlight)" strokeWidth="1.4" />
                    )}
                    {mounted && visited && !completed && (
                      <circle cx={x} cy={y} r={radius + 2.6} fill="none" stroke="var(--csc-accent-2)" strokeWidth="1" strokeDasharray="2 2" opacity="0.85" />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? radius + 1.2 : radius}
                      fill={item.status === 'active' ? accent : 'var(--csc-surface-solid)'}
                      fillOpacity={item.status === 'active' ? 0.95 : 0.9}
                      stroke={isSelected ? 'var(--csc-ink)' : item.status === 'active' ? 'none' : accent}
                      strokeWidth={isSelected ? 1.5 : 1}
                      strokeOpacity={item.status === 'active' ? 1 : 0.55}
                    />
                    <circle cx={x} cy={y} r={11} fill="transparent" />
                    {labelVisible && (
                      <text
                        x={Math.max(96, Math.min(VIEW_WIDTH - 96, x))}
                        y={Math.max(18, y - radius - 9)}
                        textAnchor="middle"
                        fill="var(--csc-ink)"
                        fontSize="11"
                        fontWeight="700"
                        style={{ paintOrder: 'stroke' }}
                        stroke="var(--csc-bg)"
                        strokeWidth="3.5"
                        aria-hidden="true"
                      >
                        {displayLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
              </div>
            </div>
            <p className="border-t border-[var(--csc-line)] px-3 py-2 text-[10px] font-semibold text-[var(--csc-muted)] sm:hidden">
              Swipe sideways to explore the atlas · tap a node to inspect it
            </p>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
                  Selected node
                </p>
                {selected && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--csc-line)] px-2.5 py-1 text-[10px] font-bold text-[var(--csc-muted)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: DOMAIN_ACCENTS[selected.domain] }} aria-hidden="true" />
                    {DOMAIN_SHORT[selected.domain]}
                  </span>
                )}
              </div>

              {selected ? (
                <>
                  <h2 className="display mt-3 text-[1.55rem] font-bold leading-[1.05] tracking-[-0.035em] text-[var(--csc-ink)]">
                    {selected.name}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--csc-muted)]">
                    {selected.shortDescription}
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-[var(--csc-line)] px-3 py-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Level</dt>
                      <dd className="mt-1 font-bold capitalize text-[var(--csc-ink)]">{selected.difficulty}</dd>
                    </div>
                    <div className="rounded-xl border border-[var(--csc-line)] px-3 py-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Time</dt>
                      <dd className="mt-1 font-bold text-[var(--csc-ink)]">{selected.estimatedMinutes} min</dd>
                    </div>
                    <div className="rounded-xl border border-[var(--csc-line)] px-3 py-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Status</dt>
                      <dd className="mt-1 font-bold text-[var(--csc-ink)]">
                        {selected.status === 'active' ? 'Live module' : 'Blueprint'}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[var(--csc-line)] px-3 py-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Your progress</dt>
                      <dd className="mt-1 font-bold text-[var(--csc-accent-2)]">{mounted ? selectedMastery : '—'}</dd>
                    </div>
                  </dl>

                  {neighborTopics.length > 0 && (
                    <div className="mt-4">
                      <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                        <GitBranch className="h-3 w-3" aria-hidden="true" />
                        Connected nodes
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {neighborTopics.map((neighbor) => (
                          <button
                            key={neighbor.slug}
                            type="button"
                            onClick={() => selectTopic(neighbor.slug)}
                            className="rounded-full border border-[var(--csc-line)] px-2.5 py-1 text-[10px] font-semibold text-[var(--csc-muted)] transition-colors hover:border-[var(--csc-line-strong)] hover:text-[var(--csc-ink)]"
                          >
                            {neighbor.name.length > 26 ? `${neighbor.name.slice(0, 25)}…` : neighbor.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Link href={selected.canonicalPath} className="csc-btn csc-btn-primary h-10 min-h-0 px-4 text-xs">
                      {selected.status === 'active' ? 'Open live module' : 'Open blueprint'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/tutor?topic=${selected.slug}`}
                      className="csc-btn csc-btn-ghost h-10 min-h-0 px-3.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--csc-accent-2)]" aria-hidden="true" />
                      Ask tutor
                    </Link>
                  </div>

                  {previewPath && (
                    <div className="mt-4 rounded-xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--csc-muted)]">
                        Suggested path from here
                      </p>
                      <ol className="mt-2 space-y-1.5">
                        {previewPath.steps.map((step, index) => (
                          <li key={`${selected.slug}-${index}`} className="flex items-center gap-2 text-[11px]">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--csc-accent-2)] text-[9px] font-extrabold text-[var(--csc-accent-ink)]">
                              {index + 1}
                            </span>
                            <Link href={step.href} className="min-w-0 truncate font-semibold text-[var(--csc-ink)] hover:text-[var(--csc-accent-2)]">
                              {step.title}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-3 text-xs text-[var(--csc-muted)]">Select a node to inspect it.</p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                <Layers className="h-3 w-3" aria-hidden="true" />
                Domain clusters
              </p>
              <ul className="mt-3 space-y-2">
                {DOMAIN_ORDER.map((domain) => {
                  const cluster = layout.clusters.find((entry) => entry.domain === domain);
                  const first = catalog.find((item) => item.domain === domain && item.status === 'active');
                  return (
                    <li key={domain} className="flex items-center justify-between gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => first && selectTopic(first.slug)}
                        className="flex min-w-0 items-center gap-2 text-left font-semibold text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]"
                      >
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: DOMAIN_ACCENTS[domain] }} aria-hidden="true" />
                        <span className="truncate">{DOMAIN_LABELS[domain]}</span>
                      </button>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--csc-muted)]">
                        {cluster?.live ?? 0}/{cluster?.total ?? 0}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 flex items-center gap-1.5 text-[10px] leading-relaxed text-[var(--csc-muted)]">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                Live/total counts per cluster. Rings show your local progress.
              </p>
            </div>

            <Link
              href="/calibrate"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4 transition-colors hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))]"
            >
              <span>
                <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                  Not sure where to start?
                </span>
                <span className="mt-1 block text-xs font-extrabold text-[var(--csc-ink)]">
                  Take the 60-second calibration
                </span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--csc-accent-2)]" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--csc-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--csc-highlight)]" aria-hidden="true" />
          Completed ring
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Circle className="h-3.5 w-3.5 text-[var(--csc-accent-2)]" aria-hidden="true" />
          Visited ring
        </span>
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-[var(--csc-muted)]" aria-hidden="true" />
          Click any node to inspect prerequisites, progress, and a path
        </span>
      </div>
    </div>
  );
}
