import { expect, test } from '@playwright/test';

const APP_URL = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? '3100'}`;
const CANONICAL_PATH = '/fullstack/redisviz';
const CANONICAL_URL = `https://cscosmos.vercel.app${CANONICAL_PATH}`;

test.describe('rediscosmo smoke & architecture suite', () => {
  test('redirects the engine path to the canonical topic URL', async ({ page, request }) => {
    const response = await request.get(`${APP_URL}/redisviz`, { maxRedirects: 0 });

    expect(response.status()).toBe(308);
    expect(response.headers()['location']).toBe(CANONICAL_PATH);

    await page.goto('/redisviz');
    await expect(page).toHaveURL(new RegExp(`${CANONICAL_PATH}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: /Master Redis & In-Memory Data Structures/i }),
    ).toBeVisible();
  });

  test('serves canonical metadata and open graph tags', async ({ page }) => {
    await page.goto(CANONICAL_PATH);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', CANONICAL_URL);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', CANONICAL_URL);
    await expect(page).toHaveTitle(/RedisCosmos/);
  });

  test('renders all 15 concepts', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/concepts`);

    await expect(
      page.getByRole('heading', { level: 1, name: /In-Memory Data Structure Concepts/i }),
    ).toBeVisible();

    const conceptCards = page.locator('a[href^="/redisviz/concepts/"]');
    await expect(conceptCards).toHaveCount(15);
  });

  test('playground executes commands against the simulated store', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/playground`);

    const input = page.getByLabel(/Redis command input/i);
    await input.fill('SET visitor:ada gold');
    await input.press('Enter');
    await expect(page.getByText('OK', { exact: true }).first()).toBeVisible();

    await input.fill('GET visitor:ada');
    await input.press('Enter');
    await expect(page.getByText('"gold"').first()).toBeVisible();
  });

  test('structure lab steps through commands', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/structure-lab`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Structure Anatomy Lab/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /Next step/i }).click();
    await expect(page.getByText(/HSET user:1001 name Ada/).first()).toBeVisible();
  });

  test('problems page lists challenges with the solver console', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/problems`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Redis Command Challenges/i }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Check solution/i })).toBeVisible();
  });
});
