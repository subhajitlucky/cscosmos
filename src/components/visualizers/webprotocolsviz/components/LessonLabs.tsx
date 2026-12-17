'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Cookie,
  Database,
  Globe,
  HardDrive,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  Wifi,
  XCircle,
  Zap,
} from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { TOPIC_BASE_PATH } from '../data/topic';

export type FlowVisualizerType =
  | 'flow' | 'cycle' | 'methods' | 'headers' | 'status' | 'caching' | 'validation'
  | 'cdn' | 'performance' | 'tls' | 'semantics' | 'cookies' | 'cache-lab'
  | 'security' | 'multiplexing' | 'realtime' | 'lifecycle' | 'cors';

const TYPE_TO_TOPIC: Record<FlowVisualizerType, string> = {
  flow: 'request-response',
  cycle: 'http-intro',
  methods: 'methods',
  headers: 'headers-intro',
  status: 'status-codes',
  caching: 'caching-basics',
  validation: 'etag-last-modified',
  cdn: 'browser-vs-cdn',
  performance: 'performance',
  tls: 'https',
  semantics: 'http-semantics',
  cookies: 'cookies',
  'cache-lab': 'advanced-caching',
  security: 'security-headers',
  multiplexing: 'http2-http3',
  realtime: 'websockets-sse',
  lifecycle: 'dns-connection-lifecycle',
  cors: 'cors-security',
};

function LabShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex h-full w-full flex-col gap-4 p-1">
      <div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">{title}</p>
        {subtitle && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex-1">{children}</div>
      {footer && <div className="border-t border-border pt-3 text-[11px] text-muted-foreground">{footer}</div>}
    </div>
  );
}

function Choice({
  active,
  onClick,
  children,
  pressed,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed ?? active}
      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-foreground hover:bg-muted'
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[hsl(var(--primary))]"
      />
    </label>
  );
}

function CodeBlock({ children, tone = 'default' }: { children: React.ReactNode; tone?: 'default' | 'bad' | 'good' }) {
  const toneClass =
    tone === 'bad'
      ? 'border-red-500/40 bg-red-500/5'
      : tone === 'good'
        ? 'border-emerald-500/40 bg-emerald-500/5'
        : 'border-border bg-muted/40';
  return (
    <pre tabIndex={0} role="region" aria-label="Code example" className={`overflow-x-auto whitespace-pre-wrap rounded-xl border p-3 font-mono text-[11px] leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${toneClass}`}>
      <code>{children}</code>
    </pre>
  );
}

function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'good' | 'bad' | 'info' }) {
  const cls =
    tone === 'good'
      ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
      : tone === 'bad'
        ? 'border-red-600/40 bg-red-500/10 text-red-700 dark:text-red-300'
        : tone === 'info'
          ? 'border-primary/40 bg-primary/10 text-primary'
          : 'border-border bg-muted/60 text-foreground';
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${cls}`}>{children}</span>;
}

/* -------------------------------------------------------------------------- */
/* Request / response lifecycle                                               */
/* -------------------------------------------------------------------------- */

const FLOW_STEPS = [
  { id: 'DNS', title: 'Resolve the host', caption: 'Translate example.com into an IP address through browser, OS, and recursive DNS caches.', ms: 12, href: `${TOPIC_BASE_PATH}/topics/dns-connection-lifecycle` },
  { id: 'TCP', title: 'Open a connection', caption: 'SYN → SYN-ACK → ACK establishes a reliable byte stream and sequence numbers.', ms: 28, href: `${TOPIC_BASE_PATH}/topics/dns-connection-lifecycle` },
  { id: 'TLS', title: 'Secure the channel', caption: 'TLS 1.3 verifies the certificate chain, exchanges key shares, and negotiates ALPN.', ms: 42, href: `${TOPIC_BASE_PATH}/topics/tls-certificates` },
  { id: 'GET', title: 'Send the request', caption: 'Write the request line, headers, and optional body. This is the HTTP layer.', ms: 1, href: `${TOPIC_BASE_PATH}/topics/request-headers` },
  { id: 'CACHE', title: 'Check the cache', caption: 'A fresh local copy satisfies the request before it reaches the origin.', ms: 2, href: `${TOPIC_BASE_PATH}/topics/caching-basics` },
  { id: '200', title: 'Return the response', caption: 'The response carries status, headers, and bytes; the browser decodes and renders them.', ms: 46, href: `${TOPIC_BASE_PATH}/topics/response-headers` },
] as const;

function RequestFlowLab() {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || reduced) return;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % FLOW_STEPS.length), 2600);
    return () => window.clearInterval(timer);
  }, [playing, reduced]);
  const current = FLOW_STEPS[step];
  const totalMs = FLOW_STEPS.slice(0, step + 1).reduce((sum, item) => sum + item.ms, 0);

  return (
    <LabShell title="Request–response lifecycle" subtitle="Step through the six phases of a real HTTPS navigation. Each phase adds latency before a single HTML byte arrives.">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Step {step + 1} / {FLOW_STEPS.length}</span>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setStep((s) => (s - 1 + FLOW_STEPS.length) % FLOW_STEPS.length)} aria-label="Previous step" className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => setPlaying((p) => !p)} disabled={reduced} aria-label={playing ? 'Pause animation' : 'Play animation'} className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
          <button type="button" onClick={() => setStep((s) => (s + 1) % FLOW_STEPS.length)} aria-label="Next step" className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {FLOW_STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => { setPlaying(false); setStep(index); }}
            aria-current={index === step ? 'step' : undefined}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              index === step
                ? 'border-primary bg-primary/10 text-primary'
                : index < step
                  ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {index < step ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
            {item.id}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-bold text-foreground">{current.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{current.caption}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <Link href={current.href} className="font-semibold text-primary hover:underline">Open related lesson</Link>
            <Link href={`${TOPIC_BASE_PATH}/playground`} className="font-semibold text-muted-foreground hover:text-foreground">Try in playground →</Link>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-muted/30 px-5 py-4 text-center">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Cumulative time</span>
          <span className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">{totalMs} ms</span>
          <span className="mt-1 text-[10px] text-muted-foreground">before first byte</span>
        </div>
      </div>
    </LabShell>
  );
}

function HttpIntroLab() {
  const [method, setMethod] = useState<'GET' | 'POST' | 'DELETE'>('GET');
  const [sent, setSent] = useState(false);
  const [remember, setRemember] = useState(false);
  const cookieLine = remember ? '\nCookie: session=abc123' : '';
  const request = method === 'GET'
    ? `GET /index.html HTTP/1.1\nHost: example.com\nAccept: text/html${cookieLine}`
    : method === 'POST'
      ? `POST /api/users HTTP/1.1\nHost: example.com\nContent-Type: application/json${cookieLine}\n\n{"name":"Ada"}`
      : `DELETE /api/users/42 HTTP/1.1\nHost: example.com${cookieLine}`;
  const response = method === 'GET'
    ? `HTTP/1.1 200 OK\nContent-Type: text/html\nCache-Control: max-age=60\n\n<!doctype html>…${remember ? '\n<!-- Welcome back, Ada (session=abc123) -->' : ''}`
    : method === 'POST'
      ? `HTTP/1.1 201 Created\nLocation: /api/users/43\n${remember ? 'Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax\n' : ''}\n{"id":43,"name":"Ada"}`
      : 'HTTP/1.1 204 No Content\n\n';

  return (
    <LabShell title="Stateless request → response" subtitle="Pick a method and send a request. Switch the session cookie on to see how a header adds state to an otherwise stateless protocol.">
      <div className="flex flex-wrap items-center gap-2">
        {(['GET', 'POST', 'DELETE'] as const).map((value) => (
          <Choice key={value} active={method === value} onClick={() => { setMethod(value); setSent(false); }}>{value}</Choice>
        ))}
        <button type="button" onClick={() => setSent(true)} className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Send className="h-3.5 w-3.5" /> Send request
        </button>
      </div>
      <div className="mt-3 max-w-sm">
        <Toggle label="Browser sends session cookie (adds state)" checked={remember} onChange={(next) => { setRemember(next); setSent(false); }} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Client → Server</p>
          <CodeBlock>{request}</CodeBlock>
        </div>
        <div>
          <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Server → Client</p>
          {sent ? <CodeBlock tone="good">{response}</CodeBlock> : <div className="flex h-full min-h-[104px] items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">Press “Send request” to see the response</div>}
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {remember
          ? 'With Cookie: session=abc123 attached, the server can recognize this user and attach Set-Cookie on login — headers carry state across otherwise independent requests.'
          : 'Without a cookie or token, the server treats this as a brand-new stranger: HTTP itself has no memory between requests.'}{' '}
        {method === 'GET' && 'GET is safe and idempotent: it reads a representation without changing server state.'}
        {method === 'POST' && 'POST is neither safe nor idempotent: retrying may create a second user. Use an Idempotency-Key for safe retries.'}
        {method === 'DELETE' && 'DELETE is idempotent: deleting the same resource twice leaves the same end state (the second call may return 404 or 204).'}
      </p>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Methods / semantics / statuses                                             */
/* -------------------------------------------------------------------------- */

const METHOD_DATA = [
  { name: 'GET', safe: true, idempotent: true, body: false, note: 'Read a representation. No defined request body semantics.' },
  { name: 'HEAD', safe: true, idempotent: true, body: false, note: 'Same headers as GET, no response body. Great for checking ETag or size.' },
  { name: 'OPTIONS', safe: true, idempotent: true, body: false, note: 'Discover capabilities or answer a CORS preflight.' },
  { name: 'POST', safe: false, idempotent: false, body: true, note: 'Create a subordinate resource or process data. Retrying can duplicate work.' },
  { name: 'PUT', safe: false, idempotent: true, body: true, note: 'Replace the full representation at a known URL.' },
  { name: 'PATCH', safe: false, idempotent: false, body: true, note: 'Partial update. Idempotent only if the patch itself is designed to be.' },
  { name: 'DELETE', safe: false, idempotent: true, body: false, note: 'Remove a resource. Repeating leaves the same final state.' },
] as const;

function MethodsLab() {
  const [selected, setSelected] = useState<string>('GET');
  const method = METHOD_DATA.find((item) => item.name === selected) ?? METHOD_DATA[0];
  return (
    <LabShell title="Method semantics explorer" subtitle="Click a method to inspect safety, idempotency, body semantics, and the exact request line.">
      <div className="flex flex-wrap gap-2">
        {METHOD_DATA.map((item) => (
          <Choice key={item.name} active={selected === item.name} onClick={() => setSelected(item.name)}>{item.name}</Choice>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone={method.safe ? 'good' : 'bad'}>{method.safe ? 'Safe' : 'Unsafe'}</Badge>
            <Badge tone={method.idempotent ? 'good' : 'neutral'}>{method.idempotent ? 'Idempotent' : 'Not idempotent'}</Badge>
            <Badge tone={method.body ? 'info' : 'neutral'}>{method.body ? 'May carry body' : 'No body semantics'}</Badge>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{method.note}</p>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            {method.safe
              ? 'Clients, crawlers, and prefetchers may retry safe methods freely.'
              : method.idempotent
                ? 'Clients and proxies may retry automatically after a network error.'
                : 'Do not auto-retry without an idempotency key or duplicate protection.'}
          </p>
        </div>
        <CodeBlock>{`${method.name} /api/users/42 HTTP/1.1\nHost: example.com${method.name === 'OPTIONS' ? '\nOrigin: https://app.example.com\nAccess-Control-Request-Method: DELETE' : method.body ? '\nContent-Type: application/json\n\n{"status":"active"}' : ''}`}</CodeBlock>
      </div>
    </LabShell>
  );
}

const STATUS_GUIDE = [
  { code: 200, label: 'OK', family: '2xx Success', tone: 'good', note: 'The request succeeded and the response carries the requested representation.' },
  { code: 201, label: 'Created', family: '2xx Success', tone: 'good', note: 'A new resource was created; include a Location header pointing to it.' },
  { code: 204, label: 'No Content', family: '2xx Success', tone: 'good', note: 'Success with no response body — common for DELETE or form submissions.' },
  { code: 206, label: 'Partial Content', family: '2xx Success', tone: 'good', note: 'Returns the byte range requested with Content-Range.' },
  { code: 304, label: 'Not Modified', family: '3xx Redirection', tone: 'info', note: 'Not a redirect: the cached copy is still valid, so reuse it with no body.' },
  { code: 307, label: 'Temporary Redirect', family: '3xx Redirection', tone: 'info', note: 'Temporary, and the client must preserve the original method and body.' },
  { code: 400, label: 'Bad Request', family: '4xx Client Error', tone: 'bad', note: 'Malformed syntax or invalid request parameters.' },
  { code: 401, label: 'Unauthorized', family: '4xx Client Error', tone: 'bad', note: 'Authentication missing or invalid; pair with WWW-Authenticate.' },
  { code: 403, label: 'Forbidden', family: '4xx Client Error', tone: 'bad', note: 'Authenticated (or anonymous) but not allowed to perform the action.' },
  { code: 404, label: 'Not Found', family: '4xx Client Error', tone: 'bad', note: 'The target resource does not exist — or is hidden intentionally.' },
  { code: 412, label: 'Precondition Failed', family: '4xx Client Error', tone: 'bad', note: 'If-Match or another precondition did not hold; used for optimistic concurrency.' },
  { code: 429, label: 'Too Many Requests', family: '4xx Client Error', tone: 'bad', note: 'Rate limited; include Retry-After and RateLimit headers.' },
  { code: 500, label: 'Internal Server Error', family: '5xx Server Error', tone: 'bad', note: 'Unexpected server failure — do not leak stack traces to clients.' },
  { code: 502, label: 'Bad Gateway', family: '5xx Server Error', tone: 'bad', note: 'A proxy or gateway received an invalid response from an upstream.' },
  { code: 503, label: 'Service Unavailable', family: '5xx Server Error', tone: 'bad', note: 'Temporary overload or maintenance; include Retry-After when possible.' },
  { code: 504, label: 'Gateway Timeout', family: '5xx Server Error', tone: 'bad', note: 'The upstream did not respond in time.' },
] as const;

function StatusLab() {
  const [selected, setSelected] = useState(200);
  const status = STATUS_GUIDE.find((item) => item.code === selected) ?? STATUS_GUIDE[0];
  return (
    <LabShell title="Status code explorer" subtitle="Click any status to see its family, meaning, and when to use it instead of returning 200 with an error body.">
      <div className="flex flex-wrap gap-2">
        {STATUS_GUIDE.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => setSelected(item.code)}
            aria-pressed={selected === item.code}
            className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              selected === item.code ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted'
            }`}
          >
            {item.code}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xl font-extrabold text-foreground">{status.code}</span>
          <Badge tone={status.tone}>{status.label}</Badge>
          <span className="text-[11px] font-semibold text-muted-foreground">{status.family}</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{status.note}</p>
        <div className="mt-3">
          <CodeBlock>{`HTTP/1.1 ${status.code} ${status.label}${status.code === 304 ? '\nETag: "v1"' : status.code === 401 ? '\nWWW-Authenticate: Bearer' : status.code === 429 ? '\nRetry-After: 30' : ''}${status.code === 204 || status.code === 304 ? '' : '\nContent-Type: application/json\n\n{"ok":true}'}`}</CodeBlock>
        </div>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Header labs                                                                */
/* -------------------------------------------------------------------------- */

const HEADER_GROUPS: Record<string, { name: string; value: string; why: string }[]> = {
  Request: [
    { name: 'Host', value: 'example.com', why: 'Mandatory in HTTP/1.1 — selects the virtual host. Omitted in HTTP/2 :authority.' },
    { name: 'Accept', value: 'application/json', why: 'Content negotiation: tells the server which media types the client understands.' },
    { name: 'Accept-Encoding', value: 'br, gzip', why: 'Advertises compression formats the client can decode.' },
    { name: 'Authorization', value: 'Bearer eyJ…', why: 'Carries credentials; treat as secret and never log it.' },
    { name: 'If-None-Match', value: '"v2"', why: 'Conditional request: asks for 304 if the ETag still matches.' },
  ],
  Response: [
    { name: 'Content-Type', value: 'text/html; charset=utf-8', why: 'Media type and charset so the browser decodes and renders correctly.' },
    { name: 'Cache-Control', value: 'public, max-age=3600', why: 'Freshness lifetime and caching scope for browsers and CDNs.' },
    { name: 'ETag', value: '"v2"', why: 'Validator used by If-None-Match for cache revalidation.' },
    { name: 'Vary', value: 'Accept-Encoding', why: 'Tells caches which request headers change the response variant.' },
    { name: 'Set-Cookie', value: 'session=abc; HttpOnly; Secure; SameSite=Lax', why: 'Asks the browser to store state for later requests.' },
  ],
  Representation: [
    { name: 'Content-Length', value: '14618', why: 'Exact body length in bytes for framing and progress.' },
    { name: 'Content-Encoding', value: 'br', why: 'Body compression format; client must decode it.' },
    { name: 'Content-Language', value: 'en', why: 'Natural language of the representation.' },
    { name: 'Content-Disposition', value: 'attachment; filename="report.pdf"', why: 'Controls whether the browser displays or downloads the payload.' },
  ],
  Custom: [
    { name: 'RateLimit-Remaining', value: '42', why: 'Application-defined header describing API quota state.' },
    { name: 'traceparent', value: '00-4bf92f…-00f067…-01', why: 'W3C Trace Context distributed tracing identifier.' },
  ],
};

function HeadersLab({ topicId }: { topicId: string }) {
  const initialGroup = topicId === 'response-headers' ? 'Response' : 'Request';
  const [group, setGroup] = useState<keyof typeof HEADER_GROUPS>(initialGroup);
  const [picked, setPicked] = useState(HEADER_GROUPS[initialGroup][0].name);
  const list = HEADER_GROUPS[group];
  const active = list.find((item) => item.name === picked) ?? list[0];

  return (
    <LabShell title={topicId === 'headers-intro' ? 'Header field anatomy' : topicId === 'response-headers' ? 'Response header workbench' : 'Request header workbench'} subtitle="Click a header to see its role and example value. RFC 9110 groups fields into request, response, and representation metadata.">
      {topicId === 'headers-intro' && (
        <div className="mb-4 flex flex-wrap gap-2">
          {(Object.keys(HEADER_GROUPS) as (keyof typeof HEADER_GROUPS)[]).map((key) => (
            <Choice key={key} active={group === key} onClick={() => { setGroup(key); setPicked(HEADER_GROUPS[key][0].name); }}>{key}</Choice>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col gap-1.5">
          {list.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setPicked(item.name)}
              aria-pressed={picked === item.name}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                picked === item.name ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              <span className="font-mono font-bold text-foreground">{item.name}</span>
              <span className="truncate font-mono text-[10px] text-muted-foreground">{item.value}</span>
            </button>
          ))}
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-sm font-bold text-primary">{active.name}:</p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{active.value}</p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{active.why}</p>
          <div className="mt-3">
            <CodeBlock>{`${group === 'Response' || topicId === 'response-headers' ? 'HTTP/1.1 200 OK' : `${topicId === 'cookies' ? 'GET /profile HTTP/1.1' : 'GET /api/users/42 HTTP/1.1'}`}\n${active.name}: ${active.value}`}</CodeBlock>
          </div>
        </div>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Cookies labs                                                               */
/* -------------------------------------------------------------------------- */

function CookieFlowLab() {
  const [step, setStep] = useState(0);
  const steps = [
    { title: '1 · User signs in', request: 'POST /login HTTP/1.1\nContent-Type: application/json\n\n{"email":"ada@example.com"}', response: 'HTTP/1.1 204 No Content\nSet-Cookie: session=s_9f2a; Path=/; HttpOnly; Secure; SameSite=Lax', note: 'The server validates credentials and returns no body — only a Set-Cookie instruction.' },
    { title: '2 · Browser stores the cookie', request: 'Cookie jar\nname: session\nvalue: s_9f2a\nscope: example.com/\nflags: HttpOnly · Secure · SameSite=Lax', response: '', note: 'HttpOnly hides it from document.cookie; Secure means it will only be sent over HTTPS.' },
    { title: '3 · Next request attaches it', request: 'GET /profile HTTP/1.1\nHost: example.com\nCookie: session=s_9f2a; theme=dark', response: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Welcome back, Ada</h1>', note: 'The browser automatically attaches matching cookies, turning stateless HTTP into a session.' },
    { title: '4 · Logout expires it', request: 'POST /logout HTTP/1.1\nCookie: session=s_9f2a', response: 'HTTP/1.1 204 No Content\nSet-Cookie: session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax', note: 'Max-Age=0 removes the cookie; the server must also invalidate the session store.' },
  ];
  const current = steps[step];
  return (
    <LabShell title="Cookie lifecycle" subtitle="Step through how Set-Cookie adds state to HTTP and how the browser replays it on later requests.">
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((item, index) => (
          <Choice key={item.title} active={step === index} onClick={() => setStep(index)}>{index + 1}</Choice>
        ))}
        <button type="button" onClick={() => setStep((s) => (s + 1) % steps.length)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-foreground hover:bg-muted">
          Next phase <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-4 text-sm font-bold text-foreground">{current.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{current.note}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <CodeBlock>{current.request}</CodeBlock>
        {current.response ? <CodeBlock tone="good">{current.response}</CodeBlock> : <div className="flex items-center justify-center rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">Stored locally in the browser cookie jar</div>}
      </div>
    </LabShell>
  );
}

function CookieSecurityLab() {
  const [httpOnly, setHttpOnly] = useState(true);
  const [secure, setSecure] = useState(true);
  const [sameSite, setSameSite] = useState<'Strict' | 'Lax' | 'None'>('Lax');
  const [maxAge, setMaxAge] = useState(3600);
  const sameSiteNoneInvalid = sameSite === 'None' && !secure;
  const flags = ['Path=/', httpOnly ? 'HttpOnly' : null, secure ? 'Secure' : null, `SameSite=${sameSite}`, `Max-Age=${maxAge}`].filter(Boolean) as string[];
  const header = `session=abc123; ${flags.join('; ')}`;
  return (
    <LabShell title="Cookie security builder" subtitle="Toggle attributes and watch the Set-Cookie header, browser behavior, and warnings update live.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="HttpOnly (blocks document.cookie)" checked={httpOnly} onChange={setHttpOnly} />
          <Toggle label="Secure (HTTPS only; required for None)" checked={secure} onChange={setSecure} />
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">SameSite</p>
            <div className="flex flex-wrap gap-2">
              {(['Strict', 'Lax', 'None'] as const).map((value) => (
                <Choice key={value} active={sameSite === value} onClick={() => setSameSite(value)}>{value}</Choice>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="cookie-max-age" className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <span>Max-Age</span><span>{maxAge}s</span>
            </label>
            <input id="cookie-max-age" type="range" min={0} max={86400} step={3600} value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} className="mt-2 w-full accent-[hsl(var(--primary))]" />
          </div>
        </div>
        <div className="space-y-3">
          <CodeBlock tone={sameSiteNoneInvalid ? 'bad' : 'good'}>{`Set-Cookie: ${header}`}</CodeBlock>
          <div className="rounded-xl border border-border bg-card p-3 text-xs leading-relaxed">
            <p className="font-bold text-foreground">Browser consequences</p>
            <ul className="mt-2 space-y-1.5 text-muted-foreground">
              <li>{httpOnly ? '✓ document.cookie cannot read this session token.' : '✗ JavaScript can read this token — XSS steals the session.'}</li>
              <li>{secure ? '✓ Cookie is only sent over HTTPS.' : '✗ Cookie can travel over plaintext HTTP.'}</li>
              <li>{sameSite === 'Strict' ? '✓ Cross-site requests never send this cookie.' : sameSite === 'Lax' ? '✓ Sent on top-level safe navigation; blocked on cross-site POST.' : sameSiteNoneInvalid ? '✗ SameSite=None without Secure is rejected by modern browsers.' : '⚠ SameSite=None sends cross-site — add CSRF defenses.'}</li>
              <li>{maxAge === 0 ? '✓ Max-Age=0 expires the cookie immediately.' : `• Cookie persists for ${Math.round(maxAge / 60)} minutes.`}</li>
            </ul>
          </div>
        </div>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* CORS lab                                                                   */
/* -------------------------------------------------------------------------- */

function CorsLab() {
  const [origin, setOrigin] = useState('https://app.example.com');
  const [method, setMethod] = useState('DELETE');
  const [authHeader, setAuthHeader] = useState(true);
  const [allowOrigin, setAllowOrigin] = useState('https://app.example.com');
  const [credentials, setCredentials] = useState(false);
  const preflight = !(method === 'GET' || method === 'HEAD' || method === 'POST') || authHeader;
  const originAllowed = allowOrigin === '*' ? !credentials : allowOrigin === origin;
  const allowed = originAllowed && !(credentials && allowOrigin === '*');
  return (
    <LabShell title="CORS preflight tester" subtitle="Choose a cross-origin request and server policy to see whether the browser sends a preflight and whether JavaScript may read the response.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <div>
            <label htmlFor="cors-origin" className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Request Origin</label>
            <select id="cors-origin" value={origin} onChange={(e) => setOrigin(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              <option value="https://app.example.com">https://app.example.com</option>
              <option value="https://evil.example">https://evil.example</option>
            </select>
          </div>
          <div>
            <label htmlFor="cors-method" className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Method</label>
            <select id="cors-method" value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
            </select>
          </div>
          <Toggle label="Authorization header (non-safelisted)" checked={authHeader} onChange={setAuthHeader} />
        </div>
        <div className="space-y-2">
          <div>
            <label htmlFor="cors-allow" className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Server Access-Control-Allow-Origin</label>
            <select id="cors-allow" value={allowOrigin} onChange={(e) => setAllowOrigin(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              <option value="https://app.example.com">https://app.example.com</option>
              <option value="*">* (wildcard)</option>
              <option value="https://other.example">https://other.example</option>
            </select>
          </div>
          <Toggle label="Cookies / credentials included" checked={credentials} onChange={setCredentials} />
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge tone={preflight ? 'info' : 'neutral'}>{preflight ? 'OPTIONS preflight required' : 'Simple request — no preflight'}</Badge>
            <Badge tone={allowed ? 'good' : 'bad'}>{allowed ? 'Browser allows read' : 'Browser blocks JS read'}</Badge>
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <CodeBlock>{`${preflight ? `OPTIONS /api/data HTTP/1.1\nOrigin: ${origin}\nAccess-Control-Request-Method: ${method}${authHeader ? '\nAccess-Control-Request-Headers: authorization' : ''}\n\n` : ''}${method} /api/data HTTP/1.1\nOrigin: ${origin}${credentials ? '\nCookie: session=abc' : ''}${authHeader ? '\nAuthorization: Bearer ...' : ''}`}</CodeBlock>
        <CodeBlock tone={allowed ? 'good' : 'bad'}>{`${preflight ? `HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: ${allowOrigin}\nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE${authHeader ? '\nAccess-Control-Allow-Headers: authorization' : ''}${credentials ? '\nAccess-Control-Allow-Credentials: true' : ''}\n\n` : ''}Access-Control-Allow-Origin: ${allowOrigin}${credentials ? '\nAccess-Control-Allow-Credentials: true' : ''}${allowOrigin === '*' ? '\nVary: Origin' : ''}`}</CodeBlock>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {credentials && allowOrigin === '*'
          ? 'Wildcard origin cannot be combined with credentials — the browser rejects the response.'
          : allowed
            ? 'The server explicitly authorizes this origin, so the browser exposes the response to JavaScript.'
            : 'CORS is enforced by the browser: the request may still reach the server, but JavaScript cannot read the response.'}
      </p>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Cache labs                                                                 */
/* -------------------------------------------------------------------------- */

function CachePolicyLab({ mode }: { mode: 'basics' | 'control' | 'advanced' }) {
  const [cacheEnabled, setCacheEnabled] = useState(true);
  const [maxAge, setMaxAge] = useState(600);
  const [sMaxAge, setSMaxAge] = useState(300);
  const [swr, setSwr] = useState(60);
  const [staleIfError, setStaleIfError] = useState(86400);
  const [noStore, setNoStore] = useState(false);
  const [immutable, setImmutable] = useState(false);
  const [age, setAge] = useState(mode === 'basics' ? 0 : 320);
  const [range, setRange] = useState(4);
  const [vary, setVary] = useState(true);
  const [cdnError, setCdnError] = useState(false);

  const browserControl = noStore ? 'no-store' : `max-age=${maxAge}${immutable ? ', immutable' : ''}`;
  const cdnControl = mode === 'advanced' ? `s-maxage=${sMaxAge}, stale-while-revalidate=${swr}, stale-if-error=${staleIfError}` : '';
  const cacheControl = noStore ? 'no-store' : ['public', browserControl, cdnControl].filter(Boolean).join(', ');

  const freshness = mode === 'advanced' ? sMaxAge : maxAge;
  const effectiveAge = range === 0 ? 0 : range === 1 ? Math.max(1, Math.floor(freshness * 0.5)) : range === 2 ? freshness + Math.min(swr, 30) : freshness + swr + 300;
  const isFresh = effectiveAge < freshness;
  const inSwr = !isFresh && mode === 'advanced' && effectiveAge < freshness + swr;
  const staleWin = !isFresh && mode === 'advanced' && effectiveAge < freshness + swr + staleIfError;

  let verdict = 'MISS → fetch from origin';
  let detail = 'No usable cached entry: fetch the full response and store it.';
  if (!cacheEnabled) { verdict = 'CACHE BYPASSED'; detail = 'Cache disabled: every request goes to the origin.'; }
  else if (noStore) { verdict = 'NOT STORED'; detail = 'no-store forbids writing the response to any cache.'; }
  else if (isFresh) { verdict = 'CACHE HIT (fresh)'; detail = `Age ${effectiveAge}s is below the ${freshness}s freshness lifetime — serve directly.`; }
  else if (inSwr) { verdict = 'STALE + REVALIDATE IN BACKGROUND'; detail = 'stale-while-revalidate lets the cache serve stale immediately while fetching a fresh copy.'; }
  else if (cdnError && staleWin) { verdict = 'STALE ON ERROR'; detail = 'Origin is returning 5xx; stale-if-error allows serving the cached copy.'; }
  else { verdict = 'REVALIDATE (conditional GET)'; detail = 'Freshness expired: send If-None-Match and expect 304 or a new 200.'; }

  return (
    <LabShell title={mode === 'advanced' ? 'RFC 9111 cache policy lab' : mode === 'control' ? 'Cache-Control builder' : 'Cache hit / miss simulator'} subtitle="Change the cache policy, then scrub through time to see whether a browser or CDN can reuse the stored response.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          {mode === 'basics' ? (
            <Toggle label="Browser cache available" checked={cacheEnabled} onChange={setCacheEnabled} />
          ) : (
            <>
              <Toggle label="Shared cache (CDN) enabled" checked={cacheEnabled} onChange={setCacheEnabled} />
              <Toggle label="no-store (forbid all caching)" checked={noStore} onChange={setNoStore} />
              <Toggle label="immutable (no reload revalidation)" checked={immutable} onChange={setImmutable} />
            </>
          )}
          {mode !== 'basics' && !noStore && (
            <div>
              <label htmlFor="cache-max-age" className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><span>max-age</span><span>{maxAge}s</span></label>
              <input id="cache-max-age" type="range" min={30} max={3600} step={30} value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} className="mt-2 w-full accent-[hsl(var(--primary))]" />
            </div>
          )}
          {mode === 'advanced' && !noStore && (
            <>
              <div>
                <label htmlFor="cache-s-max-age" className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><span>s-maxage (CDN)</span><span>{sMaxAge}s</span></label>
                <input id="cache-s-max-age" type="range" min={30} max={3600} step={30} value={sMaxAge} onChange={(e) => setSMaxAge(Number(e.target.value))} className="mt-2 w-full accent-[hsl(var(--primary))]" />
              </div>
              <div>
                <label htmlFor="cache-swr" className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><span>stale-while-revalidate</span><span>{swr}s</span></label>
                <input id="cache-swr" type="range" min={0} max={300} step={15} value={swr} onChange={(e) => setSwr(Number(e.target.value))} className="mt-2 w-full accent-[hsl(var(--primary))]" />
              </div>
              <Toggle label="Vary: Accept-Encoding" checked={vary} onChange={setVary} />
              <Toggle label="Origin is failing (5xx)" checked={cdnError} onChange={setCdnError} />
            </>
          )}
        </div>
        <div className="space-y-3">
          <div>
            <label htmlFor="cache-age" className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><span>Time since stored</span><span>{effectiveAge}s elapsed</span></label>
            <input id="cache-age" type="range" min={0} max={4} step={1} value={range} onChange={(e) => setRange(Number(e.target.value))} className="mt-2 w-full accent-[hsl(var(--primary))]" />
            <div className="mt-1 flex justify-between text-[9px] text-muted-foreground"><span>just stored</span><span>mid-life</span><span>expires</span><span>stale window</span><span>old</span></div>
          </div>
          <CodeBlock>{`Cache-Control: ${cacheControl}${vary ? '\nVary: Accept-Encoding' : ''}\nAge: ${effectiveAge}`}</CodeBlock>
          <div className="rounded-xl border border-border bg-card p-3">
            <Badge tone={verdict.includes('HIT') || verdict.includes('STALE ON') ? 'good' : verdict.includes('NOT') || verdict === 'CACHE BYPASSED' ? 'bad' : 'info'}>{verdict}</Badge>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{detail}</p>
          </div>
        </div>
      </div>
    </LabShell>
  );
}

function EtagLab() {
  const [changed, setChanged] = useState(false);
  const [validated, setValidated] = useState(false);
  const status = changed ? '200 OK' : '304 Not Modified';
  return (
    <LabShell title="ETag validation lab" subtitle="Send a conditional GET with If-None-Match. Toggle whether the origin file changed to see 304 (no bytes) vs 200 (new body).">
      <div className="flex flex-wrap items-center gap-2">
        <Toggle label="Origin file content changed" checked={changed} onChange={(next) => { setChanged(next); setValidated(false); }} />
        <button type="button" onClick={() => setValidated(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <Send className="h-3.5 w-3.5" /> Send conditional GET
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <CodeBlock>{'GET /app.js HTTP/1.1\nHost: example.com\nIf-None-Match: "v1"'}</CodeBlock>
        {validated ? (
          <CodeBlock tone={changed ? 'default' : 'good'}>{changed ? 'HTTP/1.1 200 OK\nETag: "v2"\nContent-Length: 18240\n\n// new file body (18 KB)' : 'HTTP/1.1 304 Not Modified\nETag: "v1"\n\n(no body — reuse cached copy)'}</CodeBlock>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">Send the conditional GET to validate the stored ETag</div>
        )}
      </div>
      {validated && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {changed
            ? 'Validator mismatch: the server returns 200 with a fresh ETag "v2" and the new representation. Bandwidth was spent because content changed.'
            : 'Validator match: 304 Not Modified has no body, saving 18 KB while keeping the cached copy fresh.'}
        </p>
      )}
    </LabShell>
  );
}

function CdnLab() {
  const [browserCached, setBrowserCached] = useState(false);
  const [cdnCached, setCdnCached] = useState(false);
  const [last, setLast] = useState<'none' | 'browser' | 'cdn' | 'origin'>('none');
  const [privateCache, setPrivateCache] = useState(false);
  const hit = last === 'browser' ? 'Browser hit · 2 ms' : last === 'cdn' ? 'CDN edge hit · 24 ms' : last === 'origin' ? 'Origin fetch · 280 ms' : 'Send a request';
  const request = (fromBrowser: boolean) => {
    if (fromBrowser && browserCached) { setLast('browser'); return; }
    if (cdnCached && !privateCache) { setLast('cdn'); setBrowserCached(true); return; }
    setLast('origin');
    if (!privateCache) setCdnCached(true);
    setBrowserCached(true);
  };
  return (
    <LabShell title="Browser vs CDN cache layers" subtitle="Send requests, purge a layer, or mark the response private to see which cache answers.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="Response is private (browser only)" checked={privateCache} onChange={(next) => { setPrivateCache(next); if (next) setCdnCached(false); }} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => request(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Send className="h-3.5 w-3.5" /> Request asset</button>
            <button type="button" onClick={() => { setCdnCached(false); }} className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-muted">Purge CDN</button>
            <button type="button" onClick={() => { setBrowserCached(false); setCdnCached(false); setLast('none'); }} className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-muted">Clear all</button>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <Badge tone={browserCached ? 'good' : 'neutral'}>Browser cache: {browserCached ? 'stored' : 'empty'}</Badge>
            <Badge tone={cdnCached ? 'good' : 'neutral'}>CDN edge: {cdnCached ? 'stored' : 'empty'}</Badge>
          </div>
        </div>
        <div className="grid grid-cols-3 items-center gap-2 rounded-2xl border border-border bg-card p-3 text-center">
          {[{ label: 'Browser', active: last === 'browser' || (last !== 'none' && browserCached) }, { label: 'CDN edge', active: last === 'cdn' || cdnCached }, { label: 'Origin', active: last === 'origin' }].map((node) => (
            <div key={node.label} className={`rounded-xl border px-2 py-3 ${node.active ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>
              <p className="text-[10px] font-bold uppercase tracking-wider">{node.label}</p>
            </div>
          ))}
          <p className="col-span-3 mt-1 text-xs font-bold text-foreground">{hit}</p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {privateCache
          ? 'private forbids shared CDN storage — every user must fetch from origin after their own browser cache expires.'
          : 'Public responses with s-maxage can be served from the nearest CDN edge; the browser layer is still checked first.'}
      </p>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* TLS / lifecycle labs                                                       */
/* -------------------------------------------------------------------------- */

const HANDSHAKE = [
  { label: 'ClientHello', detail: 'Client sends supported versions, cipher suites, SNI hostname, ALPN (h2, http/1.1), and an X25519 key share.', tone: 'info' },
  { label: 'ServerHello + EncryptedExtensions', detail: 'Server picks TLS 1.3 and cipher, returns its key share, and encrypts the rest of the handshake.', tone: 'info' },
  { label: 'Certificate + CertificateVerify', detail: 'Browser verifies the certificate chain to a trusted root, checks SAN hostname and dates, and validates the signature.', tone: 'good' },
  { label: 'Finished → encrypted HTTP', detail: 'Both sides derive traffic keys; forward secrecy protects past sessions. HTTP/2 starts immediately.', tone: 'good' },
] as const;

function TlsLab({ variant }: { variant: 'https' | 'certs' }) {
  const [step, setStep] = useState(0);
  const [zeroRtt, setZeroRtt] = useState(false);
  const [postMethod, setPostMethod] = useState(false);
  const [sanValid, setSanValid] = useState(true);
  return (
    <LabShell title={variant === 'certs' ? 'TLS 1.3 & certificate validator' : 'TLS 1.3 handshake walkthrough'} subtitle="Step through the handshake, then test certificate SAN validation and 0-RTT replay safety.">
      <div className="flex flex-wrap items-center gap-2">
        {HANDSHAKE.map((item, index) => (
          <Choice key={item.label} active={step === index} onClick={() => setStep(index)}>{index + 1}</Choice>
        ))}
        <button type="button" onClick={() => setStep((s) => (s + 1) % HANDSHAKE.length)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-foreground hover:bg-muted">Next <ChevronRight className="h-3.5 w-3.5" /></button>
      </div>
      <div className="mt-4 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={HANDSHAKE[step].tone}>{`Step ${step + 1} of ${HANDSHAKE.length}`}</Badge>
          <p className="text-sm font-bold text-foreground">{HANDSHAKE[step].label}</p>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{HANDSHAKE[step].detail}</p>
        <div className="mt-3">
          <CodeBlock>{step === 0 ? 'ClientHello\nserver_name: example.com\nalpn: h2, http/1.1\nkey_share: X25519 (32 bytes)' : step === 1 ? 'ServerHello\ncipher: TLS_AES_128_GCM_SHA256\nkey_share: X25519\n{EncryptedExtensions}' : step === 2 ? 'Certificate\n  SAN: DNS:example.com, DNS:www.example.com\n  issuer: R3 → ISRG Root X1\nCertificateVerify: signature verified ✓' : 'Finished ✓\nHTTP/2 :method=GET :path=/\nEncrypted application data →'}</CodeBlock>
        </div>
      </div>
      {(variant === 'certs' || variant === 'https') && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Toggle label="Certificate SAN includes this hostname" checked={sanValid} onChange={setSanValid} />
            <Toggle label="Client resumes session and tries 0-RTT" checked={zeroRtt} onChange={setZeroRtt} />
            <Toggle label="Replayed early request is POST /pay" checked={postMethod} onChange={setPostMethod} />
          </div>
          <CodeBlock tone={!sanValid ? 'bad' : zeroRtt && postMethod ? 'bad' : 'good'}>{!sanValid ? 'NET::ERR_CERT_COMMON_NAME_INVALID\nHostname does not match SAN — connection blocked.' : zeroRtt && postMethod ? 'SERVER MUST REJECT EARLY DATA\n0-RTT POST can be replayed — use 1-RTT for unsafe methods.' : zeroRtt ? '0-RTT GET accepted\nIdempotent early data is replay-safe (still rate-limit).' : 'TLS 1.3 handshake succeeds\nForward-secret keys · ALPN h2'}</CodeBlock>
        </div>
      )}
    </LabShell>
  );
}

function LifecycleLab() {
  const phases = [
    { id: 'DNS', label: 'DNS resolution', ms: 18, detail: 'Browser cache → OS stub → recursive resolver → root → .com TLD → authoritative NS → IP + TTL.' },
    { id: 'TCP', label: 'TCP 3-way handshake', ms: 26, detail: 'SYN (ISN client) → SYN-ACK (ISN server) → ACK. Connection can be pooled with keep-alive.' },
    { id: 'TLS', label: 'TLS 1.3 handshake', ms: 30, detail: 'ClientHello + key share, ServerHello + certificate, Finished — 1-RTT with forward secrecy.' },
    { id: 'HTTP', label: 'HTTP request / response', ms: 44, detail: 'Request bytes traverse the encrypted socket; response headers and body stream back.' },
  ];
  const [dnsCached, setDnsCached] = useState(false);
  const [keptAlive, setKeptAlive] = useState(false);
  const [reusedTls, setReusedTls] = useState(false);
  const total = phases.reduce((sum, phase) => sum + (phase.id === 'DNS' && dnsCached ? 0 : phase.id === 'TCP' && keptAlive ? 1 : phase.id === 'TLS' && reusedTls ? 0 : phase.ms), 0);
  return (
    <LabShell title="DNS → TCP → TLS → HTTP lifecycle" subtitle="Toggle cache/reuse conditions and see how setup latency changes before the first HTTP byte.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="DNS answer already cached" checked={dnsCached} onChange={setDnsCached} />
          <Toggle label="Reuse keep-alive TCP connection" checked={keptAlive} onChange={setKeptAlive} />
          <Toggle label="Resume TLS session" checked={reusedTls} onChange={setReusedTls} />
        </div>
        <div className="rounded-2xl border border-border bg-card p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">Estimated setup</span>
            <span className="font-mono text-lg font-extrabold tabular-nums text-primary">{total} ms</span>
          </div>
          <div className="mt-3 space-y-2">
            {phases.map((phase) => (
              <div key={phase.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono font-bold text-foreground">{phase.id}</span>
                <span className="text-muted-foreground">{phase.label}</span>
                <span className="font-mono text-muted-foreground">{phase.id === 'DNS' && dnsCached ? '0 ms (cache)' : phase.id === 'TCP' && keptAlive ? '1 ms (pooled)' : phase.id === 'TLS' && reusedTls ? '0 ms (resumed)' : `${phase.ms} ms`}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {phases.map((phase) => (
          <p key={phase.id} className="text-[11px] leading-relaxed text-muted-foreground"><strong className="text-foreground">{phase.id}:</strong> {phase.detail}</p>
        ))}
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* HTTP/2 vs HTTP/3 multiplexing lab                                          */
/* -------------------------------------------------------------------------- */

function MultiplexLab() {
  const [protocol, setProtocol] = useState<'http1' | 'http2' | 'http3'>('http2');
  const [dropPacket, setDropPacket] = useState(true);
  const rows = useMemo(() => {
    const slow = dropPacket ? 320 : 40;
    if (protocol === 'http1') {
      return [
        { name: 'Style.css', state: 'done', ms: 40, note: 'Request 1 completes' },
        { name: 'App.js', state: dropPacket ? 'blocked' : 'done', ms: dropPacket ? 40 + slow : 80, note: dropPacket ? 'Single connection stalled by TCP loss' : 'Starts after response 1' },
        { name: 'Avatar.webp', state: 'queued', ms: 420, note: 'Head-of-line queued behind App.js' },
      ];
    }
    if (protocol === 'http2') {
      return [
        { name: 'Style.css', state: 'done', ms: 42, note: 'Stream 1 interleaved' },
        { name: 'App.js', state: dropPacket ? 'stalled' : 'done', ms: dropPacket ? 360 : 46, note: dropPacket ? 'Lost TCP segment blocks ALL streams (TCP HOL)' : 'Stream 2 interleaved' },
        { name: 'Avatar.webp', state: dropPacket ? 'stalled' : 'done', ms: dropPacket ? 360 : 48, note: dropPacket ? 'Stream 3 waits for stream 2 packet retransmit' : 'Stream 3 interleaved' },
      ];
    }
    return [
      { name: 'Style.css', state: 'done', ms: 32, note: 'QUIC stream 1' },
      { name: 'App.js', state: dropPacket ? 'retry' : 'done', ms: dropPacket ? 90 : 34, note: dropPacket ? 'Only stream 2 retransmits — others continue' : 'QUIC stream 2' },
      { name: 'Avatar.webp', state: 'done', ms: 36, note: 'QUIC stream 3 unaffected by stream 2 loss' },
    ];
  }, [protocol, dropPacket]);

  return (
    <LabShell title="Multiplexing & head-of-line blocking lab" subtitle="Switch protocols and simulate packet loss to see how streams behave.">
      <div className="flex flex-wrap items-center gap-2">
        {([['http1', 'HTTP/1.1'], ['http2', 'HTTP/2'], ['http3', 'HTTP/3']] as const).map(([value, label]) => (
          <Choice key={value} active={protocol === value} onClick={() => setProtocol(value)}>{label}</Choice>
        ))}
        <div className="ml-auto"><Toggle label="Drop packet on App.js" checked={dropPacket} onChange={setDropPacket} /></div>
      </div>
      <div className="mt-4 space-y-2">
        {rows.map((row) => (
          <div key={row.name} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold text-foreground"><Server className="h-3.5 w-3.5 text-primary" /> {row.name}</span>
              <Badge tone={row.state === 'done' ? 'good' : row.state === 'blocked' || row.state === 'stalled' ? 'bad' : 'info'}>{row.state} · {row.ms} ms</Badge>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className={`h-full rounded-full ${row.state === 'done' ? 'bg-emerald-600 dark:bg-emerald-400' : row.state === 'stalled' || row.state === 'blocked' ? 'bg-red-500' : 'bg-primary'}`} style={{ width: `${Math.min(100, Math.max(12, 100 - row.ms / 4))}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">{row.note}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {protocol === 'http1' && 'HTTP/1.1 sends one request at a time per connection; browsers open ~6 parallel connections per origin.'}
        {protocol === 'http2' && 'HTTP/2 multiplexes streams over one TCP connection, but a single lost TCP segment still stalls every stream.'}
        {protocol === 'http3' && 'HTTP/3 runs streams over QUIC (UDP); packet loss on one stream does not head-of-line block the others.'}
      </p>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Realtime lab                                                               */
/* -------------------------------------------------------------------------- */

function RealtimeLab() {
  const [mode, setMode] = useState<'ws' | 'sse'>('ws');
  const [events, setEvents] = useState<string[]>(['GET /chat HTTP/1.1', mode === 'ws' ? 'Upgrade: websocket' : 'Accept: text/event-stream']);
  const pushServer = () => setEvents((prev) => [...prev.slice(-6), mode === 'ws' ? '← {"type":"chat","text":"Hello!"}' : '← event: update\\ndata: {"price":105.4}']);
  const pushClient = () => { if (mode === 'ws') setEvents((prev) => [...prev.slice(-6), '→ {"type":"ping"}']); };
  const switchMode = (next: 'ws' | 'sse') => {
    setMode(next);
    setEvents([`GET /${next === 'ws' ? 'chat' : 'feed'} HTTP/1.1`, next === 'ws' ? 'Upgrade: websocket' : 'Accept: text/event-stream', next === 'ws' ? 'HTTP/1.1 101 Switching Protocols' : 'HTTP/1.1 200 OK\\nContent-Type: text/event-stream']);
  };
  return (
    <LabShell title="WebSocket vs Server-Sent Events" subtitle="Compare the handshake and message directions. WebSockets are full-duplex; SSE is server-to-client over standard HTTP.">
      <div className="flex flex-wrap items-center gap-2">
        {([['ws', 'WebSocket'], ['sse', 'Server-Sent Events']] as const).map(([value, label]) => (
          <Choice key={value} active={mode === value} onClick={() => switchMode(value)}>{label}</Choice>
        ))}
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={pushServer} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground hover:opacity-90"><Server className="h-3.5 w-3.5" /> Push server event</button>
          <button type="button" onClick={pushClient} disabled={mode === 'sse'} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-foreground hover:bg-muted disabled:opacity-40"><Send className="h-3.5 w-3.5" /> Send client message</button>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.3fr]">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-xs font-bold text-foreground"><ArrowLeftRight className="h-3.5 w-3.5 text-primary" /> {mode === 'ws' ? 'Full-duplex TCP' : 'Unidirectional HTTP stream'}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {mode === 'ws'
              ? 'Handshake starts as HTTP GET with Upgrade: websocket; 101 Switching Protocols switches to binary/text frames. Use for chat, games, collaborative cursors.'
              : 'Plain HTTP response stays open with text/event-stream. Browser auto-reconnects with Last-Event-ID; ideal for tickers and LLM token streaming.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="good">Ordered delivery</Badge>
            <Badge tone={mode === 'ws' ? 'info' : 'neutral'}>{mode === 'ws' ? 'Client ↔ Server' : 'Server → Client only'}</Badge>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3">
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Connection log</p>
          <div className="space-y-1.5 font-mono text-[11px] text-foreground">
            {events.map((event, index) => (
              <p key={`${event}-${index}`} className="whitespace-pre-wrap break-words rounded-lg bg-muted/50 px-2.5 py-1.5">{event}</p>
            ))}
          </div>
        </div>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Performance lab                                                            */
/* -------------------------------------------------------------------------- */

function PerformanceLab() {
  const [brotli, setBrotli] = useState(false);
  const [cache, setCache] = useState(false);
  const [preconnect, setPreconnect] = useState(false);
  const [lazyImages, setLazyImages] = useState(false);
  let ms = 1800;
  if (brotli) ms -= 420;
  if (cache) ms = Math.round(ms * 0.28);
  if (preconnect) ms -= 140;
  if (lazyImages) ms -= 180;
  ms = Math.max(180, ms);
  const pct = Math.max(8, Math.round((1 - ms / 1800) * 100));
  return (
    <LabShell title="Performance budget lab" subtitle="Toggle optimizations and watch simulated first-load time and bytes drop. Measure before you optimize.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="Brotli compression (text assets)" checked={brotli} onChange={setBrotli} />
          <Toggle label="Immutable cached assets (repeat visit)" checked={cache} onChange={setCache} />
          <Toggle label="preconnect to critical origin" checked={preconnect} onChange={setPreconnect} />
          <Toggle label="Lazy-load below-the-fold images" checked={lazyImages} onChange={setLazyImages} />
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Simulated load</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums text-foreground">{ms} ms</p>
            </div>
            <Badge tone={ms < 700 ? 'good' : ms < 1300 ? 'info' : 'bad'}>{pct}% faster</Badge>
          </div>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(6, Math.round((ms / 1800) * 100))}%` }} />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Baseline 1800 ms. Real audits use Chrome DevTools / WebPageTest and Core Web Vitals (LCP &lt; 2.5s, INP &lt; 200ms, CLS &lt; 0.1).
          </p>
        </div>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Semantics lab                                                              */
/* -------------------------------------------------------------------------- */

function SemanticsLab() {
  const [method, setMethod] = useState<'GET' | 'PUT' | 'PATCH' | 'DELETE' | 'POST'>('PATCH');
  const [etagMatches, setEtagMatches] = useState(true);
  const [range, setRange] = useState(true);
  const safe = method === 'GET';
  const idempotent = method === 'GET' || method === 'PUT' || method === 'DELETE';
  const preconditions = method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  const status = preconditions && !etagMatches ? '412 Precondition Failed' : range && method === 'GET' ? '206 Partial Content' : method === 'POST' ? '201 Created' : method === 'DELETE' ? '204 No Content' : '200 OK';
  return (
    <LabShell title="Semantics & preconditions lab" subtitle="Pick a method, toggle validators and Range, and see the resulting status plus safe/idempotent classification.">
      <div className="flex flex-wrap gap-2">
        {(['GET', 'PUT', 'PATCH', 'POST', 'DELETE'] as const).map((value) => (
          <Choice key={value} active={method === value} onClick={() => setMethod(value)}>{value}</Choice>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone={safe ? 'good' : 'bad'}>{safe ? 'Safe' : 'Unsafe'}</Badge>
        <Badge tone={idempotent ? 'good' : 'neutral'}>{idempotent ? 'Idempotent' : 'Not idempotent'}</Badge>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label='If-Match ETag still matches "v7"' checked={etagMatches} onChange={setEtagMatches} />
          <Toggle label="Request Range: bytes=0-1023" checked={range} onChange={setRange} />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {preconditions
              ? etagMatches ? 'Precondition satisfied: the write proceeds.' : 'Precondition failed: return 412 so the client re-reads before overwriting.'
              : 'GET/HEAD use If-None-Match for 304 cache validation; Range on GET returns 206 with Content-Range.'}
          </p>
        </div>
        <CodeBlock tone={status.startsWith('412') ? 'bad' : 'good'}>{`${method} /records/42 HTTP/1.1\nHost: example.com${preconditions ? '\nIf-Match: "v7"' : ''}${range && method === 'GET' ? '\nRange: bytes=0-1023' : ''}\n\nHTTP/1.1 ${status}${status.startsWith('206') ? '\nContent-Range: bytes 0-1023/8192' : status.startsWith('412') ? '\nETag: "v8"' : ''}`}</CodeBlock>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Security headers lab                                                       */
/* -------------------------------------------------------------------------- */

function SecurityHeadersLab() {
  const [nonce, setNonce] = useState(true);
  const [hsts, setHsts] = useState(true);
  const [frameAncestors, setFrameAncestors] = useState(true);
  const [isolation, setIsolation] = useState(true);
  const [nosniff, setNosniff] = useState(true);
  const csp = `default-src 'self'; script-src ${nonce ? "'nonce-r4nd0m' 'strict-dynamic'" : "'unsafe-inline'"}; object-src 'none'; base-uri 'none'${frameAncestors ? "; frame-ancestors 'none'" : ''}`;
  return (
    <LabShell title="Security header builder" subtitle="Toggle protections and see the response headers plus whether an injected inline script and framing attempt are blocked.">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="CSP nonce + strict-dynamic" checked={nonce} onChange={setNonce} />
          <Toggle label="HSTS includeSubDomains; preload" checked={hsts} onChange={setHsts} />
          <Toggle label="CSP frame-ancestors 'none'" checked={frameAncestors} onChange={setFrameAncestors} />
          <Toggle label="COOP + COEP isolation" checked={isolation} onChange={setIsolation} />
          <Toggle label="X-Content-Type-Options: nosniff" checked={nosniff} onChange={setNosniff} />
        </div>
        <div className="space-y-3">
          <CodeBlock>{`Content-Security-Policy: ${csp}${hsts ? '\nStrict-Transport-Security: max-age=63072000; includeSubDomains; preload' : ''}${isolation ? '\nCross-Origin-Opener-Policy: same-origin\nCross-Origin-Embedder-Policy: require-corp' : ''}${nosniff ? '\nX-Content-Type-Options: nosniff' : ''}`}</CodeBlock>
          <div className="rounded-xl border border-border bg-card p-3 text-xs leading-relaxed">
            <p className="font-bold text-foreground">Browser checks</p>
            <ul className="mt-2 space-y-1.5 text-muted-foreground">
              <li>{nonce ? '✓ Injected inline <script> blocked (missing nonce).' : '✗ unsafe-inline allows injected scripts to execute.'}</li>
              <li>{frameAncestors ? '✓ Page cannot be framed (clickjacking blocked).' : '✗ Framing allowed — add frame-ancestors.'}</li>
              <li>{hsts ? '✓ Future visits forced to HTTPS.' : '• HSTS off — first visit can be downgraded.'}</li>
              <li>{isolation ? '✓ crossOriginIsolated features available.' : '• COOP/COEP off — SharedArrayBuffer unavailable.'}</li>
            </ul>
          </div>
        </div>
      </div>
    </LabShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Dispatcher                                                                 */
/* -------------------------------------------------------------------------- */

export function LessonLab({ topicId, type }: { topicId?: string; type: FlowVisualizerType }) {
  const id = topicId ?? TYPE_TO_TOPIC[type] ?? 'http-intro';
  switch (id) {
    case 'http-intro': return <HttpIntroLab />;
    case 'request-response': return <RequestFlowLab />;
    case 'methods': return <MethodsLab />;
    case 'status-codes': return <StatusLab />;
    case 'headers-intro':
    case 'request-headers':
    case 'response-headers': return <HeadersLab topicId={id} />;
    case 'cookies': return <CookieFlowLab />;
    case 'cookie-security': return <CookieSecurityLab />;
    case 'cors-security': return <CorsLab />;
    case 'caching-basics': return <CachePolicyLab mode="basics" />;
    case 'cache-control': return <CachePolicyLab mode="control" />;
    case 'advanced-caching': return <CachePolicyLab mode="advanced" />;
    case 'etag-last-modified': return <EtagLab />;
    case 'browser-vs-cdn': return <CdnLab />;
    case 'https': return <TlsLab variant="https" />;
    case 'tls-certificates': return <TlsLab variant="certs" />;
    case 'dns-connection-lifecycle': return <LifecycleLab />;
    case 'http2-http3': return <MultiplexLab />;
    case 'websockets-sse': return <RealtimeLab />;
    case 'performance': return <PerformanceLab />;
    case 'http-semantics': return <SemanticsLab />;
    case 'security-headers': return <SecurityHeadersLab />;
    default: return <HttpIntroLab />;
  }
}
