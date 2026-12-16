'use client';

import { loader } from '@monaco-editor/react';

// Point @monaco-editor/react at the self-hosted Monaco build in public/monaco/vs
// instead of its jsDelivr default. Importing this module for side effects from
// every component that renders <Editor> guarantees the loader is configured
// before the editor's mount effect runs. loader.config() only updates in-memory
// loader state, so it is safe during SSR/SSG module evaluation.
loader.config({
  paths: {
    vs: '/monaco/vs',
  },
});

export { loader };
