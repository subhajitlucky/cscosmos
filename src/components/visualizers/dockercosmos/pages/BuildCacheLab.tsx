'use client';

import React from 'react';
import { LabFrame } from '../components/LabFrame';
import { MultiStageCacheVisualizer } from '../components/MultiStageCacheVisualizer';

export default function BuildCacheLab() {
  return (
    <LabFrame
      labId="build-cache"
      title="BuildKit Multi-Stage Cache Lab"
      summary="Compare single-stage and multi-stage Dockerfiles and watch which layer gets busted by each source edit."
      objective="Predict cache behavior from Dockerfile instruction order and explain why multi-stage output ships less than 50MB instead of over 1GB."
      steps={[
        'Toggle Single-Stage vs Multi-Stage and note final image size.',
        'Trigger a source edit, then a package.json edit, and compare cache reuse.',
        'Explain why COPY package*.json must precede COPY . . in real Dockerfiles.',
      ]}
      conceptId="dockerfile-build-cache"
    >
      <MultiStageCacheVisualizer />
    </LabFrame>
  );
}
