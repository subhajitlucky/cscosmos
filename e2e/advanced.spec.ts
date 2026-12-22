import { expect, test } from '@playwright/test';

test.describe('advanced learning flows', () => {
  test('path composer synthesizes catalog paths from free text', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const composer = page.locator('section[aria-label="AI learning path composer"]');
    await expect(composer).toBeVisible();

    await composer.getByLabel('What do you want to learn?').fill('teach me red-black tree');
    await composer.getByRole('button', { name: /build path/i }).click();
    await expect(composer.getByText(/No exact match|Build a path for/i)).toBeVisible();
    await expect(composer.getByText('Planned module · live fast-track generated')).toBeVisible();
    const blueprintLink = composer.getByRole('link', { name: /Red-Black Tree/i });
    await expect(blueprintLink).toHaveAttribute('href', /\/dsa\/red-black-tree-balancing-rules/);
    await expect(composer.getByRole('link', { name: /Array Visualizer/i }).first()).toBeVisible();

    await composer.getByLabel('What do you want to learn?').fill('react hooks');
    await composer.getByRole('button', { name: /build path/i }).click();
    await expect(composer.getByRole('link', { name: /React Visualizer/i })).toHaveAttribute(
      'href',
      '/fullstack/reactcosmos',
    );
  });

  test('guided tutor answers without a key and runs an interactive mini quiz', async ({ page }) => {
    await page.goto('/tutor', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Guided mode · no key needed')).toBeVisible();

    await page.getByRole('button', { name: /^Explain .* simply$/i }).first().click();
    const log = page.getByRole('log', { name: 'Tutor conversation' });
    await expect(log.getByText('Grounded in')).toBeVisible();
    await expect(log.getByRole('link').first()).toBeVisible();

    await page.getByLabel('Ask the tutor').fill('Quiz me');
    await page.getByRole('button', { name: 'Send question' }).click();
    await expect(log.getByText('Mini check')).toBeVisible();
    const options = log.getByRole('group', { name: 'Quiz options' });
    await options.getByRole('button').first().click();
    await expect(log.getByText(/Correct\.|Not quite\./)).toBeVisible();
  });

  test('placement calibration completes and persists a local profile', async ({ page }) => {
    await page.goto('/calibrate', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /start calibration/i }).click();

    for (let index = 0; index < 8; index += 1) {
      const options = page.getByRole('group', { name: 'Answer options' }).getByRole('button');
      await options.first().click();
      await expect(page.getByText(/^Correct$|^Not quite$/)).toBeVisible();
      await page.getByRole('button', { name: /next question|see my calibration/i }).click();
    }

    await expect(page.getByRole('heading', { name: 'Your starting line is set.' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Adaptive Arena/ }).first()).toBeVisible();
    const saved = await page.evaluate(() => window.localStorage.getItem('cscosmos:placement:v1'));
    expect(saved).toBeTruthy();
    expect(saved).toContain('recommendedPath');
  });

  test('skill atlas search selects a planned node and links to its blueprint', async ({ page }) => {
    await page.goto('/atlas', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Search catalog nodes').fill('red-black tree');
    await page.getByRole('button', { name: /Red-Black Tree/i }).first().click();
    await expect(page.locator('aside h2').first()).toContainText('Red-Black Tree');
    await expect(page.getByRole('link', { name: /Open blueprint/i })).toHaveAttribute(
      'href',
      '/dsa/red-black-tree-balancing-rules',
    );
    await page.getByRole('button', { name: /All 253/i }).click();
    await expect(page.getByText(/253 nodes · 8 disciplines/i)).toBeVisible();
  });

  test('planned topic blueprint exposes a live fast-track', async ({ page }) => {
    await page.goto('/dsa/red-black-tree-balancing-rules', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Red-Black Tree');
    await expect(page.getByText('Blueprint · in active development')).toBeVisible();
    await expect(page.getByText('Live fast-track', { exact: true })).toBeVisible();
    const fastTrack = page.getByRole('link', { name: /Array Visualizer/i }).first();
    await expect(fastTrack).toHaveAttribute('href', '/dsa/arrayviz');
    await expect(page.getByRole('link', { name: /Ask Guided Tutor/i })).toHaveAttribute(
      'href',
      /\/tutor\?topic=red-black-tree-balancing-rules/,
    );
    await expect(page.getByRole('heading', { name: 'How this module will teach it.' })).toBeVisible();
  });

  test('retired fullstack slugs redirect to their merged parents', async ({ page }) => {
    const redirects: [string, string][] = [
      ['/fullstack/state-management-data-fetching', '/fullstack/reactcosmos'],
      ['/fullstack/forms-validation', '/fullstack/html-cosmos'],
      ['/fullstack/background-jobs', '/advanced/mqviz'],
      ['/fullstack/fullstack-architecture', '/advanced/systemdesignviz'],
      ['/fullstack/ai-integration', '/ai/aicosmos'],
      ['/fullstack/product-integrations', '/fullstack'],
    ];
    for (const [source, destination] of redirects) {
      const response = await page.request.get(source, { maxRedirects: 0 });
      expect(response.status(), source).toBe(308);
      expect(response.headers().location, source).toContain(destination);
    }
    const missing = await page.request.get('/fullstack/not-a-topic', { maxRedirects: 0 });
    expect(missing.status()).toBe(404);
  });
});
