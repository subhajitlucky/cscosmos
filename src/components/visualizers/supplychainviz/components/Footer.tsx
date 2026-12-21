import React from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';

const BASE = '/security/supplychain';

export function Footer() {
  return (
    <footer className="ev-footer">
      <div className="ev-footer-top">
        <div className="ev-footer-brand">
          <span className="ev-brand-mark" aria-hidden="true"><BadgeCheck className="h-5 w-5" /></span>
          <div>
            <strong>Supply Chain Security</strong>
            <p>
              An evidence ledger for software provenance: map every handoff, inventory what shipped,
              prove how it was built, and enforce policy before deployment.
            </p>
          </div>
        </div>
        <div className="ev-footer-cols">
          <div>
            <span className="ev-mono-label">Read</span>
            <Link href={`${BASE}/learn`}>Custody path</Link>
            <Link href={`${BASE}/concepts`}>12 dossiers</Link>
            <Link href={`${BASE}/cheatsheet`}>Verification recipes</Link>
          </div>
          <div>
            <span className="ev-mono-label">Act</span>
            <Link href={`${BASE}/lab`}>Provenance Forge</Link>
            <Link href={`${BASE}/problems`}>Incident files</Link>
            <Link href="/devops/dockercosmos">DockerCosmos</Link>
          </div>
          <div>
            <span className="ev-mono-label">Ecosystem</span>
            <Link href="/devops/k8scosmos">K8sCosmos</Link>
            <Link href="/topics">CSCosmos catalog</Link>
            <Link href="/">CSCosmos home</Link>
          </div>
        </div>
      </div>
      <div className="ev-footer-bottom">
        <span>THE EVIDENCE LEDGER · PROVENANCE SEAL</span>
        <span>Free forever · local-first progress · no account</span>
      </div>
    </footer>
  );
}

export default Footer;
