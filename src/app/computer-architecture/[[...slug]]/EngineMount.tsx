'use client';

import React from 'react';
import { notFound } from 'next/navigation';
import { ArchShell } from '@/components/visualizers/archviz/components/ArchShell';
import { Home } from '@/components/visualizers/archviz/pages/Home';
import { Learn } from '@/components/visualizers/archviz/pages/Learn';
import { Topic } from '@/components/visualizers/archviz/pages/Topic';
import { Lab } from '@/components/visualizers/archviz/pages/Lab';
import { Problems } from '@/components/visualizers/archviz/pages/Problems';
import { ProblemDetail } from '@/components/visualizers/archviz/pages/ProblemDetail';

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

  return <ArchShell>{content}</ArchShell>;
}
