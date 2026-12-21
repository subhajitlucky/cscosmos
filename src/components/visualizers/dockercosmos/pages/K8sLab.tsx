'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Workflow } from 'lucide-react';
import { K8sPodLifecycleVisualizer } from '../components/K8sPodLifecycleVisualizer';
import { K8sServiceRoutingVisualizer } from '../components/K8sServiceRoutingVisualizer';
import { IngressRouterVisualizer } from '../components/IngressRouterVisualizer';
import { CniPacketFlowVisualizer } from '../components/CniPacketFlowVisualizer';

export default function K8sLab() {
  return (
    <div className="dc-container dc-stack" style={{ gap: '1.1rem' }}>
      <div className="dc-between">
        <Link href="/dockercosmos/labs" className="dc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Docker labs
        </Link>
        <span className="dc-badge dc-badge-lime">Kubernetes bridge</span>
      </div>

      <header className="dc-stack" style={{ gap: '0.55rem' }}>
        <div className="dc-row">
          <span className="dc-badge dc-badge-lime">
            <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
            Bridge lab
          </span>
          <span className="dc-badge">Kubernetes networking</span>
        </div>
        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.85rem)' }}>
          Kubernetes Networking Bridge
        </h1>
        <p className="dc-lede">
          These Pod lifecycle, Service, Ingress, and CNI visualizers are preserved here as a bridge.
          Kubernetes orchestration and cluster architecture now live in the dedicated K8sCosmos topic.
        </p>
        <div className="dc-actions">
          <Link href="/devops/k8scosmos" className="dc-btn dc-btn-primary">
            Open K8sCosmos
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/devops/k8scosmos/concepts/control-plane" className="dc-btn">
            Control plane dossier
          </Link>
          <Link href="/devops/k8scosmos/concepts/pod" className="dc-btn">
            Pod lifecycle dossier
          </Link>
        </div>
      </header>

      <K8sPodLifecycleVisualizer />
      <K8sServiceRoutingVisualizer />
      <IngressRouterVisualizer />
      <CniPacketFlowVisualizer />
    </div>
  );
}
