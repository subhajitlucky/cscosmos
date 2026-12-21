import { describe, expect, it } from 'vitest';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_CONCEPT_IDS,
  SUPPLY_PHASES,
  SUPPLY_PHASE_CONCEPTS,
} from './concepts';
import { SUPPLY_PROBLEMS } from './problems';
import { SUPPLY_RECIPES } from './cheatsheet';
import {
  DEFAULT_VERIFICATION_POLICY,
  SLSA_LEVEL_LABELS,
  VERIFICATION_ARTIFACT,
  evaluateVerification,
  formatDigest,
  slsaBuildLevel,
  slsaMissingRequirements,
  type SlsaCapabilities,
  type VerificationClaims,
} from '../lib/provenance';

const baseCapabilities: SlsaCapabilities = {
  provenance: false,
  hostedPlatform: false,
  signedProvenance: false,
  isolatedRuns: false,
  protectedSigningSecrets: false,
};

const trustedClaims: VerificationClaims = {
  digest: VERIFICATION_ARTIFACT.digest,
  signed: true,
  identity: VERIFICATION_ARTIFACT.identity,
  issuer: VERIFICATION_ARTIFACT.issuer,
  transparencyLogged: true,
  builderId: VERIFICATION_ARTIFACT.builderId,
  sourceRepo: VERIFICATION_ARTIFACT.sourceRepo,
  sourceRef: VERIFICATION_ARTIFACT.sourceRef,
  predicateType: VERIFICATION_ARTIFACT.predicateType,
  slsaLevel: 2,
};

describe('supply chain curriculum data', () => {
  it('keeps twelve unique concept dossiers across four phases', () => {
    expect(SUPPLY_CONCEPTS).toHaveLength(12);
    expect(SUPPLY_PHASES).toHaveLength(4);
    expect(new Set(SUPPLY_CONCEPTS.map((concept) => concept.id)).size).toBe(12);
    expect(new Set(SUPPLY_CONCEPTS.map((concept) => concept.number)).size).toBe(12);
    expect(new Set(SUPPLY_CONCEPTS.map((concept) => concept.visualizer)).size).toBe(12);
    expect(SUPPLY_PHASE_CONCEPTS.reduce((sum, group) => sum + group.concepts.length, 0)).toBe(12);
  });

  it('keeps every concept self-contained and cross-linked to real dossiers', () => {
    for (const concept of SUPPLY_CONCEPTS) {
      expect(concept.summary.length, concept.id).toBeGreaterThan(40);
      expect(concept.definition.length, concept.id).toBeGreaterThan(100);
      expect(concept.mentalModel.length, concept.id).toBeGreaterThan(50);
      expect(concept.controls.length, concept.id).toBeGreaterThanOrEqual(4);
      expect(concept.steps.length, concept.id).toBeGreaterThanOrEqual(4);
      expect(concept.artifact.code.length, concept.id).toBeGreaterThan(40);
      expect(concept.check.options, concept.id).toHaveLength(4);
      expect(concept.check.correctIndex, concept.id).toBeGreaterThanOrEqual(0);
      expect(concept.check.correctIndex, concept.id).toBeLessThan(concept.check.options.length);
      for (const related of concept.related) {
        expect(SUPPLY_CONCEPT_IDS.has(related), `${concept.id} references ${related}`).toBe(true);
      }
      expect(SUPPLY_CONCEPT_IDS.has(concept.id)).toBe(true);
    }
  });

  it('gives every phase a valid gate answer', () => {
    for (const phase of SUPPLY_PHASES) {
      expect(phase.gate.options.length, phase.id).toBe(4);
      expect(phase.gate.correctIndex, phase.id).toBeGreaterThanOrEqual(0);
      expect(phase.gate.correctIndex, phase.id).toBeLessThan(phase.gate.options.length);
      expect(phase.gate.explanation.length, phase.id).toBeGreaterThan(40);
    }
  });

  it('maps twelve practice scenarios to all twelve concepts with valid answers', () => {
    expect(SUPPLY_PROBLEMS).toHaveLength(12);
    expect(new Set(SUPPLY_PROBLEMS.map((problem) => problem.id)).size).toBe(12);
    expect(new Set(SUPPLY_PROBLEMS.map((problem) => problem.number)).size).toBe(12);
    expect(new Set(SUPPLY_PROBLEMS.map((problem) => problem.conceptId))).toEqual(SUPPLY_CONCEPT_IDS);

    for (const problem of SUPPLY_PROBLEMS) {
      expect(SUPPLY_CONCEPT_IDS.has(problem.conceptId), problem.id).toBe(true);
      expect(problem.options.length, problem.id).toBe(4);
      expect(problem.answer, problem.id).toBeGreaterThanOrEqual(0);
      expect(problem.answer, problem.id).toBeLessThan(problem.options.length);
      expect(problem.evidence.length, problem.id).toBeGreaterThan(30);
      expect(problem.explanation.length, problem.id).toBeGreaterThan(50);
      expect(problem.fix.length, problem.id).toBeGreaterThan(30);
    }
  });

  it('keeps copy-ready recipes unique and scoped to its groups', () => {
    expect(SUPPLY_RECIPES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(SUPPLY_RECIPES.map((recipe) => recipe.id)).size).toBe(SUPPLY_RECIPES.length);
    for (const recipe of SUPPLY_RECIPES) {
      expect(['Inventory', 'Signing', 'Verify', 'Harden']).toContain(recipe.group);
      expect(recipe.command.length).toBeGreaterThan(20);
    }
  });
});

describe('SLSA build level model', () => {
  const full: SlsaCapabilities = {
    provenance: true,
    hostedPlatform: true,
    signedProvenance: true,
    isolatedRuns: true,
    protectedSigningSecrets: true,
  };

  it('requires cumulative controls for L0 through L3', () => {
    expect(slsaBuildLevel(baseCapabilities)).toBe(0);
    expect(slsaBuildLevel({ ...baseCapabilities, provenance: true })).toBe(1);
    expect(
      slsaBuildLevel({ ...baseCapabilities, provenance: true, hostedPlatform: true }),
    ).toBe(1);
    expect(
      slsaBuildLevel({
        ...baseCapabilities,
        provenance: true,
        hostedPlatform: true,
        signedProvenance: true,
      }),
    ).toBe(2);
    expect(
      slsaBuildLevel({
        ...baseCapabilities,
        provenance: true,
        hostedPlatform: true,
        signedProvenance: true,
        isolatedRuns: true,
      }),
    ).toBe(2);
    expect(slsaBuildLevel(full)).toBe(3);
    expect(Object.keys(SLSA_LEVEL_LABELS)).toHaveLength(4);
  });

  it('lists the missing requirements for the next level', () => {
    expect(slsaMissingRequirements(baseCapabilities)).toEqual(['Produce provenance for the build']);
    expect(
      slsaMissingRequirements({
        ...baseCapabilities,
        provenance: true,
        hostedPlatform: true,
      }),
    ).toEqual(['Have the platform sign the provenance']);
    expect(
      slsaMissingRequirements({
        ...baseCapabilities,
        provenance: true,
        hostedPlatform: true,
        signedProvenance: true,
        isolatedRuns: true,
      }),
    ).toEqual(['Keep signing secrets out of user build steps']);
    expect(slsaMissingRequirements(full)).toEqual([]);
  });
});

describe('verification policy evaluation', () => {
  it('allows a sealed artifact whose claims satisfy every policy check', () => {
    const result = evaluateVerification(trustedClaims, DEFAULT_VERIFICATION_POLICY);
    expect(result.allowed).toBe(true);
    expect(result.failed).toEqual([]);
    expect(result.checks.map((check) => check.id)).toEqual([
      'signature',
      'identity',
      'issuer',
      'digest',
      'builder',
      'source',
      'slsa',
      'transparency',
    ]);
  });

  it('rejects tampered bytes even when signature and log toggles were originally valid', () => {
    const result = evaluateVerification(
      {
        ...trustedClaims,
        digest: VERIFICATION_ARTIFACT.tamperedDigest,
        signed: false,
        transparencyLogged: false,
      },
      DEFAULT_VERIFICATION_POLICY,
    );
    expect(result.allowed).toBe(false);
    expect(result.failed.map((check) => check.id)).toEqual([
      'signature',
      'digest',
      'transparency',
    ]);
  });

  it('rejects a valid signature from a fork identity or untrusted source', () => {
    const result = evaluateVerification(
      {
        ...trustedClaims,
        identity: VERIFICATION_ARTIFACT.forkIdentity,
        sourceRepo: 'https://github.com/attacker/payments',
        sourceRef: 'refs/heads/main',
      },
      DEFAULT_VERIFICATION_POLICY,
    );
    expect(result.allowed).toBe(false);
    expect(result.failed.map((check) => check.id)).toEqual(['identity', 'source']);
  });

  it('enforces the policy SLSA floor and predicate type', () => {
    const levelResult = evaluateVerification(
      { ...trustedClaims, slsaLevel: 1 },
      DEFAULT_VERIFICATION_POLICY,
    );
    expect(levelResult.allowed).toBe(false);
    expect(levelResult.failed[0].id).toBe('slsa');

    const predicateResult = evaluateVerification(
      { ...trustedClaims, predicateType: 'https://example.com/not-provenance' },
      DEFAULT_VERIFICATION_POLICY,
    );
    expect(predicateResult.allowed).toBe(false);
    expect(predicateResult.failed[0].detail).toContain('Unexpected predicate type');
  });

  it('can disable optional policy checks without hiding identity/digest failures', () => {
    const relaxed = evaluateVerification(
      { ...trustedClaims, signed: false, transparencyLogged: false },
      {
        ...DEFAULT_VERIFICATION_POLICY,
        requireSignature: false,
        requireTransparencyLog: false,
      },
    );
    expect(relaxed.allowed).toBe(true);

    const stillFails = evaluateVerification(
      { ...trustedClaims, digest: VERIFICATION_ARTIFACT.tamperedDigest },
      { ...DEFAULT_VERIFICATION_POLICY, requireSignature: false },
    );
    expect(stillFails.allowed).toBe(false);
  });

  it('formats long digests without losing their readable prefix and suffix', () => {
    expect(formatDigest(VERIFICATION_ARTIFACT.digest, 10)).toContain('sha256:4d9');
    expect(formatDigest(VERIFICATION_ARTIFACT.digest, 10)).toContain('a1b2');
    expect(formatDigest('short', 10)).toBe('short');
  });
});
