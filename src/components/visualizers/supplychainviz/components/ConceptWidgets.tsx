'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Boxes,
  ClipboardCheck,
  FileCheck,
  GitCommitHorizontal,
  KeyRound,
  LockKeyhole,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Stamp,
  Workflow,
} from 'lucide-react';
import type { SupplyVisualizerId } from '../data/concepts';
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
} from '../lib/provenance';

function WidgetHead({
  icon,
  title,
  sub,
  right,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="sc-widget-head">
      <div className="sc-widget-title">
        {icon}
        <span>{title}</span>
      </div>
      <div className="sc-row">
        {right}
        <span className="sc-badge">Interactive model</span>
      </div>
      <p className="sc-widget-sub" style={{ flexBasis: '100%' }}>
        {sub}
      </p>
    </div>
  );
}

/* 1. Pipeline map */
const HANDOFFS = [
  {
    name: 'Source',
    ask: 'Which commit and ref entered the build?',
    evidence: 'Protected tag + reviewed commit SHA',
    failure: 'A workflow runs from a fork or unreviewed ref while looking like a release.',
  },
  {
    name: 'Dependencies',
    ask: 'Which exact package bytes were resolved?',
    evidence: 'Scoped registry + lockfile integrity hashes',
    failure: 'A public twin package wins resolution and runs an install script in CI.',
  },
  {
    name: 'Build',
    ask: 'Which builder and process produced this digest?',
    evidence: 'Signed provenance naming builder, source, and subject digest',
    failure: 'A shared runner or mutable cache lets a hidden step alter the output.',
  },
  {
    name: 'Artifact',
    ask: 'Who attested to this exact digest?',
    evidence: 'Keyless signature + transport bundle + transparency-log proof',
    failure: 'A valid signer from a different workflow signs a modified artifact.',
  },
  {
    name: 'Deploy',
    ask: 'Does policy accept every claim for this digest?',
    evidence: 'Admission check for identity, issuer, builder, source, SLSA level, digest',
    failure: 'Admission verifies only that some signature exists and allows the wrong digest.',
  },
];

function PipelineMapWidget() {
  const [selected, setSelected] = useState(1);
  const handoff = HANDOFFS[selected];
  return (
    <section className="sc-widget" aria-label="Custody handoff explorer">
      <WidgetHead
        icon={<GitCommitHorizontal className="h-4 w-4" aria-hidden="true" />}
        title="Custody handoff explorer"
        sub="Pick one handoff to see the attacker-controlled input and the evidence the next checkpoint should verify."
      />
      <div className="sc-row" role="group" aria-label="Choose a handoff">
        {HANDOFFS.map((item, index) => (
          <button
            key={item.name}
            type="button"
            className="sc-pill"
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <span className="sc-mono">0{index + 1}</span> {item.name}
          </button>
        ))}
      </div>
      <div className="sc-widget-panel">
        <span className="sc-mono-label">Handoff 0{selected + 1} · {handoff.name}</span>
        <strong style={{ fontSize: '0.98rem' }}>{handoff.ask}</strong>
        <span>
          <strong style={{ color: 'var(--sc-mint)' }}>Evidence to verify:</strong> {handoff.evidence}
        </span>
        <span>
          <strong style={{ color: 'var(--sc-alert)' }}>Typical break:</strong> {handoff.failure}
        </span>
      </div>
    </section>
  );
}

/* 2. Dependency resolver */
function DependencyResolverWidget() {
  const [scoped, setScoped] = useState(false);
  const [privateRegistry, setPrivateRegistry] = useState(false);
  const [lockfile, setLockfile] = useState(true);
  const [ignoreScripts, setIgnoreScripts] = useState(false);

  const internalWins = scoped && privateRegistry;
  const resolved = internalWins
    ? {
        name: '@acme/payments-sdk',
        version: lockfile ? '2.4.1 · locked + integrity hash' : '2.4.x · range (not pinned)',
        source: 'npm.acme.internal',
        tone: 'ok' as const,
        verdict:
          !lockfile
            ? 'Private scope wins, but an unlocked range can still slide to a new internal version.'
            : ignoreScripts
              ? 'Resolution is contained; lifecycle scripts are blocked in the isolated CI job.'
              : 'Internal package is pinned, but install scripts are still enabled if the package is compromised upstream.',
      }
    : {
        name: 'payments-sdk',
        version: '9.4.1 · latest public version',
        source: 'registry.npmjs.org',
        tone: 'bad' as const,
        verdict:
          'Public package wins resolution. A postinstall script can read CI environment variables and mutate the build.',
      };

  return (
    <section className="sc-widget" aria-label="Dependency resolution simulator">
      <WidgetHead
        icon={<Boxes className="h-4 w-4" aria-hidden="true" />}
        title="Dependency resolution simulator"
        sub="Change the registry and install settings to see which package bytes the build actually resolves."
      />
      <div className="sc-widget-grid">
        <label className="sc-check">
          <input type="checkbox" checked={scoped} onChange={(event) => setScoped(event.target.checked)} />
          <span className="sc-check-body">
            <span className="sc-check-title">Reserve the @acme scope</span>
            <span className="sc-check-note">Private package has an owned namespace.</span>
          </span>
        </label>
        <label className="sc-check">
          <input
            type="checkbox"
            checked={privateRegistry}
            onChange={(event) => setPrivateRegistry(event.target.checked)}
          />
          <span className="sc-check-body">
            <span className="sc-check-title">Route @acme only to private registry</span>
            <span className="sc-check-note">Public registry fallback is disabled for the scope.</span>
          </span>
        </label>
        <label className="sc-check">
          <input type="checkbox" checked={lockfile} onChange={(event) => setLockfile(event.target.checked)} />
          <span className="sc-check-body">
            <span className="sc-check-title">Commit integrity-pinned lockfile</span>
            <span className="sc-check-note">Install with npm ci from the exact lock graph.</span>
          </span>
        </label>
        <label className="sc-check">
          <input
            type="checkbox"
            checked={ignoreScripts}
            onChange={(event) => setIgnoreScripts(event.target.checked)}
          />
          <span className="sc-check-body">
            <span className="sc-check-title">Run npm ci --ignore-scripts in CI</span>
            <span className="sc-check-note">Lifecycle scripts do not execute in the privileged job.</span>
          </span>
        </label>
      </div>
      <div className={`sc-widget-panel${resolved.tone === 'ok' ? ' is-ok' : ' is-bad'}`}>
        <div className="sc-between">
          <strong>Resolved package</strong>
          <span className={resolved.tone === 'ok' ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
            {resolved.tone === 'ok' ? 'Contained' : 'Confusion risk'}
          </span>
        </div>
        <dl className="sc-kv">
          <div className="sc-kv-row">
            <dt>Package</dt>
            <dd>{resolved.name}</dd>
          </div>
          <div className="sc-kv-row">
            <dt>Version</dt>
            <dd>{resolved.version}</dd>
          </div>
          <div className="sc-kv-row">
            <dt>Registry</dt>
            <dd>{resolved.source}</dd>
          </div>
        </dl>
        <p>{resolved.verdict}</p>
      </div>
    </section>
  );
}

/* 3. Runner blast radius */
function RunnerBlastWidget() {
  const [forkCode, setForkCode] = useState(true);
  const [writeToken, setWriteToken] = useState(true);
  const [releaseSecrets, setReleaseSecrets] = useState(false);
  const [signingIdentity, setSigningIdentity] = useState(false);
  const [ephemeral, setEphemeral] = useState(true);

  const exposure = [
    writeToken ? 'contents: write token' : null,
    releaseSecrets ? 'release secrets mounted' : null,
    signingIdentity ? 'OIDC signing identity' : null,
  ].filter(Boolean);

  const contained = !forkCode || exposure.length === 0;
  const severe = forkCode && (releaseSecrets || signingIdentity);
  const status = contained ? 'Contained' : severe ? 'Release takeover risk' : 'Elevated risk';
  const tone = contained ? 'ok' : severe ? 'bad' : 'warn';

  const toggles: { label: string; note: string; checked: boolean; set: (value: boolean) => void }[] = [
    {
      label: 'Fork-controlled code runs in the job',
      note: 'Pull request can edit a script or dependency install hook.',
      checked: forkCode,
      set: setForkCode,
    },
    {
      label: 'Token has contents: write',
      note: 'Job can push tags or modify repository content.',
      checked: writeToken,
      set: setWriteToken,
    },
    {
      label: 'Release secrets are available',
      note: 'Registry, cloud, or deployment credentials exposed to the job.',
      checked: releaseSecrets,
      set: setReleaseSecrets,
    },
    {
      label: 'OIDC signing identity is available',
      note: 'Job can mint a short-lived signing certificate.',
      checked: signingIdentity,
      set: setSigningIdentity,
    },
    {
      label: 'Runner is ephemeral and isolated',
      note: 'No persistence between jobs; limits follow-on tampering.',
      checked: ephemeral,
      set: setEphemeral,
    },
  ];

  return (
    <section className="sc-widget" aria-label="Build runner blast radius simulator">
      <WidgetHead
        icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        title="Runner blast-radius console"
        sub="Toggle what the pull-request job can reach. The blast radius is the set of capabilities attacker-controlled code inherits."
      />
      <div className="sc-widget-grid">
        {toggles.map((toggle) => (
          <label key={toggle.label} className="sc-check">
            <input
              type="checkbox"
              checked={toggle.checked}
              onChange={(event) => toggle.set(event.target.checked)}
            />
            <span className="sc-check-body">
              <span className="sc-check-title">{toggle.label}</span>
              <span className="sc-check-note">{toggle.note}</span>
            </span>
          </label>
        ))}
      </div>
      <div className={`sc-widget-panel${tone === 'ok' ? ' is-ok' : tone === 'bad' ? ' is-bad' : ''}`}>
        <div className="sc-between">
          <strong>{status}</strong>
          <span className="sc-badge">{ephemeral ? 'Ephemeral runner' : 'Persistent runner'}</span>
        </div>
        <p>
          {contained
            ? 'No attacker-controlled execution reaches privileged capabilities in this job.'
            : `Attacker-controlled code reaches: ${exposure.join(', ')}.`}
        </p>
        <p>
          {forkCode && !contained
            ? 'Fix: make untrusted jobs read-only with no secrets; move release/signing work to a protected ref after approval.'
            : 'Keep release permissions and signing identities on a separate protected job.'}
        </p>
      </div>
    </section>
  );
}

/* 4. SBOM manifest */
const SBOM_COMPONENTS = [
  {
    ref: 'pkg:npm/express@4.21.2',
    name: 'express',
    version: '4.21.2',
    supplier: 'OpenJS Foundation',
    relationship: 'depends on body-parser@1.20.3',
    complete: true,
    note: 'Direct dependency. Supplier and PURL present; relationship points to body-parser.',
  },
  {
    ref: 'pkg:npm/body-parser@1.20.3',
    name: 'body-parser',
    version: '1.20.3',
    supplier: 'OpenJS Foundation',
    relationship: 'depends on qs@6.13.0',
    complete: true,
    note: 'Transitive dependency. Relationship lets you trace a CVE back through express.',
  },
  {
    ref: 'pkg:npm/@acme/logger@2.4.1',
    name: '@acme/logger',
    version: '2.4.1',
    supplier: 'Acme Platform',
    relationship: 'depends on (known unknown — depth not enumerated)',
    complete: true,
    note: 'Known unknown is explicit. Consumers know the graph is incomplete instead of assuming a leaf.',
  },
  {
    ref: 'pkg:npm/minimist@1.2.8',
    name: 'minimist',
    version: '1.2.8',
    supplier: 'Unknown — not supplied',
    relationship: 'depends on (not declared)',
    complete: false,
    note: 'Missing supplier and completeness data. This is not enough to scope a transitive finding.',
  },
];

function SbomManifestWidget() {
  const [query, setQuery] = useState('');
  const [selectedRef, setSelectedRef] = useState(SBOM_COMPONENTS[0].ref);
  const filtered = SBOM_COMPONENTS.filter((component) =>
    [component.name, component.version, component.supplier, component.relationship]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const selected =
    SBOM_COMPONENTS.find((component) => component.ref === selectedRef) ?? SBOM_COMPONENTS[0];

  return (
    <section className="sc-widget" aria-label="SBOM component manifest explorer">
      <WidgetHead
        icon={<FileCheck className="h-4 w-4" aria-hidden="true" />}
        title="SBOM manifest inspector"
        sub="Inspect component records and spot which field is missing. An SBOM is a claim; its usefulness depends on relationships and completeness."
      />
      <div className="sc-search">
        <ScanLine className="h-4 w-4" aria-hidden="true" />
        <label htmlFor="sbom-widget-search" className="sc-visually-hidden">
          Filter SBOM components
        </label>
        <input
          id="sbom-widget-search"
          type="search"
          className="sc-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter components (express, logger, minimist)…"
        />
      </div>
      <div className="sc-widget-grid">
        <div className="sc-stack" style={{ gap: '0.4rem' }}>
          {filtered.map((component) => (
            <button
              key={component.ref}
              type="button"
              className="sc-problem-item"
              aria-current={selected.ref === component.ref ? 'true' : undefined}
              aria-pressed={selected.ref === component.ref}
              onClick={() => setSelectedRef(component.ref)}
            >
              <span className="sc-problem-item-top">
                <span>{component.version}</span>
                <span className={component.complete ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
                  {component.complete ? 'Fields present' : 'Incomplete'}
                </span>
              </span>
              <strong>{component.name}</strong>
            </button>
          ))}
          {filtered.length === 0 && <div className="sc-empty">No component matches that filter.</div>}
        </div>
        <div className={`sc-widget-panel${selected.complete ? '' : ' is-bad'}`}>
          <strong>{selected.name} @ {selected.version}</strong>
          <dl className="sc-kv">
            <div className="sc-kv-row">
              <dt>PURL / ref</dt>
              <dd>{selected.ref}</dd>
            </div>
            <div className="sc-kv-row">
              <dt>Supplier</dt>
              <dd>{selected.supplier}</dd>
            </div>
            <div className="sc-kv-row">
              <dt>Relationship</dt>
              <dd>{selected.relationship}</dd>
            </div>
          </dl>
          <p>{selected.note}</p>
        </div>
      </div>
    </section>
  );
}

/* 5. VEX triage */
const VEX_STATUSES = [
  { id: 'not_affected', label: 'not_affected' },
  { id: 'affected', label: 'affected' },
  { id: 'fixed', label: 'fixed' },
  { id: 'under_investigation', label: 'under_investigation' },
] as const;

function VexTriageWidget() {
  const [status, setStatus] = useState<(typeof VEX_STATUSES)[number]['id']>('not_affected');
  const [componentPresent, setComponentPresent] = useState(true);
  const [reachable, setReachable] = useState(false);
  const [patchApplied, setPatchApplied] = useState(false);

  let supported = true;
  let reason = 'Status is consistent with the evidence recorded below.';
  if (status === 'not_affected' && reachable) {
    supported = false;
    reason = 'The vulnerable code is marked reachable, so not_affected needs stronger evidence — reconsider affected.';
  } else if (status === 'affected' && !componentPresent) {
    supported = false;
    reason = 'The component is not present in the SBOM; affected is hard to defend without a product match.';
  } else if (status === 'fixed' && !patchApplied) {
    supported = false;
    reason = 'fixed requires evidence that a patched version or mitigation is actually applied.';
  } else if (status === 'under_investigation' && (reachable || patchApplied)) {
    reason = 'Evidence already points somewhere; under_investigation is temporary, not a final disposition.';
  }

  return (
    <section className="sc-widget" aria-label="VEX triage decision board">
      <WidgetHead
        icon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
        title="VEX triage board"
        sub="Pick a VEX status and test it against the evidence. A status is a scoped claim about this product and version."
      />
      <fieldset className="sc-option-list">
        <legend>VEX status for CVE-2021-44228 in acme-payments-api@1.8.0</legend>
        {VEX_STATUSES.map((option) => (
          <label key={option.id} className="sc-option">
            <input
              type="radio"
              name="vex-status"
              checked={status === option.id}
              onChange={() => setStatus(option.id)}
            />
            <span className="sc-mono">{option.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="sc-widget-grid">
        <label className="sc-check">
          <input
            type="checkbox"
            checked={componentPresent}
            onChange={(event) => setComponentPresent(event.target.checked)}
          />
          <span className="sc-check-body">
            <span className="sc-check-title">Component present in SBOM</span>
            <span className="sc-check-note">The vulnerable version is part of the built artifact.</span>
          </span>
        </label>
        <label className="sc-check">
          <input type="checkbox" checked={reachable} onChange={(event) => setReachable(event.target.checked)} />
          <span className="sc-check-body">
            <span className="sc-check-title">Vulnerable path is reachable</span>
            <span className="sc-check-note">Untrusted input can reach the vulnerable function.</span>
          </span>
        </label>
        <label className="sc-check">
          <input
            type="checkbox"
            checked={patchApplied}
            onChange={(event) => setPatchApplied(event.target.checked)}
          />
          <span className="sc-check-body">
            <span className="sc-check-title">Patched mitigation applied</span>
            <span className="sc-check-note">Version upgrade or mitigation verified in this release.</span>
          </span>
        </label>
      </div>
      <div className={`sc-widget-panel${supported ? ' is-ok' : ' is-bad'}`}>
        <div className="sc-between">
          <strong>Statement preview</strong>
          <span className={supported ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
            {supported ? 'Supported' : 'Needs more evidence'}
          </span>
        </div>
        <pre className="sc-evidence" style={{ margin: 0 }}>
{`status: ${status}
product: pkg:npm/acme-payments-api@1.8.0
${status === 'not_affected' ? 'justification: vulnerable_code_not_in_execute_path' : 'evidence: attach test / patch / advisory'}`}
        </pre>
        <p>{reason}</p>
      </div>
    </section>
  );
}

/* 6. DSSE envelope */
function DsseEnvelopeWidget() {
  const [payloadType, setPayloadType] = useState(true);
  const [pae, setPae] = useState(true);
  const [tampered, setTampered] = useState(false);
  const [result, setResult] = useState<'idle' | 'pass' | 'fail'>('idle');

  function verify() {
    if (!pae || tampered || !payloadType) return setResult('fail');
    return setResult('pass');
  }

  const reason =
    result === 'pass'
      ? 'PAE matched, signature verified, predicateType is https://slsa.dev/provenance/v1, and subject digest matched the artifact.'
      : !pae
        ? 'Verifier checked the signature over decoded JSON instead of DSSE PAE. This is not the signed byte range.'
        : tampered
          ? 'The payload changed after signing; the PAE and signature no longer match.'
          : 'The envelope is missing payloadType, so PAE cannot be reconstructed correctly.';

  return (
    <section className="sc-widget" aria-label="DSSE envelope verifier">
      <WidgetHead
        icon={<Stamp className="h-4 w-4" aria-hidden="true" />}
        title="DSSE envelope verifier"
        sub="Toggle the checks a consumer performs. A statement without a verified envelope is only an unsigned claim."
      />
      <div className="sc-widget-grid">
        <label className="sc-check">
          <input type="checkbox" checked={pae} onChange={(event) => setPae(event.target.checked)} />
          <span className="sc-check-body">
            <span className="sc-check-title">Verify signature over PAE(payloadType, payload)</span>
            <span className="sc-check-note">Correct DSSE signing input.</span>
          </span>
        </label>
        <label className="sc-check">
          <input
            type="checkbox"
            checked={payloadType}
            onChange={(event) => setPayloadType(event.target.checked)}
          />
          <span className="sc-check-body">
            <span className="sc-check-title">Require predicateType = SLSA provenance</span>
            <span className="sc-check-note">Reject unrelated predicates even if they carry a subject digest.</span>
          </span>
        </label>
        <label className="sc-check">
          <input type="checkbox" checked={tampered} onChange={(event) => setTampered(event.target.checked)} />
          <span className="sc-check-body">
            <span className="sc-check-title">Tamper payload after signing</span>
            <span className="sc-check-note">Change the subject digest inside the statement.</span>
          </span>
        </label>
      </div>
      <pre className="sc-code" style={{ margin: 0, padding: '0.8rem', fontSize: '0.7rem', overflowX: 'auto' }}>
{`{
  "payloadType": ${payloadType ? '"application/vnd.in-toto+json"' : 'null'},
  "payload": "${tampered ? '<modified base64>' : '<base64 statement>'}",
  "signatures": [{ "keyid": "fulcio:ephemeral", "sig": "<PAE signature>" }]
}`}
      </pre>
      <div className="sc-row">
        <button type="button" className="sc-btn sc-btn-primary sc-btn-sm" onClick={verify}>
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Run DSSE verification
        </button>
        {result !== 'idle' && (
          <span className={result === 'pass' ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
            {result === 'pass' ? 'Verified' : 'Rejected'}
          </span>
        )}
      </div>
      {result !== 'idle' && (
        <div className={`sc-widget-panel${result === 'pass' ? ' is-ok' : ' is-bad'}`} role="status" aria-live="polite">
          <strong>{result === 'pass' ? 'Envelope accepted' : 'Envelope rejected'}</strong>
          <p>{reason}</p>
        </div>
      )}
    </section>
  );
}

/* 7. SLSA ladder */
function SlsaLadderWidget() {
  const [capabilities, setCapabilities] = useState<SlsaCapabilities>({
    provenance: true,
    hostedPlatform: true,
    signedProvenance: true,
    isolatedRuns: false,
    protectedSigningSecrets: false,
  });
  const level = slsaBuildLevel(capabilities);
  const missing = slsaMissingRequirements(capabilities);
  const rows: { key: keyof SlsaCapabilities; label: string; note: string }[] = [
    { key: 'provenance', label: 'Build emits provenance', note: 'Records builder, process, and top-level inputs (L1).' },
    { key: 'hostedPlatform', label: 'Hosted build platform', note: 'Dedicated infrastructure, not a workstation (L2).' },
    { key: 'signedProvenance', label: 'Platform signs provenance', note: 'Ties provenance to the build platform (L2).' },
    { key: 'isolatedRuns', label: 'Isolated build runs', note: 'Runs cannot influence one another (L3).' },
    {
      key: 'protectedSigningSecrets',
      label: 'Signing secrets protected from build steps',
      note: 'User-defined steps cannot read provenance signing material (L3).',
    },
  ];

  return (
    <section className="sc-widget" aria-label="SLSA build level simulator">
      <WidgetHead
        icon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
        title="SLSA Build track simulator"
        sub="Turn capabilities on and watch the achieved Build level. Levels are cumulative requirements, not a badge you can self-declare."
      />
      <div className="sc-widget-grid">
        {rows.map((row) => (
          <label key={row.key} className="sc-check">
            <input
              type="checkbox"
              checked={capabilities[row.key]}
              onChange={(event) =>
                setCapabilities((previous) => ({ ...previous, [row.key]: event.target.checked }))
              }
            />
            <span className="sc-check-body">
              <span className="sc-check-title">{row.label}</span>
              <span className="sc-check-note">{row.note}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="sc-level-card">
        <div>
          <div className="sc-mono-label">Achieved SLSA Build level</div>
          <div className="sc-level-value">{SLSA_LEVEL_LABELS[level]}</div>
        </div>
        <div className="sc-meter" aria-label={`Level ${level} of 3`}>
          {[0, 1, 2, 3].map((item) => (
            <span key={item} className={item <= level ? 'is-on' : ''}>
              L{item}
            </span>
          ))}
        </div>
      </div>
      <div className="sc-widget-panel">
        <strong>{missing.length === 0 ? 'Top level reached' : 'Next requirements'}</strong>
        {missing.length === 0 ? (
          <p>All L3 controls shown here are in place. Verification still needs to pin builder and source.</p>
        ) : (
          <ul className="sc-small" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* 8. Keyless identity flow */
const KEYLESS_STEPS = [
  {
    title: 'OIDC identity',
    detail: 'The workload proves who it is to its identity provider. The token names repository, workflow, and ref.',
  },
  {
    title: 'Ephemeral keypair',
    detail: 'The client creates an in-memory public/private keypair. Nothing is stored long-term.',
  },
  {
    title: 'Fulcio certificate',
    detail: 'Fulcio verifies the OIDC proof and issues a short-lived X.509 certificate binding identity + issuer to the public key.',
  },
  {
    title: 'Sign + Rekor entry',
    detail: 'The artifact is signed and the signing event is recorded in the transparency log with an inclusion proof.',
  },
  {
    title: 'Discard private key',
    detail: 'The private key is destroyed. Verifiers rely on the certificate, timestamp, and logged signature.',
  },
];

const SIGNER_OPTIONS = [
  {
    id: 'release',
    label: 'Protected release workflow',
    identity: VERIFICATION_ARTIFACT.identity,
    issuer: VERIFICATION_ARTIFACT.issuer,
  },
  {
    id: 'fork',
    label: 'Personal fork workflow',
    identity: VERIFICATION_ARTIFACT.forkIdentity,
    issuer: VERIFICATION_ARTIFACT.issuer,
  },
  {
    id: 'issuer',
    label: 'Different OIDC issuer',
    identity: VERIFICATION_ARTIFACT.identity,
    issuer: 'https://accounts.example.com',
  },
] as const;

function KeylessFlowWidget() {
  const [step, setStep] = useState(2);
  const [signerId, setSignerId] = useState<(typeof SIGNER_OPTIONS)[number]['id']>('release');
  const signer = SIGNER_OPTIONS.find((option) => option.id === signerId) ?? SIGNER_OPTIONS[0];
  const expected = SIGNER_OPTIONS[0];
  const allowed = signer.identity === expected.identity && signer.issuer === expected.issuer;

  return (
    <section className="sc-widget" aria-label="Keyless signing flow">
      <WidgetHead
        icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
        title="Keyless identity flow"
        sub="Step through how a short-lived workload identity becomes a verifiable certificate, then choose which signer policy should accept."
      />
      <nav aria-label="Keyless signing steps" className="sc-row">
        {KEYLESS_STEPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            className="sc-pill"
            aria-pressed={step === index}
            onClick={() => setStep(index)}
          >
            {index + 1}. {item.title}
          </button>
        ))}
      </nav>
      <div className="sc-widget-panel">
        <span className="sc-mono-label">Step 0{step + 1} / 05</span>
        <strong>{KEYLESS_STEPS[step].title}</strong>
        <p>{KEYLESS_STEPS[step].detail}</p>
      </div>
      <fieldset className="sc-option-list">
        <legend>Which signer should policy accept?</legend>
        {SIGNER_OPTIONS.map((option) => (
          <label key={option.id} className="sc-option">
            <input
              type="radio"
              name="keyless-signer"
              checked={signerId === option.id}
              onChange={() => setSignerId(option.id)}
            />
            <span>
              <strong>{option.label}</strong>
              <br />
              <span className="sc-mono" style={{ fontSize: '0.66rem' }}>{option.identity}</span>
              <br />
              <span className="sc-mono" style={{ fontSize: '0.66rem' }}>issuer: {option.issuer}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className={`sc-widget-panel${allowed ? ' is-ok' : ' is-bad'}`}>
        <div className="sc-between">
          <strong>Verifier decision</strong>
          <span className={allowed ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
            {allowed ? 'Identity matched' : 'Policy rejected'}
          </span>
        </div>
        <p>
          {allowed
            ? 'Certificate identity and issuer match the pinned release policy. Signature and digest still need verification.'
            : 'A valid certificate from another workflow or issuer proves who signed — not that the signer is allowed to release this artifact.'}
        </p>
      </div>
    </section>
  );
}

/* 9. Rekor log */
const REKOR_ENTRIES = [
  {
    index: 918273,
    time: '2026-12-21T10:02:11Z',
    digest: VERIFICATION_ARTIFACT.digest,
    identity: VERIFICATION_ARTIFACT.identity,
    kind: 'release signature',
    included: true,
  },
  {
    index: 918301,
    time: '2026-12-21T10:41:07Z',
    digest: VERIFICATION_ARTIFACT.tamperedDigest,
    identity: VERIFICATION_ARTIFACT.forkIdentity,
    kind: 'fork signature',
    included: true,
  },
  {
    index: 918320,
    time: '2026-12-21T11:03:42Z',
    digest: VERIFICATION_ARTIFACT.digest,
    identity: VERIFICATION_ARTIFACT.identity,
    kind: 'release signature (no inclusion proof)',
    included: false,
  },
];

function RekorLogWidget() {
  const [selectedIndex, setSelectedIndex] = useState(918273);
  const entry = REKOR_ENTRIES.find((item) => item.index === selectedIndex) ?? REKOR_ENTRIES[0];
  const allowed =
    entry.included &&
    entry.digest === VERIFICATION_ARTIFACT.digest &&
    entry.identity === VERIFICATION_ARTIFACT.identity;

  return (
    <section className="sc-widget" aria-label="Rekor transparency log browser">
      <WidgetHead
        icon={<ScanLine className="h-4 w-4" aria-hidden="true" />}
        title="Transparency log browser"
        sub="Select a Rekor-style entry and compare it with the policy: inclusion proof, artifact digest, and signer identity all matter."
      />
      <div className="sc-stack" style={{ gap: '0.4rem' }}>
        {REKOR_ENTRIES.map((item) => (
          <button
            key={item.index}
            type="button"
            className={`sc-log-row${allowed && selectedIndex === item.index ? ' is-match' : ''}`}
            aria-pressed={selectedIndex === item.index}
            onClick={() => setSelectedIndex(item.index)}
            style={{ cursor: 'pointer', textAlign: 'left' }}
          >
            <span>logIndex {item.index} · {item.kind}</span>
            <span>{item.included ? 'included ✓' : 'no proof ✗'}</span>
          </button>
        ))}
      </div>
      <div className={`sc-widget-panel${allowed ? ' is-ok' : ' is-bad'}`}>
        <div className="sc-between">
          <strong>Entry {entry.index}</strong>
          <span className={allowed ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
            {allowed ? 'Matches policy' : 'Does not authorize deploy'}
          </span>
        </div>
        <dl className="sc-kv">
          <div className="sc-kv-row">
            <dt>Time</dt>
            <dd>{entry.time}</dd>
          </div>
          <div className="sc-kv-row">
            <dt>Digest</dt>
            <dd>{formatDigest(entry.digest, 16)}</dd>
          </div>
          <div className="sc-kv-row">
            <dt>Identity</dt>
            <dd>{entry.identity.includes('attacker') ? 'fork workflow' : 'release workflow'}</dd>
          </div>
          <div className="sc-kv-row">
            <dt>Inclusion proof</dt>
            <dd>{entry.included ? 'verified' : 'missing'}</dd>
          </div>
        </dl>
        <p>
          {allowed
            ? 'Logged + included + expected digest + expected identity. This is verifiable signing evidence — still pair it with build policy.'
            : 'The log records an event, but this entry does not satisfy every authorization requirement. A fork signature or missing inclusion proof is not deploy approval.'}
        </p>
      </div>
    </section>
  );
}

/* 10. Hermetic build */
function HermeticBuildWidget() {
  const [lockfile, setLockfile] = useState(true);
  const [ignoreScripts, setIgnoreScripts] = useState(true);
  const [pinnedBase, setPinnedBase] = useState(false);
  const [isolatedNetwork, setIsolatedNetwork] = useState(false);
  const [normalized, setNormalized] = useState(false);

  const hiddenInputs = [
    !lockfile ? 'floating dependency ranges' : null,
    !ignoreScripts ? 'lifecycle scripts in build job' : null,
    !pinnedBase ? 'floating node:current base image' : null,
    !isolatedNetwork ? 'network fetch during compile' : null,
    !normalized ? 'timestamps / host paths embedded in output' : null,
  ].filter(Boolean);
  const reproducible = hiddenInputs.length === 0;
  const flags = [
    { checked: lockfile, set: setLockfile, label: 'Committed lockfile with integrity hashes', note: 'npm ci / cargo --locked / pip --require-hashes' },
    { checked: ignoreScripts, set: setIgnoreScripts, label: 'Disable lifecycle scripts in the build job', note: 'No postinstall hook runs with build credentials' },
    { checked: pinnedBase, set: setPinnedBase, label: 'Pin toolchain/base image by digest', note: 'No floating tags like node:current' },
    { checked: isolatedNetwork, set: setIsolatedNetwork, label: 'Block undeclared network during compile', note: 'Dependencies resolve before the sealed build' },
    { checked: normalized, set: setNormalized, label: 'Normalize timestamps, paths, ordering', note: 'Same inputs produce deterministic bytes' },
  ];

  return (
    <section className="sc-widget" aria-label="Hermetic build checker">
      <WidgetHead
        icon={<Workflow className="h-4 w-4" aria-hidden="true" />}
        title="Hermetic build checker"
        sub="Remove hidden inputs one by one. Reproducibility means a second clean build from the same declared inputs produces the same digest."
      />
      <div className="sc-widget-grid">
        {flags.map((flag) => (
          <label key={flag.label} className="sc-check">
            <input
              type="checkbox"
              checked={flag.checked}
              onChange={(event) => flag.set(event.target.checked)}
            />
            <span className="sc-check-body">
              <span className="sc-check-title">{flag.label}</span>
              <span className="sc-check-note">{flag.note}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="sc-widget-grid">
        <div className={`sc-widget-panel${reproducible ? ' is-ok' : ' is-bad'}`}>
          <div className="sc-between">
            <strong>Build digest check</strong>
            <span className={reproducible ? 'sc-badge sc-badge-mint' : 'sc-badge sc-badge-alert'}>
              {reproducible ? 'Deterministic' : 'Hidden inputs remain'}
            </span>
          </div>
          <p>
            {reproducible
              ? 'Build A and Build B produce the same sha256 digest. A mismatch now signals a real input or environment difference.'
              : `Build A and Build B can diverge because of: ${hiddenInputs.join(', ')}.`}
          </p>
        </div>
        <div className="sc-widget-panel">
          <strong>Declared input boundary</strong>
          <pre className="sc-evidence" style={{ margin: 0 }}>
{reproducible
  ? 'source + lockfile + pinned image + toolchain\n→ isolated compile → normalized archive\n→ sha256:4d9a8c2f…'
  : 'source + "current" image + network + host cache\n→ non-deterministic archive\n→ digest may differ each run'}
          </pre>
        </div>
      </div>
    </section>
  );
}

/* 11. Policy gate */
function PolicyGateWidget() {
  const [signed, setSigned] = useState(true);
  const [identityMatches, setIdentityMatches] = useState(true);
  const [digestMatches, setDigestMatches] = useState(true);
  const [sourceMatches, setSourceMatches] = useState(true);
  const [builderMatches, setBuilderMatches] = useState(true);
  const [transparencyLogged, setTransparencyLogged] = useState(true);
  const [slsaLevel, setSlsaLevel] = useState<SlsaLevel>(2);

  const claims: VerificationClaims = {
    digest: digestMatches ? VERIFICATION_ARTIFACT.digest : VERIFICATION_ARTIFACT.tamperedDigest,
    signed,
    identity: identityMatches ? VERIFICATION_ARTIFACT.identity : VERIFICATION_ARTIFACT.forkIdentity,
    issuer: VERIFICATION_ARTIFACT.issuer,
    transparencyLogged,
    builderId: builderMatches ? VERIFICATION_ARTIFACT.builderId : 'self-hosted-dev-laptop',
    sourceRepo: sourceMatches ? VERIFICATION_ARTIFACT.sourceRepo : 'https://github.com/attacker/payments',
    sourceRef: sourceMatches ? VERIFICATION_ARTIFACT.sourceRef : 'refs/heads/main',
    predicateType: VERIFICATION_ARTIFACT.predicateType,
    slsaLevel,
  };
  const result = evaluateVerification(claims, DEFAULT_VERIFICATION_POLICY);

  const toggles = [
    { label: 'Signature present', checked: signed, set: setSigned },
    { label: 'Identity matches release workflow', checked: identityMatches, set: setIdentityMatches },
    { label: 'Digest matches pinned artifact', checked: digestMatches, set: setDigestMatches },
    { label: 'Source repo + tag matches', checked: sourceMatches, set: setSourceMatches },
    { label: 'Builder matches hosted platform', checked: builderMatches, set: setBuilderMatches },
    { label: 'Transparency log inclusion present', checked: transparencyLogged, set: setTransparencyLogged },
  ];

  return (
    <section className="sc-widget" aria-label="Admission policy simulator">
      <WidgetHead
        icon={<LockKeyhole className="h-4 w-4" aria-hidden="true" />}
        title="Admission policy simulator"
        sub="Every required claim must pass for the exact artifact digest. Disable one and watch the gate fail closed with a specific reason."
      />
      <div className="sc-widget-grid">
        {toggles.map((toggle) => (
          <label key={toggle.label} className="sc-check">
            <input
              type="checkbox"
              checked={toggle.checked}
              onChange={(event) => toggle.set(event.target.checked)}
            />
            <span className="sc-check-body">
              <span className="sc-check-title">{toggle.label}</span>
            </span>
          </label>
        ))}
        <label className="sc-check">
          <span className="sc-check-body">
            <span className="sc-check-title">Attested SLSA Build level</span>
            <select
              className="sc-select"
              aria-label="Attested SLSA build level"
              value={slsaLevel}
              onChange={(event) => setSlsaLevel(Number(event.target.value) as SlsaLevel)}
              style={{ marginTop: '0.35rem' }}
            >
              <option value={0}>L0 — no provenance</option>
              <option value={1}>L1 — provenance exists</option>
              <option value={2}>L2 — hosted + signed</option>
              <option value={3}>L3 — hardened platform</option>
            </select>
          </span>
        </label>
      </div>
      <div className="sc-between">
        <div>
          <div className="sc-mono-label">Admission decision</div>
          <div className="sc-h3" style={{ color: result.allowed ? 'var(--sc-mint)' : 'var(--sc-alert)' }}>
            {result.allowed ? 'ALLOW — sealed evidence matches' : 'DENY — fail closed'}
          </div>
        </div>
        <span className={result.allowed ? 'sc-stamp' : 'sc-stamp sc-stamp-broken'}>
          {result.allowed ? 'Verified' : `${result.failed.length} check${result.failed.length === 1 ? '' : 's'} failed`}
        </span>
      </div>
      <div className="sc-widget-panel">
        <strong>{result.allowed ? 'All policy checks passed' : 'Failed checks'}</strong>
        {result.allowed ? (
          <p>Artifact {formatDigest(claims.digest, 18)} is authorized by policy at L{slsaLevel}.</p>
        ) : (
          <ul className="sc-small" style={{ margin: 0, paddingLeft: '1.1rem' }}>
            {result.failed.map((check) => (
              <li key={check.id}>
                <strong>{check.label}:</strong> {check.detail}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* 12. Incident blast radius */
const INCIDENT_ARTIFACTS = [
  {
    id: 'payments-1.8.0',
    name: 'payments-api 1.8.0',
    digest: VERIFICATION_ARTIFACT.digest,
    hasBadPackage: true,
    builtBySuspect: true,
    deployed: true,
  },
  {
    id: 'payments-cache',
    name: 'payments-api 1.8.0 (registry cache copy)',
    digest: VERIFICATION_ARTIFACT.digest,
    hasBadPackage: true,
    builtBySuspect: false,
    deployed: false,
  },
  {
    id: 'payments-1.7.9',
    name: 'payments-api 1.7.9 (previous release)',
    digest: 'sha256:3333333333333333333333333333333333333333333333333333333333333333',
    hasBadPackage: false,
    builtBySuspect: false,
    deployed: true,
  },
  {
    id: 'admin-2.1.0',
    name: 'admin-web 2.1.0',
    digest: 'sha256:9999999999999999999999999999999999999999999999999999999999999999',
    hasBadPackage: false,
    builtBySuspect: false,
    deployed: true,
  },
];

function IncidentBlastWidget() {
  const [signals, setSignals] = useState({ sbom: true, provenance: true, deployment: true });
  const matched = useMemo(
    () =>
      INCIDENT_ARTIFACTS.filter(
        (artifact) =>
          (signals.sbom && artifact.hasBadPackage) ||
          (signals.provenance && artifact.builtBySuspect) ||
          (signals.deployment && artifact.deployed && artifact.digest === VERIFICATION_ARTIFACT.digest),
      ),
    [signals],
  );
  const matchedIds = new Set(matched.map((artifact) => artifact.id));

  return (
    <section className="sc-widget" aria-label="Incident blast-radius scoping">
      <WidgetHead
        icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
        title="Blast-radius scoping desk"
        sub="Use each evidence source to find impacted artifacts. Quarantine immutable digests, not just a mutable tag."
      />
      <div className="sc-row">
        {[
          { key: 'sbom' as const, label: 'Query SBOMs for bad package' },
          { key: 'provenance' as const, label: 'Query provenance for suspect builder' },
          { key: 'deployment' as const, label: 'Check deployed inventory' },
        ].map((signal) => (
          <button
            key={signal.key}
            type="button"
            className="sc-pill"
            aria-pressed={signals[signal.key]}
            onClick={() => setSignals((previous) => ({ ...previous, [signal.key]: !previous[signal.key] }))}
          >
            {signal.label}
          </button>
        ))}
      </div>
      <div className="sc-stack" style={{ gap: '0.45rem' }}>
        {INCIDENT_ARTIFACTS.map((artifact) => {
          const hit = matchedIds.has(artifact.id);
          return (
            <div
              key={artifact.id}
              className={`sc-log-row${hit ? ' is-mismatch' : ' is-match'}`}
              style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '0.25rem' }}
            >
              <div className="sc-between" style={{ width: '100%' }}>
                <strong>{artifact.name}</strong>
                <span className={hit ? 'sc-badge sc-badge-alert' : 'sc-badge sc-badge-mint'}>
                  {hit ? 'Quarantine digest' : 'Out of scope'}
                </span>
              </div>
              <span>{formatDigest(artifact.digest, 22)}</span>
            </div>
          );
        })}
      </div>
      <div className={`sc-widget-panel${matched.length > 0 ? ' is-bad' : ' is-ok'}`}>
        <strong>
          {matched.length} artifact{matched.length === 1 ? '' : 's'} in suspect scope
        </strong>
        <p>
          {signals.sbom && signals.provenance && signals.deployment
            ? 'All three sources agree on the immutable artifact digest. Block that digest across registry caches and clusters, rotate exposed tokens, rebuild clean, and verify fresh provenance before restoring.'
            : 'With fewer evidence sources you may miss a cached copy or a deployed instance. Add SBOM, provenance, and deployment inventory before declaring scope.'}
        </p>
      </div>
    </section>
  );
}

export function ConceptWidget({ visualizer }: { visualizer: SupplyVisualizerId }) {
  switch (visualizer) {
    case 'pipeline-map':
      return <PipelineMapWidget />;
    case 'dependency-resolver':
      return <DependencyResolverWidget />;
    case 'runner-blast-radius':
      return <RunnerBlastWidget />;
    case 'sbom-manifest':
      return <SbomManifestWidget />;
    case 'vex-triage':
      return <VexTriageWidget />;
    case 'dsse-envelope':
      return <DsseEnvelopeWidget />;
    case 'slsa-ladder':
      return <SlsaLadderWidget />;
    case 'keyless-flow':
      return <KeylessFlowWidget />;
    case 'rekor-log':
      return <RekorLogWidget />;
    case 'hermetic-build':
      return <HermeticBuildWidget />;
    case 'policy-gate':
      return <PolicyGateWidget />;
    case 'incident-blast':
      return <IncidentBlastWidget />;
    default:
      return null;
  }
}

export default ConceptWidget;
