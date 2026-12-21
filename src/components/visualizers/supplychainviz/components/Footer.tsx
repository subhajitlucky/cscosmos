'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, PackageCheck } from 'lucide-react';

const FOOTER_LINKS = [
  { href: '/supplychain/learn', label: 'Custody path' },
  { href: '/supplychain/concepts', label: 'Concepts' },
  { href: '/supplychain/lab', label: 'Provenance Forge' },
  { href: '/supplychain/problems', label: 'Incident docket' },
  { href: '/supplychain/cheatsheet', label: 'Recipes' },
];

export function Footer() {
  return (
    <footer className="sc-footer">
      <div className="sc-footer-inner">
        <div className="sc-footer-brand">
          <span className="sc-brand-mark" aria-hidden="true">
            <PackageCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="sc-footer-title">Supply Chain Security</div>
            <p className="sc-footer-copy">
              A provenance docket for SBOMs, in-toto attestations, Sigstore keyless signing, SLSA
              builds, and verification policy. Progress and notes stay in this browser.
            </p>
          </div>
        </div>

        <div className="sc-footer-links">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          <Link href="/topics" className="inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            CSCosmos catalog
          </Link>
        </div>

        <div className="sc-footer-bottom">
          <span>Supply Chain Security · Provenance Seal</span>
          <span>Free forever · local-first</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
