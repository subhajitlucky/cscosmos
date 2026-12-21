'use client';

import React, { useState } from 'react';
import { ArrowDown, Check, FileCheck2, Fingerprint, ShieldAlert, Stamp } from 'lucide-react';

interface Handoff {
  code: string;
  title: string;
  role: string;
  evidence: string;
  failure: string;
  command: string;
}

const HANDOFFS: Handoff[] = [
  {
    code: '01',
    title: 'Source',
    role: 'A reviewed commit defines what is supposed to ship.',
    evidence: 'Signed commit + protected branch + immutable ref → source digest recorded.',
    failure: 'An unreviewed branch or fork can edit the workflow that produces the release.',
    command: 'git cat-file -p refs/tags/v1.8.0',
  },
  {
    code: '02',
    title: 'Dependencies',
    role: 'Lockfiles and inventories freeze exactly what enters the build.',
    evidence: 'Resolved lockfile + CycloneDX SBOM bound to the resolved directory.',
    failure: 'A floating version or typosquatted package silently swaps code at install time.',
    command: 'syft dir:. -o cyclonedx-json=sbom.cdx.json',
  },
  {
    code: '03',
    title: 'Build',
    role: 'A hosted builder turns pinned inputs into an immutable artifact.',
    evidence: 'SLSA provenance names builder, invocation, source digest, and parameters.',
    failure: 'A workstation build or shared runner secret can be modified during the build.',
    command: 'cosign verify-attestation --type slsaprovenance ...',
  },
  {
    code: '04',
    title: 'Signature',
    role: 'Keyless identity and transparency logs bind the artifact bytes to a workflow.',
    evidence: 'Fulcio certificate identity + Rekor inclusion proof + DSSE envelope.',
    failure: 'A valid signature from a personal workflow still ships if admission policy ignores identity.',
    command: 'rekor-cli get --log-index 4812',
  },
  {
    code: '05',
    title: 'Deploy',
    role: 'Admission checks digest, identity, issuer, provenance, and policy before traffic.',
    evidence: 'Policy decision references the exact digest and records allow/deny reason.',
    failure: 'Failing open or checking only tags lets an unverified artifact reach production.',
    command: 'cosign verify --certificate-identity-regexp ... ghcr.io/...@sha256:...',
  },
];

export function EvidenceLedger() {
  const [stage, setStage] = useState(2);
  const [tampered, setTampered] = useState(false);
  const active = HANDOFFS[stage];

  return (
    <div className="ev-ledger" aria-label="Interactive custody chain exhibit">
      <header className="ev-ledger-head">
        <div>
          <span className="ev-mono-label">EXHIBIT A · CUSTODY CHAIN</span>
          <h2>{tampered ? 'The seal no longer matches.' : 'Five handoffs. One sealed artifact.'}</h2>
        </div>
        <div className={`ev-seal${tampered ? ' is-broken' : ''}`} aria-label={tampered ? 'Seal broken' : 'Seal intact'}>
          {tampered ? <ShieldAlert className="h-5 w-5" aria-hidden="true" /> : <Stamp className="h-5 w-5" aria-hidden="true" />}
          <span>{tampered ? 'TAMPERED' : 'SEALED'}</span>
        </div>
      </header>

      <div className="ev-chain" role="group" aria-label="Custody handoffs">
        {HANDOFFS.map((item, index) => (
          <React.Fragment key={item.code}>
            <button
              type="button"
              className={`ev-chain-node${index === stage ? ' is-active' : ''}${tampered && index >= 3 ? ' is-broken' : ''}`}
              aria-pressed={index === stage}
              onClick={() => setStage(index)}
            >
              <span className="ev-chain-code">{item.code}</span>
              <strong>{item.title}</strong>
              <small>{tampered && index >= 3 ? 'mismatch' : index < stage ? 'verified' : 'waiting'}</small>
            </button>
            {index < HANDOFFS.length - 1 && (
              <span className="ev-chain-link" aria-hidden="true">
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="ev-ledger-body" aria-live="polite">
        <div className="ev-ledger-main">
          <div className="ev-ledger-top">
            <span className="ev-mono-label">HANDOFF {active.code} / {active.title.toUpperCase()}</span>
            <span className="ev-ledger-role">{active.role}</span>
          </div>
          <p className="ev-ledger-evidence"><FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" /> {active.evidence}</p>
          <p className={`ev-ledger-failure${tampered && stage >= 2 ? ' is-shown' : ''}`}>
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            {tampered && stage >= 2
              ? 'Artifact bytes changed after signature. Digest verification fails; admission must reject and record the broken seal.'
              : active.failure}
          </p>
          <code className="ev-ledger-command">{active.command}</code>
        </div>

        <aside className="ev-ledger-passport">
          <span className="ev-mono-label"><Fingerprint className="h-3.5 w-3.5" aria-hidden="true" /> ARTIFACT PASSPORT</span>
          <dl>
            <div><dt>Subject</dt><dd>payments-api-1.8.0.tar.gz</dd></div>
            <div><dt>Digest</dt><dd>{tampered ? 'sha256:9b7e…c41a (mismatch)' : 'sha256:4d9a8c2f6e1a…b2'}</dd></div>
            <div><dt>Signer</dt><dd>release.yml @ refs/tags/v1.8.0</dd></div>
            <div><dt>Status</dt><dd className={tampered ? 'is-danger' : 'is-ok'}>{tampered ? 'VERIFICATION FAILED' : 'VERIFIED · SLSA L3'}</dd></div>
          </dl>
          <button
            type="button"
            className={`ev-btn ${tampered ? 'ev-btn-teal' : 'ev-btn-red'}`}
            onClick={() => setTampered((value) => !value)}
          >
            {tampered ? <Check className="h-4 w-4" aria-hidden="true" /> : <ShieldAlert className="h-4 w-4" aria-hidden="true" />}
            {tampered ? 'Restore original artifact' : 'Tamper after signing'}
          </button>
        </aside>
      </div>
    </div>
  );
}

export default EvidenceLedger;
