import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SUPPLY_ROUTES = [
  { name: 'home', path: '/security/supplychain', h1: /Prove what shipped/i },
  { name: 'learn', path: '/security/supplychain/learn', h1: /Follow every handoff/i },
  { name: 'concepts', path: '/security/supplychain/concepts', h1: /Concept dossiers/i },
  {
    name: 'concept',
    path: '/security/supplychain/concepts/intoto-attestations',
    h1: /in-toto Attestations & DSSE/i,
  },
  { name: 'lab', path: '/security/supplychain/lab', h1: /Build it\. Sign it\. Break it\. Verify it\./i },
  { name: 'problems', path: '/security/supplychain/problems', h1: /Read the evidence\. Name the control\./i },
  {
    name: 'problem',
    path: '/security/supplychain/problems/p-06-pae-bug',
    h1: /The Verifier That Forgot PAE/i,
  },
  { name: 'cheatsheet', path: '/security/supplychain/cheatsheet', h1: /Verification recipes/i },
] as const;

test.describe('Supply Chain Security engine', () => {
  test('serves every surface with one h1 and no mobile overflow', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of SUPPLY_ROUTES) {
      const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), route.path).toBe(200);
      await expect(page.locator('h1'), route.path).toHaveCount(1);
      await expect(page.locator('h1'), route.path).toHaveText(route.h1);
      const overflow = await page.evaluate(() => {
        const edges = Array.from(
          document.querySelectorAll('.sc-container, .sc-card, .sc-widget, .sc-cheat-card, .sc-problem-stage'),
        ).map((element) => element.getBoundingClientRect().right);
        return Math.max(
          document.documentElement.scrollWidth - window.innerWidth,
          ...edges.map((edge) => edge - window.innerWidth),
        );
      });
      expect(overflow, `${route.path} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });

  test('redirects the old long URLs and serves the devops cross-list', async ({ request }) => {
    for (const oldPath of [
      '/security/software-supply-chain-security-sbom-sigstore-slsa',
      '/devops/software-supply-chain-security-sbom-sigstore-slsa',
    ]) {
      const response = await request.get(oldPath, { maxRedirects: 0 });
      expect(response.status(), oldPath).toBe(308);
      expect(response.headers()['location'], oldPath).toContain('/security/supplychain');
    }

    const crossListed = await request.get('/devops/supplychain');
    expect(crossListed.status()).toBe(200);
  });

  test('home seal chain reports tampering and restores the seal', async ({ page }) => {
    await page.goto('/security/supplychain', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Tamper artifact/i }).click();
    await expect(page.getByText(/Seal broken/i).first()).toBeVisible();
    await expect(page.getByText(/SEAL BROKEN/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Restore seal/i }).click();
    await expect(page.getByText(/Seal intact/i).first()).toBeVisible();
  });

  test('learning path logs dossiers and clears a phase gate', async ({ page }) => {
    await page.goto('/security/supplychain/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Log dossier reviewed: Map the Custody Chain/i }).click();
    expect(
      await page.evaluate(() => localStorage.getItem('supplychain_learn_progress')),
    ).toContain('pipeline-threat-model');

    const surfaceGate = page.locator('#phase-surface');
    await surfaceGate.getByRole('radio').first().check();
    await surfaceGate.getByRole('button', { name: /Check phase gate/i }).click();
    await expect(surfaceGate.getByText(/Gate cleared/i)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem('supplychain_learn_progress')),
    ).toContain('gate-surface');
  });

  test('concept catalog filters searches and opens a DSSE dossier', async ({ page }) => {
    await page.goto('/security/supplychain/concepts', { waitUntil: 'load' });
    await page.getByRole('searchbox', { name: /Search concept dossiers/i }).fill('rekor');
    await expect(page.getByRole('link', { name: /Rekor & Transparency Logs/i })).toBeVisible();

    await page.goto('/security/supplychain/concepts/intoto-attestations', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Run DSSE verification/i }).click();
    await expect(page.getByText(/Envelope accepted/i)).toBeVisible();
    await page.getByLabel(/Verify signature over PAE/i).uncheck();
    await page.getByRole('button', { name: /Run DSSE verification/i }).click();
    await expect(page.getByText(/Envelope rejected/i)).toBeVisible();
    await page.getByRole('button', { name: /Mark dossier reviewed/i }).click();
    expect(
      await page.evaluate(() => localStorage.getItem('supplychain_learn_progress')),
    ).toContain('intoto-attestations');
  });

  test('provenance forge tracks SLSA level, signer identity, and tampering', async ({ page }) => {
    await page.goto('/security/supplychain/lab', { waitUntil: 'load' });
    await expect(page.getByText(/ALLOW · sealed evidence matches/i)).toBeVisible();
    await expect(page.locator('.sc-level-value')).toContainText('L2');

    await page.getByLabel(/Isolate build runs from each other/i).check();
    await page.getByLabel(/Protect provenance signing secrets/i).check();
    await expect(page.locator('.sc-level-value')).toContainText('L3');
    await expect(page.getByText(/ALLOW · sealed evidence matches/i)).toBeVisible();

    await page.getByLabel(/Personal fork workflow/i).check();
    await expect(page.getByText(/DENY · fail closed/i)).toBeVisible();
    await expect(page.getByText(/Certificate identity/i).first()).toBeVisible();

    await page.getByLabel(/Protected release workflow/i).check();
    await page.getByRole('button', { name: /Tamper with artifact after signing/i }).click();
    await expect(page.getByText(/Seal broken/i).first()).toBeVisible();
    await expect(page.getByText(/DENY · fail closed/i)).toBeVisible();
    await expect(page.getByText(/Digest mismatch/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Restore sealed artifact/i }).click();
    await expect(page.getByText(/ALLOW · sealed evidence matches/i)).toBeVisible();
  });

  test('incident docket checks answers, shares progress with standalone pages, and persists', async ({ page }) => {
    await page.goto('/security/supplychain/problems', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Check diagnosis/i }).click();
    await expect(page.getByText(/Root cause confirmed/i)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem('supplychain_practice_progress')),
    ).toContain('p-01-fork-trigger');

    await page.goto('/security/supplychain/problems/p-06-pae-bug', { waitUntil: 'load' });
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Check diagnosis/i }).click();
    await expect(page.getByText(/Root cause confirmed/i)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem('supplychain_practice_progress')),
    ).toContain('p-06-pae-bug');

    await page.goto('/security/supplychain/problems', { waitUntil: 'load' });
    await expect(page.getByText(/Solved locally/i).first()).toBeVisible();
  });

  test('cheatsheet filters recipes and copies a command', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/security/supplychain/cheatsheet', { waitUntil: 'load' });
    await page.getByRole('searchbox', { name: /Search verification recipes/i }).fill('cosign');
    await expect(page.getByText(/Showing 3 of 14 recipes/i)).toBeVisible();
    await page.getByRole('button', { name: /Copy recipe: Verify a keyless blob/i }).click();
    await expect(page.getByRole('button', { name: /Copy recipe: Verify a keyless blob/i })).toContainText('Copied');
  });

  test('mobile navigation opens and reaches a practice surface', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/security/supplychain', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.locator('#supplychain-mobile-nav')).toBeVisible();
    await page.locator('#supplychain-mobile-nav').getByRole('link', { name: /Problems/i }).click();
    await expect(page).toHaveURL(/\/security\/supplychain\/problems$/);
  });

  test('key pages have no serious or critical axe violations in dark and light themes', async ({ page }) => {
    test.setTimeout(120_000);
    for (const path of [
      '/security/supplychain',
      '/security/supplychain/learn',
      '/security/supplychain/concepts/sigstore-keyless',
      '/security/supplychain/lab',
      '/security/supplychain/problems',
      '/security/supplychain/cheatsheet',
    ]) {
      for (const theme of ['dark', 'light'] as const) {
        await page.addInitScript((selected) => {
          try {
            localStorage.setItem('cscosmos-ui-theme', selected);
          } catch {
            // ignore
          }
        }, theme);
        await page.goto(path, { waitUntil: 'load' });
        await page.addStyleTag({
          content: `*, *::before, *::after { animation-duration: 0.001ms !important; animation-delay: 0ms !important; transition-duration: 0.001ms !important; transition-delay: 0ms !important; }`,
        });
        await page.waitForTimeout(200);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const blocked = results.violations.filter(
          (violation) => violation.impact === 'serious' || violation.impact === 'critical',
        );
        expect(blocked, `${path} ${theme}`).toEqual([]);
      }
    }
  });
});
