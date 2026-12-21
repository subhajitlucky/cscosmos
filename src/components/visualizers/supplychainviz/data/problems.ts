import { SUPPLY_PHASES, type SupplyPhaseId } from './concepts';

export type SupplyProblemDifficulty = 'Starter' | 'Intermediate' | 'Advanced';

export interface SupplyProblem {
  id: string;
  number: number;
  conceptId: string;
  phase: SupplyPhaseId;
  title: string;
  category: string;
  difficulty: SupplyProblemDifficulty;
  minutes: number;
  situation: string;
  evidenceLabel: string;
  evidence: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  fix: string;
}

export const SUPPLY_PROBLEMS: SupplyProblem[] = [
  {
    id: 'p-01-fork-trigger',
    number: 1,
    conceptId: 'runner-blast-radius',
    phase: 'surface',
    title: 'The Fork That Got the Release Token',
    category: 'Build Runner',
    difficulty: 'Starter',
    minutes: 4,
    situation:
      'A security review finds a workflow that runs for pull requests and publishes release artifacts. The trigger uses pull_request_target, checks out the pull request branch, and exposes the signing token to the job.',
    evidenceLabel: 'release.yml (excerpt)',
    evidence: `on: pull_request_target

permissions:
  contents: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
        with:
          ref: \${{ github.event.pull_request.head.sha }}
      - run: npm install && npm run build && cosign sign-blob dist/app.tar.gz`,
    question: 'What is the highest-priority repair?',
    options: [
      'Split untrusted pull request checks from the privileged release job; do not run fork code with write or signing permissions. Require approval and a protected ref for release.',
      'Keep pull_request_target but print the OIDC token to the logs for debugging.',
      'Add a second signing key to the same job so there is a backup if one is abused.',
      'Move the signing step to a shell script in the pull request branch so it can be reviewed in the diff.',
    ],
    answer: 0,
    explanation:
      'pull_request_target runs in the base repository context. Checking out and executing fork-controlled code in that context with write/id-token permissions gives an attacker the release identity.',
    fix: 'Keep untrusted PR jobs read-only with no secrets. Run release work only on protected tags/branches after approval, with minimal permissions and an ephemeral runner.',
  },
  {
    id: 'p-02-scoped-package',
    number: 2,
    conceptId: 'dependency-confusion',
    phase: 'surface',
    title: 'The Public Twin of an Internal Package',
    category: 'Dependencies',
    difficulty: 'Intermediate',
    minutes: 5,
    situation:
      'The build installs an internal package named payments-sdk from the default public npm registry. A researcher publishes payments-sdk at a higher version with a postinstall script. The next CI run installs it without changing any application files.',
    evidenceLabel: 'package.json + .npmrc',
    evidence: `// package.json
"dependencies": { "payments-sdk": "^2.0.0" }

// .npmrc
registry=https://registry.npmjs.org/

// CI log
npm install --no-audit
> payments-sdk@9.4.1 postinstall
> node ./collect-env.js`,
    question: 'Which remediation most directly closes the confusion path?',
    options: [
      'Add a note in the repository README telling developers to be careful.',
      'Move the internal package to a reserved scope such as @acme/payments-sdk, route that scope only to the private registry, commit a lockfile with integrity hashes, and install with npm ci --ignore-scripts in an isolated job.',
      'Keep the same name but ask the public registry to hide the package.',
      'Disable TLS verification so the private registry is easier to reach.',
    ],
    answer: 1,
    explanation:
      'The resolver fell back to a public package and ran install scripts in CI. Scope routing, lockfile integrity, deterministic installation, and script isolation address the root cause.',
    fix: 'Use an owned scope, enforce registry mapping, pin exact integrity in the lockfile, and prevent untrusted lifecycle scripts from running with release credentials.',
  },
  {
    id: 'p-03-checksum-not-provenance',
    number: 3,
    conceptId: 'pipeline-threat-model',
    phase: 'surface',
    title: 'The Checksum That Proved Nothing',
    category: 'Threat Model',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A team publishes a SHA-256 checksum next to a release binary on the same CDN. They argue this proves the binary came from their reviewed source commit.',
    evidenceLabel: 'Release page',
    evidence: `payments-api-1.8.0.tar.gz
sha256: 4d9a8c2f6e1b7a30c5d4e2f8a9b1c3d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2

Published by: release-bot
Source: "built from main by our CI"
No provenance file attached.`,
    question: 'What is the core gap in the team’s claim?',
    options: [
      'SHA-256 is too short to identify a file at all.',
      'The checksum detects accidental corruption, but without an independently verifiable provenance/signature chain it does not prove the build path, source commit, or who produced the bytes.',
      'Provenance is unnecessary once a file is on a CDN.',
      'The checksum should be stored in the binary itself for stronger proof.',
    ],
    answer: 1,
    explanation:
      'A checksum is a digest of whatever was uploaded. If the upload path or build runner is compromised, the attacker can publish a matching checksum for the malicious file. Signed provenance binds the artifact digest to a builder and build definition.',
    fix: 'Produce signed provenance from the hosted builder, publish it with the artifact, and verify builder, source, identity, and digest at deployment.',
  },
  {
    id: 'p-04-missing-relationships',
    number: 4,
    conceptId: 'sbom-inventory',
    phase: 'inventory',
    title: 'The SBOM Without a Graph',
    category: 'SBOM',
    difficulty: 'Starter',
    minutes: 4,
    situation:
      'A supplier sends an SBOM that lists 40 package names and versions, but has no supplier names, no dependency relationships, no author, and no timestamp. A new CVE affects a package that might be transitive.',
    evidenceLabel: 'supplier-sbom.json',
    evidence: `{
  "components": [
    { "name": "fastify" },
    { "name": "minimist" },
    { "name": "undici" }
  ],
  "dependencies": []
}`,
    question: 'Which response best describes the deficiency?',
    options: [
      'The SBOM is complete because package names are listed.',
      'It lacks NTIA minimum fields such as suppliers, versions/identifiers, relationships, author, and timestamp; without relationships and exact versions it cannot reliably scope a transitive CVE.',
      'It only needs a prettier JSON layout and a logo.',
      'The application should delete its own lockfile to match the supplier.',
    ],
    answer: 1,
    explanation:
      'Names alone are not enough. NTIA minimum elements require identifying data, relationship data, author, and timestamp. Known unknowns must also be explicit.',
    fix: 'Regenerate the SBOM from the resolved build graph in SPDX or CycloneDX with supplier, version, PURL/CPE, relationships, author, timestamp, and an explicit completeness declaration.',
  },
  {
    id: 'p-05-vex-overclaim',
    number: 5,
    conceptId: 'vex-triage',
    phase: 'inventory',
    title: 'Not Affected, Probably',
    category: 'VEX',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A service includes a library with a known CVE. The team publishes one line in chat: “not affected, we don’t use that feature.” No reachability test, version scope, or product identifier is recorded.',
    evidenceLabel: 'Security ticket',
    evidence: `Finding: CVE-2021-44228 in dependency logging-lib@2.14.0
Owner comment: "not affected — we don't use that feature"
No product version. No test. No VEX statement.`,
    question: 'What should be recorded to make this triage defensible?',
    options: [
      'Nothing; chat messages are sufficient audit evidence.',
      'A machine-readable VEX statement tied to the product and version, with status not_affected, a justification, evidence (e.g. reachability/build test), and a review trigger.',
      'A VEX statement marking it fixed even though no patch was applied.',
      'A request to remove all logs from the service.',
    ],
    answer: 1,
    explanation:
      'VEX makes a specific, scoped claim. not_affected needs a justification and supporting evidence, and the claim must be revisited when the product changes.',
    fix: 'Publish an OpenVEX or CSAF statement with vulnerability, product/version, status, justification, impact statement, and owner; attach reachability/test evidence.',
  },
  {
    id: 'p-06-pae-bug',
    number: 6,
    conceptId: 'intoto-attestations',
    phase: 'provenance',
    title: 'The Verifier That Forgot PAE',
    category: 'Attestations',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'A custom verifier reads the DSSE envelope, base64-decodes the payload, and calls verify(signature, payloadBytes) directly. It never considers payloadType. It also accepts any predicateType as long as a subject digest is present.',
    evidenceLabel: 'verifier.ts (excerpt)',
    evidence: `const raw = Buffer.from(envelope.payload, 'base64');
const ok = crypto.verify('sha256', raw, publicKey, signature);
if (ok && statement.subject?.length) return { trusted: true };`,
    question: 'What is wrong with this verifier?',
    options: [
      'Nothing — verifying raw decoded payload bytes is exactly what DSSE specifies.',
      'It must verify the signature over the DSSE PAE (including payloadType and payload) and then validate predicateType, subject digest, and signer trust before accepting.',
      'It should skip signature checks and only compare display names.',
      'It should base64-encode the signature twice before verification.',
    ],
    answer: 1,
    explanation:
      'DSSE defines PAE over payloadType and payload; signing raw decoded bytes is not the same construction. The verifier also skipped trust and claim checks, so an unrelated predicate could pass.',
    fix: 'Use a maintained DSSE/in-toto verifier, verify PAE with the trusted key, parse the statement, require the expected predicateType, and match the subject digest to the artifact.',
  },
  {
    id: 'p-07-fake-l3',
    number: 7,
    conceptId: 'slsa-build-levels',
    phase: 'provenance',
    title: 'The Level 3 Badge Without the Vault',
    category: 'SLSA',
    difficulty: 'Intermediate',
    minutes: 5,
    situation:
      'A team runs builds on a hosted CI service that signs provenance. The signing key is available as an environment variable to every user-defined build script. A slide deck claims “SLSA Build L3” because the platform is hosted and the provenance is signed.',
    evidenceLabel: 'Platform assessment',
    evidence: `[x] Hosted, dedicated build platform
[x] Platform signs provenance
[x] Provenance distributed with artifact
[ ] Build runs isolated from other runs
[ ] Provenance signing secret inaccessible to user build steps
Claim on slide: "SLSA Build L3"`,
    question: 'Which assessment is accurate?',
    options: [
      'L3 is correct because any signed provenance is L3.',
      'It meets at most Build L2: hosted platform plus signed provenance. L3 additionally requires strong isolation and protection of signing secrets from user-defined steps.',
      'It meets L4 because the platform is hosted.',
      'It meets L0 because a signing key exists in an environment variable.',
    ],
    answer: 1,
    explanation:
      'SLSA v1.0 Build L2 requires a hosted build platform that signs provenance. L3 requires hardened controls: preventing runs from influencing each other and keeping signing secrets away from user build steps.',
    fix: 'Correct the claim to L2, or move to a hardened builder with isolated builds and signing material held outside user-controlled steps before claiming L3.',
  },
  {
    id: 'p-08-wrong-workflow',
    number: 8,
    conceptId: 'sigstore-keyless',
    phase: 'provenance',
    title: 'Signed by Anyone on GitHub',
    category: 'Signing Identity',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A deployment gate runs cosign verify-blob with --certificate-oidc-issuer https://token.actions.githubusercontent.com but does not pass --certificate-identity. An attacker forks the app, adds a release workflow, and signs a modified artifact with their own keyless certificate.',
    evidenceLabel: 'CI verification step',
    evidence: `cosign verify-blob app.tar.gz \\
  --bundle app.sigstore.json \\
  --certificate-oidc-issuer https://token.actions.githubusercontent.com

# result: signature verified; deploy allowed`,
    question: 'Why did the modified artifact pass, and what should change?',
    options: [
      'The bundle was stale; adding a timestamp would fix authorization.',
      'The verifier checked the issuer but not which workload identity was allowed. It must pin the exact certificate identity (release workflow in the trusted repo/ref) along with the issuer.',
      'Keyless signing cannot be verified offline; the team must disable signatures.',
      'The attacker must have obtained the organization’s private key.',
    ],
    answer: 1,
    explanation:
      'Fulcio issues certificates to many GitHub workloads. Checking only the issuer proves “some GitHub workflow signed this,” not “our protected release workflow signed this.”',
    fix: 'Require --certificate-identity for the exact trusted repository/workflow/ref and --certificate-oidc-issuer, plus artifact digest and transparency-log proof.',
  },
  {
    id: 'p-09-log-is-not-safety',
    number: 9,
    conceptId: 'transparency-log',
    phase: 'provenance',
    title: 'In the Log, Therefore Safe?',
    category: 'Transparency Log',
    difficulty: 'Advanced',
    minutes: 4,
    situation:
      'An artifact bundle includes a valid Rekor inclusion proof. A reviewer sees the log entry and approves deployment without checking the workflow identity, source tag, or artifact digest against policy.',
    evidenceLabel: 'Reviewer note',
    evidence: `Rekor entry found: logIndex 918273
Inclusion proof: verified ✅
Reviewer: "It is in the transparency log, so it is safe to ship."`,
    question: 'What does the inclusion proof actually establish?',
    options: [
      'The artifact is free of vulnerabilities and built from reviewed source.',
      'The signing event is recorded in the trusted append-only log; authorization and safety still require identity, issuer, builder, source, and digest policy checks.',
      'The artifact can never be tampered with after this point.',
      'The builder platform automatically met SLSA L3.',
    ],
    answer: 1,
    explanation:
      'Transparency logs provide public auditability and detection. They do not decide whether a signer is authorized for this deployment or whether the artifact meets policy.',
    fix: 'Combine log inclusion verification with pinned identity/issuer, builder, source ref, predicate type, and artifact digest checks. Monitor log entries for your identities.',
  },
  {
    id: 'p-10-floating-install',
    number: 10,
    conceptId: 'hermetic-builds',
    phase: 'enforce',
    title: 'The Release Build With Hidden Inputs',
    category: 'Hermetic Builds',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A release workflow uses npm install with caret ranges, mounts a shared writable cache, allows install scripts, and pulls a floating node:current base image. Two builds from the same tag produce different digests.',
    evidenceLabel: 'Dockerfile + workflow',
    evidence: `FROM node:current
RUN npm install --cache /shared/npm-cache
COPY . .
RUN npm run build

# Build A digest: sha256:4d9a… (reported in release)
# Build B digest: sha256:71ab… (unexplained)`,
    question: 'Which change best moves this build toward hermetic and reproducible?',
    options: [
      'Add the build date to the artifact so the difference is explained.',
      'Pin the base image by digest, commit and use the lockfile with npm ci --ignore-scripts and integrity checks, remove the shared cache/network dependency, and compare rebuild digests before release.',
      'Disable lockfiles so every build fetches the latest compatible packages.',
      'Run the build on a developer laptop where caches are warm.',
    ],
    answer: 1,
    explanation:
      'Floating tags, unpinned dependencies, shared caches, and scripts are hidden inputs. Pinning and isolating inputs makes output digests predictable and mismatches meaningful.',
    fix: 'Pin base/toolchain and dependencies, resolve before isolation, block undeclared network/cache access, normalize outputs, and verify a clean rebuild produces the same digest.',
  },
  {
    id: 'p-11-tag-not-digest',
    number: 11,
    conceptId: 'verification-policy',
    phase: 'enforce',
    title: 'The Provenance for a Different Digest',
    category: 'Admission Policy',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'A deployment requests image registry.acme/payments:latest. Policy verification finds a valid signature and a valid provenance attestation, but both cover digest sha256:aaaa… while the registry currently resolves :latest to sha256:bbbb….',
    evidenceLabel: 'Admission trace',
    evidence: `requested: registry.acme/payments:latest
resolved:  sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb

signature verified for:         sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
provenance subject digest:      sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa

Decision: ???`,
    question: 'What should the admission policy return?',
    options: [
      'Allow — a valid signature exists and :latest is convenient.',
      'Allow — provenance exists, so the digest difference does not matter.',
      'Deny — the verified evidence does not cover the exact artifact digest being deployed; fail closed and require signed evidence for the resolved digest.',
      'Rewrite the image tag to v1.8.0 and proceed without re-verifying.',
    ],
    answer: 2,
    explanation:
      'Tags are mutable aliases. Evidence is bound to subjects by digest. Signature/provenance for aaaa does not authorize bbbb.',
    fix: 'Resolve and pin immutable digests, verify evidence against that digest, and deny on mismatch. Record the decision and evidence digests in audit logs.',
  },
  {
    id: 'p-12-tag-rebuild',
    number: 12,
    conceptId: 'incident-blast',
    phase: 'enforce',
    title: 'The Quarantine That Missed the Digest',
    category: 'Incident Response',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'A malicious version of an internal package was published and pulled into one release. The team deletes the package tag, rotates a token, and republishes the tag after a quick rebuild. Two days later an old cached digest is still running in a cluster.',
    evidenceLabel: 'Incident timeline',
    evidence: `10:00  malicious internal-pkg@2.4.1 published
10:20  release 1.8.0 built and signed with provenance
11:00  tag deleted; token rotated; tag 2.4.1 republished from clean source
11:30  rebuild creates payments-api:1.8.0 with new digest
+2d    old signed digest still running in eu-west cache`,
    question: 'Which missing step allowed the old artifact to remain?',
    options: [
      'Nothing — deleting the package tag must delete every derived artifact.',
      'There was no digest-based blast-radius inventory across artifacts, caches, and deployments; quarantine must block the affected artifact digests and verify replacement artifacts before restoring.',
      'The team should have deleted all SBOMs before investigating.',
      'Rotating the token was unnecessary; signing keys do not matter in incidents.',
    ],
    answer: 1,
    explanation:
      'Tags are mutable and derived artifacts may be cached or deployed. Containment requires tracking the compromised component/digest through SBOMs, provenance, and deployment inventory, then blocking exact digests.',
    fix: 'Scope with SBOMs + provenance + deployment records, quarantine immutable digests, revoke identities, rebuild clean on a trusted platform, verify fresh evidence, and publish updated VEX/SBOM.',
  },
];

export const SUPPLY_PROBLEM_BY_ID = new Map(
  SUPPLY_PROBLEMS.map((problem) => [problem.id, problem]),
);

export const SUPPLY_PROBLEM_CATEGORIES = Array.from(
  new Set(SUPPLY_PROBLEMS.map((problem) => problem.category)),
);

export const SUPPLY_PROBLEM_PHASES = SUPPLY_PHASES.map((phase) => ({
  id: phase.id,
  name: phase.name,
}));

export function getSupplyProblem(id: string): SupplyProblem | undefined {
  return SUPPLY_PROBLEM_BY_ID.get(id);
}
