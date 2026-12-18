'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  GitBranch,
  Globe,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

const PROTOCOLS = [
  {
    id: 'rest',
    name: 'REST',
    transport: 'HTTP/1.1 or HTTP/2 · JSON',
    contract: 'Resources + HTTP verbs + status codes',
    caching: 'Native HTTP cache headers per URL',
    bestFor: 'Public resources, cacheable reads, broad client compatibility',
    watch: 'Over/under-fetching and endpoint sprawl',
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    transport: 'HTTP POST /graphql · JSON',
    contract: 'Typed schema (SDL) + client-selected fields',
    caching: 'Per-operation; needs persisted queries and CDN tuning',
    bestFor: 'Aggregating multiple services for varied client views',
    watch: 'N+1 resolvers, query cost attacks, cache complexity',
  },
  {
    id: 'grpc',
    name: 'gRPC',
    transport: 'HTTP/2 · Protocol Buffers (binary)',
    contract: 'Protobuf service definitions + codegen',
    caching: 'Application-level; not browser HTTP cache friendly',
    bestFor: 'Low-latency internal service-to-service RPC',
    watch: 'Browsers need gRPC-Web/Connect proxy; binary debugging cost',
  },
  {
    id: 'trpc',
    name: 'tRPC',
    transport: 'HTTP · JSON (or superjson)',
    contract: 'Shared TypeScript router types, zero codegen',
    caching: 'Standard HTTP plus framework data cache',
    bestFor: 'Full-stack TypeScript monorepos with shared types',
    watch: 'TypeScript-only consumers; public API versioning is harder',
  },
];

const LABS = [
  {
    href: '/apiviz/graphql-lab',
    title: 'GraphQL Resolver Lab',
    desc: 'Step through lexer → AST → validation → recursive field resolvers.',
    icon: GitBranch,
  },
  {
    href: '/apiviz/dataloader-lab',
    title: 'DataLoader & N+1 Lab',
    desc: 'Compare 20 separate author queries against one microtask batch.',
    icon: Database,
  },
  {
    href: '/apiviz/idempotency-lab',
    title: 'Idempotency Lab',
    desc: 'Trace payment retries, Redis locks, and at-most-once results.',
    icon: Lock,
  },
  {
    href: '/apiviz/protocols-lab',
    title: 'Protocol Matrix Lab',
    desc: 'Compare payload size, transport, and DX across four protocols.',
    icon: Network,
  },
];

export function Home() {
  const [protocolId, setProtocolId] = useState(PROTOCOLS[0].id);
  const activeProtocol =
    PROTOCOLS.find((protocol) => protocol.id === protocolId) ?? PROTOCOLS[0];

  return (
    <div className="relative space-y-16 pb-12 text-left">
      {/* Hero terminal */}
      <section className="space-y-8">
        <div className="flex items-center gap-4">
          <div className="h-px w-12 bg-cyan-400" aria-hidden />
          <div className="inline-flex items-center gap-2 border border-cyan-400/50 bg-cyan-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-cyan-400">
            <Terminal className="h-3.5 w-3.5" /> API design terminal · v1.0
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
          <div className="space-y-5">
            <h1 className="text-5xl font-black uppercase italic leading-[0.88] tracking-tighter text-[#d6f5f5] sm:text-6xl lg:text-7xl">
              Visual
              <br />
              <span className="text-cyan-400">API Design</span>
            </h1>
            <p className="max-w-2xl border-l-4 border-cyan-400/40 pl-5 text-sm leading-relaxed text-cyan-100/85 sm:text-base">
              A hands-on terminal for request/response lifecycles, schema evolution, GraphQL
              resolvers, batching, idempotency, and protocol trade-offs. Learn the contract, run the
              lab, then defend the design in twelve production review cases.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/apiviz/learn"
                className="inline-flex h-12 items-center gap-2 bg-cyan-400 px-6 text-xs font-black uppercase tracking-[0.2em] text-black transition-colors hover:bg-cyan-300"
              >
                Initialize Path <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/apiviz/problems"
                className="inline-flex h-12 items-center gap-2 border border-pink-500/60 bg-pink-500/10 px-6 text-xs font-black uppercase tracking-[0.2em] text-pink-300 transition-colors hover:border-pink-400 hover:bg-pink-500/20"
              >
                <ShieldCheck className="h-4 w-4" /> Review Board
              </Link>
              <Link
                href="/apiviz/playground"
                className="inline-flex h-12 items-center gap-2 border-2 border-cyan-400/25 px-6 text-xs font-black uppercase tracking-[0.2em] text-cyan-200 transition-colors hover:border-cyan-400"
              >
                Open Playground
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { value: '15', label: 'learning path lessons' },
              { value: '20', label: 'deep API concepts' },
              { value: '4', label: 'interactive labs' },
              { value: '12', label: 'contract reviews' },
            ].map((stat) => (
              <div key={stat.label} className="border-2 border-cyan-400/15 bg-black/40 p-4">
                <div className="font-mono text-3xl font-black text-cyan-400">{stat.value}</div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-100/70">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Protocol switchboard */}
      <section className="space-y-5 border-y-2 border-cyan-400/10 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.3em] text-cyan-400">
              Protocol switchboard
            </p>
            <h2 className="mt-1 text-2xl font-black uppercase italic tracking-tight text-[#d6f5f5] sm:text-3xl">
              Pick the contract, see the trade-offs
            </h2>
          </div>
          <Link
            href="/apiviz/protocols-lab"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyan-300 underline-offset-4 hover:underline"
          >
            Full comparison lab <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-2">
            {PROTOCOLS.map((protocol) => {
              const isActive = protocol.id === protocolId;
              return (
                <button
                  key={protocol.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setProtocolId(protocol.id)}
                  className={`flex w-full items-center justify-between border-2 px-4 py-3 text-left transition-colors ${
                    isActive
                      ? 'border-cyan-400 bg-cyan-400/10 text-[#d6f5f5]'
                      : 'border-cyan-400/15 bg-black/30 text-cyan-100/75 hover:border-cyan-400/50'
                  }`}
                >
                  <span className="text-sm font-black uppercase tracking-wider">
                    {protocol.name}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-400">
                    {protocol.transport.split('·')[0].trim()}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="border-2 border-cyan-400/20 bg-black/40 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-cyan-400" />
              <h3 className="text-xl font-black uppercase tracking-wide text-[#d6f5f5]">
                {activeProtocol.name}
              </h3>
            </div>
            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="border border-cyan-400/15 bg-black/30 p-3">
                <dt className="font-mono text-[9px] uppercase tracking-widest text-cyan-400">
                  Transport
                </dt>
                <dd className="mt-1 leading-relaxed text-cyan-100/90">{activeProtocol.transport}</dd>
              </div>
              <div className="border border-cyan-400/15 bg-black/30 p-3">
                <dt className="font-mono text-[9px] uppercase tracking-widest text-cyan-400">
                  Contract
                </dt>
                <dd className="mt-1 leading-relaxed text-cyan-100/90">{activeProtocol.contract}</dd>
              </div>
              <div className="border border-cyan-400/15 bg-black/30 p-3">
                <dt className="font-mono text-[9px] uppercase tracking-widest text-cyan-400">
                  Caching
                </dt>
                <dd className="mt-1 leading-relaxed text-cyan-100/90">{activeProtocol.caching}</dd>
              </div>
              <div className="border border-cyan-400/15 bg-black/30 p-3">
                <dt className="font-mono text-[9px] uppercase tracking-widest text-cyan-400">
                  Best for
                </dt>
                <dd className="mt-1 leading-relaxed text-cyan-100/90">{activeProtocol.bestFor}</dd>
              </div>
            </dl>
            <p className="mt-4 border-l-2 border-pink-500/60 pl-3 text-xs leading-relaxed text-pink-200/90">
              <strong className="text-pink-300">Watch out:</strong> {activeProtocol.watch}
            </p>
          </div>
        </div>
      </section>

      {/* Labs */}
      <section className="space-y-5">
        <div>
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.3em] text-cyan-400">
            Interactive labs
          </p>
          <h2 className="mt-1 text-2xl font-black uppercase italic tracking-tight text-[#d6f5f5] sm:text-3xl">
            Four execution engines
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {LABS.map((lab) => {
            const Icon = lab.icon;
            return (
              <Link
                key={lab.href}
                href={lab.href}
                className="group border-2 border-cyan-400/15 bg-black/30 p-5 transition-colors hover:border-cyan-400/70 hover:bg-cyan-400/5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center border border-cyan-400/40 bg-cyan-400/10 text-cyan-400">
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-cyan-400 transition-transform group-hover:translate-x-1" />
                </div>
                <h3 className="mt-4 text-base font-black uppercase tracking-wide text-[#d6f5f5] group-hover:text-cyan-300">
                  {lab.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-cyan-100/70">{lab.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Tools & library */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: '/apiviz/concepts',
            title: '20 Core Concepts',
            desc: 'Resolvers, schema design, caching, pagination, idempotency, and distributed API patterns.',
            icon: BookOpen,
          },
          {
            href: '/apiviz/flashcards',
            title: 'Architect Flashcards',
            desc: 'Rapid recall for API design reviews and system-design interviews.',
            icon: Sparkles,
          },
          {
            href: '/apiviz/cheatsheet',
            title: 'Copyable Cheat Sheet',
            desc: 'Production recipes for idempotency, pagination, retries, caching, and webhooks.',
            icon: CheckCircle2,
          },
          {
            href: '/apiviz/playground',
            title: 'API Sandbox',
            desc: 'Compose requests, inspect status codes, headers, and response shapes live.',
            icon: Globe,
          },
        ].map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="border-2 border-cyan-400/10 bg-black/30 p-5 transition-colors hover:border-cyan-400/50"
            >
              <Icon className="h-5 w-5 text-cyan-400" />
              <h3 className="mt-3 text-sm font-black uppercase tracking-wider text-[#d6f5f5]">
                {tool.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-cyan-100/70">{tool.desc}</p>
            </Link>
          );
        })}
      </section>

      {/* Review CTA */}
      <section className="flex flex-col items-start justify-between gap-5 border-2 border-pink-500/30 bg-pink-500/5 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.3em] text-pink-300">
            Contract review board · 12 production cases
          </p>
          <h2 className="text-2xl font-black uppercase italic tracking-tight text-[#d6f5f5] sm:text-3xl">
            Ship the contract that survives traffic.
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-cyan-100/80">
            Retries, pagination drift, N+1 resolvers, cache poisoning, webhook forgery, CORS with
            credentials, and refresh-token races — decide each ruling and collect the guardrail.
          </p>
        </div>
        <Link
          href="/apiviz/problems"
          className="inline-flex shrink-0 items-center gap-2 bg-pink-500 px-5 py-3 text-xs font-black uppercase tracking-[0.18em] text-white transition-colors hover:bg-pink-400"
        >
          Open Review Board <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
