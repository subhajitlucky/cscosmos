'use client';

import React from 'react';
import { LabFrame } from '../components/LabFrame';
import { CgroupsV2Visualizer } from '../components/CgroupsV2Visualizer';

export default function CgroupsLab() {
  return (
    <LabFrame
      labId="cgroups"
      title="cgroups v2 & OOM Killer Lab"
      summary="Push memory toward memory.max, trigger the kernel OOM killer, and simulate CFS CPU throttling."
      objective="Connect Exit Code 137 to SIGKILL from the OOM killer and explain how cpu.max throttling differs from memory termination."
      steps={[
        'Allocate +180MB repeatedly until the container crosses the 512MB memory.max.',
        'Confirm the container is marked OOMKilled and reports Exit Code 137.',
        'Toggle CPU throttling, read the CFS quota explanation, then reset.',
      ]}
      conceptId="cgroups-v2-resource-limits"
    >
      <CgroupsV2Visualizer />
    </LabFrame>
  );
}
