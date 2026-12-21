'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Workflow } from 'lucide-react';
import { K8sPodLifecycleVisualizer } from '../components/K8sPodLifecycleVisualizer';
import { K8sServiceRoutingVisualizer } from '../components/K8sServiceRoutingVisualizer';
import { IngressRouterVisualizer } from '../components/IngressRouterVisualizer';
import { CniPacketFlowVisualizer } from '../components/CniPacketFlowVisualizer';

const BASE = '/devops/dockercosmos';

export default function K8sLab() {
  return (
    <div className="dd-container dd-page">
      <div className="dd-topline">
        <Link href={`${BASE}/labs`} className="dd-back-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Test bay floor</Link>
        <span className="dd-topline-label">Bridge bay · Kubernetes networking</span>
        <span className="dd-topline-label">Hand-off → K8sCosmos</span>
      </div>

      <header className="dd-page-head">
        <div>
          <p className="dd-kicker">Bridge bay · four preserved Kubernetes visualizers</p>
          <h1 className="dd-h1 dd-h1-sm">From container network to Kubernetes Services.</h1>
          <p className="dd-lede">
            Pod lifecycle probes, Service routing, Ingress, and CNI packet flow live here as a
            labeled hand-off. The full scheduling and operations curriculum has moved to K8sCosmos.
          </p>
          <div className="dd-actions">
            <Link href="/devops/k8scosmos" className="dd-btn dd-btn-blue">Open K8sCosmos <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <Link href="/devops/k8scosmos/concepts/control-plane" className="dd-btn dd-btn-outline">Control plane dossier</Link>
            <Link href="/devops/k8scosmos/concepts/pod" className="dd-btn dd-btn-outline">Pod dossier</Link>
          </div>
        </div>
        <div className="dd-bridge-card">
          <span className="dd-fig-tag"><Workflow className="h-3 w-3" aria-hidden="true" /> BRIDGE BAY</span>
          <strong>Kubernetes is its own topic</strong>
          <p>Scheduler, control plane, placement policy, and incident debugging live at /devops/k8scosmos.</p>
        </div>
      </header>

      <div className="dd-bay-stage dd-bridge-stage">
        <K8sPodLifecycleVisualizer />
        <K8sServiceRoutingVisualizer />
        <IngressRouterVisualizer />
        <CniPacketFlowVisualizer />
      </div>
    </div>
  );
}
