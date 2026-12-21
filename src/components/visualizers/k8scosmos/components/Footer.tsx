import React from 'react';
import Link from 'next/link';
import { Radar } from 'lucide-react';

const BASE = '/devops/k8scosmos';

export function Footer() {
  return (
    <footer className="k8-footer">
      <div className="k8-footer-grid">
        <div className="k8-footer-brand">
          <span className="k8-brand-mark" aria-hidden="true">
            <Radar className="h-5 w-5" />
          </span>
          <div>
            <strong>K8sCosmos</strong>
            <p>
              A control-room course for Kubernetes: desired state, the scheduling pipeline,
              placement policy, workloads, and evidence-first debugging.
            </p>
          </div>
        </div>

        <div className="k8-footer-col">
          <span className="k8-micro">Study</span>
          <Link href={`${BASE}/learn`}>Guided path</Link>
          <Link href={`${BASE}/concepts`}>28 dossiers</Link>
          <Link href={`${BASE}/flashcards`}>Flash cards</Link>
          <Link href={`${BASE}/cheatsheet`}>kubectl runbook</Link>
        </div>

        <div className="k8-footer-col">
          <span className="k8-micro">Operate</span>
          <Link href={`${BASE}/lab`}>Scheduler lab</Link>
          <Link href={`${BASE}/playground`}>kubectl sandbox</Link>
          <Link href={`${BASE}/labs`}>All labs</Link>
          <Link href={`${BASE}/problems`}>Incident desk</Link>
        </div>

        <div className="k8-footer-col">
          <span className="k8-micro">Ecosystem</span>
          <Link href="/devops/dockercosmos">DockerCosmos</Link>
          <Link href="/devops/dockercosmos/k8s-lab">K8s bridge lab</Link>
          <Link href="/topics">CSCosmos catalog</Link>
          <Link href="/">CSCosmos home</Link>
        </div>
      </div>
      <div className="k8-footer-bottom">
        <span>K8sCosmos · Cluster Control</span>
        <span>Free forever · local-first progress · no cluster required</span>
      </div>
    </footer>
  );
}

export default Footer;
