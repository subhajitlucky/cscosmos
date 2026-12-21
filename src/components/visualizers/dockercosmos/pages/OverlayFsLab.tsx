'use client';

import React from 'react';
import { LabFrame } from '../components/LabFrame';
import { OverlayFsLayersVisualizer } from '../components/OverlayFsLayersVisualizer';

export default function OverlayFsLab() {
  return (
    <LabFrame
      labId="overlayfs"
      title="OverlayFS Layer & Copy-on-Write Lab"
      summary="See read-only image layers (lowerdir), the writable container layer (upperdir), and Copy-on-Write in action."
      objective="Trigger a write to an immutable image file and trace how the kernel copies the whole file up to upperdir while leaving lowerdir untouched."
      steps={[
        'Read the three read-only image layers and the empty container upperdir.',
        'Trigger “Simulate Editing /app/app.js” to fire Copy-on-Write.',
        'Point out where the modified file lives and reset the container layer.',
      ]}
      conceptId="overlayfs-union-layers"
    >
      <OverlayFsLayersVisualizer />
    </LabFrame>
  );
}
