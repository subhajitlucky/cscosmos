'use client';

import { useState } from 'react';
import { LessonCodeBlock } from '@/components/learning/LessonCodeBlock';

const CONTENT_WIDTH = 96;
const CONTENT_HEIGHT = 64;

export default function BoxModelVisualizer() {
  const [margin, setMargin] = useState(16);
  const [border, setBorder] = useState(4);
  const [padding, setPadding] = useState(16);

  const outerWidth = CONTENT_WIDTH + 2 * (padding + border + margin);
  const outerHeight = CONTENT_HEIGHT + 2 * (padding + border + margin);

  const generatedCss = `.box {\n  box-sizing: content-box;\n  width: ${CONTENT_WIDTH}px;\n  height: ${CONTENT_HEIGHT}px;\n  padding: ${padding}px;\n  border: ${border}px solid #d97706;\n  margin: ${margin}px;\n}\n\n/* Rendered box: ${outerWidth}px × ${outerHeight}px */`;

  return (
    <div className="space-y-4">
      <div className="grid gap-5 rounded-2xl border border-border bg-card p-4 sm:p-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="box-margin" className="text-sm font-bold text-foreground">
                Margin
              </label>
              <output htmlFor="box-margin" className="font-mono text-xs font-bold text-orange-700 dark:text-orange-300">
                {margin}px
              </output>
            </div>
            <input
              id="box-margin"
              type="range"
              min="0"
              max="32"
              step="1"
              value={margin}
              onChange={(event) => setMargin(Number(event.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-orange-600"
            />
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Space outside the border.</p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="box-border" className="text-sm font-bold text-foreground">
                Border
              </label>
              <output htmlFor="box-border" className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                {border}px
              </output>
            </div>
            <input
              id="box-border"
              type="range"
              min="0"
              max="12"
              step="1"
              value={border}
              onChange={(event) => setBorder(Number(event.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-amber-600"
            />
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">The edge around padding and content.</p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="box-padding" className="text-sm font-bold text-foreground">
                Padding
              </label>
              <output htmlFor="box-padding" className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {padding}px
              </output>
            </div>
            <input
              id="box-padding"
              type="range"
              min="0"
              max="32"
              step="1"
              value={padding}
              onChange={(event) => setPadding(Number(event.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
            />
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Space inside the border.</p>
          </div>
        </div>

        <div className="flex min-h-[260px] flex-col items-center justify-center gap-5 rounded-xl border border-border bg-muted/30 p-4">
          <div
            role="img"
            aria-label={`Box model diagram: content ${CONTENT_WIDTH} by ${CONTENT_HEIGHT} pixels, padding ${padding} pixels, border ${border} pixels, margin ${margin} pixels. Rendered box ${outerWidth} by ${outerHeight} pixels.`}
            className="flex items-center justify-center"
          >
            <div
              className="rounded-md bg-orange-500/15 p-4 transition-[padding] duration-200"
              style={{ padding: margin }}
            >
              <div
                className="bg-amber-500/25 transition-[padding] duration-200"
                style={{ padding: border }}
              >
                <div
                  className="bg-emerald-500/20 transition-[padding] duration-200"
                  style={{ padding }}
                >
                  <div className="flex h-16 w-24 items-center justify-center bg-blue-600 text-center text-[11px] font-bold leading-tight text-white">
                    Content
                    <br />
                    {CONTENT_WIDTH}×{CONTENT_HEIGHT}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <dl className="grid w-full max-w-sm grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-orange-500/50" aria-hidden="true" />
              <dt className="text-muted-foreground">Margin</dt>
              <dd className="ml-auto font-mono font-bold text-foreground">{margin}px</dd>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-amber-500/60" aria-hidden="true" />
              <dt className="text-muted-foreground">Border</dt>
              <dd className="ml-auto font-mono font-bold text-foreground">{border}px</dd>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-emerald-500/50" aria-hidden="true" />
              <dt className="text-muted-foreground">Padding</dt>
              <dd className="ml-auto font-mono font-bold text-foreground">{padding}px</dd>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-blue-600" aria-hidden="true" />
              <dt className="text-muted-foreground">Content</dt>
              <dd className="ml-auto font-mono font-bold text-foreground">{CONTENT_WIDTH}×{CONTENT_HEIGHT}</dd>
            </div>
          </dl>

          <p className="rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs font-bold text-foreground" aria-live="polite">
            Rendered box: {outerWidth}px × {outerHeight}px
          </p>
        </div>
      </div>

      <LessonCodeBlock label="Generated CSS" code={generatedCss} />
    </div>
  );
}
