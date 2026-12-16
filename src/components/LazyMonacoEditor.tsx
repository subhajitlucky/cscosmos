'use client';

import dynamic from 'next/dynamic';
import type { EditorProps } from '@monaco-editor/react';

export type { EditorProps, OnMount } from '@monaco-editor/react';

function EditorLoadingPlaceholder() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-[120px] w-full items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 font-mono text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
    >
      Loading code editor…
    </div>
  );
}

/**
 * Shared client-only wrapper around `@monaco-editor/react`.
 *
 * The editor package and its loader configuration (`@/lib/monaco-loader`, which
 * points Monaco at the self-hosted `/monaco/vs` assets) are loaded on demand in
 * a separate chunk so pages that merely embed an editor do not ship it in their
 * initial bundle. The loader config is awaited before the editor module is
 * imported, so the self-hosted path is configured before the editor mounts.
 */
const LazyMonacoEditor = dynamic<EditorProps>(
  async () => {
    await import('@/lib/monaco-loader');
    const mod = await import('@monaco-editor/react');
    return mod.default;
  },
  {
    ssr: false,
    loading: EditorLoadingPlaceholder,
  },
);

export default LazyMonacoEditor;
