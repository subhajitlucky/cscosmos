export interface SupplyRecipe {
  id: string;
  group: 'Inventory' | 'Signing' | 'Verify' | 'Harden';
  title: string;
  description: string;
  command: string;
  note: string;
}

export const SUPPLY_RECIPES: SupplyRecipe[] = [
  {
    id: 'sbom-cyclonedx',
    group: 'Inventory',
    title: 'Generate a CycloneDX SBOM from the resolved build',
    description: 'Inventory the directory after dependencies are resolved so transitive packages and versions are captured.',
    command: 'syft dir:. -o cyclonedx-json=sbom.cdx.json',
    note: 'Generate after install, bind the SBOM to the artifact digest, and archive it with the release.',
  },
  {
    id: 'sbom-query',
    group: 'Inventory',
    title: 'Query an SBOM for a vulnerable component',
    description: 'Find the component version and inspect which parent depends on it.',
    command: `jq -r '.components[] | select(.name=="minimist") | "\\(.name)@\\(.version) \\(.purl // "")"' sbom.cdx.json`,
    note: 'A finding without a dependency path is a lead; use the graph to scope the product version.',
  },
  {
    id: 'sbom-vuln-scan',
    group: 'Inventory',
    title: 'Scan an SBOM for known vulnerabilities',
    description: 'Match component versions in the manifest against vulnerability data.',
    command: 'grype sbom:sbom.cdx.json -o table',
    note: 'An SBOM tells you what is present; a scanner tells you what is known. Neither replaces VEX triage.',
  },
  {
    id: 'vex-statement',
    group: 'Inventory',
    title: 'Publish an OpenVEX not_affected statement',
    description: 'Scope a VEX status to a product and version, with justification and evidence.',
    command: `{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://security.acme.example/vex/payments-api/2026-001",
  "author": "security@acme.example",
  "timestamp": "2026-12-21T12:00:00Z",
  "statements": [{
    "vulnerability": { "name": "CVE-2021-44228" },
    "products": [{ "@id": "pkg:npm/acme-payments-api@1.8.0" }],
    "status": "not_affected",
    "justification": "vulnerable_code_not_in_execute_path"
  }]
}`,
    note: 'Replace the example vulnerability/product and attach reachability evidence. Revisit when code or config changes.',
  },
  {
    id: 'sign-blob',
    group: 'Signing',
    title: 'Sign an artifact blob with Sigstore keyless identity',
    description: 'Use the CI workload OIDC identity to create an ephemeral signature bundle.',
    command: 'cosign sign-blob payments-api-1.8.0.tar.gz --bundle payments-api-1.8.0.sigstore.json',
    note: 'The job needs an OIDC-capable identity and permission to write the transparency log; do not expose this workflow to forks.',
  },
  {
    id: 'verify-blob-keyless',
    group: 'Verify',
    title: 'Verify a keyless blob with pinned identity and issuer',
    description: 'Check signature, certificate identity, OIDC issuer, timestamp, and log inclusion.',
    command: `cosign verify-blob payments-api-1.8.0.tar.gz \\
  --bundle payments-api-1.8.0.sigstore.json \\
  --certificate-identity "https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0" \\
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com"`,
    note: 'Never omit certificate-identity. A valid issuer-only check accepts signatures from any workflow at that provider.',
  },
  {
    id: 'verify-image-digest',
    group: 'Verify',
    title: 'Verify an image by immutable digest',
    description: 'Bind verification to the exact digest resolved by admission.',
    command: `cosign verify ghcr.io/acme/payments@sha256:4d9a8c2f6e1b7a30c5d4e2f8a9b1c3d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2 \\
  --certificate-identity "https://github.com/acme/payments/.github/workflows/release.yml@refs/tags/v1.8.0" \\
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com"`,
    note: 'Tags move. Resolve the digest first, then verify evidence against that digest.',
  },
  {
    id: 'verify-slsa',
    group: 'Verify',
    title: 'Verify SLSA provenance against source and builder',
    description: 'Check the artifact against a provenance file and expected source/builder.',
    command: `slsa-verifier verify-artifact payments-api-1.8.0.tar.gz \\
  --provenance-path payments-api-1.8.0.intoto.jsonl \\
  --source-uri github.com/acme/payments \\
  --source-tag v1.8.0 \\
  --builder-id https://github.com/actions/runner/github-hosted`,
    note: 'Provenance must match the same artifact digest and the builder/source your policy expects.',
  },
  {
    id: 'rekor-entry',
    group: 'Verify',
    title: 'Inspect a transparency-log entry',
    description: 'Read the logged signing event by index for monitoring or investigation.',
    command: 'rekor-cli get --log-index 918273 --format json',
    note: 'Log inclusion proves the event is recorded; authorization still needs identity + digest + policy checks.',
  },
  {
    id: 'npm-scope',
    group: 'Harden',
    title: 'Pin a private package scope to its registry',
    description: 'Stop private scopes from resolving on the public registry.',
    command: `# .npmrc
@acme:registry=https://npm.acme.internal/
registry=https://registry.npmjs.org/

# deterministic install from lockfile, no lifecycle scripts:
npm ci --ignore-scripts`,
    note: 'Also commit package-lock.json integrity hashes and isolate build jobs from release credentials.',
  },
  {
    id: 'python-hashes',
    group: 'Harden',
    title: 'Require hashes for Python dependencies',
    description: 'Install only pinned artifacts with matching hashes.',
    command: 'pip install --require-hashes --no-deps -r requirements.lock',
    note: 'Generate the lock with hashes from a trusted index and resolve dependencies before entering the isolated build.',
  },
  {
    id: 'go-rust-pinned',
    group: 'Harden',
    title: 'Verify Go modules and build Rust with the locked graph',
    description: 'Use the language toolchain’s lock and verification primitives.',
    command: `go mod verify && go build -trimpath -buildvcs=false
cargo build --locked --release`,
    note: 'Pin the compiler/base image by digest and block undeclared network access during compilation for hermetic builds.',
  },
  {
    id: 'repro-rebuild',
    group: 'Harden',
    title: 'Compare a clean rebuild digest',
    description: 'Rebuild the same inputs in a second clean environment and compare hashes.',
    command: 'sha256sum build-a/payments-api-1.8.0.tar.gz build-b/payments-api-1.8.0.tar.gz',
    note: 'Different digests mean hidden inputs remain. Same digest makes future mismatches actionable.',
  },
  {
    id: 'admission-policy',
    group: 'Verify',
    title: 'Fail-closed admission policy sketch',
    description: 'Require signature, pinned identity/issuer, digest, builder, source, SLSA level, and log proof.',
    command: `package supplychain.admission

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
    note: 'Log the decision and evidence digest. Missing or mismatched evidence must deny deployment.',
  },
];

export const SUPPLY_RECIPE_GROUPS = ['All', 'Inventory', 'Signing', 'Verify', 'Harden'] as const;
