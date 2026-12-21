export type SlsaLevel = 0 | 1 | 2 | 3;

export interface SlsaCapabilities {
  provenance: boolean;
  hostedPlatform: boolean;
  signedProvenance: boolean;
  isolatedRuns: boolean;
  protectedSigningSecrets: boolean;
}

export const SLSA_LEVEL_LABELS: Record<SlsaLevel, string> = {
  0: 'L0 · No guarantees',
  1: 'L1 · Provenance exists',
  2: 'L2 · Hosted + signed provenance',
  3: 'L3 · Hardened platform',
};

export function slsaBuildLevel(capabilities: SlsaCapabilities): SlsaLevel {
  if (!capabilities.provenance) return 0;
  if (!capabilities.hostedPlatform || !capabilities.signedProvenance) return 1;
  if (!capabilities.isolatedRuns || !capabilities.protectedSigningSecrets) return 2;
  return 3;
}

export function slsaMissingRequirements(capabilities: SlsaCapabilities): string[] {
  const level = slsaBuildLevel(capabilities);
  if (level === 0) return ['Produce provenance for the build'];
  if (level === 1) {
    const missing: string[] = [];
    if (!capabilities.hostedPlatform) missing.push('Run on a hosted build platform');
    if (!capabilities.signedProvenance) missing.push('Have the platform sign the provenance');
    return missing;
  }
  if (level === 2) {
    const missing: string[] = [];
    if (!capabilities.isolatedRuns) missing.push('Isolate build runs from one another');
    if (!capabilities.protectedSigningSecrets) missing.push('Keep signing secrets out of user build steps');
    return missing;
  }
  return [];
}

export const VERIFICATION_ARTIFACT = {
  name: 'payments-api-1.8.0.tar.gz',
  digest: 'sha256:4d9a8c2f6e1b7a30c5d4e2f8a9b1c3d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
  tamperedDigest: 'sha256:71ab9f3c2d5e8a14b6c7d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0',
  identity:
    'https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0',
  forkIdentity:
    'https://github.com/attacker/payments/.github/workflows/release.yml@refs/heads/main',
  issuer: 'https://token.actions.githubusercontent.com',
  builderId: 'gha-hosted-ubuntu-24.04',
  sourceRepo: 'https://github.com/acme/payments',
  sourceRef: 'refs/tags/v1.8.0',
  predicateType: 'https://slsa.dev/provenance/v1',
} as const;

export interface VerificationPolicy {
  requireSignature: boolean;
  requireTransparencyLog: boolean;
  expectedDigest: string;
  expectedIdentity: string;
  expectedIssuer: string;
  expectedBuilderId: string;
  expectedSourceRepo: string;
  expectedSourceRef: string;
  minSlsaLevel: SlsaLevel;
}

export interface VerificationClaims {
  digest: string;
  signed: boolean;
  identity: string;
  issuer: string;
  transparencyLogged: boolean;
  builderId: string;
  sourceRepo: string;
  sourceRef: string;
  predicateType: string;
  slsaLevel: SlsaLevel;
}

export interface VerificationCheck {
  id:
    | 'signature'
    | 'identity'
    | 'issuer'
    | 'digest'
    | 'builder'
    | 'source'
    | 'slsa'
    | 'transparency';
  label: string;
  passed: boolean;
  detail: string;
}

export interface VerificationResult {
  allowed: boolean;
  checks: VerificationCheck[];
  failed: VerificationCheck[];
}

export const DEFAULT_VERIFICATION_POLICY: VerificationPolicy = {
  requireSignature: true,
  requireTransparencyLog: true,
  expectedDigest: VERIFICATION_ARTIFACT.digest,
  expectedIdentity: VERIFICATION_ARTIFACT.identity,
  expectedIssuer: VERIFICATION_ARTIFACT.issuer,
  expectedBuilderId: VERIFICATION_ARTIFACT.builderId,
  expectedSourceRepo: VERIFICATION_ARTIFACT.sourceRepo,
  expectedSourceRef: VERIFICATION_ARTIFACT.sourceRef,
  minSlsaLevel: 2,
};

export function evaluateVerification(
  claims: VerificationClaims,
  policy: VerificationPolicy = DEFAULT_VERIFICATION_POLICY,
): VerificationResult {
  const checks: VerificationCheck[] = [];

  checks.push({
    id: 'signature',
    label: 'Signature over artifact bytes',
    passed: policy.requireSignature ? claims.signed : true,
    detail: !policy.requireSignature
      ? 'Signature check disabled by policy'
      : claims.signed
        ? 'Ephemeral key signature verifies with the bundle certificate'
        : 'No valid signature for this artifact digest',
  });

  checks.push({
    id: 'identity',
    label: 'Certificate identity',
    passed: claims.identity === policy.expectedIdentity,
    detail:
      claims.identity === policy.expectedIdentity
        ? 'Matches the protected release workflow identity'
        : `Expected ${policy.expectedIdentity}; replayed ${claims.identity}`,
  });

  checks.push({
    id: 'issuer',
    label: 'OIDC issuer',
    passed: claims.issuer === policy.expectedIssuer,
    detail:
      claims.issuer === policy.expectedIssuer
        ? claims.issuer
        : `Expected ${policy.expectedIssuer}; got ${claims.issuer}`,
  });

  checks.push({
    id: 'digest',
    label: 'Artifact digest',
    passed: claims.digest === policy.expectedDigest,
    detail:
      claims.digest === policy.expectedDigest
        ? 'Artifact digest matches the pinned subject'
        : `Digest mismatch: policy ${policy.expectedDigest.slice(0, 19)}… vs artifact ${claims.digest.slice(0, 19)}…`,
  });

  checks.push({
    id: 'builder',
    label: 'Builder identity',
    passed: claims.builderId === policy.expectedBuilderId,
    detail:
      claims.builderId === policy.expectedBuilderId
        ? claims.builderId
        : `Expected ${policy.expectedBuilderId}; got ${claims.builderId || 'unknown'}`,
  });

  checks.push({
    id: 'source',
    label: 'Source repository + ref',
    passed:
      claims.sourceRepo === policy.expectedSourceRepo &&
      claims.sourceRef === policy.expectedSourceRef,
    detail:
      claims.sourceRepo === policy.expectedSourceRepo &&
      claims.sourceRef === policy.expectedSourceRef
        ? `${claims.sourceRepo} @ ${claims.sourceRef}`
        : `Expected ${policy.expectedSourceRepo} @ ${policy.expectedSourceRef}; got ${claims.sourceRepo || 'unknown'} @ ${claims.sourceRef || 'unknown'}`,
  });

  const hasExpectedPredicate = claims.predicateType === VERIFICATION_ARTIFACT.predicateType;
  checks.push({
    id: 'slsa',
    label: `SLSA Build provenance ≥ L${policy.minSlsaLevel}`,
    passed: hasExpectedPredicate && claims.slsaLevel >= policy.minSlsaLevel,
    detail: !hasExpectedPredicate
      ? `Unexpected predicate type: ${claims.predicateType || 'none'}`
      : claims.slsaLevel >= policy.minSlsaLevel
        ? `${SLSA_LEVEL_LABELS[claims.slsaLevel]} — predicate ${claims.predicateType}`
        : `Attested builder reaches L${claims.slsaLevel}; policy needs L${policy.minSlsaLevel}`,
  });

  checks.push({
    id: 'transparency',
    label: 'Transparency-log inclusion',
    passed: policy.requireTransparencyLog ? claims.transparencyLogged : true,
    detail: !policy.requireTransparencyLog
      ? 'Transparency-log check disabled by policy'
      : claims.transparencyLogged
        ? 'Inclusion proof present in the verified Rekor bundle'
        : 'No verified transparency-log inclusion proof',
  });

  const failed = checks.filter((check) => !check.passed);
  return { allowed: failed.length === 0, checks, failed };
}

export function formatDigest(digest: string, head = 12): string {
  if (digest.length <= head + 4) return digest;
  return `${digest.slice(0, head)}…${digest.slice(-4)}`;
}
