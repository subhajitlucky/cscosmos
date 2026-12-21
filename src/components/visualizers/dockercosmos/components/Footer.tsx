'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Container } from 'lucide-react';

const FOOTER_LINKS = [
  { href: '/dockercosmos/learn', label: 'Engine path' },
  { href: '/dockercosmos/concepts', label: 'Concepts' },
  { href: '/dockercosmos/labs', label: 'Labs' },
  { href: '/dockercosmos/problems', label: 'Incident docket' },
  { href: '/dockercosmos/cheatsheet', label: 'Recipes' },
  { href: '/dockercosmos/flashcards', label: 'Flashcards' },
];

export function Footer() {
  return (
    <footer className="dc-footer">
      <div className="dc-footer-inner">
        <div className="dc-footer-brand">
          <span className="dc-brand-mark" aria-hidden="true">
            <Container className="h-5 w-5" />
          </span>
          <div>
            <div className="dc-footer-title">DockerCosmos</div>
            <p className="dc-footer-copy">
              A container yard for Linux namespaces, cgroups v2, OverlayFS, OCI runtime layers,
              Docker networking, hardening, signals, Compose, and debugging.
            </p>
          </div>
        </div>

        <div className="dc-footer-links">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          <Link href="/dockercosmos/k8s-lab">Kubernetes bridge</Link>
          <Link href="/devops/k8scosmos">K8sCosmos</Link>
          <Link href="/topics" className="inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            CSCosmos catalog
          </Link>
        </div>

        <div className="dc-footer-bottom">
          <span>Docker &amp; Containers · Container Yard</span>
          <span>Free forever · local-first</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
