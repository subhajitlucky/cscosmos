'use client';

import React from 'react';
import { notFound } from 'next/navigation';
import { MemShell } from '@/components/visualizers/memviz/components/MemShell';
import { Home } from '@/components/visualizers/memviz/pages/Home';
import { Learn } from '@/components/visualizers/memviz/pages/Learn';
import { Topic } from '@/components/visualizers/memviz/pages/Topic';
import { Lab } from '@/components/visualizers/memviz/pages/Lab';
import { Problems } from '@/components/visualizers/memviz/pages/Problems';
import { ProblemDetail } from '@/components/visualizers/memviz/pages/ProblemDetail';

export default function EngineMount({ slug }: { slug: string[] }) {
  const first = slug[0] || '';
  const second = slug[1] || '';

  let content: React.ReactNode = <Home />;

  if (first === '') {
    content = <Home />;
  } else if (first === 'learn') {
    content = second ? <Topic key={second} chapterId={second} /> : <Learn />;
  } else if (first === 'lab') {
    content = <Lab />;
  } else if (first === 'problems') {
    content = second ? <ProblemDetail key={second} problemId={second} /> : <Problems />;
  } else {
    notFound();
  }

  return <MemShell>{content}</MemShell>;
}
