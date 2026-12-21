import React from 'react';
import Link from 'next/link';
import { Container } from 'lucide-react';

const BASE = '/devops/dockercosmos';

export function Footer() {
  return (
    <footer className="dd-footer">
      <div className="dd-footer-grid">
        <div className="dd-footer-brand">
          <span className="dd-brand-mark" aria-hidden="true"><Container className="h-5 w-5" /></span>
          <div>
            <strong>DockerCosmos</strong>
            <p>
              A dry-dock manual for Linux containers: namespaces, cgroups v2, OverlayFS, OCI runtime
              layers, networking, hardening, signals, Compose, and evidence-first debugging.
            </p>
          </div>
        </div>
        <div className="dd-footer-col">
          <span className="dd-micro">Manual</span>
          <Link href={`${BASE}/learn`}>Guided manual</Link>
          <Link href={`${BASE}/concepts`}>Parts index</Link>
          <Link href={`${BASE}/labs`}>Test bays</Link>
          <Link href={`${BASE}/playground`}>CLI bench</Link>
        </div>
        <div className="dd-footer-col">
          <span className="dd-micro">Field work</span>
          <Link href={`${BASE}/problems`}>Breakdown tickets</Link>
          <Link href={`${BASE}/flashcards`}>Cargo tag cards</Link>
          <Link href={`${BASE}/cheatsheet`}>Ops recipes</Link>
          <Link href={`${BASE}/k8s-lab`}>K8s bridge lab</Link>
        </div>
        <div className="dd-footer-col">
          <span className="dd-micro">Yard</span>
          <Link href="/devops/k8scosmos">K8sCosmos</Link>
          <Link href="/security/supplychain">Supply Chain</Link>
          <Link href="/topics">CSCosmos catalog</Link>
          <Link href="/">CSCosmos home</Link>
        </div>
      </div>
      <div className="dd-footer-bottom">
        <span>Dry Dock · Container engineering manual</span>
        <span>Free forever · local-first · no daemon required</span>
      </div>
    </footer>
  );
}

export default Footer;
