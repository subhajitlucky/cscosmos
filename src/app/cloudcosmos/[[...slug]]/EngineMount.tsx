'use client';

import React from 'react';
import { RouteProvider } from '@/components/visualizers/shared/RouterShim';
import { Layout } from '@/components/visualizers/cloudcosmos/components/layout/Layout';
import HomePage from '@/components/visualizers/cloudcosmos/pages/HomePage';
import LearnPage from '@/components/visualizers/cloudcosmos/pages/LearnPage';
import ConceptMapPage from '@/components/visualizers/cloudcosmos/pages/ConceptMapPage';
import ConceptDetailPage from '@/components/visualizers/cloudcosmos/pages/ConceptDetailPage';
import CloudLabPage from '@/components/visualizers/cloudcosmos/pages/CloudLabPage';

export default function EngineMount({ slug }: { slug: string[] }) {
  const first = slug[0] || '';
  const second = slug[1] || '';

  let pageContent = <HomePage />;

  if (first === 'learn') {
    pageContent = second ? <ConceptDetailPage /> : <LearnPage />;
  } else if (first === 'concepts') {
    pageContent = second ? <ConceptDetailPage /> : <ConceptMapPage />;
  } else if (first === 'topic' && second) {
    pageContent = <ConceptDetailPage />;
  } else if (first === 'playground' || first === 'lab') {
    pageContent = <CloudLabPage />;
  } else if (first !== '') {
    pageContent = <ConceptDetailPage />;
  }

  const routeParams = {
    topicId: second || first,
    id: second || first,
    conceptId: second || first,
    slug: second || first,
  };

  return (
    <RouteProvider basePath="/devops/cloudcosmos" params={routeParams}>
      <Layout>{pageContent}</Layout>
    </RouteProvider>
  );
}
