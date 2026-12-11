import { expect, test } from '@playwright/test';

const APP_URL = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? '3100'}`;
const CANONICAL_PATH = '/corecs/memory-allocators';
const CANONICAL_URL = `https://cscosmos.vercel.app${CANONICAL_PATH}`;

test.describe('memory-allocators smoke & architecture suite', () => {
  test('redirects the engine path to the canonical topic URL', async ({ page, request }) => {
    const response = await request.get(`${APP_URL}/memory-allocators`, { maxRedirects: 0 });

    expect(response.status()).toBe(308);
    expect(response.headers()['location']).toBe(CANONICAL_PATH);

    await page.goto('/memory-allocators');
    await expect(page).toHaveURL(new RegExp(`${CANONICAL_PATH}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: /The heap, opened up/i }),
    ).toBeVisible();
  });

  test('serves canonical metadata and open graph tags', async ({ page }) => {
    await page.goto(CANONICAL_PATH);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', CANONICAL_URL);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', CANONICAL_URL);
    await expect(page).toHaveTitle(/Memory Allocators/);
  });

  test('renders all 6 lessons on the learn index', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/learn`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Inside the allocator/i }),
    ).toBeVisible();

    // 6 chapter cards + continue-studying link (hrefs render engine-relative
    // because usePathname follows the rewrite to the engine route).
    const lessonCards = page.locator('a[href^="/memory-allocators/learn/"]');
    await expect(lessonCards).toHaveCount(7);
  });

  test('heap map lab steps the scenario and charts fragmentation', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/lab?lab=heapmap`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Carve it/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /Next operation/i }).click();
    await expect(page.getByText(/malloc\(A, 6u\)/).first()).toBeVisible();
  });

  test('problem detail grades an answer and shows the explanation', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/problems/external-frag-math`);

    await expect(
      page.getByRole('heading', { level: 1, name: /External Fragmentation Math/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /50%/ }).first().click();
    await expect(page.getByText(/Total free 60u/)).toBeVisible();
  });
});
