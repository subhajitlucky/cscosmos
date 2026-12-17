import { expect, test } from '@playwright/test';

const BASE = '/fullstack/webprotocols';
const SITE = 'https://cscosmos.vercel.app';

test.describe('webprotocols smoke', () => {
  test('serves canonical metadata and canonical navigation', async ({ page }) => {
    await page.goto(BASE);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}${BASE}`);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `${SITE}${BASE}`);

    const navHrefs = await page.locator('header nav a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    expect(navHrefs).toEqual([BASE, `${BASE}/path`, `${BASE}/playground`, `${BASE}/problems`]);
  });

  test('shows all 23 modules in the learning path', async ({ page }) => {
    await page.goto(`${BASE}/path`);

    await expect(page.getByRole('heading', { name: 'Your Learning Roadmap' })).toBeVisible();
    await expect(page.getByText(/23 modules/).first()).toBeVisible();

    const cards = page.locator('h3');
    await expect(cards).toHaveCount(23); // one heading per module
    for (let index = 0; index < 23; index += 1) {
      await expect(cards.nth(index)).toBeVisible();
    }
  });

  test('renders 304 as Not Modified in the playground', async ({ page }) => {
    await page.goto(`${BASE}/playground`);

    await page.locator('select').nth(1).selectOption('304');
    await page.getByRole('button', { name: /^Send$/ }).click();

    await expect(page.getByText('304 Not Modified', { exact: true }).last()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('304 Error')).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'Persistent cache' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('steps the request/response visualizer', async ({ page }) => {
    await page.goto(`${BASE}/topics/request-response`);

    await expect(page.getByText(/STEP 1 \/ 6/i)).toBeVisible();
    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByText(/STEP 2 \/ 6/i)).toBeVisible();
    await expect(page.getByText('Open a connection')).toBeVisible();
  });

  test('interacts with 135 practice problems arena', async ({ page }) => {
    await page.goto(`${BASE}/problems`);

    await expect(page.getByRole('heading', { name: /Practice Arena/i })).toBeVisible();
    await expect(page.getByText('135 Scenario & Protocol Questions')).toBeVisible();

    // Verify navigator pills exist
    const pillButtons = page.locator('button[aria-label^="Jump to Question"]');
    await expect(pillButtons).toHaveCount(135);

    // Verify question 1 content
    await expect(page.getByText(/Which HTTP property makes that cookie necessary/i)).toBeVisible();

    // Click option A
    const firstOption = page.getByRole('button', { name: /HTTP is stateless by default/i });
    await expect(firstOption).toBeVisible();
    await firstOption.click();

    // Verify explanation appears
    await expect(page.getByText(/Correct! Technical Explanation/i)).toBeVisible();
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem('cscosmos:mastery:reviews:v1') ?? ''))
      .toContain('webprotocols');
  });

  test('interactive lesson labs respond to controls', async ({ page }) => {
    await page.goto(`${BASE}/topics/http2-http3`);
    await expect(page.getByRole('heading', { name: /HTTP\/2, HTTP\/3 & QUIC/i })).toBeVisible();
    await page.getByRole('button', { name: 'HTTP/3' }).click();
    await expect(page.getByText(/stream 2 retransmits/i)).toBeVisible();

    await page.goto(`${BASE}/topics/cors-security`);
    await page.getByLabel('Request Origin').selectOption('https://evil.example');
    await page.getByLabel('Server Access-Control-Allow-Origin').selectOption('https://app.example.com');
    await expect(page.getByText('Browser blocks JS read')).toBeVisible();
  });

  test('playground handles 101 preset and cache bypass', async ({ page }) => {
    await page.goto(`${BASE}/playground`);
    await page.getByRole('button', { name: /WEBSOCKET UPGRADE/i }).click();
    await expect(page.getByLabel('Status scenario')).toHaveValue('101');
    await page.getByRole('button', { name: /^Send$/ }).click();
    await expect(page.getByText('101 Switching Protocols', { exact: true }).last()).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: /STATIC FILE/i }).click();
    await page.getByRole('switch', { name: 'Persistent cache' }).click();
    await page.getByRole('button', { name: /^Send$/ }).click();
    await expect(page.getByText('200 OK', { exact: true }).last()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('BYPASS').first()).toBeVisible();
  });



  test('playground request headers drive range, conditional, and auth rules', async ({ page }) => {
    await page.goto(`${BASE}/playground`);

    await page.getByRole('button', { name: 'Add request header' }).click();
    await page.getByLabel('Header name').last().fill('Range');
    await page.getByLabel('Header value').last().fill('bytes=0-99');
    await page.getByRole('button', { name: /^Send$/ }).click();
    await expect(page.getByText('206 Partial Content', { exact: true }).last()).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: /STATIC FILE/i }).click();
    await page.getByLabel('Status scenario').selectOption('200');
    await page.getByRole('button', { name: /^Send$/ }).click();
    await expect(page.getByText('304 Not Modified', { exact: true }).last()).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: /REST API/i }).click();
    await page.getByLabel('Header value').nth(1).fill('Bearer invalid');
    await page.getByRole('button', { name: /^Send$/ }).click();
    await expect(page.getByText('401 Unauthorized', { exact: true }).last()).toBeVisible({ timeout: 10_000 });
  });

  test('inline checks unlock module completion and sync progress', async ({ page }) => {
    await page.goto(`${BASE}/topics/http-intro`);
    const completeButton = page.getByRole('button', { name: 'Mark module complete' });
    await expect(completeButton).toBeDisabled();
    const checks = page.getByRole('region', { name: /Check your understanding/i });
    await checks.getByRole('button', { name: /HTTP is stateless by default/i }).click();
    await checks.getByRole('button', { name: /server does not remember anything/i }).click();
    await expect(completeButton).toBeEnabled();
    await completeButton.click();
    await expect(page.getByRole('button', { name: 'Completed' })).toBeVisible();
    const saved = await page.evaluate(() => window.localStorage.getItem('webprotocols:modules:v1'));
    expect(saved).toContain('http-intro');
  });

  test('inline lesson check gives instant feedback', async ({ page }) => {
    await page.goto(`${BASE}/topics/http-semantics`);
    const checks = page.getByRole('region', { name: /Check your understanding/i });
    await expect(checks).toBeVisible();
    await checks.getByRole('button', { name: /PUT and DELETE/i }).click();
    await expect(checks.getByText('Correct', { exact: true }).first()).toBeVisible();
  });
});

test.describe('webprotocols mobile navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opens the mobile menu and exposes all sections', async ({ page }) => {
    await page.goto(BASE);

    const openButton = page.getByRole('button', { name: 'Open navigation menu' });
    await openButton.click();

    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'Overview' })).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'Learning Path' })).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'HTTP Playground' })).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'Practice (135 Qs)' })).toBeVisible();
  });
});
