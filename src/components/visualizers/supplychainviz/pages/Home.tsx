'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileCheck,
  FlaskConical,
  GitCommitHorizontal,
  KeyRound,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Stamp,
  Workflow,
} from 'lucide-react';
import { SUPPLY_CONCEPTS, SUPPLY_PHASES, SUPPLY_PHASE_CONCEPTS } from '../data/concepts';
import { SUPPLY_PROBLEMS } from '../data/problems';

type StageId = 'source' | 'dependencies' | 'build' | 'signature' | 'deploy';

interface ChainStage {
  id: StageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  evidence: string;
  description: string;
  tamperedDescription: string;
  broken: boolean;
}

const CHAIN_STAGES: ChainStage[] = [
  {
    id: 'source',
    label: 'Source',
    icon: GitCommitHorizontal,
    evidence: 'commit 9c2f4d1 · protected tag v1.8.0',
    description:
      'A reviewed commit on a protected branch is the only input accepted by the release workflow. The workflow runs from the trusted ref, not from a fork.',
    tamperedDescription:
      'The source commit and tag are independent of the artifact bytes. A later byte swap does not rewrite Git history — it breaks the seal downstream.',
    broken: false,
  },
  {
    id: 'dependencies',
    label: 'Dependencies',
    icon: Boxes,
    evidence: 'lockfile hashes · npm ci --ignore-scripts',
    description:
      'Packages are resolved from scoped registries and pinned by integrity hashes. The build consumes the lockfile, not floating version ranges.',
    tamperedDescription:
      'Dependencies already resolved into the build are unchanged in this scenario. Tampering the artifact after the build does not create a new dependency record.',
    broken: false,
  },
  {
    id: 'build',
    label: 'Build',
    icon: Workflow,
    evidence: 'gha-hosted-ubuntu-24.04 · SLSA Build L2',
    description:
      'An ephemeral hosted runner builds from the pinned inputs and emits signed SLSA provenance naming the builder, source, and artifact digest.',
    tamperedDescription:
      'Provenance still describes the original artifact digest. The bytes in hand no longer match that subject — evidence and artifact have diverged.',
    broken: true,
  },
  {
    id: 'signature',
    label: 'Signature',
    icon: KeyRound,
    evidence: 'Fulcio cert · Rekor logIndex 918273',
    description:
      'Sigstore keyless signing binds an OIDC workflow identity to an ephemeral key. The certificate and signature are recorded in Rekor, and the private key is discarded.',
    tamperedDescription:
      'The signature is valid for the original bytes, so verification against the modified artifact fails the digest check. A valid-looking bundle is not a blanket approval.',
    broken: true,
  },
  {
    id: 'deploy',
    label: 'Deploy',
    icon: ClipboardCheck,
    evidence: 'admission policy · exact digest required',
    description:
      'The deploy gate verifies the bundle, certificate identity, OIDC issuer, builder, source ref, SLSA level, and the exact artifact digest before allowing rollout.',
    tamperedDescription:
      'SEAL BROKEN — the modified artifact resolves to a different digest than the signed subject. Admission denies the rollout and records the failed checks.',
    broken: true,
  },
];

const STUDY_LOOP = [
  {
    number: '01',
    title: 'Trace the chain',
    copy: 'Start on the overview and open the live custody strip. Pick each handoff to see what evidence the next step must verify.',
  },
  {
    number: '02',
    title: 'Read the dossier',
    copy: 'Each of the 12 concepts has a definition, a mental model, a real artifact snippet, failure modes, and its own interactive widget.',
  },
  {
    number: '03',
    title: 'Break it in the forge',
    copy: 'Use the Provenance Forge to toggle safeguards, measure the SLSA build level, tamper the artifact, and run policy verification.',
  },
  {
    number: '04',
    title: 'Work the docket',
    copy: 'Practice with 12 incident scenarios. Diagnose the evidence, check your answer, and save progress locally in this browser.',
  },
];

const SURFACES = [
  {
    href: '/supplychain/learn',
    icon: BookOpen,
    title: 'Custody path',
    copy: 'Four phases, twelve concepts, local review log, and a phase-gate check for each handoff.',
    cta: 'Start the path',
  },
  {
    href: '/supplychain/concepts',
    icon: FileCheck,
    title: 'Concept dossiers',
    copy: 'Searchable evidence catalog from threat modeling and SBOMs to SLSA, Sigstore, Rekor, and incident response.',
    cta: 'Browse 12 concepts',
  },
  {
    href: '/supplychain/lab',
    icon: FlaskConical,
    title: 'Provenance Forge',
    copy: 'Configure a build pipeline, see the SLSA level and verification bundle respond live, then tamper the artifact.',
    cta: 'Open the forge',
  },
  {
    href: '/supplychain/problems',
    icon: CheckCircle2,
    title: 'Incident docket',
    copy: 'Twelve production-style cases: fork triggers, dependency confusion, broad signer policies, and dirty incident scoping.',
    cta: 'Practice 12 cases',
  },
];

export default function Home() {
  const [selectedStage, setSelectedStage] = useState<StageId>('build');
  const [tampered, setTampered] = useState(false);

  const stage =
    CHAIN_STAGES.find((item) => item.id === selectedStage) ?? CHAIN_STAGES[2];
  const StageIcon = stage.icon;
  const stageBroken = tampered && stage.broken;
  const conceptCount = SUPPLY_CONCEPTS.length;

  function toggleTamper() {
    setTampered((previous) => {
      const next = !previous;
      if (next) setSelectedStage('deploy');
      else setSelectedStage('build');
      return next;
    });
  }

  return (
    <div className="sc-container sc-stack" style={{ gap: '2rem' }}>
      <section className="sc-hero">
        <div className="sc-hero-copy">
          <div className="sc-row">
            <span className="sc-badge sc-badge-ochre">
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Security · provenance docket
            </span>
            <span className="sc-badge">SBOM · Sigstore · SLSA</span>
          </div>

          <div className="sc-stack" style={{ gap: '0.8rem' }}>
            <p className="sc-kicker">
              <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
              Supply Chain Security
            </p>
            <h1 className="sc-h1">
              Prove what <span style={{ color: 'var(--sc-ochre)' }}>shipped.</span>
            </h1>
            <p className="sc-lede">
              Follow the evidence from commit to cluster. Learn how SBOMs, VEX, in-toto attestations,
              SLSA builds, Sigstore keyless signing, transparency logs, and admission policy fit
              together — then break the chain in a simulator and diagnose real incidents.
            </p>
          </div>

          <div className="sc-actions sc-hero-actions">
            <Link href="/supplychain/learn" className="sc-btn sc-btn-primary">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Start custody path
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/supplychain/lab" className="sc-btn sc-btn-mint">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Open Provenance Forge
            </Link>
            <Link href="/supplychain/concepts" className="sc-btn">
              <FileCheck className="h-4 w-4" aria-hidden="true" />
              Explore {conceptCount} concepts
            </Link>
            <Link href="/supplychain/problems" className="sc-btn sc-btn-ghost">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {SUPPLY_PROBLEMS.length} incident cases
            </Link>
          </div>
        </div>

        <aside className="sc-hero-aside" aria-label="Interactive seal chain">
          <div className="sc-between">
            <div>
              <p className="sc-mono-label">Live custody strip</p>
              <h2 className="sc-h3" style={{ marginTop: '0.2rem' }}>
                One artifact, five handoffs
              </h2>
            </div>
            <span className={tampered ? 'sc-stamp sc-stamp-broken' : 'sc-stamp'}>
              {tampered ? (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {tampered ? 'Seal broken' : 'Seal intact'}
            </span>
          </div>

          <div className="sc-chain-strip" role="group" aria-label="Select a custody handoff">
            {CHAIN_STAGES.map((item, index) => {
              const Icon = item.icon;
              const isBroken = tampered && item.broken;
              return (
                <React.Fragment key={item.id}>
                  {index > 0 && (
                    <span className="sc-chain-link" aria-hidden="true">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <button
                    type="button"
                    className={`sc-chain-node${isBroken ? ' is-broken' : ''}`}
                    aria-pressed={selectedStage === item.id}
                    onClick={() => setSelectedStage(item.id)}
                  >
                    <span className="sc-row" style={{ gap: '0.3rem' }}>
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sc-chain-index">0{index + 1}</span>
                    </span>
                    <span className="sc-chain-title">{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <div className={`sc-chain-detail${stageBroken ? ' is-broken' : ''}`} aria-live="polite">
            <div className="sc-chain-detail-title">
              <span className="sc-row" style={{ gap: '0.4rem' }}>
                <StageIcon className="h-4 w-4" aria-hidden="true" />
                {stage.label}
              </span>
              <span className={stageBroken ? 'sc-badge sc-badge-alert' : 'sc-badge sc-badge-mint'}>
                {stageBroken ? 'Rejected' : 'Verified'}
              </span>
            </div>
            <p className="sc-mono-label" style={{ color: stageBroken ? 'var(--sc-alert)' : 'var(--sc-mint)' }}>
              {stage.evidence}
            </p>
            <p>{stageBroken ? stage.tamperedDescription : stage.description}</p>
            {tampered && (
              <p style={{ color: 'var(--sc-alert)' }}>
                Artifact digest changed: 4d9a8c2f… → 71ab9f3c… The signed subject no longer matches.
              </p>
            )}
          </div>

          <div className="sc-tamper-row">
            <p className="sc-small sc-muted" style={{ margin: 0, flex: '1 1 160px' }}>
              Toggle the artifact bytes after signing to see why every downstream check cares about
              the exact digest.
            </p>
            <button
              type="button"
              className={tampered ? 'sc-btn sc-btn-sm sc-btn-mint' : 'sc-btn sc-btn-sm'}
              onClick={toggleTamper}
              aria-pressed={tampered}
            >
              {tampered ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore seal
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Tamper artifact
                </>
              )}
            </button>
          </div>
        </aside>
      </section>

      <section className="sc-stats" aria-label="Supply chain security engine facts">
        <div className="sc-stat">
          <div className="sc-stat-value">{conceptCount}</div>
          <div className="sc-stat-label">Concept dossiers</div>
          <p>Each with a distinct interactive widget, artifact snippet, and evidence check.</p>
        </div>
        <div className="sc-stat">
          <div className="sc-stat-value">{SUPPLY_PHASES.length}</div>
          <div className="sc-stat-label">Custody phases</div>
          <p>Surface → inventory → provenance → enforcement, each with a gate check.</p>
        </div>
        <div className="sc-stat">
          <div className="sc-stat-value">{SUPPLY_PROBLEMS.length}</div>
          <div className="sc-stat-label">Incident scenarios</div>
          <p>Diagnose real-world failures and persist solved cases in this browser.</p>
        </div>
        <div className="sc-stat">
          <div className="sc-stat-value">1</div>
          <div className="sc-stat-label">Provenance Forge</div>
          <p>Toggle build capabilities, tamper the artifact, and run a policy verification.</p>
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section-head">
          <div>
            <p className="sc-kicker">The custody chain</p>
            <h2 className="sc-h2">Four phases from handoff to hard evidence</h2>
          </div>
          <Link href="/supplychain/learn" className="sc-btn sc-btn-sm">
            Open full path <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="sc-grid-4">
          {SUPPLY_PHASE_CONCEPTS.map(({ phase, concepts }) => (
            <article key={phase.id} className="sc-card sc-phase-link">
              <span className="sc-phase-number">{phase.number} / {phase.kicker}</span>
              <h3 className="sc-h3">
                <Link href={`/supplychain/learn#phase-${phase.id}`} className="sc-link" style={{ color: 'inherit', textDecoration: 'none' }}>
                  {phase.name}
                </Link>
              </h3>
              <p className="sc-small sc-muted" style={{ margin: 0 }}>
                {phase.summary}
              </p>
              <hr className="sc-docket-rule" />
              <ul className="sc-step-rail" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                {concepts.map((concept) => (
                  <li key={concept.id} className="sc-small">
                    <Link href={`/supplychain/concepts/${concept.id}`} className="sc-link">
                      {String(concept.number).padStart(2, '0')} · {concept.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/supplychain/learn#phase-${phase.id}`} className="sc-badge sc-badge-ochre" style={{ marginTop: 'auto', textDecoration: 'none' }}>
                {concepts.length} dossiers <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section-head">
          <div>
            <p className="sc-kicker">What you will learn</p>
            <h2 className="sc-h2">The questions a release must answer</h2>
          </div>
        </div>
        <div className="sc-grid-2">
          <div className="sc-card-docket">
            <div className="sc-row">
              <Boxes className="h-4 w-4" aria-hidden="true" />
              <h3 className="sc-h3">What is inside?</h3>
            </div>
            <p className="sc-small sc-muted">
              SBOMs give you a component manifest; VEX tells you whether a vulnerability affects this
              product. Together they turn a CVE headline into a scoped decision instead of a guessing
              game.
            </p>
            <div className="sc-row">
              <Link href="/supplychain/concepts/sbom-inventory" className="sc-link sc-small">
                SBOM manifest
              </Link>
              <span className="sc-muted">·</span>
              <Link href="/supplychain/concepts/vex-triage" className="sc-link sc-small">
                VEX triage
              </Link>
            </div>
          </div>
          <div className="sc-card-docket sc-card-verified">
            <div className="sc-row">
              <FileCheck className="h-4 w-4" aria-hidden="true" />
              <h3 className="sc-h3">How was it built?</h3>
            </div>
            <p className="sc-small sc-muted">
              in-toto attestations and SLSA provenance separate claims from signatures, then bind
              subjects to the exact artifact digest. Learn what each level of the build track really
              guarantees — and what it does not.
            </p>
            <div className="sc-row">
              <Link href="/supplychain/concepts/intoto-attestations" className="sc-link sc-small">
                Attestations &amp; DSSE
              </Link>
              <span className="sc-muted">·</span>
              <Link href="/supplychain/concepts/slsa-build-levels" className="sc-link sc-small">
                SLSA L0–L3
              </Link>
            </div>
          </div>
          <div className="sc-card-docket">
            <div className="sc-row">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <h3 className="sc-h3">Who signed it?</h3>
            </div>
            <p className="sc-small sc-muted">
              Sigstore keyless signing replaces long-lived keys with short-lived OIDC identities and
              certificates from Fulcio. Rekor makes signing events public and auditable — but identity
              policy still decides what you accept.
            </p>
            <div className="sc-row">
              <Link href="/supplychain/concepts/sigstore-keyless" className="sc-link sc-small">
                Keyless identity
              </Link>
              <span className="sc-muted">·</span>
              <Link href="/supplychain/concepts/transparency-log" className="sc-link sc-small">
                Rekor logs
              </Link>
            </div>
          </div>
          <div className="sc-card-docket sc-card-alert">
            <div className="sc-row">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <h3 className="sc-h3">Should it deploy?</h3>
            </div>
            <p className="sc-small sc-muted">
              Admission policy ties digest, signer identity, issuer, builder, source, and SLSA level
              together. When something goes wrong, SBOMs and provenance map the blast radius so you
              quarantine exact digests instead of guessing.
            </p>
            <div className="sc-row">
              <Link href="/supplychain/concepts/verification-policy" className="sc-link sc-small">
                Deploy verification
              </Link>
              <span className="sc-muted">·</span>
              <Link href="/supplychain/concepts/incident-blast" className="sc-link sc-small">
                Incident response
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section-head">
          <div>
            <p className="sc-kicker">Inside the docket</p>
            <h2 className="sc-h2">Pick a working surface</h2>
          </div>
        </div>
        <div className="sc-grid-4">
          {SURFACES.map((surface) => {
            const Icon = surface.icon;
            return (
              <Link key={surface.href} href={surface.href} className="sc-card sc-phase-link">
                <span className="sc-badge sc-badge-ochre" style={{ alignSelf: 'flex-start' }}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  Surface
                </span>
                <h3 className="sc-h3">{surface.title}</h3>
                <p className="sc-small sc-muted" style={{ margin: 0 }}>
                  {surface.copy}
                </p>
                <span className="sc-link sc-small" style={{ marginTop: 'auto', textDecoration: 'none' }}>
                  {surface.cta} <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section-head">
          <div>
            <p className="sc-kicker">How to use it</p>
            <h2 className="sc-h2">Read, break, verify, repeat</h2>
          </div>
          <Link href="/supplychain/cheatsheet" className="sc-btn sc-btn-sm">
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            Command deck
          </Link>
        </div>
        <ol className="sc-card-grid" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {STUDY_LOOP.map((step) => (
            <li key={step.number} className="sc-card-docket">
              <span className="sc-phase-number">{step.number}</span>
              <h3 className="sc-h3" style={{ marginTop: '0.25rem' }}>
                {step.title}
              </h3>
              <p className="sc-small sc-muted" style={{ margin: '0.35rem 0 0' }}>
                {step.copy}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
