'use client';

import { useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Code2, ExternalLink, Play, RotateCcw, Copy } from 'lucide-react';
import { BASE } from '../constants';

export function MarkupSandbox({
  title,
  initialCode,
  tryIt,
}: {
  title: string;
  initialCode: string;
  tryIt: string;
}) {
  const router = useRouter();
  const editorId = useId();
  const hintId = useId();
  const [code, setCode] = useState(initialCode);
  const [previewCode, setPreviewCode] = useState(initialCode);
  const [copied, setCopied] = useState(false);
  const dirty = code !== previewCode;

  useEffect(() => {
    setCode(initialCode);
    setPreviewCode(initialCode);
  }, [initialCode]);

  const runPreview = () => setPreviewCode(code);

  const reset = () => {
    setCode(initialCode);
    setPreviewCode(initialCode);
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

  const openInPlayground = () => {
    try {
      window.sessionStorage.setItem('htmlcosmos:playground:draft', code);
    } catch {
      // Storage can be unavailable; the playground still opens with its starter code.
    }
    router.push(`${BASE}/playground`);
  };

  return (
    <div className="htmlcosmos-lab space-y-4">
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
        <div className="flex min-h-[320px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
            <label htmlFor={editorId} className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
              HTML editor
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
            aria-describedby={hintId}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="min-h-[260px] flex-1 resize-y border-0 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300"
          />
        </div>

        <div className="flex min-h-[320px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Live preview
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground" aria-live="polite">
              {dirty ? 'Press Run preview to update' : 'Up to date'}
            </span>
          </div>
          <div className="flex-1 bg-white">
            <iframe
              title={`Live preview of ${title}`}
              srcDoc={previewCode}
              sandbox="allow-scripts"
              className="h-full min-h-[260px] w-full border-0 bg-white"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p id={hintId} className="max-w-[60ch] text-xs leading-relaxed text-muted-foreground">
          This sandbox runs entirely in your browser. Edit the markup, then press Run preview to see the result.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runPreview}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Run preview
          </button>
          <button
            type="button"
            onClick={openInPlayground}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            Open in Playground
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
