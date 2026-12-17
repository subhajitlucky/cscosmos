'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Code,
  Copy,
  Eye,
  Globe,
  Laptop,
  List,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import FlowVisualizer from '../components/visualizations/FlowVisualizer';

interface Header {
  id: string;
  key: string;
  value: string;
}

type ResponseTab = 'visual' | 'raw' | 'headers';
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS';
type HttpVersion = 'HTTP/1.1' | 'HTTP/2' | 'HTTP/3';

interface Preset {
  method: Method;
  status: string;
  protocol: HttpVersion;
  headers: Header[];
}

const RESPONSE_TABS: { id: ResponseTab; label: string; icon: typeof Eye }[] = [
  { id: 'visual', label: 'Visualization', icon: Eye },
  { id: 'raw', label: 'Raw Body', icon: Code },
  { id: 'headers', label: 'Response Headers', icon: List },
];

const STATUS_TEXT: Record<string, string> = {
  '101': 'Switching Protocols',
  '200': 'OK',
  '201': 'Created',
  '204': 'No Content',
  '206': 'Partial Content',
  '301': 'Moved Permanently',
  '304': 'Not Modified',
  '307': 'Temporary Redirect',
  '308': 'Permanent Redirect',
  '400': 'Bad Request',
  '401': 'Unauthorized',
  '403': 'Forbidden',
  '404': 'Not Found',
  '412': 'Precondition Failed',
  '429': 'Too Many Requests',
  '500': 'Internal Server Error',
  '502': 'Bad Gateway',
  '503': 'Service Unavailable',
  '504': 'Gateway Timeout',
};

const STATUS_CODES = Object.keys(STATUS_TEXT);

const PRESETS: Record<string, Preset> = {
  REST_API: {
    method: 'GET',
    status: '200',
    protocol: 'HTTP/1.1',
    headers: [
      { id: '1', key: 'Accept', value: 'application/json' },
      { id: '2', key: 'Authorization', value: 'Bearer token_123' },
    ],
  },
  STATIC_FILE: {
    method: 'GET',
    status: '304',
    protocol: 'HTTP/1.1',
    headers: [
      { id: '1', key: 'If-None-Match', value: '"v2.1"' },
      { id: '2', key: 'Accept', value: 'image/webp' },
    ],
  },
  FORM_SUBMIT: {
    method: 'POST',
    status: '201',
    protocol: 'HTTP/1.1',
    headers: [{ id: '1', key: 'Content-Type', value: 'application/json' }],
  },
  CORS_PREFLIGHT: {
    method: 'OPTIONS',
    status: '204',
    protocol: 'HTTP/1.1',
    headers: [
      { id: '1', key: 'Origin', value: 'https://app.example.com' },
      { id: '2', key: 'Access-Control-Request-Method', value: 'DELETE' },
      { id: '3', key: 'Access-Control-Request-Headers', value: 'authorization' },
    ],
  },
  WEBSOCKET_UPGRADE: {
    method: 'GET',
    status: '101',
    protocol: 'HTTP/1.1',
    headers: [
      { id: '1', key: 'Upgrade', value: 'websocket' },
      { id: '2', key: 'Connection', value: 'Upgrade' },
      { id: '3', key: 'Sec-WebSocket-Key', value: 'dGhlIHNhbXBsZSBub25jZQ==' },
      { id: '4', key: 'Sec-WebSocket-Version', value: '13' },
    ],
  },
  HTTP3_QUIC: {
    method: 'GET',
    status: '200',
    protocol: 'HTTP/3',
    headers: [
      { id: '1', key: 'Accept', value: 'application/json' },
      { id: '2', key: 'Alt-Svc', value: 'h3=":443"; ma=86400' },
    ],
  },
  ETAG_REVALIDATE: {
    method: 'GET',
    status: '304',
    protocol: 'HTTP/2',
    headers: [{ id: '1', key: 'If-None-Match', value: '"v2.1"' }],
  },
};

interface ResponseState {
  status: string;
  protocol: HttpVersion;
  headers: Record<string, string>;
  body: string;
  waterfall: { label: string; ms: number }[];
}

interface LogItem {
  id: number;
  text: string;
  type: 'info' | 'success' | 'error';
}

const panelClass = 'rounded-3xl border border-border bg-card shadow-sm transition-colors';
const fieldClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary';

function statusTone(status: string): string {
  if (status === '200' || status === '201' || status === '204' || status === '206' || status === '304' || status === '101') return 'text-emerald-700 dark:text-emerald-300';
  if (status === '301' || status === '307' || status === '308') return 'text-primary';
  return 'text-red-700 dark:text-red-300';
}

function headerValue(headers: Header[], key: string): string {
  return headers.find((header) => header.key.trim().toLowerCase() === key.toLowerCase())?.value.trim() ?? '';
}

const Playground = () => {
  const [method, setMethod] = useState<Method>('GET');
  const [protocol, setProtocol] = useState<HttpVersion>('HTTP/1.1');
  const [cacheEnabled, setCacheEnabled] = useState(true);
  const [status, setStatus] = useState('200');
  const [latency, setLatency] = useState(1000);
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [activeResponseTab, setActiveResponseTab] = useState<ResponseTab>('visual');
  const [requestHeaders, setRequestHeaders] = useState<Header[]>([
    { id: '1', key: 'Accept', value: 'application/json' },
    { id: '2', key: 'User-Agent', value: 'WebProtocols/1.0' },
  ]);
  const [cookies, setCookies] = useState<Record<string, string>>({ pref_theme: 'dark' });
  const [response, setResponse] = useState<ResponseState | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const applyPreset = (name: keyof typeof PRESETS) => {
    const preset = PRESETS[name];
    if (!preset) return;
    clearTimers();
    setIsRunning(false);
    setMethod(preset.method);
    setProtocol(preset.protocol);
    setStatus(preset.status);
    setRequestHeaders(preset.headers.map((header) => ({ ...header, id: `${name}-${header.id}` })));
    setResponse(null);
    setLogs([{ id: Date.now(), text: `[SYSTEM] Applied ${name.replace(/_/g, ' ')} preset`, type: 'info' as const }]);
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const preset = params.get('preset');
      if (preset && preset in PRESETS) applyPreset(preset as keyof typeof PRESETS);
    } catch {
      // Ignore malformed query strings.
    }
  }, []);

  const displayedStatus = response?.status ?? status;
  const statusLabel = `${displayedStatus} ${STATUS_TEXT[displayedStatus] ?? 'Unknown'}`;

  const copyAsCurl = () => {
    let curl = `curl -X ${method} 'https://api.webprotocols.dev/api/v1/resource'`;
    requestHeaders.forEach((header) => {
      if (header.key && header.value) curl += ` \\\n  -H '${header.key}: ${header.value}'`;
    });
    const cookieStr = Object.entries(cookies).map(([key, value]) => `${key}=${value}`).join('; ');
    if (cookieStr) curl += ` \\\n  -b '${cookieStr}'`;
    void navigator.clipboard?.writeText(curl).catch(() => undefined);
    setLogs((prev) => [{ id: Date.now(), text: '[SYSTEM] Copied as cURL command', type: 'info' as const }, ...prev].slice(0, 15));
  };

  const addHeader = () => {
    setRequestHeaders((prev) => [...prev, { id: `h-${Date.now()}`, key: '', value: '' }]);
  };

  const removeHeader = (id: string) => {
    setRequestHeaders((prev) => prev.filter((header) => header.id !== id));
  };

  const updateHeader = (id: string, field: 'key' | 'value', value: string) => {
    setRequestHeaders((prev) => prev.map((header) => (header.id === id ? { ...header, [field]: value } : header)));
  };

  const runSimulation = () => {
    clearTimers();
    setIsRunning(true);
    setResponse(null);
    const requestId = Date.now();
    const versionLabel = protocol;
    const requestLog: LogItem = {
      id: requestId,
      text: `[REQUEST] ${method} /api/v1/resource ${versionLabel}`,
      type: 'info',
    };
    setLogs((prev) => [requestLog, ...prev].slice(0, 15));

    const dnsMs = Math.round(latency * 0.06);
    const tcpMs = Math.round(latency * 0.12);
    const tlsMs = Math.round(latency * 0.16);
    const ttfbMs = Math.max(0, latency - dnsMs - tcpMs - tlsMs - Math.round(latency * 0.1));
    const downloadMs = Math.round(latency * 0.1);

    const tcpTimer = window.setTimeout(() => {
      setLogs((prev) => [{ id: Date.now(), text: `[TCP] Connected to 93.184.216.34:443 (${protocol === 'HTTP/3' ? 'UDP/QUIC' : 'TLS'} setup ${tlsMs}ms)`, type: 'info' as const }, ...prev].slice(0, 15));
    }, Math.max(80, Math.round(latency * 0.18)));
    const responseTimer = window.setTimeout(() => {
      const accept = headerValue(requestHeaders, 'Accept');
      const origin = headerValue(requestHeaders, 'Origin');
      const auth = headerValue(requestHeaders, 'Authorization');
      const ifNoneMatch = headerValue(requestHeaders, 'If-None-Match');
      const rangeHeader = headerValue(requestHeaders, 'Range');
      const cookieNames = Object.keys(cookies);
      const contentType = accept.includes('image/webp') ? 'image/webp' : accept.includes('text/html') ? 'text/html; charset=utf-8' : 'application/json';
      let effectiveStatus = status;
      let ruleNote = '';

      // Authorization rule: malformed/expired bearer tokens fail, valid token overrides a 401 scenario.
      if (method !== 'OPTIONS' && auth) {
        const validBearer = /^Bearer\s+token_123$/i.test(auth);
        if (!validBearer) {
          effectiveStatus = '401';
          ruleNote = 'Authorization header rejected → 401 Unauthorized';
        } else if (status === '401') {
          effectiveStatus = '200';
          ruleNote = 'Valid bearer token satisfied the 401 scenario → 200 OK';
        }
      }

      // Conditional GET rule: If-None-Match drives 304 vs 200 when the cache is enabled.
      if (method === 'GET' && (status === '200' || status === '304') && ifNoneMatch) {
        if (cacheEnabled && ifNoneMatch === '"v2.1"') {
          effectiveStatus = '304';
          ruleNote = 'If-None-Match matched ETag "v2.1" → 304 Not Modified';
        } else {
          effectiveStatus = '200';
          ruleNote = cacheEnabled ? 'If-None-Match mismatch → full 200 response' : 'Cache disabled → full 200 response';
        }
      } else if (status === '304' && !cacheEnabled) {
        effectiveStatus = '200';
        ruleNote = 'Cache disabled → no stored validator, full 200 response';
      }

      // Range rule: partial GET returns 206 with Content-Range.
      if (method === 'GET' && rangeHeader && (effectiveStatus === '200' || effectiveStatus === '206')) {
        effectiveStatus = '206';
        ruleNote = 'Range header present → 206 Partial Content';
      }

      const isCacheHit = cacheEnabled && effectiveStatus === '304';
      const resHeaders: Record<string, string> = {
        Date: new Date().toUTCString(),
        Server: 'WebProtocols-Edge/2.1',
        'X-Cache': !cacheEnabled ? 'BYPASS' : isCacheHit ? 'HIT' : 'MISS',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
        'X-Content-Type-Options': 'nosniff',
      };
      let body = '';

      if (effectiveStatus === '101') {
        resHeaders.Upgrade = 'websocket';
        resHeaders.Connection = 'Upgrade';
        resHeaders['Sec-WebSocket-Accept'] = 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=';
        ruleNote = 'WebSocket upgrade accepted → 101 Switching Protocols';
      } else {
        if (effectiveStatus !== '204' && effectiveStatus !== '304') {
          resHeaders['Content-Type'] = contentType;
        }
        resHeaders['Cache-Control'] = !cacheEnabled
          ? 'no-store'
          : cookieNames.length > 0
            ? 'private, max-age=3600'
            : 'public, max-age=3600';
        if (method === 'GET' && (effectiveStatus === '200' || effectiveStatus === '304' || effectiveStatus === '206')) {
          resHeaders.ETag = '"v2.1"';
        }
        if (auth && /^Bearer\s+token_123$/i.test(auth)) {
          resHeaders['X-Auth-User'] = 'ada';
        }
        if (origin) {
          resHeaders['Access-Control-Allow-Origin'] = origin;
          resHeaders['Access-Control-Allow-Credentials'] = 'true';
        }
        const varyParts = [origin ? 'Origin' : '', cookieNames.length > 0 ? 'Cookie' : ''].filter(Boolean);
        if (varyParts.length > 0) resHeaders.Vary = varyParts.join(', ');
        if (cookieNames.length > 0) resHeaders['X-Request-Cookies'] = cookieNames.join(', ');
        if (effectiveStatus === '301' || effectiveStatus === '307' || effectiveStatus === '308') {
          resHeaders.Location = '/api/v2/resource';
        }
        if (effectiveStatus === '401') resHeaders['WWW-Authenticate'] = 'Bearer realm="api"';
        if (effectiveStatus === '412') resHeaders['WWW-Authenticate'] = 'If-Match failed';
        if (effectiveStatus === '429') resHeaders['Retry-After'] = '30';
        if (effectiveStatus === '206') {
          const rangeMatch = rangeHeader.match(/bytes=(\d+)-(\d+)/);
          const start = rangeMatch ? Number(rangeMatch[1]) : 0;
          const end = rangeMatch ? Number(rangeMatch[2]) : 1023;
          resHeaders['Content-Range'] = `bytes ${start}-${end}/8192`;
          resHeaders['Content-Length'] = String(Math.max(1, end - start + 1));
          body = JSON.stringify({ slice: `${start}-${end}`, bytes: end - start + 1 });
        } else if (effectiveStatus === '200' || effectiveStatus === '201') {
          body = JSON.stringify(
            contentType === 'image/webp'
              ? { asset: '/hero.webp', bytes: 18240, encoding: protocol === 'HTTP/3' ? 'br · h3' : 'br' }
              : { id: 101, name: 'Playground Resource', status: effectiveStatus === '201' ? 'created' : 'active' },
            null,
            2,
          );
        } else if (effectiveStatus === '404' || effectiveStatus === '400' || effectiveStatus === '403' || effectiveStatus === '500' || effectiveStatus === '502' || effectiveStatus === '503' || effectiveStatus === '504') {
          body = JSON.stringify({ error: STATUS_TEXT[effectiveStatus] ?? 'Error', status: Number(effectiveStatus) }, null, 2);
        }
      }

      const waterfall = [
        { label: 'DNS', ms: dnsMs },
        { label: 'TCP', ms: tcpMs },
        { label: 'TLS', ms: tlsMs },
        { label: 'TTFB', ms: ttfbMs },
        { label: 'Download', ms: downloadMs },
      ];

      setResponse({ status: effectiveStatus, protocol, headers: resHeaders, body, waterfall });
      const extraLogs: LogItem[] = [];
      if (ruleNote) {
        extraLogs.push({ id: Date.now() + 2, text: `[RULE] ${ruleNote}`, type: 'info' as const });
      }
      if (effectiveStatus === '101') {
        extraLogs.push({ id: Date.now() + 3, text: '[WS] Frames: client {"type":"ping"} → server {"type":"pong"}', type: 'success' as const });
      }
      setLogs((prev) => [
        {
          id: Date.now() + 1,
          text: `[RESPONSE] ${protocol} ${effectiveStatus} ${STATUS_TEXT[effectiveStatus] ?? ''} · X-Cache: ${resHeaders['X-Cache']} (${latency}ms)`,
          type: (effectiveStatus.startsWith('2') || effectiveStatus === '304' || effectiveStatus === '101' ? 'success' : 'error') as 'success' | 'error',
        },
        ...extraLogs,
        ...prev,
      ].slice(0, 15));
      setIsRunning(false);
    }, latency);
    timersRef.current = [tcpTimer, responseTimer];
  };

  const requestPreview = useMemo(() => {
    const lines = [`${method} /api/v1/resource ${protocol}`, 'Host: api.webprotocols.dev'];
    requestHeaders.filter((header) => header.key && header.value).forEach((header) => lines.push(`${header.key}: ${header.value}`));
    const cookieStr = Object.entries(cookies).map(([key, value]) => `${key}=${value}`).join('; ');
    if (cookieStr) lines.push(`Cookie: ${cookieStr}`);
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') lines.push('', '{ "data": "..." }');
    return lines.join('\n');
  }, [method, protocol, requestHeaders, cookies]);

  const requestHeadersValue = useMemo(() => requestHeaders.filter((header) => header.key && header.value), [requestHeaders]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary">
          <Terminal size={16} /> Protocol lab
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground transition-colors">Protocol Playground</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Compose a request and inspect a deterministic simulated response. Change headers, cache state, and status scenarios to see how the protocol layers react.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-4">
          <div className={`${panelClass} space-y-6 p-6`}>
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2 font-bold text-foreground">
                <Settings2 size={18} className="text-primary" /> Request
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setLogs([])}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  title="Clear Logs"
                  aria-label="Clear traffic log"
                  type="button"
                >
                  <RefreshCw size={14} />
                </button>
                <button
                  onClick={runSimulation}
                  disabled={isRunning}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {isRunning ? <RefreshCw className="animate-spin motion-reduce:animate-none" size={14} /> : <Play size={14} />}
                  Send
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Presets</span>
                <button type="button" onClick={copyAsCurl} className="flex items-center gap-1 text-[11px] font-bold uppercase text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <Copy size={10} /> Copy cURL
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.keys(PRESETS).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => applyPreset(name)}
                    className="rounded-md border border-border bg-muted/60 px-2 py-1 text-[10px] font-bold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {name.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="pg-method" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Method</label>
                <select id="pg-method" value={method} onChange={(event) => setMethod(event.target.value as Method)} className={fieldClass}>
                  {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const).map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="pg-status" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Status scenario</label>
                <select id="pg-status" value={status} onChange={(event) => setStatus(event.target.value)} className={fieldClass}>
                  {STATUS_CODES.map((code) => (
                    <option key={code} value={code}>{code} {STATUS_TEXT[code]}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="pg-protocol" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Wire protocol</label>
              <select id="pg-protocol" value={protocol} onChange={(event) => setProtocol(event.target.value as HttpVersion)} className={fieldClass}>
                <option value="HTTP/1.1">HTTP/1.1 over TCP</option>
                <option value="HTTP/2">HTTP/2 over TCP</option>
                <option value="HTTP/3">HTTP/3 over QUIC (UDP)</option>
              </select>
            </div>

            <div className="space-y-3">
              <label htmlFor="pg-latency" className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <span>Latency (RTT)</span>
                <span className="text-primary">{latency}ms</span>
              </label>
              <input
                id="pg-latency"
                type="range"
                min="100"
                max="5000"
                step="100"
                value={latency}
                onChange={(event) => setLatency(parseInt(event.target.value, 10))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-muted accent-[hsl(var(--primary))]"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Request Headers</span>
                <button
                  type="button"
                  onClick={addHeader}
                  aria-label="Add request header"
                  className="text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Plus size={14} />
                </button>
              </div>
              <div className="max-h-44 space-y-2 overflow-y-auto overflow-x-hidden pr-2">
                {requestHeaders.map((header) => (
                  <div key={header.id} className="flex items-center gap-2">
                    <input
                      placeholder="Key"
                      aria-label="Header name"
                      value={header.key}
                      onChange={(event) => updateHeader(header.id, 'key', event.target.value)}
                      className="w-[38%] min-w-0 shrink-0 rounded-lg border border-border bg-background px-2 py-1.5 font-mono text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <input
                      placeholder="Value"
                      aria-label="Header value"
                      value={header.value}
                      onChange={(event) => updateHeader(header.id, 'value', event.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-1.5 font-mono text-[11px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => removeHeader(header.id)}
                      aria-label={`Remove header ${header.key || 'header'}`}
                      className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Active Cookies</span>
              <div className="space-y-2 rounded-xl border border-border bg-background p-3">
                {Object.entries(cookies).map(([key, value]) => (
                  <div key={key} className="group flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-primary">{key}</span>
                    <span className="max-w-[100px] truncate text-muted-foreground">{value}</span>
                    <button
                      type="button"
                      aria-label={`Remove cookie ${key}`}
                      onClick={() => {
                        setCookies((prev) => {
                          const next = { ...prev };
                          delete next[key];
                          return next;
                        });
                      }}
                      className="text-red-600 opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-red-300 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCookies((prev) => ({ ...prev, [`session_${Math.floor(Math.random() * 100)}`]: 'active_user' }))}
                  className="w-full rounded-lg border-2 border-dashed border-border py-1 text-[10px] font-bold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  + Inject auth cookie
                </button>
              </div>
            </div>

            <div className="space-y-4 border-t border-border pt-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-[10px] leading-relaxed text-slate-200">
                <div className="mb-2 flex justify-between border-b border-slate-700 pb-1.5">
                  <span className="font-bold uppercase text-slate-300">Raw Request Preview</span>
                  <span className="font-bold text-emerald-300">LIVE</span>
                </div>
                <pre className="whitespace-pre-wrap break-all font-mono">{requestPreview}</pre>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className={cacheEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'} />
                  <span className="text-xs font-bold text-foreground">Persistent cache</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cacheEnabled}
                  aria-label="Persistent cache"
                  onClick={() => setCacheEnabled((value) => !value)}
                  className={`relative h-5 w-10 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${cacheEnabled ? 'bg-primary' : 'bg-muted'}`}
                >
                  <motion.span animate={{ x: cacheEnabled ? 22 : 2 }} className="absolute top-1 block h-3 w-3 rounded-full bg-white shadow-sm" />
                </button>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-xl">
            <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-300">
              <Terminal size={12} /> Live Traffic
            </div>
            <div className="h-40 space-y-2 overflow-y-auto font-mono text-[11px]" role="log" aria-label="Traffic log" aria-live="polite">
              {logs.length === 0 && <div className="italic text-slate-300">No activity yet — press Send to simulate a request.</div>}
              {logs.map((log) => (
                <div key={log.id} className={log.type === 'success' ? 'text-emerald-300' : log.type === 'error' ? 'text-red-300' : 'text-slate-200'}>
                  <span className="mr-2 text-slate-400">{new Date(log.id).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  {log.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-8">
          <div className={`${panelClass} relative flex min-h-[600px] flex-col overflow-hidden`}>
            <div className="flex overflow-x-auto border-b border-border px-2 sm:px-6" role="tablist" aria-label="Response views">
              {RESPONSE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  id={`response-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeResponseTab === tab.id}
                  aria-controls={`response-panel-${tab.id}`}
                  tabIndex={activeResponseTab === tab.id ? 0 : -1}
                  onClick={() => setActiveResponseTab(tab.id)}
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                    event.preventDefault();
                    const currentIndex = RESPONSE_TABS.findIndex((item) => item.id === activeResponseTab);
                    const delta = event.key === 'ArrowRight' ? 1 : -1;
                    const nextTab = RESPONSE_TABS[(currentIndex + delta + RESPONSE_TABS.length) % RESPONSE_TABS.length];
                    setActiveResponseTab(nextTab.id);
                    requestAnimationFrame(() => document.getElementById(`response-tab-${nextTab.id}`)?.focus());
                  }}
                  className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-6 ${activeResponseTab === tab.id ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <tab.icon size={14} />
                  {tab.label}
                  {activeResponseTab === tab.id && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
                </button>
              ))}
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <AnimatePresence mode="wait">
                {activeResponseTab === 'visual' && (
                  <motion.div
                    key="visual"
                    id="response-panel-visual"
                    role="tabpanel"
                    aria-labelledby="response-tab-visual"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-1 flex-col"
                  >
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-[11px] font-bold uppercase text-foreground">
                        <Laptop size={12} /> Browser
                      </div>
                      <div className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase ${cacheEnabled ? 'border border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'border border-border bg-muted text-muted-foreground'}`}>
                        <ShieldCheck size={12} /> {cacheEnabled ? 'Cache layer' : 'No cache'}
                      </div>
                      <span className="ml-auto font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{protocol} · {method}</span>
                    </div>
                    <div className="flex flex-1 items-center justify-center">
                      <FlowVisualizer type={status === '304' ? 'validation' : status === '200' || status === '201' ? 'cycle' : 'status'} />
                    </div>
                  </motion.div>
                )}

                {activeResponseTab === 'raw' && (
                  <motion.div
                    key="raw"
                    id="response-panel-raw"
                    role="tabpanel"
                    aria-labelledby="response-tab-raw"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 overflow-auto rounded-2xl border border-border bg-muted/40 p-6 font-mono text-sm text-foreground"
                  >
                    {response ? (
                      <pre className="whitespace-pre-wrap">{response.body || '// Empty response body'}</pre>
                    ) : (
                      <div className="flex h-full items-center justify-center italic text-muted-foreground">Execute a request to see the body</div>
                    )}
                  </motion.div>
                )}

                {activeResponseTab === 'headers' && (
                  <motion.div
                    key="headers"
                    id="response-panel-headers"
                    role="tabpanel"
                    aria-labelledby="response-tab-headers"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 space-y-3"
                  >
                    {response ? (
                      <>
                        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 font-mono text-xs font-bold text-foreground">
                          {response.protocol} {response.status} {STATUS_TEXT[response.status] ?? ''}
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {Object.entries(response.headers).map(([key, value]) => (
                            <div key={key} className="flex items-start justify-between gap-4 rounded-xl border border-border bg-muted/30 p-3">
                              <span className="shrink-0 font-mono text-xs font-bold text-primary">{key}:</span>
                              <span className="break-all text-right font-mono text-xs text-foreground">{value}</span>
                            </div>
                          ))}
                        </div>
                        {response.waterfall.length > 0 && (
                          <div className="rounded-xl border border-border bg-card p-3">
                            <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Timing waterfall</p>
                            <div className="flex flex-wrap gap-2 text-[10px] font-bold">
                              {response.waterfall.map((phase) => (
                                <span key={phase.label} className="rounded-full border border-border px-2 py-1 text-foreground">{phase.label} {phase.ms}ms</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex h-full items-center justify-center italic text-muted-foreground">Execute a request to see response headers</div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/40 p-4">
              <div className="flex gap-6">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Status</span>
                  <span className={`text-xs font-bold ${response ? statusTone(response.status) : 'text-muted-foreground'}`}>{response ? statusLabel : '—'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Time</span>
                  <span className="text-xs font-bold text-foreground">{isRunning ? '…' : response ? `${latency}ms` : '—'}</span>
                </div>
                {response && response.waterfall.length > 0 && (
                  <div className="hidden flex-col sm:flex">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">X-Cache</span>
                    <span className="text-xs font-bold text-foreground">{response.headers['X-Cache']}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-500 motion-reduce:animate-none" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Simulated edge</span>
              </div>
            </div>
          </div>

          <div className="flex gap-4 rounded-3xl border border-border bg-muted/40 p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
              <Globe size={24} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">Pro tip: conditional cache validation</h4>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Apply the <strong>STATIC FILE</strong> preset, keep <strong>Persistent cache</strong> on, and press <strong>Send</strong>. The response is <code className="font-mono">304 Not Modified</code> with <code className="font-mono">X-Cache: HIT</code> and no body. Turn cache off and resend to see the browser fall back to a full 200 response.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Playground;
