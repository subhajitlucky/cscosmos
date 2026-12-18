'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Play, RotateCcw, Terminal } from 'lucide-react';

interface LogLine {
  id: number;
  level: 'log' | 'warn' | 'error' | 'result';
  text: string;
}

function formatValue(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return value;
  if (typeof value === 'function') return `[Function ${value.name || 'anonymous'}]`;
  if (typeof value === 'symbol') return value.toString();
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export function JsvizLessonSandbox({
  title,
  initialCode,
  tryIt,
}: {
  title: string;
  initialCode: string;
  tryIt: string;
}) {
  const editorId = useId();
  const hintId = useId();
  const [code, setCode] = useState(initialCode);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const logIdRef = useRef(0);

  useEffect(() => {
    setCode(initialCode);
    setLogs([]);
    setRunning(false);
    setHasRun(false);
    setCopied(false);
    runIdRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [initialCode]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const runCode = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    const localLogs: LogLine[] = [];
    setLogs([]);
    setRunning(true);
    setHasRun(true);

    const append = (level: LogLine['level'], args: unknown[]) => {
      if (runId !== runIdRef.current) return;
      logIdRef.current += 1;
      localLogs.push({ id: logIdRef.current, level, text: args.map(formatValue).join(' ') });
      setLogs([...localLogs]);
    };

    const sandboxConsole = {
      log: (...args: unknown[]) => append('log', args),
      info: (...args: unknown[]) => append('log', args),
      debug: (...args: unknown[]) => append('log', args),
      warn: (...args: unknown[]) => append('warn', args),
      error: (...args: unknown[]) => append('error', args),
    };

    try {
      const fn = new Function(
        'console',
        `"use strict";\n${code}\n//# sourceURL=jsviz-lesson-sandbox.js`,
      );
      const result = fn(sandboxConsole);
      if (result !== undefined) {
        append('result', [result]);
      } else if (localLogs.length === 0) {
        append('log', ['(code ran with no console output)']);
      }
    } catch (error) {
      append('error', [error instanceof Error ? `${error.name}: ${error.message}` : String(error)]);
    }

    timerRef.current = window.setTimeout(() => {
      if (runId === runIdRef.current) setRunning(false);
      timerRef.current = null;
    }, 800);
  };

  const reset = () => {
    runIdRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCode(initialCode);
    setLogs([]);
    setRunning(false);
    setHasRun(false);
    setCopied(false);
  };

  const copy = () => {
    void navigator.clipboard
      ?.writeText(code)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => undefined);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">Try it</p>
            <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-foreground">{tryIt}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
            <label htmlFor={editorId} className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
              JavaScript editor
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                aria-label="Copy sandbox code"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
          <textarea
            id={editorId}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                runCode();
              }
            }}
            aria-describedby={hintId}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="min-h-[280px] flex-1 resize-y border-0 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300"
          />
        </div>

        <div className="flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
              <Terminal className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Console output
            </span>
            <span className="text-[11px] font-semibold text-slate-300" aria-live="polite">
              {running ? 'Running…' : hasRun ? `${logs.length} ${logs.length === 1 ? 'line' : 'lines'}` : 'Ready'}
            </span>
          </div>
          <div
            role="log"
            aria-live="polite"
            aria-label={`Console output for ${title}`}
            className="min-h-[280px] flex-1 overflow-auto p-4 font-mono text-[13px] leading-relaxed"
          >
            {logs.length === 0 ? (
              <p className="text-slate-300">
                {running ? 'Running your code…' : 'Press Run code to see what this snippet logs.'}
              </p>
            ) : (
              <ul className="space-y-2">
                {logs.map((line) => (
                  <li key={line.id} className="flex items-start gap-2">
                    <span
                      className={
                        line.level === 'error'
                          ? 'select-none font-bold text-red-300'
                          : line.level === 'warn'
                            ? 'select-none font-bold text-amber-200'
                            : line.level === 'result'
                              ? 'select-none font-bold text-emerald-300'
                              : 'select-none font-bold text-slate-400'
                      }
                      aria-hidden="true"
                    >
                      {line.level === 'result' ? '=>' : line.level === 'error' ? '✕' : '›'}
                    </span>
                    <span
                      className={
                        line.level === 'error'
                          ? 'whitespace-pre-wrap break-words text-red-300'
                          : line.level === 'warn'
                            ? 'whitespace-pre-wrap break-words text-amber-200'
                            : line.level === 'result'
                              ? 'whitespace-pre-wrap break-words text-emerald-200'
                              : 'whitespace-pre-wrap break-words text-slate-100'
                      }
                    >
                      {line.text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p id={hintId} className="max-w-[64ch] text-xs leading-relaxed text-muted-foreground">
          Code runs in your browser only. Async logs are collected for a moment after synchronous code finishes; presses of Ctrl/⌘ + Enter also run the snippet.
        </p>
        <button
          type="button"
          onClick={runCode}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          Run code
        </button>
      </div>
    </div>
  );
}
