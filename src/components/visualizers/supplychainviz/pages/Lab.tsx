'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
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

const BASE = '/security/supplychain';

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

const CAPABILITY_ROWS: { key: keyof SlsaCapabilities; label: string; note: string }[] = [
  { key: 'provenance', label: 'Build emits provenance', note: 'Records builder, process, and top-level inputs (L1).' },
  { key: 'hostedPlatform', label: 'Runs on hosted build platform', note: 'Dedicated build infrastructure, not a workstation (L2).' },
  { key: 'signedProvenance', label: 'Platform signs provenance', note: 'Signature ties provenance to the hosted platform (L2).' },
  { key: 'isolatedRuns', label: 'Isolate build runs from each other', note: 'Prevents cross-run influence on the builder (L3).' },
  { key: 'protectedSigningSecrets', label: 'Protect provenance signing secrets', note: 'User-defined build steps cannot read signing material (L3).' },
];

export default function Lab() {
  const [state, setState] = useState<ForgeState>(INITIAL_STATE);
  const [copied, setCopied] = useState(false);

  const level = slsaBuildLevel(state.capabilities);
  const missing = slsaMissingRequirements(state.capabilities);

  const claims: VerificationClaims = useMemo(() => {
    const releaseSigner = state.signer === 'release';
    return {
      digest: state.tampered ? VERIFICATION_ARTIFACT.tamperedDigest : VERIFICATION_ARTIFACT.digest,
      signed: state.keylessSignature && !state.tampered,
      identity: releaseSigner ? VERIFICATION_ARTIFACT.identity : VERIFICATION_ARTIFACT.forkIdentity,
      issuer: VERIFICATION_ARTIFACT.issuer,
      transparencyLogged: state.rekorEntry && state.keylessSignature && !state.tampered,
      builderId: state.capabilities.hostedPlatform ? VERIFICATION_ARTIFACT.builderId : 'self-hosted-dev-laptop',
      sourceRepo: releaseSigner ? VERIFICATION_ARTIFACT.sourceRepo : 'https://github.com/attacker/payments',
      sourceRef: releaseSigner ? VERIFICATION_ARTIFACT.sourceRef : 'refs/heads/main',
      predicateType: state.capabilities.provenance ? VERIFICATION_ARTIFACT.predicateType : 'none',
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
      // Command remains selectable if clipboard access is unavailable.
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
    <div className="ev-container ev-page ev-forge-page">
      <div className="ev-file-topline">
        <Link href={`${BASE}/learn`} className="ev-text-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Custody path</Link>
        <span className="ev-mono-label">PROVENANCE FORGE · INTERACTIVE EVIDENCE LAB</span>
        <span className="ev-mono-label">STATE RESETS ON RELOAD</span>
      </div>

      <header className="ev-page-head">
        <div>
          <span className="ev-mono-label">THE WORKBENCH · BUILD, SIGN, BREAK, VERIFY</span>
          <h1 className="ev-h1 ev-h1-sm">Provenance Forge</h1>
          <p className="ev-deck">
            Configure the release pipeline for a fictional artifact, watch the SLSA Build level and
            verification bundle change, then tamper with the artifact after signing to see why every
            check binds to the exact bytes.
          </p>
        </div>
        <div className="ev-forge-verdict-mini">
          <span className="ev-mono-label">CURRENT VERDICT</span>
          <strong className={verification.allowed ? 'is-allow' : 'is-deny'}>
            {verification.allowed ? 'ALLOW' : 'DENY'}
          </strong>
          <p>{verification.allowed ? 'All policy checks satisfied.' : `${verification.failed.length} check(s) failing closed.`}</p>
        </div>
      </header>

      <div className="ev-forge-grid">
        <section className="ev-forge-panel ev-forge-controls" aria-label="Forge controls">
          <div className="ev-forge-panel-head">
            <div>
              <span className="ev-mono-label">RELEASE CONFIGURATION</span>
              <h2>Build the evidence chain</h2>
            </div>
            <button type="button" className="ev-btn ev-btn-ghost ev-btn-sm" onClick={resetForge}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset forge
            </button>
          </div>

          <fieldset className="ev-forge-fieldset">
            <legend className="ev-mono-label">01 · SLSA build capabilities</legend>
            <div className="ev-forge-checks">
              {CAPABILITY_ROWS.map((row) => (
                <label key={row.key} className="ev-check">
                  <input type="checkbox" checked={state.capabilities[row.key]} onChange={(event) => setCapability(row.key, event.target.checked)} />
                  <span>
                    <strong>{row.label}</strong>
                    <small>{row.note}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="ev-forge-fieldset">
            <legend className="ev-mono-label">02 · Signature &amp; transparency</legend>
            <div className="ev-forge-checks">
              <label className="ev-check">
                <input type="checkbox" checked={state.keylessSignature} onChange={(event) => setState((previous) => ({ ...previous, keylessSignature: event.target.checked }))} />
                <span><strong>Sigstore keyless signature</strong><small>Ephemeral key + Fulcio certificate + bundle.</small></span>
              </label>
              <label className="ev-check">
                <input type="checkbox" checked={state.rekorEntry} onChange={(event) => setState((previous) => ({ ...previous, rekorEntry: event.target.checked }))} />
                <span><strong>Rekor transparency-log entry</strong><small>Include an inclusion proof in the bundle.</small></span>
              </label>
            </div>
          </fieldset>

          <fieldset className="ev-forge-fieldset">
            <legend className="ev-mono-label">03 · Signing workload identity</legend>
            <div className="ev-forge-radios">
              <label className={`ev-radio-card${state.signer === 'release' ? ' is-selected' : ''}`}>
                <input type="radio" name="forge-signer" checked={state.signer === 'release'} onChange={() => setState((previous) => ({ ...previous, signer: 'release' }))} />
                <span>
                  <strong>Protected release workflow</strong>
                  <code>acme/payments · release.yml @ refs/tags/v1.8.0</code>
                </span>
              </label>
              <label className={`ev-radio-card${state.signer === 'fork' ? ' is-selected' : ''}`}>
                <input type="radio" name="forge-signer" checked={state.signer === 'fork'} onChange={() => setState((previous) => ({ ...previous, signer: 'fork' }))} />
                <span>
                  <strong>Personal fork workflow</strong>
                  <code>attacker/payments · release.yml @ refs/heads/main</code>
                </span>
              </label>
            </div>
          </fieldset>

          <fieldset className="ev-forge-fieldset">
            <legend className="ev-mono-label">04 · Admission policy</legend>
            <div className="ev-forge-policy">
              <label className="ev-field">
                <span>Minimum SLSA Build level</span>
                <select value={state.policyMinSlsa} onChange={(event) => setState((previous) => ({ ...previous, policyMinSlsa: Number(event.target.value) as SlsaLevel }))}>
                  <option value={0}>L0 — no guarantees</option>
                  <option value={1}>L1 — provenance exists</option>
                  <option value={2}>L2 — hosted + signed provenance</option>
                  <option value={3}>L3 — hardened platform</option>
                </select>
              </label>
              <label className="ev-check">
                <input type="checkbox" checked={state.requireSignature} onChange={(event) => setState((previous) => ({ ...previous, requireSignature: event.target.checked }))} />
                <span><strong>Require artifact signature</strong></span>
              </label>
              <label className="ev-check">
                <input type="checkbox" checked={state.requireTransparency} onChange={(event) => setState((previous) => ({ ...previous, requireTransparency: event.target.checked }))} />
                <span><strong>Require transparency-log proof</strong></span>
              </label>
            </div>
          </fieldset>

          <div className="ev-forge-tamper">
            <button
              type="button"
              className={`ev-btn ev-btn-lg ${state.tampered ? 'ev-btn-teal' : 'ev-btn-red'}`}
              onClick={() => setState((previous) => ({ ...previous, tampered: !previous.tampered }))}
              aria-pressed={state.tampered}
            >
              {state.tampered ? <ShieldCheck className="h-4 w-4" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              {state.tampered ? 'Restore sealed artifact' : 'Tamper with artifact after signing'}
            </button>
            <p>
              Tampering swaps the artifact digest from <code>4d9a8c2f…</code> to <code>71ab9f3c…</code> while
              leaving the old signature and provenance attached. Admission must reject.
            </p>
          </div>
        </section>

        <div className="ev-forge-output">
          <section className="ev-forge-panel ev-artifact-card" aria-label="Forge output">
            <div className="ev-forge-panel-head">
              <div>
                <span className="ev-mono-label">ARTIFACT UNDER INSPECTION</span>
                <h2>{VERIFICATION_ARTIFACT.name}</h2>
              </div>
              <span className={`ev-forge-seal${state.tampered ? ' is-broken' : ''}`}>
                {state.tampered ? <ShieldAlert className="h-4 w-4" aria-hidden="true" /> : <BadgeCheck className="h-4 w-4" aria-hidden="true" />}
                {state.tampered ? 'SEAL BROKEN' : 'SEALED'}
              </span>
            </div>

            <div className={`ev-level-slab${state.tampered ? ' is-broken' : ''}`}>
              <div>
                <span className="ev-mono-label">ACHIEVED SLSA BUILD LEVEL</span>
                <strong>{SLSA_LEVEL_LABELS[level]}</strong>
                <p>{missing.length === 0 ? 'All build-track hardening controls shown are enabled.' : `Still missing: ${missing.join('; ')}.`}</p>
              </div>
              <div className="ev-level-meter" aria-label={`Achieved level ${level} of 3`}>
                {[0, 1, 2, 3].map((item) => <span key={item} className={item <= level ? 'is-on' : ''}>L{item}</span>)}
              </div>
            </div>

            <dl className="ev-forge-kv">
              <div><dt>Artifact digest</dt><dd>{formatDigest(claims.digest, 18)}</dd></div>
              <div><dt>Certificate identity</dt><dd>{state.signer === 'release' ? 'protected release workflow' : 'personal fork workflow'}</dd></div>
              <div><dt>OIDC issuer</dt><dd>{claims.issuer}</dd></div>
              <div><dt>Builder</dt><dd>{claims.builderId}</dd></div>
              <div><dt>Signature / log</dt><dd>{claims.signed ? 'signature valid' : 'signature invalid'} · {claims.transparencyLogged ? 'log included' : 'no log proof'}</dd></div>
            </dl>
          </section>

          <section className="ev-forge-panel ev-verdict-card" aria-label="Admission policy result">
            <div className="ev-verdict-head" aria-live="polite">
              <div>
                <span className="ev-mono-label">ADMISSION DECISION</span>
                <h2 className={verification.allowed ? 'is-allow' : 'is-deny'}>
                  {verification.allowed ? 'ALLOW · sealed evidence matches' : 'DENY · fail closed'}
                </h2>
              </div>
              <span className={`ev-stamp${verification.allowed ? ' is-cleared' : ' is-failed'}`}>
                {verification.allowed ? 'Verified' : `${verification.failed.length} failed`}
              </span>
            </div>

            <ol className="ev-verdict-timeline">
              {timeline.map((item) => (
                <li key={item.label} className={item.ok ? 'is-ok' : 'is-bad'}>
                  <span className="ev-verdict-mark" aria-hidden="true">{item.ok ? <Check className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}</span>
                  <p><strong>{item.label}:</strong> {item.detail}</p>
                </li>
              ))}
            </ol>

            {!verification.allowed && (
              <div className="ev-verdict-denied">
                <span className="ev-mono-label"><ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> WHY ADMISSION DENIED</span>
                <ul>
                  {verification.failed.map((check) => (
                    <li key={check.id}><strong>{check.label}:</strong> {check.detail}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="ev-code ev-forge-commands">
            <div className="ev-code-head">
              <span><Code2 className="h-3.5 w-3.5" aria-hidden="true" /> verification.commands · copy-ready</span>
              <button type="button" onClick={copyCommand} aria-label="Copy verification commands">
                {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre tabIndex={0} aria-label="Verification commands for the forged artifact"><code>{verifyCommand}</code></pre>
          </section>
        </div>
      </div>

      <section className="ev-forge-next">
        <div>
          <span className="ev-mono-label"><FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> KEEP PRACTICING</span>
          <h2 className="ev-h2">Turn the forge into incident intuition.</h2>
          <p>Work twelve real failure transcripts with evidence, diagnosis, and the control that closes each handoff.</p>
        </div>
        <div className="ev-actions">
          <Link href={`${BASE}/problems`} className="ev-btn ev-btn-red"><ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Incident files <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          <Link href={`${BASE}/cheatsheet`} className="ev-btn ev-btn-outline"><KeyRound className="h-4 w-4" aria-hidden="true" /> Verification recipes</Link>
          <Link href={`${BASE}/learn`} className="ev-btn ev-btn-outline"><Stamp className="h-4 w-4" aria-hidden="true" /> Custody path</Link>
        </div>
      </section>
    </div>
  );
}
