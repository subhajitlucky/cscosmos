'use client';

import React from 'react';
import { LabFrame } from '../components/LabFrame';
import { LinuxNamespacesVisualizer } from '../components/LinuxNamespacesVisualizer';

export default function NamespacesLab() {
  return (
    <LabFrame
      labId="namespaces"
      title="Linux Namespaces Isolation Lab"
      summary="Inspect PID, NET, MNT, UTS, IPC, and USER isolation boundaries side-by-side with the host kernel view."
      objective="Explain why two containers can each see a PID 1 and port 80 while sharing one kernel, and identify where User Namespaces change host-root risk."
      steps={[
        'Click through PID, NET, MNT, UTS, IPC, and USER namespace tiles.',
        'Compare the Host OS Perspective against the Container Perspective for each.',
        'Explain what a process can see versus what it can consume (cgroups).',
      ]}
      conceptId="linux-namespaces-isolation"
    >
      <LinuxNamespacesVisualizer />
    </LabFrame>
  );
}
