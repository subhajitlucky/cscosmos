'use client';

import React from 'react';
import { LabFrame } from '../components/LabFrame';
import { DockerCliPlayground } from '../components/DockerCliPlayground';

export default function Playground() {
  return (
    <LabFrame
      labId="cli-sandbox"
      title="Docker CLI Simulator"
      summary="Practice evidence-first Docker commands in a safe in-browser sandbox. No real daemon runs and no host is touched."
      objective="Use state, logs, inspect, network, and stats commands to gather evidence before changing a container."
      steps={[
        'Run each preset command and compare the output shape.',
        'Try `docker ps -a`, `docker logs api`, `docker inspect api`, and `docker stats`.',
        'Use the output to explain one failure from the incident docket.',
      ]}
      conceptId="container-debugging-observability"
    >
      <DockerCliPlayground />
    </LabFrame>
  );
}
