# Supply Chain Security — Topic Rebuild Audit

Date: 2026-12-21
Topic: `/security/supplychain` (cross-listed at `/devops/supplychain`)
Previous URL: `/security/software-supply-chain-security-sbom-sigstore-slsa`
Engine: `src/components/visualizers/supplychainviz`
Theme: **Provenance Seal / custody docket**

## What changed

The long “Software Supply Chain Security (SBOM, Sigstore, SLSA)” blueprint entry was replaced with a live, subject-native engine named **Supply Chain Security**. The reference architecture pass covered `jsviz`, `reactcosmos`, `nodecosmos`, `tsviz`, `golangviz`, and `html-cosmos`.

1. **Short identity and compatibility redirects**
   - Catalog name shortened to **Supply Chain Security**.
   - Active slug renamed to `supplychain`; metadata override added in `src/data/topic-meta.ts`.
   - `308` redirects added for the old `/security/...` and `/devops/...` long URLs and their subpaths.
   - Engine route added at `/supplychain` and cross-listed under `/devops/supplychain`.

2. **Unique theme registered**
   - Added to `docs/TOPIC_THEME_REGISTRY.md` as **Provenance Seal / custody docket**.
   - Palette: aubergine ink, pale lilac paper, wax-seal ochre, evidence mint, broken-seal crimson.
   - Typography: Syne + Plus Jakarta Sans + Fira Code.
   - Signature motif: five-node seal-chain strip, stamped docket cards, `SEALED / BROKEN SEAL` stamps.
   - Scoped tokens live entirely under `.supplychain-root`.

3. **Scoped shell and routing**
   - Added `src/app/supplychain/[[...slug]]/page.tsx` with static params, validation, canonical/OG metadata, and route manifest integration.
   - Added `Navbar` (desktop + mobile menu + theme toggle) and `Footer`.
   - Added `/supplychain` to `LayoutWrapper` self-contained routes so the engine owns its `<main>`.

4. **Curriculum and rules**
   - 12 concepts across four phases: Map the Surface, Inventory & Context, Provenance & Identity, Enforce & Recover.
   - Pure logic in `lib/provenance.ts`: cumulative SLSA Build L0–L3 model and fail-closed verification policy evaluator.
   - 12 incident scenarios with evidence snippets and fixes.
   - 14 copy-ready verification/hardening recipes.

5. **Homepage**
   - Bespoke hero with interactive five-handoff seal-chain strip and artifact tamper toggle.
   - Stats, phase map, “questions a release must answer”, and surface cards linking every section.

6. **Learn path + concepts**
   - `/learn`: four phases, local review log, and four phase gates (`supplychain_learn_progress`).
   - `/concepts`: searchable/phase-filterable catalog with local review status.
   - `/concepts/[id]`: 12 concept dossiers, each with a distinct interactive widget, artifact snippet, pitfalls, quick check, related links, and prev/next navigation.

7. **Provenance Forge lab**
   - `/lab`: toggles for SLSA build capabilities, keyless signing, Rekor entry, signer identity, policy minimum level, and artifact tampering.
   - Computes achieved build level, verification timeline, copy-ready `cosign` / `slsa-verifier` commands, and admission decision.

8. **Practice surfaces**
   - `/problems`: incident docket with phase/search filters, evidence-first diagnostics, and local progress.
   - `/problems/[id]`: standalone case pages sharing `supplychain_practice_progress` with the clinic.

9. **Command deck**
   - `/cheatsheet`: 14 searchable copy-ready recipes for SBOMs, VEX, Sigstore, SLSA, Rekor, pinned installs, reproducible builds, and admission policy.
   - Navigation/footer/cross-links wired across all surfaces.

10. **Tests, manifests, and verification**
    - Added `data/supplychain.test.ts` (13 tests) covering curriculum integrity, SLSA levels, and verification policy.
    - Added `e2e/supplychain.spec.ts` covering all surfaces, redirects, mobile menu, overflow, progress, lab, practice, cheatsheet, and axe in dark/light.
    - Added all new routes to `e2e/accessibility.spec.ts`.
    - Route manifest regenerated with 30 `/supplychain/...` routes; sitemap now has **5,107 URLs**.
    - Targets remain solid-accent, dark/light accessible, single `<main>`/`<h1>`, and free-forever local-first.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — 0 errors (86 pre-existing warnings)
- `npm test` — 85 files, **1,142 tests passed**
- `npm run build` — pass; sitemap `5,107` URLs
- `npx playwright test e2e/supplychain.spec.ts` — **10 passed**
- `npx playwright test e2e/accessibility.spec.ts -g supplychain` — **16 passed** (8 routes × dark/light)
- Full `npm run test:e2e` — **323 tests: 322 passed**, with one unrelated pre-existing `htmlcosmos` slider timing flake that passed immediately in isolation.
- Manual production smoke at 390px: no horizontal page overflow; old long URLs return `308` to `/security/supplychain`; `/devops/supplychain` returns `200`.
