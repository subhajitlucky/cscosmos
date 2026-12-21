'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  ClipboardCheck,
  Code2,
  Copy,
  FlaskConical,
  KeyRound,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Stamp,
} from 'lucide-react';
import {
  DEFAULT_VERIFICATION_POLICY,
  SLSA_LEVEL_LABELS,
  VERIFICATION_ARTIFACT,
  evaluateVerification,
  formatDigest,
  slsaBuildLevel,
  slsaMissingRequirements,
  type SlsaCapabilities,
  type SlsaLevel,
  type VerificationClaims,
  type VerificationPolicy,
} from '../lib/provenance';

type SignerChoice = 'release' | 'fork';

interface ForgeState {
  capabilities: SlsaCapabilities;
  keylessSignature: boolean;
  rekorEntry: boolean;
  signer: SignerChoice;
  policyMinSlsa: SlsaLevel;
  requireSignature: boolean;
  requireTransparency: boolean;
  tampered: boolean;
}

const INITIAL_STATE: ForgeState = {
  capabilities: {
    provenance: true,
    hostedPlatform: true,
    signedProvenance: true,
    isolatedRuns: false,
    protectedSigningSecrets: false,
  },
  keylessSignature: true,
  rekorEntry: true,
  signer: 'release',
  policyMinSlsa: 2,
  requireSignature: true,
  requireTransparency: true,
  tampered: false,
};

const CAPABILITY_ROWS: {
  key: keyof SlsaCapabilities;
  label: string;
  note: string;
}[] = [
  {
    key: 'provenance',
    label: 'Build emits provenance',
    note: 'Records builder, process, and top-level inputs (L1).',
  },
  {
    key: 'hostedPlatform',
    label: 'Runs on hosted build platform',
    note: 'Dedicated build infrastructure, not a workstation (L2).',
  },
  {
    key: 'signedProvenance',
    label: 'Platform signs provenance',
    note: 'Signature ties provenance to the hosted platform (L2).',
  },
  {
    key: 'isolatedRuns',
    label: 'Isolate build runs from each other',
    note: 'Prevents cross-run influence on the builder (L3).',
  },
  {
    key: 'protectedSigningSecrets',
    label: 'Protect provenance signing secrets',
    note: 'User-defined build steps cannot read signing material (L3).',
  },
];

export default function Lab() {
  const [state, setState] = useState<ForgeState>(INITIAL_STATE);
  const [copied, setCopied] = useState(false);

  const level = slsaBuildLevel(state.capabilities);
  const missing = slsaMissingRequirements(state.capabilities);

  const claims: VerificationClaims = useMemo(() => {
    const releaseSigner = state.signer === 'release';
    return {
      digest: state.tampered
        ? VERIFICATION_ARTIFACT.tamperedDigest
        : VERIFICATION_ARTIFACT.digest,
      signed: state.keylessSignature && !state.tampered,
      identity: releaseSigner
        ? VERIFICATION_ARTIFACT.identity
        : VERIFICATION_ARTIFACT.forkIdentity,
      issuer: VERIFICATION_ARTIFACT.issuer,
      transparencyLogged:
        state.rekorEntry && state.keylessSignature && !state.tampered,
      builderId: state.capabilities.hostedPlatform
        ? VERIFICATION_ARTIFACT.builderId
        : 'self-hosted-dev-laptop',
      sourceRepo: releaseSigner
        ? VERIFICATION_ARTIFACT.sourceRepo
        : 'https://github.com/attacker/payments',
      sourceRef: releaseSigner ? VERIFICATION_ARTIFACT.sourceRef : 'refs/heads/main',
      predicateType: state.capabilities.provenance
        ? VERIFICATION_ARTIFACT.predicateType
        : 'none',
      slsaLevel: level,
    };
  }, [level, state]);

  const policy: VerificationPolicy = useMemo(
    () => ({
      ...DEFAULT_VERIFICATION_POLICY,
      minSlsaLevel: state.policyMinSlsa,
      requireSignature: state.requireSignature,
      requireTransparencyLog: state.requireTransparency,
    }),
    [state.policyMinSlsa, state.requireSignature, state.requireTransparency],
  );

  const verification = useMemo(() => evaluateVerification(claims, policy), [claims, policy]);

  const verifyCommand = `cosign verify-blob ${VERIFICATION_ARTIFACT.name} \\
  --bundle ${VERIFICATION_ARTIFACT.name.replace('.tar.gz', '.sigstore.json')} \\
  --certificate-identity "${VERIFICATION_ARTIFACT.identity}" \\
  --certificate-oidc-issuer "${VERIFICATION_ARTIFACT.issuer}"

slsa-verifier verify-artifact ${VERIFICATION_ARTIFACT.name} \\
  --provenance-path ${VERIFICATION_ARTIFACT.name.replace('.tar.gz', '.intoto.jsonl')} \\
  --source-uri github.com/acme/payments --source-tag v1.8.0`;

  function setCapability(key: keyof SlsaCapabilities, value: boolean) {
    setState((previous) => ({
      ...previous,
      capabilities: { ...previous.capabilities, [key]: value },
    }));
  }

  function resetForge() {
    setState(INITIAL_STATE);
    setCopied(false);
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(verifyCommand);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // The command is still visible if clipboard access is unavailable.
    }
  }

  const timeline = [
    {
      label: 'SLSA Build provenance',
      ok: state.capabilities.provenance,
      detail: state.capabilities.provenance
        ? `Provenance predicate ${VERIFICATION_ARTIFACT.predicateType} emitted for the build.`
        : 'No provenance emitted — verification cannot bind artifact to a build definition.',
    },
    {
      label: 'Hosted platform signs provenance',
      ok: state.capabilities.provenance && state.capabilities.hostedPlatform && state.capabilities.signedProvenance,
      detail:
        state.capabilities.provenance && state.capabilities.hostedPlatform && state.capabilities.signedProvenance
          ? `Signed by ${VERIFICATION_ARTIFACT.builderId}.`
          : state.capabilities.hostedPlatform
            ? 'Hosted platform selected, but signed provenance is not enabled.'
            : 'Build runs outside a hosted platform; provenance is not tied to dedicated infrastructure.',
    },
    {
      label: `Policy requires SLSA Build ≥ L${state.policyMinSlsa}`,
      ok: level >= state.policyMinSlsa,
      detail:
        level >= state.policyMinSlsa
          ? `${SLSA_LEVEL_LABELS[level]} meets the policy floor.`
          : `${SLSA_LEVEL_LABELS[level]} is below the policy floor of L${state.policyMinSlsa}.`,
    },
    {
      label: 'Artifact signature',
      ok: state.keylessSignature && !state.tampered,
      detail: !state.keylessSignature
        ? 'No signature attached to the artifact.'
        : state.tampered
          ? 'Tampered bytes no longer match the signed digest.'
          : 'Keyless signature verifies with the ephemeral certificate in the bundle.',
    },
    {
      label: 'Workload identity',
      ok: state.signer === 'release',
      detail:
        state.signer === 'release'
          ? 'Certificate identity matches the protected release workflow.'
          : 'Signed by a fork workflow identity — valid signature, unauthorized signer.',
    },
    {
      label: 'Transparency-log inclusion',
      ok: state.rekorEntry && state.keylessSignature && !state.tampered,
      detail: !state.rekorEntry
        ? 'No Rekor entry attached.'
        : state.tampered
          ? 'Logged entry covers the original digest, not these bytes.'
          : 'Inclusion proof verified against the trusted root.',
    },
    {
      label: 'Artifact digest matches subject',
      ok: !state.tampered,
      detail: state.tampered
        ? `Expected ${formatDigest(VERIFICATION_ARTIFACT.digest, 18)}, got ${formatDigest(VERIFICATION_ARTIFACT.tamperedDigest, 18)}.`
        : `Subject digest ${formatDigest(VERIFICATION_ARTIFACT.digest, 18)} matches the artifact in hand.`,
    },
  ];

  return (
    <div className="sc-container sc-stack" style={{ gap: '1.25rem' }}>
      <section className="sc-stack" style={{ gap: '0.65rem' }}>
        <div className="sc-row">
          <span className="sc-badge sc-badge-ochre">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Provenance Forge
          </span>
          <span className="sc-badge">Interactive simulator · state resets on reload</span>
        </div>
        <h1 className="sc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)' }}>
          Build it. Sign it. Break it. Verify it.
        </h1>
        <p className="sc-lede">
          Configure the release pipeline for a fictional artifact, watch the SLSA Build level and
          verification bundle change, then tamper with the artifact after signing to see why every
          check binds to the exact bytes.
        </p>
      </section>

      <div className="sc-lab-grid">
        <section className="sc-lab-panel" aria-label="Forge controls">
          <div className="sc-between">
            <div>
              <p className="sc-mono-label">Pipeline controls</p>
              <h2 className="sc-h3" style={{ marginTop: '0.2rem' }}>
                Release configuration
              </h2>
            </div>
            <button type="button" className="sc-btn sc-btn-ghost sc-btn-sm" onClick={resetForge}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="sc-lab-controls">
            {CAPABILITY_ROWS.map((row) => (
              <label key={row.key} className="sc-check">
                <input
                  type="checkbox"
                  checked={state.capabilities[row.key]}
                  onChange={(event) => setCapability(row.key, event.target.checked)}
                />
                <span className="sc-check-body">
                  <span className="sc-check-title">{row.label}</span>
                  <span className="sc-check-note">{row.note}</span>
                </span>
              </label>
            ))}
          </div>

          <hr className="sc-docket-rule" />

          <div className="sc-lab-controls">
            <label className="sc-check">
              <input
                type="checkbox"
                checked={state.keylessSignature}
                onChange={(event) =>
                  setState((previous) => ({ ...previous, keylessSignature: event.target.checked }))
                }
              />
              <span className="sc-check-body">
                <span className="sc-check-title">Sigstore keyless signature</span>
                <span className="sc-check-note">Ephemeral key + Fulcio certificate + bundle.</span>
              </span>
            </label>
            <label className="sc-check">
              <input
                type="checkbox"
                checked={state.rekorEntry}
                onChange={(event) =>
                  setState((previous) => ({ ...previous, rekorEntry: event.target.checked }))
                }
              />
              <span className="sc-check-body">
                <span className="sc-check-title">Rekor transparency-log entry</span>
                <span className="sc-check-note">Include an inclusion proof in the bundle.</span>
              </span>
            </label>
          </div>

          <fieldset className="sc-option-list">
            <legend>Signing workload identity</legend>
            <label className="sc-option">
              <input
                type="radio"
                name="forge-signer"
                checked={state.signer === 'release'}
                onChange={() => setState((previous) => ({ ...previous, signer: 'release' }))}
              />
              <span>
                <strong>Protected release workflow</strong>
                <br />
                <span className="sc-mono" style={{ fontSize: '0.64rem' }}>
                  acme/payments · release.yml @ refs/tags/v1.8.0
                </span>
              </span>
            </label>
            <label className="sc-option">
              <input
                type="radio"
                name="forge-signer"
                checked={state.signer === 'fork'}
                onChange={() => setState((previous) => ({ ...previous, signer: 'fork' }))}
              />
              <span>
                <strong>Personal fork workflow</strong>
                <br />
                <span className="sc-mono" style={{ fontSize: '0.64rem' }}>
                  attacker/payments · release.yml @ refs/heads/main
                </span>
              </span>
            </label>
          </fieldset>

          <div className="sc-lab-controls">
            <label className="sc-check">
              <span className="sc-check-body">
                <span className="sc-check-title">Admission policy minimum SLSA level</span>
                <select
                  className="sc-select"
                  value={state.policyMinSlsa}
                  onChange={(event) =>
                    setState((previous) => ({
                      ...previous,
                      policyMinSlsa: Number(event.target.value) as SlsaLevel,
                    }))
                  }
                  style={{ marginTop: '0.35rem', width: '100%' }}
                >
                  <option value={0}>L0 — no guarantees</option>
                  <option value={1}>L1 — provenance exists</option>
                  <option value={2}>L2 — hosted + signed provenance</option>
                  <option value={3}>L3 — hardened platform</option>
                </select>
              </span>
            </label>
            <label className="sc-check">
              <input
                type="checkbox"
                checked={state.requireSignature}
                onChange={(event) =>
                  setState((previous) => ({ ...previous, requireSignature: event.target.checked }))
                }
              />
              <span className="sc-check-body">
                <span className="sc-check-title">Policy requires artifact signature</span>
              </span>
            </label>
            <label className="sc-check">
              <input
                type="checkbox"
                checked={state.requireTransparency}
                onChange={(event) =>
                  setState((previous) => ({ ...previous, requireTransparency: event.target.checked }))
                }
              />
              <span className="sc-check-body">
                <span className="sc-check-title">Policy requires transparency-log proof</span>
              </span>
            </label>
          </div>

          <hr className="sc-docket-rule" />

          <button
            type="button"
            className={state.tampered ? 'sc-btn sc-btn-mint' : 'sc-btn sc-btn-primary'}
            onClick={() => setState((previous) => ({ ...previous, tampered: !previous.tampered }))}
            aria-pressed={state.tampered}
          >
            {state.tampered ? (
              <>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Restore sealed artifact
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Tamper with artifact after signing
              </>
            )}
          </button>
          <p className="sc-small sc-muted" style={{ margin: 0 }}>
            Tampering swaps the artifact digest from <span className="sc-mono">4d9a8c2f…</span> to{' '}
            <span className="sc-mono">71ab9f3c…</span> while leaving the old signature and provenance
            attached. That is the exact situation admission must reject.
          </p>
        </section>

        <div className="sc-stack" style={{ gap: '0.9rem' }}>
          <section className="sc-lab-panel" aria-label="Forge output">
            <div className="sc-between">
              <div>
                <p className="sc-mono-label">Artifact under inspection</p>
                <h2 className="sc-h3" style={{ marginTop: '0.2rem' }}>
                  {VERIFICATION_ARTIFACT.name}
                </h2>
              </div>
              <span className={state.tampered ? 'sc-stamp sc-stamp-broken' : 'sc-stamp'}>
                {state.tampered ? (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {state.tampered ? 'Seal broken' : 'Sealed'}
              </span>
            </div>

            <div className={`sc-level-card${state.tampered ? ' is-broken' : ''}`}>
              <div>
                <div className="sc-mono-label">Achieved SLSA Build level</div>
                <div className="sc-level-value">{SLSA_LEVEL_LABELS[level]}</div>
                <div className="sc-small sc-muted" style={{ marginTop: '0.35rem' }}>
                  {missing.length === 0
                    ? 'All build-track hardening controls shown are enabled.'
                    : `Still missing: ${missing.join('; ')}.`}
                </div>
              </div>
              <div className="sc-meter" aria-label={`Achieved level ${level} of 3`}>
                {[0, 1, 2, 3].map((item) => (
                  <span key={item} className={item <= level ? 'is-on' : ''}>
                    L{item}
                  </span>
                ))}
              </div>
            </div>

            <dl className="sc-kv">
              <div className="sc-kv-row">
                <dt>Artifact digest</dt>
                <dd>{formatDigest(claims.digest, 18)}</dd>
              </div>
              <div className="sc-kv-row">
                <dt>Certificate identity</dt>
                <dd>{state.signer === 'release' ? 'protected release workflow' : 'personal fork workflow'}</dd>
              </div>
              <div className="sc-kv-row">
                <dt>OIDC issuer</dt>
                <dd>{claims.issuer}</dd>
              </div>
              <div className="sc-kv-row">
                <dt>Builder</dt>
                <dd>{claims.builderId}</dd>
              </div>
              <div className="sc-kv-row">
                <dt>Signature / log</dt>
                <dd>
                  {claims.signed ? 'signature valid' : 'signature invalid'} ·{' '}
                  {claims.transparencyLogged ? 'log included' : 'no log proof'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="sc-lab-panel" aria-label="Admission policy result">
            <div className="sc-between" aria-live="polite">
              <div>
                <p className="sc-mono-label">Admission decision</p>
                <h2
                  className="sc-h2"
                  style={{
                    fontSize: 'clamp(1.25rem, 2vw, 1.6rem)',
                    marginTop: '0.2rem',
                    color: verification.allowed ? 'var(--sc-mint)' : 'var(--sc-alert)',
                  }}
                >
                  {verification.allowed ? 'ALLOW · sealed evidence matches' : 'DENY · fail closed'}
                </h2>
              </div>
              <span className={verification.allowed ? 'sc-stamp' : 'sc-stamp sc-stamp-broken'}>
                {verification.allowed ? 'Verified' : `${verification.failed.length} failed`}
              </span>
            </div>

            <ol className="sc-timeline">
              {timeline.map((item) => (
                <li key={item.label} className={item.ok ? 'is-ok' : 'is-bad'}>
                  <span className="sc-timeline-dot" aria-hidden="true" />
                  <span>
                    <strong>{item.label}:</strong> {item.detail}
                  </span>
                </li>
              ))}
            </ol>

            {!verification.allowed && (
              <div className="sc-callout sc-callout-alert">
                <div className="sc-callout-title">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  Why admission denied
                </div>
                <ul className="sc-small" style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--sc-muted)' }}>
                  {verification.failed.map((check) => (
                    <li key={check.id}>
                      <strong style={{ color: 'var(--sc-ink)' }}>{check.label}:</strong> {check.detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="sc-code">
        <div className="sc-code-head">
          <span className="sc-row" style={{ gap: '0.35rem' }}>
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            verification.commands · copy-ready
          </span>
          <button
            type="button"
            className="sc-code-copy"
            onClick={copyCommand}
            aria-label="Copy verification commands"
          >
            {copied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre tabIndex={0} aria-label="Verification commands for the forged artifact">
          <code>{verifyCommand}</code>
        </pre>
      </section>

      <section className="sc-card sc-card-flat">
        <div className="sc-between">
          <div>
            <p className="sc-kicker">
              <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
              Keep practicing
            </p>
            <h2 className="sc-h2" style={{ fontSize: '1.35rem', marginTop: '0.25rem' }}>
              Turn the simulator into incident intuition
            </h2>
          </div>
          <div className="sc-actions">
            <Link href="/supplychain/problems" className="sc-btn sc-btn-primary sc-btn-sm">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Incident docket
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link href="/supplychain/cheatsheet" className="sc-btn sc-btn-sm">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Recipes
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
