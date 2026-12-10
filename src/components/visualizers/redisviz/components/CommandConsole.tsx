'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';
import {
  emptyStore,
  executeCommand,
  getLiveEntry,
  listKeys,
  type RedisStoreState,
} from '../lib/redisStore';
import { StructureVisualizer } from './StructureVisualizer';

interface ConsoleLine {
  id: number;
  kind: 'cmd' | 'out' | 'err' | 'note';
  text: string;
}

interface Props {
  initialCommands?: string[];
  sampleScripts?: { name: string; commands: string[] }[];
  /** Bump to reset the store and replay initialCommands (problems mode). */
  resetSignal?: number;
  onStateChange?: (state: RedisStoreState, now: number) => void;
  placeholder?: string;
}

let lineSeq = 0;
function pushLine(lines: ConsoleLine[], kind: ConsoleLine['kind'], text: string) {
  lineSeq += 1;
  lines.push({ id: lineSeq, kind, text });
}

export function CommandConsole({
  initialCommands = [],
  sampleScripts = [],
  resetSignal,
  onStateChange,
  placeholder = 'e.g. SET user:1 ada  — try GET, HSET, LPUSH, ZADD…',
}: Props) {
  const [store, setStore] = useState<RedisStoreState>(() => emptyStore());
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string[]>([]);
  const [tickNow, setTickNow] = useState<number>(() => Date.now());
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevResetSignal = useRef(resetSignal);
  const mountedRef = useRef(false);

  const loadScript = (commands: string[]) => {
    const now = Date.now();
    let current = emptyStore();
    const out: ConsoleLine[] = [];
    pushLine(out, 'note', '# sandbox store reset — an in-memory Redis subset running in your browser');
    for (const raw of commands) {
      const cmd = raw.trim();
      if (!cmd || cmd.startsWith('#')) continue;
      const outcome = executeCommand(current, cmd, now);
      current = outcome.state;
      pushLine(out, 'cmd', `> ${cmd}`);
      for (const l of outcome.result.lines) {
        pushLine(out, outcome.result.isError ? 'err' : l.startsWith('#') ? 'note' : 'out', l);
      }
    }
    setStore(current);
    setLines(out);
    setHighlight([]);
    setSelectedKey((prev) => prev ?? null);
    onStateChange?.(current, now);
    return current;
  };

  // Initial load (mount) + replay whenever the parent bumps resetSignal.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      loadScript(initialCommands);
    }
  }, []);

  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== prevResetSignal.current) {
      prevResetSignal.current = resetSignal;
      loadScript(initialCommands);
    }
  }, [resetSignal]);

  // Tick every second so TTL countdowns move.
  useEffect(() => {
    const id = setInterval(() => setTickNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const runLine = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const now = Date.now();
    const outcome = executeCommand(store, cmd, now);
    setStore(outcome.state);
    setLines((prev) => {
      const next = [...prev];
      pushLine(next, 'cmd', `> ${cmd}`);
      for (const l of outcome.result.lines) {
        pushLine(next, outcome.result.isError ? 'err' : l.startsWith('#') ? 'note' : 'out', l);
      }
      return next;
    });
    setHighlight(outcome.result.touchedMembers);
    if (outcome.result.touchedKey) setSelectedKey(outcome.result.touchedKey);
    setCmdHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd)]);
    setHistoryIdx(-1);
    onStateChange?.(outcome.state, now);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLine(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(nextIdx);
      setInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setInput(nextIdx >= 0 ? cmdHistory[nextIdx] : '');
    }
  };

  const keys = listKeys(store, tickNow);
  const selectedEntry = selectedKey ? getLiveEntry(store, selectedKey, tickNow) : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
      {/* Console */}
      <div className="space-y-3 min-w-0">
        {sampleScripts.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {sampleScripts.map((script) => (
              <button
                key={script.name}
                type="button"
                onClick={() => loadScript(script.commands)}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                {script.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => loadScript([])}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> FLUSHALL sandbox
            </button>
          </div>
        )}

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border bg-muted/30">
            <Terminal className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span className="text-xs font-bold text-foreground">redis-cli (simulated)</span>
            <span className="ml-auto text-[10px] font-mono text-muted-foreground">127.0.0.1:6379 · in-memory sandbox</span>
          </div>
          <div ref={scrollRef} className="h-80 overflow-y-auto p-4 font-mono text-[13px] leading-relaxed bg-background">
            {lines.length === 0 && (
              <p className="text-muted-foreground"># type a command below — SET, HSET, LPUSH, SADD, ZADD, EXPIRE…</p>
            )}
            {lines.map((line) => (
              <div
                key={line.id}
                className={
                  line.kind === 'cmd'
                    ? 'text-foreground font-semibold'
                    : line.kind === 'err'
                      ? 'text-rose-600 dark:text-rose-400'
                      : line.kind === 'note'
                        ? 'text-muted-foreground italic'
                        : 'text-foreground/80'
                }
              >
                {line.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="flex items-center gap-2 px-4 py-3 border-t border-border bg-muted/20">
            <span className="font-mono text-rose-600 dark:text-rose-400 font-bold select-none">&gt;</span>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label="Redis command input"
              className="flex-1 bg-transparent font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none min-w-0"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shrink-0"
            >
              <Play className="w-3.5 h-3.5" /> Run
            </button>
            <button
              type="button"
              onClick={() => loadScript(initialCommands)}
              aria-label="Reset sandbox"
              className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </form>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Supported: GET/SET/INCR family · HSET/HGET/HINCRBY · LPUSH/RPOP/BLPOP · SADD/SINTERSTORE · ZADD/ZRANGERANK · EXPIRE/TTL · KEYS · OBJECT ENCODING · CLUSTER KEYSLOT. ↑/↓ recalls history.
        </p>
      </div>

      {/* Keyspace + structure */}
      <div className="space-y-4 min-w-0">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Keyspace</h3>
            <span className="text-[10px] font-mono text-muted-foreground">{keys.length} key(s)</span>
          </div>
          {keys.length === 0 ? (
            <p className="text-xs text-muted-foreground font-mono">(empty — run SET / HSET / LPUSH…)</p>
          ) : (
            <ul className="space-y-1 max-h-52 overflow-y-auto pr-1">
              {keys.map((info) => {
                const isSel = info.key === selectedKey;
                return (
                  <li key={info.key}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedKey(info.key);
                        setHighlight([]);
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left font-mono text-xs transition-colors ${
                        isSel
                          ? 'border-rose-500 bg-rose-500/10 text-foreground'
                          : 'border-transparent hover:bg-muted/50 text-foreground'
                      }`}
                    >
                      <span className="flex-1 truncate">{info.key}</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-muted text-[9px] font-bold uppercase text-muted-foreground shrink-0">
                        {info.type}
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0 w-14 text-right tabular-nums">
                        {info.expiresAt === null
                          ? '∞'
                          : `${Math.max(0, Math.ceil((info.expiresAt - tickNow) / 1000))}s`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Structure inspector</h3>
          <StructureVisualizer
            keyName={selectedKey}
            entry={selectedEntry}
            highlightMembers={highlight}
            now={tickNow}
          />
        </div>
      </div>
    </div>
  );
}
