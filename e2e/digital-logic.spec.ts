import { expect, test } from '@playwright/test';

const APP_URL = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? '3100'}`;
const CANONICAL_PATH = '/corecs/digital-logic';
const CANONICAL_URL = `https://cscosmos.vercel.app${CANONICAL_PATH}`;

test.describe('digital-logic smoke & architecture suite', () => {
  test('redirects the engine path to the canonical topic URL', async ({ page, request }) => {
    const response = await request.get(`${APP_URL}/digital-logic`, { maxRedirects: 0 });

    expect(response.status()).toBe(308);
    expect(response.headers()['location']).toBe(CANONICAL_PATH);

    await page.goto('/digital-logic');
    await expect(page).toHaveURL(new RegExp(`${CANONICAL_PATH}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: /Switches that think/i }),
    ).toBeVisible();
  });

  test('serves canonical metadata and open graph tags', async ({ page }) => {
    await page.goto(CANONICAL_PATH);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', CANONICAL_URL);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', CANONICAL_URL);
    await expect(page).toHaveTitle(/Digital Logic/);
  });

  test('renders all 8 lessons on the learn index', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/learn`);

    await expect(
      page.getByRole('heading', { level: 1, name: /From gates to datapaths/i }),
    ).toBeVisible();

    // 8 chapter cards + the continue-studying link. Hrefs render engine-relative
    // because usePathname follows the rewrite to the engine route.
    const lessonCards = page.locator('a[href^="/corecs/digital-logic/learn/"]');
    await expect(lessonCards).toHaveCount(9);
  });

  test('gate lab evaluates AND with flipped inputs', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/lab?lab=gates`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Touch the gates/i }),
    ).toBeVisible();

    // Default state: A=1, B=0 → AND output 0. Flip B on → output 1.
    await page.getByRole('button', { name: /B = 0/ }).click();
    await expect(page.getByText('AND ∧ = 1')).toBeVisible();
  });

  test('problem detail grades an answer and shows the explanation', async ({ page }) => {
    await page.goto(`${CANONICAL_PATH}/problems/full-adder-110`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Full Adder Row/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /sum 0, carry 1/ }).click();
    await expect(page.getByText(/Two ones: parity is even/)).toBeVisible();
  });
});
