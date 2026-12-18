'use client';

import { useState } from 'react';
import { ArrowRight, CheckSquare, ChevronRight, Play, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { TOPIC_BASE_PATH } from '../data/topic';
import { topics } from '../data/topics';
import { MODULE_META } from '../data/moduleMeta';
import { WEB_PROTOCOL_PROBLEMS } from '../data/problems';
import { useModuleProgress } from '../hooks/useModuleProgress';

const TRACE = [
  { id: 'DNS', label: 'DNS', value: 'example.com → 93.184.216.34', tone: 'text-slate-200', detail: 'Browser, OS, and recursive resolver caches find the IP address. TTL decides how long it stays cached.', href: `${TOPIC_BASE_PATH}/topics/dns-connection-lifecycle` },
  { id: 'TCP', label: 'TCP', value: ':443 · connection established', tone: 'text-slate-200', detail: 'SYN → SYN-ACK → ACK establishes sequence numbers; keep-alive pools avoid repeating this setup.', href: `${TOPIC_BASE_PATH}/topics/dns-connection-lifecycle` },
  { id: 'TLS', label: 'TLS', value: '1.3 · encrypted', tone: 'text-emerald-300', detail: 'TLS 1.3 verifies the certificate chain, exchanges ephemeral keys, and negotiates ALPN for HTTP/2.', href: `${TOPIC_BASE_PATH}/topics/tls-certificates` },
  { id: 'GET', label: 'GET', value: '/index.html · HTTP/2', tone: 'text-slate-200', detail: 'The request line, headers, and optional body are framed as HTTP/2 streams over the encrypted connection.', href: `${TOPIC_BASE_PATH}/topics/request-headers` },
  { id: 'CACHE', label: 'CACHE', value: 'MISS → origin', tone: 'text-slate-200', detail: 'Freshness (max-age / s-maxage) and validators (ETag, If-None-Match) decide whether origin bytes are needed.', href: `${TOPIC_BASE_PATH}/topics/caching-basics` },
  { id: '200', label: '200', value: 'OK · text/html · 14 KB', tone: 'text-emerald-300', detail: 'Response headers tell the browser how to cache, decode, and render the body. Next visit may be a 304.', href: `${TOPIC_BASE_PATH}/topics/response-headers` },
] as const;

const Home = () => {
  const { completed, mounted } = useModuleProgress();
  const [activeTrace, setActiveTrace] = useState<number>(0);
  const totalMinutes = Object.values(MODULE_META).reduce((total, meta) => total + meta.minutes, 0);
  const nextModule = topics.find((topic) => completed[topic.id] !== true) ?? topics[0];
  const completedCount = Object.keys(completed).length;
  const trace = TRACE[activeTrace];
  const traceStepHref = activeTrace === 0
    ? trace.href
    : activeTrace === 4
      ? `${TOPIC_BASE_PATH}/playground?preset=STATIC_FILE`
      : trace.href;

  return (
    <div className="flex flex-col gap-16">
      <section className="flex flex-col items-center gap-6 py-12 text-center">
        <div className="flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-px w-8 bg-primary" aria-hidden="true" />
          Protocol field guide · {topics.length} modules
        </div>

        <h1 className="webprotocols-display max-w-4xl text-5xl font-semibold leading-[1.02] tracking-tight text-foreground md:text-6xl lg:text-7xl">
          HTTP &amp; Web Protocols
          <br />
          <span className="italic text-primary">from socket to cache</span>
        </h1>

        <p className="max-w-2xl text-xl leading-relaxed text-muted-foreground">
          Trace one request from DNS and TCP through TLS, headers, and cache.
          Then break the exchange yourself in the playground.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={`${TOPIC_BASE_PATH}${nextModule.path}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {mounted && completedCount > 0 ? `Continue: ${nextModule.name}` : 'Start the path'} <ArrowRight size={18} />
          </Link>
          <Link
            href={`${TOPIC_BASE_PATH}/problems`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-7 py-3.5 text-base font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <CheckSquare size={18} /> Practice ({WEB_PROTOCOL_PROBLEMS.length} Qs)
          </Link>
          <Link
            href={`${TOPIC_BASE_PATH}/playground`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-7 py-3.5 text-base font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Play size={18} /> Open playground
          </Link>
        </div>

        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
          {topics.length} modules · ~{totalMinutes} min · {WEB_PROTOCOL_PROBLEMS.length} scenario questions · self-paced
        </p>
      </section>

      <section className="grid gap-8 rounded-2xl border border-border bg-card p-8 md:grid-cols-2 md:p-12">
        <div className="flex flex-col justify-center gap-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              One request, end to end.
            </h2>
            <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
              Every module maps to a real step in the network path. Click a row in the trace to jump into that layer, change a header, and watch the response flip.
            </p>
          </div>

          <div className="space-y-3 font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground">
            <div className="flex items-center gap-3 border-t border-border pt-3">
              <span className="text-primary">01</span>
              <span>DNS → TCP → TLS</span>
              <Link href={`${TOPIC_BASE_PATH}/topics/dns-connection-lifecycle`} className="ml-auto text-[10px] font-bold normal-case tracking-normal text-primary hover:underline">Open lesson</Link>
            </div>
            <div className="flex items-center gap-3 border-t border-border pt-3">
              <span className="text-primary">02</span>
              <span>Headers, cache, and validation</span>
              <Link href={`${TOPIC_BASE_PATH}/topics/caching-basics`} className="ml-auto text-[10px] font-bold normal-case tracking-normal text-primary hover:underline">Open lesson</Link>
            </div>
            <div className="flex items-center gap-3 border-t border-border pt-3">
              <span className="text-primary">03</span>
              <span>Build and inspect your own request</span>
              <Link href={`${TOPIC_BASE_PATH}/playground`} className="ml-auto text-[10px] font-bold normal-case tracking-normal text-primary hover:underline">Open lab</Link>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 font-mono text-xs text-slate-200">
          <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">
            <span>Request trace · click a phase</span>
            <span>HTTPS</span>
          </div>
          <div className="divide-y divide-slate-800">
            {TRACE.map((row, index) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setActiveTrace(index)}
                aria-pressed={activeTrace === index}
                className={`flex w-full items-center gap-4 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 ${
                  activeTrace === index ? 'bg-slate-800' : 'hover:bg-slate-900'
                }`}
              >
                <span className="w-14 shrink-0 text-[10px] font-bold uppercase tracking-widest text-slate-300">{row.label}</span>
                <span className={`min-w-0 flex-1 break-words ${row.tone}`}>{row.value}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="border-t border-slate-700 px-4 py-4">
            <p className="text-[11px] leading-relaxed text-slate-200">{trace.detail}</p>
            <Link href={traceStepHref} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-300 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition-opacity hover:opacity-90">
              {activeTrace === 4 ? 'Try the 304 preset' : 'Open this phase'} <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-8 rounded-2xl border border-border bg-card p-8 md:p-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-xs font-semibold text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>Scenario-based evaluation</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {WEB_PROTOCOL_PROBLEMS.length} Practice Questions, Shuffled &amp; RFC-Backed
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              From HTTP grammar and status codes to RFC 9111 caching subtleties, CORS preflight edge cases,
              TLS 1.3 0-RTT replay hazards, HTTP/3 stream multiplexing, cookie security, and CSP.
            </p>
          </div>

          <Link
            href={`${TOPIC_BASE_PATH}/problems`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Launch Practice Arena <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-5">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Beginner
            </div>
            <div className="text-sm font-bold text-foreground">HTTP &amp; Network Foundations</div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Client-server model, ports 80/443, safe/idempotent verbs, headers, status codes, cookies, and basic caching.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-5">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
              Intermediate
            </div>
            <div className="text-sm font-bold text-foreground">RFCs, Security &amp; Protocols</div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              If-Match/If-None-Match, 206 ranges, 304 validation, stale-while-revalidate, CORS, CSP, HTTP/2/3, and realtime transports.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-5">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
              Advanced
            </div>
            <div className="text-sm font-bold text-foreground">Systems Architecture &amp; Attacks</div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Request smuggling, cache poisoning, 0-RTT replay, QPACK, Vary cache-key bugs, and TCP slow-start dynamics.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
