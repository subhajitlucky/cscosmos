'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, FlaskConical, FileSearch, ScrollText, BadgeCheck, Stamp } from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_PHASES,
  SUPPLY_PHASE_CONCEPTS,
} from '../data/concepts';
import { SUPPLY_PROBLEMS } from '../data/problems';
import { SUPPLY_RECIPES } from '../data/cheatsheet';
import { EvidenceLedger } from '../components/EvidenceLedger';

const BASE = '/security/supplychain';

const EDITION_INDEX = [
  { page: '02', label: 'Custody path', href: `${BASE}/learn`, note: '4 phases · local review log · gates' },
  { page: '06', label: 'Dossier archive', href: `${BASE}/concepts`, note: `${SUPPLY_CONCEPTS.length} evidence-backed briefings` },
  { page: '18', label: 'Provenance Forge', href: `${BASE}/lab`, note: 'Build, sign, tamper, verify' },
  { page: '24', label: 'Incident files', href: `${BASE}/problems`, note: `${SUPPLY_PROBLEMS.length} real failure transcripts` },
  { page: '31', label: 'Verification recipes', href: `${BASE}/cheatsheet`, note: `${SUPPLY_RECIPES.length} copy-ready commands` },
];

export default function Home() {
  return (
    <div className="ev-home">
      <section className="ev-front">
        <div className="ev-container ev-front-grid">
          <article className="ev-front-lead">
            <div className="ev-front-meta">
              <span>INVESTIGATION · SOFTWARE SUPPLY CHAIN</span>
              <span>VOL. 04</span>
            </div>
            <h1 className="ev-h1">Trust is a chain of evidence.</h1>
            <p className="ev-deck">
              A release is not the file you upload. It is every handoff between a commit, its
              dependencies, the builder, the signature, and the gate in front of production. Learn
              to demand proof at each one — and to see exactly when the seal breaks.
            </p>
            <div className="ev-actions">
              <Link href={`${BASE}/learn`} className="ev-btn ev-btn-red ev-btn-lg">
                Follow the custody path <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={`${BASE}/lab`} className="ev-btn ev-btn-outline ev-btn-lg">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Open Provenance Forge
              </Link>
            </div>
            <dl className="ev-front-facts">
              <div><dt>Evidence dossiers</dt><dd>{SUPPLY_CONCEPTS.length}</dd></div>
              <div><dt>Custody phases</dt><dd>{SUPPLY_PHASES.length}</dd></div>
              <div><dt>Incident files</dt><dd>{SUPPLY_PROBLEMS.length}</dd></div>
              <div><dt>Verification recipes</dt><dd>{SUPPLY_RECIPES.length}</dd></div>
            </dl>
          </article>

          <aside className="ev-edition" aria-label="Edition contents">
            <div className="ev-edition-head">
              <span className="ev-mono-label">IN THIS EDITION</span>
              <Stamp className="h-4 w-4" aria-hidden="true" />
            </div>
            <ol className="ev-edition-list">
              {EDITION_INDEX.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>
                    <span className="ev-edition-page">{item.page}</span>
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.note}</small>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ol>
            <div className="ev-edition-stamp">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              <span>Evidence over promises · local-first · free forever</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="ev-container ev-exhibit-section">
        <EvidenceLedger />
      </section>

      <section className="ev-container ev-chapters">
        <header className="ev-section-head">
          <div>
            <span className="ev-mono-label">THE CUSTODY CHAIN</span>
            <h2 className="ev-h2">Four chapters from handoff to hard evidence.</h2>
          </div>
          <p className="ev-section-note">
            Read in order or jump to the link that broke. Every chapter ends with a gate that asks
            you to apply the rule to a concrete handoff.
          </p>
        </header>

        <div className="ev-chapter-grid">
          {SUPPLY_PHASE_CONCEPTS.map(({ phase, concepts }) => (
            <article key={phase.id} className="ev-chapter-col">
              <div className="ev-chapter-top">
                <span className="ev-chapter-no">{phase.number}</span>
                <span className="ev-mono-label">{phase.kicker}</span>
              </div>
              <h3>{phase.name}</h3>
              <p>{phase.summary}</p>
              <ul>
                {concepts.map((concept) => (
                  <li key={concept.id}>
                    <Link href={`${BASE}/concepts/${concept.id}`}>{concept.title}</Link>
                  </li>
                ))}
              </ul>
              <Link href={`${BASE}/learn#phase-${phase.id}`} className="ev-text-link">
                Open chapter {phase.number} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="ev-contested-band">
        <div className="ev-container ev-contested">
          <div className="ev-contested-copy">
            <span className="ev-mono-label">THE WORKBENCH</span>
            <h2 className="ev-h2">Build it. Sign it. Break it. Verify it.</h2>
            <p>
              The Provenance Forge turns the policy into a live pipeline. Toggle SLSA capabilities,
              choose the signing workload identity, add a Rekor inclusion proof, then tamper with
              the artifact after signing. Watch the build level, verification bundle, and admission
              verdict respond.
            </p>
            <ul className="ev-check-list">
              <li>SLSA Build L0–L3 capability ladder with missing-requirement evidence.</li>
              <li>Keyless Fulcio certificate identity and OIDC issuer checks.</li>
              <li>Tampered digest, missing bundle, wrong identity, and policy minimum failures.</li>
              <li>Copy-ready verification bundle and admission decision log.</li>
            </ul>
            <div className="ev-actions">
              <Link href={`${BASE}/lab`} className="ev-btn ev-btn-cream">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Enter the forge
              </Link>
              <Link href={`${BASE}/problems`} className="ev-btn ev-btn-outline-light">
                <FileSearch className="h-4 w-4" aria-hidden="true" /> Open incident files
              </Link>
            </div>
          </div>
          <div className="ev-contested-exhibit" aria-hidden="true">
            <div className="ev-paper-clip" />
            <div className="ev-contested-stamp">VERIFIED<br />L3</div>
            <span className="ev-mono-label">ADMISSION RECORD · 00481</span>
            <pre>{`artifact  ghcr.io/acme/payments@sha256:4d9a…
identity  https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0
issuer    https://token.actions.githubusercontent.com
builder   gha-hosted-ubuntu-24.04
slsa      L3 · isolated · protected signing
rekor     inclusion proof ✓ logIndex 48,120
verdict   ALLOW — every required claim matched`}</pre>
          </div>
        </div>
      </section>

      <section className="ev-container ev-files-section">
        <header className="ev-section-head">
          <div>
            <span className="ev-mono-label">INCIDENT FILES</span>
            <h2 className="ev-h2">When the seal breaks, read the record.</h2>
          </div>
          <Link href={`${BASE}/problems`} className="ev-btn ev-btn-outline">
            All {SUPPLY_PROBLEMS.length} incident files <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>
        <div className="ev-files-list">
          {SUPPLY_PROBLEMS.slice(0, 3).map((problem) => (
            <Link key={problem.id} href={`${BASE}/problems/${problem.id}`} className="ev-file-row">
              <span className="ev-file-no">FILE {String(problem.number).padStart(2, '0')}</span>
              <div>
                <span className="ev-file-meta">{problem.category} · {problem.difficulty} · {problem.minutes} min</span>
                <h3>{problem.title}</h3>
                <p>{problem.situation}</p>
              </div>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="ev-container ev-closing">
        <ScrollText className="h-5 w-5" aria-hidden="true" />
        <div>
          <span className="ev-mono-label">NO SEAL, NO SHIP</span>
          <h2 className="ev-h2">Start with the first handoff.</h2>
        </div>
        <div className="ev-actions">
          <Link href={`${BASE}/concepts/pipeline-threat-model`} className="ev-btn ev-btn-red ev-btn-lg">
            Read the first dossier <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href={`${BASE}/cheatsheet`} className="ev-btn ev-btn-outline ev-btn-lg">
            Verification recipes
          </Link>
        </div>
      </section>
    </div>
  );
}
