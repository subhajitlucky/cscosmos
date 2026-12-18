'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, FlaskConical, Play, RotateCcw } from 'lucide-react';
import { BASE } from '../constants';
import { buildCssPreviewDocument } from '../lib/cssPreview';

export function CssSandbox({
  title,
  html,
  css,
  tryIt,
}: {
  title: string;
  html: string;
  css: string;
  tryIt: string;
}) {
  const cssId = useId();
  const htmlId = useId();
  const hintId = useId();
  const [cssCode, setCssCode] = useState(css);
  const [htmlCode, setHtmlCode] = useState(html);
  const [previewDoc, setPreviewDoc] = useState(() => buildCssPreviewDocument(html, css));
  const [copied, setCopied] = useState(false);
  const dirty = previewDoc !== buildCssPreviewDocument(htmlCode, cssCode);

  useEffect(() => {
    setCssCode(css);
    setHtmlCode(html);
    setPreviewDoc(buildCssPreviewDocument(html, css));
    setCopied(false);
  }, [html, css]);

  const runPreview = () => setPreviewDoc(buildCssPreviewDocument(htmlCode, cssCode));

  const reset = () => {
    setCssCode(css);
    setHtmlCode(html);
    setPreviewDoc(buildCssPreviewDocument(html, css));
    setCopied(false);
  };

  const copyCss = () => {
    void navigator.clipboard
      ?.writeText(cssCode)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => undefined);
  };

  const openInLab = () => {
    try {
      window.sessionStorage.setItem('csscosmos:lab:draft', JSON.stringify({ html: htmlCode, css: cssCode }));
    } catch {
      // Storage can be unavailable; the lab still opens with its built-in presets.
    }
  };

  return (
    <div className="csscosmos-lab space-y-4">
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
            <label htmlFor={cssId} className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
              CSS editor
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copyCss}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                aria-label="Copy sandbox CSS"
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
            id={cssId}
            value={cssCode}
            onChange={(event) => setCssCode(event.target.value)}
            aria-describedby={hintId}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="min-h-[240px] flex-1 resize-y border-0 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300"
          />
          <details className="border-t border-slate-800">
            <summary className="cursor-pointer list-none px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300">
              Edit HTML structure
            </summary>
            <label htmlFor={htmlId} className="sr-only">
              HTML editor for {title}
            </label>
            <textarea
              id={htmlId}
              value={htmlCode}
              onChange={(event) => setHtmlCode(event.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="block min-h-[120px] w-full resize-y border-0 border-t border-slate-800 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300"
            />
          </details>
        </div>

        <div className="flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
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
              srcDoc={previewDoc}
              sandbox="allow-scripts"
              className="h-full min-h-[280px] w-full border-0 bg-white"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p id={hintId} className="max-w-[64ch] text-xs leading-relaxed text-muted-foreground">
          This sandbox runs entirely in your browser. Edit the CSS or expand “Edit HTML structure”, then press Run preview.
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
          <Link
            href={`${BASE}/lab`}
            onClick={openInLab}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />
            Open Tinker Lab
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
