'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function LessonCodeBlock({
  code,
  label,
  tone = 'default',
}: {
  code: string;
  label: string;
  tone?: 'default' | 'request' | 'response';
}) {
  const [copied, setCopied] = useState(false);
  const accent =
    tone === 'request'
      ? 'text-emerald-300'
      : tone === 'response'
        ? 'text-sky-300'
        : 'text-slate-200';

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
    <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-2.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-bold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        tabIndex={0}
        role="region"
        aria-label={label}
        className={`overflow-x-auto p-4 font-mono text-[13px] leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 ${accent}`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
