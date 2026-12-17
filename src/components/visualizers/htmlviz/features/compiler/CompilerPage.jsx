'use client';

import React, { useEffect, useState } from 'react';
import CodeEditor from './CodeEditor';
import LivePreview from './LivePreview';
import A11yScanner from './A11yScanner';
import { Play, RotateCcw, AlertTriangle } from 'lucide-react';

const DEFAULT_CODE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>HTMLCosmos Playground</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #f3f4f6;
      color: #111827;
    }
    .card {
      background: #ffffff;
      padding: 2rem;
      border: 1px solid #d1d5db;
      border-radius: 1rem;
      max-width: 24rem;
      text-align: center;
    }
    h1 { margin-top: 0; font-size: 1.75rem; }
    button {
      background: #1f2937;
      color: #ffffff;
      border: none;
      padding: 0.65rem 1.1rem;
      border-radius: 0.5rem;
      cursor: pointer;
      font-size: 1rem;
      font-weight: 700;
    }
    button:hover { background: #374151; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Hello World!</h1>
    <p>Welcome to the HTMLCosmos Playground.</p>
    <button type="button">Click me</button>
  </main>
</body>
</html>`;

const ISSUE_DEMO_CODE = `<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; padding: 2rem; background: #f3f4f6; color: #111827; }
    .card { background: #ffffff; border: 1px solid #d1d5db; border-radius: 1rem; padding: 1.5rem; max-width: 24rem; }
    input { display: block; margin: 0.5rem 0 1rem; padding: 0.5rem; width: 100%; }
    button { padding: 0.6rem 1rem; font-weight: 700; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Join the newsletter</h1>
    <img src="https://placehold.co/480x160?text=Newsletter">
    <input type="email" placeholder="Email address">
    <button type="button">Subscribe</button>
  </div>
</body>
</html>`;

export default function CompilerPage() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [key, setKey] = useState(0);

  useEffect(() => {
    try {
      const draft = window.sessionStorage.getItem('htmlcosmos:playground:draft');
      if (draft) {
        window.sessionStorage.removeItem('htmlcosmos:playground:draft');
        setCode(draft);
        setKey((prev) => prev + 1);
      }
    } catch {
      // Storage can be unavailable; the default starter page stays loaded.
    }
  }, []);

  const handleReset = () => {
    setCode(DEFAULT_CODE);
    setKey((prev) => prev + 1);
  };

  const handleIssueDemo = () => {
    setCode(ISSUE_DEMO_CODE);
    setKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] flex flex-col gap-6 py-4 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Playground</h1>
          <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
            Write HTML, preview it live, and run six starter accessibility checks. Press Run code after editing to refresh the preview.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={handleIssueDemo}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card text-foreground border border-border hover:bg-muted transition-colors text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <AlertTriangle size={15} aria-hidden="true" />
            Example with issues
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card text-foreground border border-border hover:bg-muted transition-colors text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setKey((prev) => prev + 1)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Play size={16} fill="currentColor" aria-hidden="true" />
            Run code
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="border border-slate-700 rounded-xl overflow-hidden h-[400px] md:h-[500px]">
          <CodeEditor code={code} onChange={setCode} />
        </div>
        <div className="rounded-xl overflow-hidden h-[400px] md:h-[500px]">
          <LivePreview key={key} code={code} />
        </div>
      </div>

      <A11yScanner code={code} />
    </div>
  );
}
