export type SupplyPhaseId = 'surface' | 'inventory' | 'provenance' | 'enforce';

export type SupplyVisualizerId =
  | 'pipeline-map'
  | 'dependency-resolver'
  | 'runner-blast-radius'
  | 'sbom-manifest'
  | 'vex-triage'
  | 'dsse-envelope'
  | 'slsa-ladder'
  | 'keyless-flow'
  | 'rekor-log'
  | 'hermetic-build'
  | 'policy-gate'
  | 'incident-blast';

export type SupplyDifficulty = 'starter' | 'intermediate' | 'advanced' | 'expert';

export interface SupplyPhaseGate {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SupplyPhase {
  id: SupplyPhaseId;
  number: string;
  name: string;
  kicker: string;
  summary: string;
  gate: SupplyPhaseGate;
}

export interface SupplyConceptCheck {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SupplyConcept {
  id: string;
  number: number;
  phase: SupplyPhaseId;
  title: string;
  kicker: string;
  difficulty: SupplyDifficulty;
  minutes: number;
  summary: string;
  definition: string;
  mentalModel: string;
  whyItMatters: string;
  controls: string[];
  steps: { title: string; detail: string }[];
  artifact: { label: string; language: string; code: string };
  pitfall: { mistake: string; fix: string };
  check: SupplyConceptCheck;
  visualizer: SupplyVisualizerId;
  related: string[];
}

export const SUPPLY_PHASES: SupplyPhase[] = [
  {
    id: 'surface',
    number: '01',
    name: 'Map the Surface',
    kicker: 'Attack surface / custody begins',
    summary: 'Find every handoff where source code, dependencies, or runner privileges change hands.',
    gate: {
      id: 'gate-surface',
      prompt:
        'A pull request from a fork can edit a workflow that receives a signing identity. What is the first control to add?',
      options: [
        'Require maintainer approval before the privileged workflow runs and give untrusted jobs read-only permissions with no secrets.',
        'Sign the pull request commit with a long-lived release key after the workflow completes.',
        'Disable branch protection so the workflow can merge and build faster.',
        'Add the signing key as an environment variable available to every pull request job.',
      ],
      correctIndex: 0,
      explanation:
        'The fork controls workflow code and inputs. Keep untrusted pull requests away from write tokens, secrets, and signing identities, then require approval for privileged work.',
    },
  },
  {
    id: 'inventory',
    number: '02',
    name: 'Inventory & Context',
    kicker: 'SBOM + VEX / what is inside',
    summary: 'List components with relationships and state whether a vulnerability actually affects this product.',
    gate: {
      id: 'gate-inventory',
      prompt:
        'A scanner flags a vulnerable package in the SBOM. What turns that alert into a defensible triage decision?',
      options: [
        'Deleting the package row from the SBOM so the report stays clean.',
        'A VEX statement tied to the exact product and component version, with a status, justification, and evidence.',
        'A comment in chat saying the team thinks the service is probably fine.',
        'Waiting for the next annual audit to decide.',
      ],
      correctIndex: 1,
      explanation:
        'VEX connects a vulnerability to a product/version with an explicit status and justification. Without that context, an SBOM finding is only a lead, not a verdict.',
    },
  },
  {
    id: 'provenance',
    number: '03',
    name: 'Provenance & Identity',
    kicker: 'Attestations / SLSA / Sigstore',
    summary: 'Prove how an artifact was built and which workload identity signed it — then make that proof verifiable.',
    gate: {
      id: 'gate-provenance',
      prompt: 'A valid signature on an artifact proves which of these statements?',
      options: [
        'The source code has no vulnerabilities and the build was authorized.',
        'The artifact bytes have not changed since the signature, and the signer key/certificate matched the signature.',
        'The builder ran on an isolated platform with no compromised dependencies.',
        'The artifact is approved for production in every environment.',
      ],
      correctIndex: 1,
      explanation:
        'A signature binds bytes to a key or certificate — it says who signed and that the bytes match. It does not prove the build was clean, authorized, or vulnerability-free; policy must add those checks.',
    },
  },
  {
    id: 'enforce',
    number: '04',
    name: 'Enforce & Recover',
    kicker: 'Hardened builds / deploy gate / response',
    summary: 'Make the safe build path reproducible, reject artifacts that fail policy, and plan for blast-radius recovery.',
    gate: {
      id: 'gate-enforce',
      prompt:
        'An artifact has a valid signature from a personal developer workflow, but policy expects the release workflow on tag v1.8.0. Should admission allow it?',
      options: [
        'Yes — any valid keyless signature from GitHub is enough.',
        'Yes — if the artifact digest matches production, identity does not matter.',
        'No — verify the expected workflow identity, OIDC issuer, builder, source ref, and artifact digest before allowing deploy.',
        'No — signatures are useless; only scan the container image at runtime.',
      ],
      correctIndex: 2,
      explanation:
        'Signatures identify whoever signed. Admission policy must pin the expected identity, issuer, builder, source, and digest so a valid-but-unexpected signer is rejected.',
    },
  },
];

export const SUPPLY_CONCEPTS: SupplyConcept[] = [
  {
    id: 'pipeline-threat-model',
    number: 1,
    phase: 'surface',
    title: 'Map the Custody Chain',
    kicker: 'Attack surface / 01',
    difficulty: 'starter',
    minutes: 6,
    summary:
      'Every artifact moves through handoffs: source, dependencies, build runner, registry, and deployment. Map the handoffs before choosing controls.',
    definition:
      'Software supply chain security protects every step between a source change and the code running in production. A useful threat model names each handoff, what can be modified there, and what evidence the next step can verify. The chain is not only the application repository: dependencies, build runners, artifact registries, signing identities, and admission controllers are all part of the shipped product.',
    mentalModel:
      'Think of a sealed cargo shipment moving through a port. Each checkpoint can inspect the manifest, verify the seal, and record who handled the box. If one checkpoint accepts a box on a promise instead of evidence, the rest of the journey inherits that risk.',
    whyItMatters:
      'Most teams harden their application code but leave the build path implicit. An attacker who can change one dependency, run a script on a build runner, or publish a tag can ship code that looks exactly like a normal release.',
    controls: [
      'Name the trust boundary at every handoff: source → dependency → build → artifact → deploy.',
      'Record which evidence the next step verifies instead of trusting the previous step.',
      'Limit blast radius by keeping release credentials away from untrusted pull requests.',
      'Assume any single control can fail; layer provenance, signatures, and admission policy.',
    ],
    steps: [
      {
        title: 'List the handoffs',
        detail: 'Write down source commit, dependency resolution, build job, artifact upload, signature, and deploy admission.',
      },
      {
        title: 'Name the attacker-controlled input',
        detail: 'For each handoff, identify what an attacker could change: a tag, a lockfile entry, a workflow file, a runner cache, or a registry tag.',
      },
      {
        title: 'Choose the evidence',
        detail: 'Decide what the next checkpoint can verify: a pinned digest, signed attestation, transparency-log entry, or policy claim.',
      },
      {
        title: 'Place verification near the risk',
        detail: 'Make the build platform produce evidence and the deploy gate verify it; do not rely on a human remembering a checklist.',
      },
    ],
    artifact: {
      label: 'custody.docket',
      language: 'text',
      code: `SOURCE ──▶ DEPENDENCIES ──▶ BUILD ──▶ ARTIFACT ──▶ DEPLOY
  │             │             │           │            │
commit SHA   lockfile +    isolated    digest +     verify policy
+ review     integrity     builder     signature    before traffic
                           + provenance  + attestation

Weak handoff = a step that trusts the previous step without checking evidence.`,
    },
    pitfall: {
      mistake: 'Treating “the build ran in CI” as proof that the artifact came from the reviewed source.',
      fix: 'Ask for verifiable provenance from the build platform and pin the source, builder, and identity in policy.',
    },
    check: {
      id: 'check-pipeline-threat-model',
      question: 'Which handoff is a trust boundary even when no human is involved?',
      options: [
        'A dependency registry handing a resolved package to the build runner.',
        'A developer reading a README in a browser.',
        'A static page explaining what an SBOM is.',
        'A design doc stored outside the build path.',
      ],
      correctIndex: 0,
      explanation:
        'The build runner accepts bytes from a registry. If that handoff is not pinned and checked, a changed package version or metadata response can become part of the release.',
    },
    visualizer: 'pipeline-map',
    related: ['dependency-confusion', 'runner-blast-radius', 'intoto-attestations'],
  },
  {
    id: 'dependency-confusion',
    number: 2,
    phase: 'surface',
    title: 'Dependency Confusion & Typosquatting',
    kicker: 'Attack surface / 02',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'Package managers resolve names across registries. A missing scope or looser public version can silently replace an internal dependency.',
    definition:
      'Dependency confusion happens when a build resolves a private package name from a public registry, often because the private scope is not enforced or the public package advertises a higher version. Typosquatting uses a lookalike name to get a malicious package installed. Integrity depends on pinned versions, lockfiles, registry scoping, and verifying the package comes from the supplier you expect.',
    mentalModel:
      'Imagine an internal office directory that falls back to the public phone book when a name is missing. If someone publishes “accounts-payable” in the public book at a higher edition number, an unwary courier calls the attacker instead of your finance desk.',
    whyItMatters:
      'A single install-time script can exfiltrate CI tokens or alter build output before any scanner sees the artifact. The package name looks normal in a diff, so review alone rarely catches it.',
    controls: [
      'Scope private packages (for example @acme/*) and route those scopes only to the private registry.',
      'Commit lockfiles with integrity hashes and install with a deterministic command such as npm ci.',
      'Use dependency allowlists or an internal proxy that rejects unexpected public packages.',
      'Run untrusted dependency scripts only in isolated build jobs with no release credentials.',
    ],
    steps: [
      {
        title: 'Declare the expected supplier',
        detail: 'Record which registry and namespace owns each package. A scoped name should have exactly one allowed registry.',
      },
      {
        title: 'Pin resolution',
        detail: 'Lockfiles and integrity hashes prevent a newer public version from winning at install time.',
      },
      {
        title: 'Audit the resolve graph',
        detail: 'Review new transitive packages and install scripts, especially in CI where tokens exist.',
      },
      {
        title: 'Contain script execution',
        detail: 'Run installs with scripts disabled or in an unprivileged container when the workflow permits it.',
      },
    ],
    artifact: {
      label: '.npmrc',
      language: 'ini',
      code: `; Never let @acme packages drift to the public registry
@acme:registry=https://npm.acme.internal/
registry=https://registry.npmjs.org/
//npm.acme.internal/:_authToken=\${NPM_PRIVATE_TOKEN}

# Deterministic install from the lockfile, no lifecycle scripts:
npm ci --ignore-scripts`,
    },
    pitfall: {
      mistake: 'Using an unscoped private package name such as “payments-sdk” and assuming the internal registry always wins.',
      fix: 'Use a reserved scope or namespace, enforce registry routing for that scope, and pin integrity hashes in the lockfile.',
    },
    check: {
      id: 'check-dependency-confusion',
      question: 'A public registry contains a package with the same name as your private package and a newer version. What most directly prevents accidental resolution?',
      options: [
        'Adding a README warning not to install the public package.',
        'Routing the private package scope to the private registry and installing from an integrity-pinned lockfile.',
        'Renaming the application repository.',
        'Turning off source maps in production.',
      ],
      correctIndex: 1,
      explanation:
        'Explicit scope routing prevents fallback to the public registry, and the lockfile plus integrity hash pins the exact package bytes.',
    },
    visualizer: 'dependency-resolver',
    related: ['pipeline-threat-model', 'runner-blast-radius', 'sbom-inventory'],
  },
  {
    id: 'runner-blast-radius',
    number: 3,
    phase: 'surface',
    title: 'Build Runner Blast Radius',
    kicker: 'Attack surface / 03',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'A build runner executes code from repositories, dependencies, and pull requests. Its permissions and secrets define how far an attacker can move.',
    definition:
      'CI/CD runners are high-value execution environments: they can read source, fetch dependencies, call package registries, and often hold deployment or signing credentials. A pull request from a fork may run attacker-controlled workflow code or install scripts. Least-privilege tokens, approval gates, ephemeral runners, and separation between untrusted and release jobs reduce the blast radius.',
    mentalModel:
      'A build runner is a kitchen pass. A visitor may be allowed to watch a dish being prepared (read-only preview), but only a trusted chef gets the key to the walk-in freezer (release secrets and signing keys).',
    whyItMatters:
      'A compromised runner can publish a malicious artifact directly or steal an identity that makes the malicious artifact look legitimate. Restricting permissions before the job runs is cheaper than detecting abuse afterward.',
    controls: [
      'Default workflow tokens to read-only and request write/signing permissions only in the protected release job.',
      'Do not run untrusted fork code with repository secrets or a privileged pull_request_target context.',
      'Use ephemeral hosted runners and avoid persistent self-hosted runners on untrusted work.',
      'If accepted, pass untrusted artifacts between jobs as data, never as code with credentials.',
      'Separate build identity from deploy identity and rotate fallback credentials.',
    ],
    steps: [
      {
        title: 'Identify the trigger',
        detail: 'Pull request, issue comment, tag push, and schedule events have different trust levels.',
      },
      {
        title: 'Trim token permissions',
        detail: 'Start from contents: read. Add only the permissions the specific job needs.',
      },
      {
        title: 'Remove secrets from untrusted jobs',
        detail: 'Forked pull requests must not receive release tokens, cloud roles, or signing identities.',
      },
      {
        title: 'Isolate the privileged job',
        detail: 'Run it after approval or on a protected ref, on an ephemeral runner, and upload only data artifacts.',
      },
    ],
    artifact: {
      label: 'release.yml',
      language: 'yaml',
      code: `permissions:
  contents: read

jobs:
  test:
    # No secrets, no write token. Safe for pull requests.
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - run: npm ci --ignore-scripts && npm test

  release:
    # Only on a protected tag, with least-privilege identity.
    if: startsWith(github.ref, 'refs/tags/v')
    permissions:
      contents: read
      id-token: write # OIDC token for keyless signing
      attestations: write
    runs-on: ubuntu-24.04
    steps:
      - run: ./scripts/build-and-attest.sh`,
    },
    pitfall: {
      mistake: 'Using pull_request_target to get repository secrets and then checking out and running the pull request’s code.',
      fix: 'Keep untrusted pull request work in a separate read-only job. Require approval before a privileged workflow checks out or executes fork-controlled files.',
    },
    check: {
      id: 'check-runner-blast-radius',
      question: 'Which change most reduces the impact of a compromised pull request job?',
      options: [
        'Print the token to the log so reviewers can detect misuse.',
        'Give the job read-only token permissions, no release secrets, and an ephemeral runner.',
        'Mount the production deployment key to avoid extra setup time.',
        'Let the pull request job publish the final container image directly.',
      ],
      correctIndex: 1,
      explanation:
        'Least privilege limits what attacker-controlled code can reach, and an ephemeral runner prevents persistence between jobs.',
    },
    visualizer: 'runner-blast-radius',
    related: ['pipeline-threat-model', 'dependency-confusion', 'hermetic-builds'],
  },
  {
    id: 'sbom-inventory',
    number: 4,
    phase: 'inventory',
    title: 'SBOM as a Cargo Manifest',
    kicker: 'Inventory / 01',
    difficulty: 'starter',
    minutes: 7,
    summary:
      'An SBOM is a machine-readable list of components, versions, suppliers, identifiers, and dependency relationships. It is an inventory claim, not a security verdict.',
    definition:
      'A Software Bill of Materials (SBOM) describes what is inside a software product. Common formats include SPDX and CycloneDX. The NTIA minimum elements include supplier name, component name, version, other unique identifiers, dependency relationships, author of the SBOM data, and a timestamp. Known unknowns must be explicit. An SBOM is only trustworthy as evidence when its association with the artifact is verifiable — for example, an SBOM attestation bound to the artifact digest.',
    mentalModel:
      'An SBOM is the packing list taped to a shipped pallet. It tells you which boxes should be inside and how they relate. It does not prove the boxes are safe, and a forged packing list is still possible unless the list is tied to the sealed shipment.',
    whyItMatters:
      'When a new CVE lands, the first question is “where do we use this component?” Without an SBOM you search repositories and guess. With an SBOM you can query versions and dependency paths, then consume VEX context to triage.',
    controls: [
      'Generate the SBOM at build time from the resolved dependency graph, not from a stale manifest.',
      'Include the NTIA minimum fields: supplier, name, version, identifiers, relationships, author, timestamp.',
      'Represent known unknowns explicitly; absence of a dependency edge must not be confused with “no dependencies”.',
      'Attach the SBOM to the artifact as a signed attestation or verify its digest association.',
      'Keep SBOMs for deployed versions and update them when a release is rebuilt.',
    ],
    steps: [
      {
        title: 'Resolve the real graph',
        detail: 'Use the lockfile/build output so transitive packages and exact versions are included.',
      },
      {
        title: 'Emit a standard format',
        detail: 'Choose SPDX or CycloneDX and include PURL/CPE identifiers when available.',
      },
      {
        title: 'Declare completeness',
        detail: 'Mark components with unknown depth as known unknowns instead of implying a leaf.',
      },
      {
        title: 'Bind it to the artifact',
        detail: 'Publish the SBOM as an attestation whose subject digest matches the shipped artifact.',
      },
    ],
    artifact: {
      label: 'sbom.cdx.json',
      language: 'json',
      code: `{
  "bomFormat": "CycloneDX",
  "specVersion": "1.5",
  "metadata": {
    "timestamp": "2026-12-21T10:00:00Z",
    "authors": [{ "name": "acme-release-bot" }],
    "component": { "name": "payments-api", "version": "1.8.0" }
  },
  "components": [
    {
      "type": "library",
      "bom-ref": "pkg:npm/express@4.21.2",
      "name": "express",
      "version": "4.21.2",
      "purl": "pkg:npm/express@4.21.2",
      "supplier": { "name": "OpenJS Foundation" }
    },
    {
      "type": "library",
      "bom-ref": "pkg:npm/body-parser@1.20.3",
      "name": "body-parser",
      "version": "1.20.3",
      "purl": "pkg:npm/body-parser@1.20.3"
    }
  ],
  "dependencies": [
    { "ref": "pkg:npm/express@4.21.2", "dependsOn": ["pkg:npm/body-parser@1.20.3"] }
  ]
}`,
    },
    pitfall: {
      mistake: 'Publishing an SBOM produced from package.json before the build, then assuming it describes the actual shipped artifact.',
      fix: 'Generate the SBOM after dependency resolution, include transitive components and relationships, and bind it to the artifact digest.',
    },
    check: {
      id: 'check-sbom-inventory',
      question: 'Which field makes an SBOM most useful when a new CVE affects a transitive dependency?',
      options: [
        'The marketing version name of the application.',
        'Dependency relationships connecting the application to the transitive component and its exact version.',
        'A screenshot of the CI dashboard.',
        'The color theme used by the dashboard.',
      ],
      correctIndex: 1,
      explanation:
        'Relationships plus exact versions let you trace whether and how a vulnerable transitive component is included in a product.',
    },
    visualizer: 'sbom-manifest',
    related: ['vex-triage', 'intoto-attestations', 'dependency-confusion'],
  },
  {
    id: 'vex-triage',
    number: 5,
    phase: 'inventory',
    title: 'VEX & Vulnerability Triage',
    kicker: 'Inventory / 02',
    difficulty: 'intermediate',
    minutes: 6,
    summary:
      'VEX records whether a product is affected by a vulnerability, with a status, justification, and evidence instead of vague “probably fine”.',
    definition:
      'Vulnerability Exploitability eXchange (VEX) communicates the status of a vulnerability relative to a specific product or component version. Typical statuses include not_affected, affected, fixed, and under_investigation. For not_affected, a justification such as “vulnerable code is not present” or “not in the execute path” should be backed by evidence. VEX is a claim by an author; like an SBOM, it becomes stronger when published and associated with the artifact.',
    mentalModel:
      'VEX is the customs officer’s inspection note on a specific parcel. “Contains a listed material” is not the same as “the material is exposed to the user here.” The note says what was checked, why it is safe or unsafe, and who signed the inspection.',
    whyItMatters:
      'Without triage, every SBOM finding becomes a ticket. With VEX, teams can prioritize exploitable paths, document why a false positive is not affected, and record remediation for genuinely affected products.',
    controls: [
      'Tie every VEX statement to a vulnerability, product, and version.',
      'Choose an explicit status and include a justification plus evidence when not affected.',
      'Re-evaluate VEX statements when the dependency, build flags, or runtime configuration changes.',
      'Keep VEX machine-readable (for example OpenVEX or CSAF) and publish it with the release or security advisory.',
    ],
    steps: [
      {
        title: 'Locate the component',
        detail: 'Use the SBOM to confirm the vulnerable version is actually present in the product.',
      },
      {
        title: 'Test reachability',
        detail: 'Check whether the vulnerable function is compiled, configured, and reachable by untrusted input.',
      },
      {
        title: 'Record a status',
        detail: 'Use affected, not_affected, fixed, or under_investigation with a concrete justification.',
      },
      {
        title: 'Attach evidence and expiry',
        detail: 'Link the code path, build flag, or test proving the claim; revisit when the product changes.',
      },
    ],
    artifact: {
      label: 'openvex.json',
      language: 'json',
      code: `{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://security.acme.example/vex/payments-api/2026-001",
  "author": "security@acme.example",
  "timestamp": "2026-12-21T12:00:00Z",
  "statements": [
    {
      "vulnerability": { "name": "CVE-2021-44228" },
      "products": [{ "@id": "pkg:npm/acme-payments-api@1.8.0" }],
      "status": "not_affected",
      "justification": "vulnerable_code_not_in_execute_path",
      "impact_statement": "The vulnerable lookup class is not reachable from request handling; covered by regression test SEC-412."
    }
  ]
}`,
    },
    pitfall: {
      mistake: 'Marking every finding “not affected” with no reachability test or version scope, then never revisiting the decision.',
      fix: 'Require evidence and a scope for every statement, and treat VEX as a living claim that expires when code or configuration changes.',
    },
    check: {
      id: 'check-vex-triage',
      question: 'A component with a known vulnerable function is present, but the vulnerable code path is never compiled into the binary. Which VEX claim is most defensible?',
      options: [
        'affected — because the dependency appears in the lockfile.',
        'not_affected — with a justification that the vulnerable code is not present in the shipped artifact, plus build evidence.',
        'fixed — because no patch was applied.',
        'under_investigation forever.',
      ],
      correctIndex: 1,
      explanation:
        'VEX status is about the product’s exposure. If the vulnerable code is absent from the built artifact, not_affected with evidence is appropriate.',
    },
    visualizer: 'vex-triage',
    related: ['sbom-inventory', 'incident-blast', 'pipeline-threat-model'],
  },
  {
    id: 'intoto-attestations',
    number: 6,
    phase: 'provenance',
    title: 'in-toto Attestations & DSSE',
    kicker: 'Provenance / 01',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'An attestation is a signed, typed claim about artifact subjects. in-toto separates the statement from the signing envelope so verifiers can check both.',
    definition:
      'An in-toto Statement has three core parts: subjects (artifact names plus digests), a predicateType URI, and a predicate body. A DSSE (Dead Simple Signing Envelope) wraps the serialized statement with payloadType, base64 payload, and signatures. Signatures cover the DSSE Pre-Authentication Encoding (PAE) of payloadType and payload, not just the decoded JSON. The predicate type tells the verifier what kind of claim it is looking at — SLSA provenance, an SBOM, or another attestation — while the envelope or Sigstore bundle establishes who signed it.',
    mentalModel:
      'Think of a customs form (statement) sealed inside a tamper-evident courier envelope (DSSE). The form says “these boxes, this declared type, these details.” The envelope and signature prove who sealed it. A verifier must check the envelope correctly, decode the form, and then check the declared form type.',
    whyItMatters:
      'Provenance is only useful if verifiers parse it the same way signers produced it. Bugs in payload decoding, predicate type checks, or digest matching can make a forged or irrelevant attestation look valid.',
    controls: [
      'Always include one or more subjects with digest sets (for example sha256) matching the artifact.',
      'Use a specific predicateType URI and validate it before trusting the predicate body.',
      'Verify signatures over the DSSE PAE, not over the raw base64 string.',
      'Check the subject digest against the artifact you actually received.',
      'Distinguish the statement from its signature: a statement without a trusted signature is only an unsigned claim.',
    ],
    steps: [
      {
        title: 'Bind the subject',
        detail: 'The statement names the artifact and records its cryptographic digest.',
      },
      {
        title: 'State the predicate',
        detail: 'predicateType says how to interpret the JSON body; the predicate carries the actual claim.',
      },
      {
        title: 'Wrap and sign',
        detail: 'DSSE serializes payloadType + base64 payload, computes PAE, and signs those bytes.',
      },
      {
        title: 'Verify before use',
        detail: 'Check signature, decode statement, match predicateType, then compare digest and claims to policy.',
      },
    ],
    artifact: {
      label: 'attestation.dsse.json',
      language: 'json',
      code: `{
  "payloadType": "application/vnd.in-toto+json",
  "payload": "<base64 of the in-toto Statement>",
  "signatures": [
    {
      "keyid": "fulcio:ephemeral-key",
      "sig": "<base64 signature over PAE(payloadType, payload)>"
    }
  ]
}

// Decoded payload (Statement):
{
  "_type": "https://in-toto.io/Statement/v1",
  "subject": [
    {
      "name": "payments-api-1.8.0.tar.gz",
      "digest": { "sha256": "4d9a8c2f6e1b7a30c5d4e2f8a9b1c3d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2" }
    }
  ],
  "predicateType": "https://slsa.dev/provenance/v1",
  "predicate": {
    "buildDefinition": { "buildType": "https://acme.example/build/v1" },
    "runDetails": { "builder": { "id": "gha-hosted-ubuntu-24.04" } }
  }
}`,
    },
    pitfall: {
      mistake: 'A verifier decodes the DSSE payload to JSON and checks the signature over the raw payload string or ignores predicateType.',
      fix: 'Verify DSSE PAE exactly as specified, then parse the statement, check subject digests, and require the expected predicateType.',
    },
    check: {
      id: 'check-intoto-attestations',
      question: 'What binds a DSSE signature to the attestation payload type and payload?',
      options: [
        'The base64 alphabet used for the payload.',
        'The Pre-Authentication Encoding (PAE) of payloadType and payload.',
        'The artifact file name in the subject.',
        'The JSON indentation in the statement.',
      ],
      correctIndex: 1,
      explanation:
        'DSSE signs the PAE, which includes the payload type and payload length/bytes. Verifiers must recompute PAE rather than signing raw fields independently.',
    },
    visualizer: 'dsse-envelope',
    related: ['slsa-build-levels', 'sbom-inventory', 'sigstore-keyless'],
  },
  {
    id: 'slsa-build-levels',
    number: 7,
    phase: 'provenance',
    title: 'SLSA Build Track L0–L3',
    kicker: 'Provenance / 02',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'SLSA v1.0 defines a build track from L0 (no guarantees) to L3 (hardened builds). Each level adds evidence and resistance to tampering.',
    definition:
      'The SLSA v1.0 Build track describes increasing trustworthiness of provenance. Build L0 has no requirements. Build L1 requires provenance showing how the artifact was built; it prevents mistakes but is easy to forge. Build L2 requires a hosted build platform that generates and signs provenance, protecting against tampering after the build. Build L3 requires a hardened build platform with strong controls: runs must not influence one another, and signing material must not be accessible to user-defined build steps. SLSA levels are about the build track’s guarantees, not a claim that the software has no vulnerabilities.',
    mentalModel:
      'L1 is a handwritten packing slip. L2 is a packing slip issued by the shipping company with its seal. L3 is a shipping company with separate locked rooms and a signing vault the dock workers cannot open.',
    whyItMatters:
      'Consumers need a shared vocabulary for provenance strength. Claiming a level without the platform controls in place creates false confidence; verifying the actual level and builder identity is part of policy.',
    controls: [
      'At L1, produce consistent provenance covering the builder, process, and top-level inputs.',
      'At L2, run builds on a hosted, dedicated platform that signs provenance; verify authenticity downstream.',
      'At L3, isolate build runs from each other and keep provenance signing secrets outside user-controlled steps.',
      'Pin the expected builder and source in verification policy; do not stop at “has provenance”.',
    ],
    steps: [
      {
        title: 'L0 — no guarantees',
        detail: 'Local or ad hoc builds with no provenance. Fine for experiments, not for protected releases.',
      },
      {
        title: 'L1 — provenance exists',
        detail: 'A record explains how the artifact was built. It catches mistakes and documents inputs but can be forged.',
      },
      {
        title: 'L2 — hosted + signed provenance',
        detail: 'A hosted build platform generates and signs provenance, tying the build to dedicated infrastructure.',
      },
      {
        title: 'L3 — hardened platform',
        detail: 'Strong isolation between runs and protection of signing secrets make tampering during the build significantly harder.',
      },
    ],
    artifact: {
      label: 'slsa-verifier',
      language: 'bash',
      code: `# Verify the artifact, expected source, and provenance identity
slsa-verifier verify-artifact payments-api-1.8.0.tar.gz \\
  --provenance-path payments-api-1.8.0.intoto.jsonl \\
  --source-uri github.com/acme/payments \\
  --source-tag v1.8.0 \\
  --builder-id https://github.com/actions/runner/github-hosted

# A verified provenance file is evidence for policy — the policy still
# decides which source, builder, and identity are trusted.`,
    },
    pitfall: {
      mistake: 'Calling a build “SLSA Level 3” because it runs in CI and emits an unsigned provenance file.',
      fix: 'Check each level’s requirements: signed provenance from a hosted platform is L2; isolated runs plus protected signing secrets are required for L3.',
    },
    check: {
      id: 'check-slsa-build-levels',
      question: 'A hosted CI platform signs provenance, but the provenance signing key is exposed to user-defined build steps. Which SLSA Build level can it support?',
      options: ['L1 only', 'L2 at most — L3 requires hardening that keeps signing material out of user build steps.', 'L3 automatically because the platform is hosted.', 'L0 because provenance is signed.'],
      correctIndex: 1,
      explanation:
        'L2 covers a hosted platform with signed provenance. L3 additionally requires strong isolation and protection of signing secrets from the build steps.',
    },
    visualizer: 'slsa-ladder',
    related: ['intoto-attestations', 'sigstore-keyless', 'hermetic-builds'],
  },
  {
    id: 'sigstore-keyless',
    number: 8,
    phase: 'provenance',
    title: 'Sigstore Keyless Identity',
    kicker: 'Identity / 01',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'Keyless signing uses a short-lived workload identity and certificate instead of a long-lived private key: OIDC → Fulcio → ephemeral key → signature → Rekor.',
    definition:
      'Sigstore keyless signing starts with an OpenID Connect (OIDC) identity token from a trusted issuer. The client generates an ephemeral keypair and sends the public key plus OIDC proof to Fulcio, which issues a short-lived X.509 certificate binding the public key to the identity and issuer. The client signs the artifact and uploads a signed entry to Rekor. The private key is discarded; verifiers check the bundle using a trusted root, the certificate identity and issuer, certificate validity at signing time, and transparency-log inclusion. Verification must pin the expected identity and issuer; “signed by someone” is not authorization.',
    mentalModel:
      'You do not carry a permanent wax stamp. You show a trusted ID card (OIDC) to a notary (Fulcio), receive a one-use notarized certificate for your temporary key, stamp the parcel, and immediately destroy the stamp. A customs log (Rekor) records that the stamping happened.',
    whyItMatters:
      'Long-lived signing keys leak, get copied into CI secrets, and survive employee departure. Keyless short-lived identity ties a signature to an auditable workflow identity such as a protected GitHub Actions release workflow.',
    controls: [
      'Pin both certificate-identity and certificate-oidc-issuer during verification; never accept any signer from an issuer.',
      'Use a trusted root (TUF-distributed) and verify certificate freshness/timestamp alongside the signature.',
      'Require the transparency-log entry and monitor unexpected signing events for your identity.',
      'Restrict who can run the protected workflow that obtains the signing identity.',
    ],
    steps: [
      {
        title: 'Obtain OIDC identity',
        detail: 'The workload authenticates to its identity provider and receives a short-lived token tied to repo, workflow, and ref.',
      },
      {
        title: 'Mint ephemeral key + Fulcio cert',
        detail: 'The client creates an in-memory keypair; Fulcio checks the OIDC proof and issues a short-lived certificate binding identity to the public key.',
      },
      {
        title: 'Sign and log',
        detail: 'The client signs the artifact and uploads the signing event to Rekor; the private key is discarded.',
      },
      {
        title: 'Verify with pinned policy',
        detail: 'The consumer verifies the bundle against a trusted root, checks identity, issuer, timestamp, signature, and log inclusion.',
      },
    ],
    artifact: {
      label: 'keyless-verify',
      language: 'bash',
      code: `# Sign in CI with a workload identity (OIDC) — no long-lived key
cosign sign-blob payments-api-1.8.0.tar.gz \\
  --bundle payments-api-1.8.0.sigstore.json

# Anywhere else: verify the exact expected identity + issuer
cosign verify-blob payments-api-1.8.0.tar.gz \\
  --bundle payments-api-1.8.0.sigstore.json \\
  --certificate-identity "https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0" \\
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com"

# A bundle valid for a different workflow/person is NOT authorized.`,
    },
    pitfall: {
      mistake: 'Verifying only --certificate-oidc-issuer (or using a broad identity regex) so any GitHub workflow can sign a release.',
      fix: 'Pin the exact certificate identity (or a tightly constrained regexp) and issuer, plus the artifact digest and transparency-log proof.',
    },
    check: {
      id: 'check-sigstore-keyless',
      question: 'In keyless Sigstore verification, why must the verifier supply the expected certificate identity and issuer?',
      options: [
        'Fulcio refuses to include identity in the certificate.',
        'A valid certificate can be issued to many identities; the verifier must decide which signer is allowed.',
        'OIDC tokens never expire.',
        'Rekor rewrites the artifact content.',
      ],
      correctIndex: 1,
      explanation:
        'Fulcio proves the identity and issuer were checked when the cert was issued. Authorization is a verifier policy choice: pin the exact identity and issuer you expect.',
    },
    visualizer: 'keyless-flow',
    related: ['transparency-log', 'slsa-build-levels', 'verification-policy'],
  },
  {
    id: 'transparency-log',
    number: 9,
    phase: 'provenance',
    title: 'Rekor & Transparency Logs',
    kicker: 'Identity / 02',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'A transparency log is an append-only, auditable record of signing events. Inclusion proofs and monitoring expose unexpected signatures — not necessarily malicious artifacts.',
    definition:
      'Rekor is Sigstore’s signature transparency log. Each entry records a signed event — artifact digest, public key/certificate, and signature — in a tamper-evident structure. Clients include a proof of inclusion; monitors watch for signatures by their identities. Verification with a trusted root checks that the bundle matches a logged entry. A log proves that an event was recorded and publicly auditable; it does not prove the artifact is safe or authorized. Use signed tree heads/inclusion proofs and monitor entries for release identities.',
    mentalModel:
      'A public notary ledger records every notarized stamp, including a receipt you can carry in your bundle. Anyone can audit that the stamp was recorded. The ledger does not say the package inside is good — it makes unauthorized stamps visible and hard to hide.',
    whyItMatters:
      'If an attacker steals a key or abuses a workflow identity, a transparency log makes their signing event visible to monitors and provides evidence for incident response. It also lets offline verifiers distinguish “signed once at this time” from material fabricated later.',
    controls: [
      'Require a transparency-log proof (for example within a Sigstore bundle) when policy demands public verifiability.',
      'Verify the bundle against a trusted root obtained out of band, not from the artifact itself.',
      'Monitor log entries for your expected certificate identities and alert on unknown workflow refs or repositories.',
      'Remember the log is a record, not an allowlist — pair inclusion checks with identity and artifact policy.',
    ],
    steps: [
      {
        title: 'Record the event',
        detail: 'The signer uploads a canonical entry containing the artifact digest, key/certificate, and signature.',
      },
      {
        title: 'Get an inclusion proof',
        detail: 'The returned bundle includes proof that the entry exists in the log tree.',
      },
      {
        title: 'Verify against a trusted root',
        detail: 'The verifier checks the log key, signed tree head, and inclusion proof out of band.',
      },
      {
        title: 'Monitor your identities',
        detail: 'Alert on unexpected entries for your repository/workflow identities before an artifact reaches production.',
      },
    ],
    artifact: {
      label: 'rekor-monitor',
      language: 'bash',
      code: `# Inspect a log entry by index (illustrative)
rekor-cli get --log-index 123456

# Verify signature, identity, issuer, and log inclusion from a bundle
cosign verify-blob payments-api-1.8.0.tar.gz \\
  --bundle payments-api-1.8.0.sigstore.json \\
  --certificate-identity "https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0" \\
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com"

# Monitor: alert if your release identity signs unexpected digests or refs.
# Trusted root is fetched/updated via TUF; never trust a root shipped by the artifact.`,
    },
    pitfall: {
      mistake: 'Treating a Rekor entry as proof that the artifact is safe or that the signer was authorized.',
      fix: 'Use the log to prove inclusion and detect unexpected signing events; enforce authorization with pinned identity, issuer, builder, source, and digest policy.',
    },
    check: {
      id: 'check-transparency-log',
      question: 'What does a valid Rekor inclusion proof establish?',
      options: [
        'The artifact contains no known vulnerabilities.',
        'The recorded signature entry is included in the append-only transparency log you trust.',
        'The build ran on a hardened L3 platform.',
        'The developer’s laptop was malware-free.',
      ],
      correctIndex: 1,
      explanation:
        'Inclusion proves an entry exists in the log. Safety, build hardening, and authorization are separate claims that need their own evidence and policy.',
    },
    visualizer: 'rekor-log',
    related: ['sigstore-keyless', 'slsa-build-levels', 'incident-blast'],
  },
  {
    id: 'hermetic-builds',
    number: 10,
    phase: 'enforce',
    title: 'Hermetic & Reproducible Builds',
    kicker: 'Enforcement / 01',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'A hermetic build uses declared inputs and an isolated, repeatable environment. Reproducible builds make the output digest predictable from those inputs.',
    definition:
      'Hermetic builds restrict the build to declared sources, pinned dependencies, a fixed toolchain, and no unrecorded network access. Reproducible builds aim for bit-for-bit identical outputs from the same inputs across runs. Together they shrink the set of hidden inputs an attacker can manipulate and let defenders independently rebuild and compare digests. Reproducibility does not by itself prove the source is trusted; it makes deviations visible and supports stronger provenance.',
    mentalModel:
      'A standard recipe in a sealed test kitchen: the same measured ingredients, same oven calibration, same steps, and no mystery deliveries through the back door. A second kitchen should produce an identical cake — and if it does not, you investigate.',
    whyItMatters:
      'Non-hermetic builds fetch floating versions, run install scripts, use host caches, and embed timestamps or paths. Those hidden inputs create room for tampering and make verification ambiguous even when provenance exists.',
    controls: [
      'Pin dependencies with lockfiles and integrity hashes; install deterministically (npm ci, pip --require-hashes, cargo --locked).',
      'Use a pinned toolchain/container image and declare build environment inputs.',
      'Disable unrecorded network access and lifecycle scripts in untrusted phases; fetch dependencies before the isolated build.',
      'Normalize timestamps, paths, locale, and file ordering when reproducibility is a goal.',
      'Record the inputs and compare the rebuilt digest in verification or release pipelines.',
    ],
    steps: [
      {
        title: 'Lock resolved inputs',
        detail: 'Commit lockfiles and hashes; resolve versions before entering the build sandbox.',
      },
      {
        title: 'Fix the toolchain',
        detail: 'Pin compiler, package manager, and base image digests instead of floating tags.',
      },
      {
        title: 'Remove hidden inputs',
        detail: 'Block network fetches, external caches, clocks, and host paths during compilation.',
      },
      {
        title: 'Rebuild and compare',
        detail: 'Run a second build from the same inputs and compare the digest before releasing.',
      },
    ],
    artifact: {
      label: 'pinned-install.sh',
      language: 'bash',
      code: `# Deterministic Node installs from the committed lockfile
npm ci --ignore-scripts

# Python with a fully pinned, hash-checked requirements file
pip install --require-hashes --no-deps -r requirements.lock

# Go verifies module checksums against go.sum
go mod verify && go build -trimpath -buildvcs=false

# Rust uses the committed lockfile
cargo build --locked --release`,
    },
    pitfall: {
      mistake: 'Using npm install with a floating version range and lifecycle scripts enabled inside the release job.',
      fix: 'Commit the lockfile, use npm ci with a hash-checking registry, disable scripts for the dependency graph, and resolve dependencies before isolating the build.',
    },
    check: {
      id: 'check-hermetic-builds',
      question: 'Which change most directly removes a hidden input from a release build?',
      options: [
        'Adding a build timestamp banner to the artifact.',
        'Pinning the toolchain and dependencies and blocking undeclared network fetches during compilation.',
        'Allowing the runner to reuse a shared npm cache without integrity checks.',
        'Replacing lockfiles with version ranges.',
      ],
      correctIndex: 1,
      explanation:
        'Hermetic builds declare and pin inputs and remove unrecorded network/cache/time inputs. Reproducibility lets a second build test whether hidden inputs remain.',
    },
    visualizer: 'hermetic-build',
    related: ['slsa-build-levels', 'runner-blast-radius', 'verification-policy'],
  },
  {
    id: 'verification-policy',
    number: 11,
    phase: 'enforce',
    title: 'Verify Before Deploy',
    kicker: 'Enforcement / 02',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'Admission policy checks the artifact digest, signature identity, issuer, builder, source, and provenance strength before any workload runs.',
    definition:
      'Verification is a decision, not just a command. A deploy gate (or Kubernetes admission controller, registry policy, or release pipeline step) must verify that the artifact digest matches policy, that signatures and attestations are valid against a trusted root, and that identity, issuer, builder, source repository/ref, and minimum SLSA level meet expectations. Policy should fail closed: missing bundle, unexpected signer, tampered artifact, or stale proof means no deploy.',
    mentalModel:
      'A customs officer at the final border does not care that the parcel has a shiny seal. The officer checks the sealed identity against the approved manifest, confirms the seal covers the exact case, and compares the declared contents to the shipment. Anything mismatched is held.',
    whyItMatters:
      'A signature that is valid for the wrong workflow or a provenance file for a different digest can pass naïve verification. Policy ties all the claims to the exact artifact and deployment context, and gives auditors a clear rule for why a build was allowed.',
    controls: [
      'Verify the exact artifact digest/subject, not only a mutable tag like :latest.',
      'Require the expected keyless certificate identity and OIDC issuer; avoid broad regexes.',
      'Check the builder ID, source repository, commit/tag, and predicateType.',
      'Require the minimum SLSA level and transparency-log proof for the environment.',
      'Fail closed on missing, expired, or invalid evidence; log the policy decision and evidence digest.',
    ],
    steps: [
      {
        title: 'Resolve the immutable artifact',
        detail: 'Read the image or blob digest. Tags are mutable aliases; policy binds to the digest.',
      },
      {
        title: 'Verify signature + bundle',
        detail: 'Check signature, certificate chain, trusted root, timestamp, and log inclusion.',
      },
      {
        title: 'Validate claims against policy',
        detail: 'Match identity, issuer, builder, source, predicateType, and minimum SLSA level.',
      },
      {
        title: 'Allow or deny with recorded reason',
        detail: 'Emit the decision and evidence references; reject deployment on any failed requirement.',
      },
    ],
    artifact: {
      label: 'admission-policy.rego',
      language: 'rego',
      code: `package supplychain.admission

default allow := false

allow if {
  input.artifact.digest == input.expected_digest
  input.signature.verified
  input.signature.identity == "https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0"
  input.signature.issuer == "https://token.actions.githubusercontent.com"
  input.provenance.predicate_type == "https://slsa.dev/provenance/v1"
  input.provenance.builder_id == "gha-hosted-ubuntu-24.04"
  input.provenance.slsa_level >= 2
  input.transparency_log.included
}`,
    },
    pitfall: {
      mistake: 'Allowing deployment when a signature verifies but the certificate identity belongs to a developer’s personal workflow instead of the protected release workflow.',
      fix: 'Make identity, issuer, builder, source ref, and digest explicit required fields in the policy; every field must pass.',
    },
    check: {
      id: 'check-verification-policy',
      question: 'An image signature verifies with a trusted root, but the provenance subject digest differs from the image digest. What should admission do?',
      options: [
        'Allow, because the cryptographic signature checked out.',
        'Allow if the image tag looks familiar.',
        'Deny: the provenance does not cover the artifact being deployed.',
        'Delete the SBOM and continue.',
      ],
      correctIndex: 2,
      explanation:
        'Provenance and SBOM claims only apply to the subjects they name. A digest mismatch means this is not the artifact the evidence describes, so policy must fail closed.',
    },
    visualizer: 'policy-gate',
    related: ['sigstore-keyless', 'transparency-log', 'intoto-attestations'],
  },
  {
    id: 'incident-blast',
    number: 12,
    phase: 'enforce',
    title: 'Supply Chain Incident Response',
    kicker: 'Enforcement / 03',
    difficulty: 'expert',
    minutes: 8,
    summary:
      'When a dependency or build identity is compromised, use SBOMs, provenance, signatures, and deployment inventory to scope and remove exposure fast.',
    definition:
      'A supply chain incident may involve a malicious package release, a compromised maintainer account, a poisoned build runner, or a leaked signing identity. Response starts with scoping: which artifacts include the affected component or were produced with the suspect identity? SBOMs answer composition; provenance answers build path and signer; deployment records answer exposure. Then quarantine exact digests, revoke compromised credentials, rebuild from a clean source and platform, publish updated VEX/SBOM statements, and monitor transparency logs for unexpected signatures.',
    mentalModel:
      'A contaminated batch at a food distributor: recall the exact lot codes (digests), use the ingredient manifest (SBOM) and production logs (provenance) to find every product, quarantine shelves, fix the source process, and publish a clear notice to buyers.',
    whyItMatters:
      'Tags and version strings blur across rebuilds; attackers can republish the same tag. Evidence-based scoping limits unnecessary recalls and prevents re-deploying the malicious digest from a cached registry.',
    controls: [
      'Maintain searchable SBOMs, provenance records, and deployment inventory keyed by digest.',
      'Quarantine by immutable digest and version; remove or block affected packages/tags in caches and registries.',
      'Revoke compromised tokens and signing identities; check transparency logs for unexpected entries.',
      'Rebuild clean artifacts on a trusted builder and verify fresh provenance before restoring service.',
      'Publish updated VEX, SBOM, and incident notes with clear affected-product scope.',
    ],
    steps: [
      {
        title: 'Declare the indicator',
        detail: 'Name the malicious package version, suspicious digest, or compromised identity and time window.',
      },
      {
        title: 'Scope with evidence',
        detail: 'Query SBOMs for affected components and provenance for builder/identity; match digests in deployments.',
      },
      {
        title: 'Contain and rotate',
        detail: 'Block affected digests, revoke credentials/identities, and preserve log evidence for investigation.',
      },
      {
        title: 'Rebuild and verify',
        detail: 'Use a clean runner and pinned inputs, create new evidence, and verify at admission before rollout.',
      },
      {
        title: 'Communicate and learn',
        detail: 'Publish affected scope/VEX updates and fix the control that allowed the exposure.',
      },
    ],
    artifact: {
      label: 'incident-scope.sh',
      language: 'bash',
      code: `# Illustrative scoping queries (adapt to your inventory)
# 1) Which deployed artifacts contain the affected component version?
jq -r '.components[] | select(.name=="left-pad" and .version=="9.9.9") | .bom-ref' sbom/*.json

# 2) Which artifact digests were built by the compromised workflow?
jq -r '.subject[].digest.sha256' provenance/*.json \\
  | sort -u > suspect-digests.txt

# 3) Block exact digests in registry/admission, then rebuild from a clean tag
#    on a trusted builder and verify fresh signature + provenance.`,
    },
    pitfall: {
      mistake: 'Deleting a malicious package tag and regenerating “latest” without quarantining old digests already cached or deployed.',
      fix: 'Track and block immutable digests across registries, caches, clusters, and SBOMs; rebuild with fresh evidence and verify before redeploying.',
    },
    check: {
      id: 'check-incident-blast',
      question: 'Which combination best scopes a malicious package incident?',
      options: [
        'The package’s download count and the release date only.',
        'SBOMs for composition, provenance for build path/signer, and deployment records for where affected digests are running.',
        'A screenshot of the package registry home page.',
        'The source repository star count.',
      ],
      correctIndex: 1,
      explanation:
        'Composition, build path, and deployment inventory turn an indicator into a precise blast radius keyed by immutable digests.',
    },
    visualizer: 'incident-blast',
    related: ['sbom-inventory', 'vex-triage', 'transparency-log'],
  },
];

export const SUPPLY_CONCEPT_BY_ID = new Map(
  SUPPLY_CONCEPTS.map((concept) => [concept.id, concept]),
);

export const SUPPLY_PHASE_BY_ID = new Map(
  SUPPLY_PHASES.map((phase) => [phase.id, phase]),
);

export const SUPPLY_PHASE_CONCEPTS = SUPPLY_PHASES.map((phase) => ({
  phase,
  concepts: SUPPLY_CONCEPTS.filter((concept) => concept.phase === phase.id),
}));

export function getSupplyConcept(id: string): SupplyConcept | undefined {
  return SUPPLY_CONCEPT_BY_ID.get(id);
}

export function getSupplyPhase(id: SupplyPhaseId): SupplyPhase {
  return SUPPLY_PHASE_BY_ID.get(id) ?? SUPPLY_PHASES[0];
}

export const SUPPLY_CONCEPT_IDS = new Set(SUPPLY_CONCEPTS.map((concept) => concept.id));
