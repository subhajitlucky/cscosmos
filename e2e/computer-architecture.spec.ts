import { expect, test } from '@playwright/test';

const APP_URL = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? '3100'}`;
const CANONICAL_PATH = '/corecs/computer-architecture';
const CANONICAL_URL = `https://cscosmos.vercel.app${CANONICAL_PATH}`;

test.describe('computer-architecture smoke & architecture suite', () => {
  test('redirects the engine path to the canonical topic URL', async ({ page, request }) => {
    const response = await request.get(`${APP_URL}/computer-architecture`, { maxRedirects: 0 });

    expect(response.status()).toBe(308);
    expect(response.headers()['location']).toBe(CANONICAL_PATH);

    await page.goto('/computer-architecture');
    await expect(page).toHaveURL(new RegExp(`${CANONICAL_PATH}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: /Five stages/i }),
    ).toBeVisible();
  });

  test('serves canonical metadata and open graph tags', async ({ page }) => {
    await page.goto(CANONICAL_PATH);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', CANONICAL_URL);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', CANONICAL_URL);
    await expect(page).toHaveTitle(/Computer Architecture/);
  });

  test('renders all 8 lessons on the learn index', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/learn`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Inside the machine room/i }),
    ).toBeVisible();

    // 8 chapter cards + continue-studying link (hrefs render engine-relative
    // because usePathname follows the rewrite to the engine route).
    const lessonCards = page.locator('a[href^="/computer-architecture/learn/"]');
    await expect(lessonCards).toHaveCount(9);
  });

  test('pipeline lab steps a dependent chain with forwarding on', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/lab?lab=pipeline`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Run the pipeline/i }),
    ).toBeVisible();
    await expect(page.getByText(/cycle 1\/8/)).toBeVisible();

    await page.getByRole('button', { name: /Next cycle/i }).click();
    await expect(page.getByText(/cycle 2\/8/)).toBeVisible();
  });

  test('problem detail grades an answer and shows the explanation', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/problems/forwarding-saves-cycles`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Forwarding Saves Cycles/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /8 vs 14 cycles/ }).click();
    await expect(page.getByText(/Forwarding is worth 43%/)).toBeVisible();
  });
});
