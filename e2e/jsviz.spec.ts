import { expect, test } from '@playwright/test';

const BASE = '/fullstack/jsviz';

test.describe('jsviz shell and curriculum', () => {
  test('home page presents the rebuilt shell and clear starting points', async ({ page }) => {
    await page.goto(BASE, { waitUntil: 'load' });

    await expect(page.getByRole('heading', { level: 1, name: /Learn JavaScript by seeing how it runs/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Start learning/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Open JS playground/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /50 practice challenges/i }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /10 modules, 100 concepts/i })).toBeVisible();
    await expect(page.getByText('100', { exact: true }).first()).toBeVisible();
    await expect(page.locator('main')).toHaveCount(1);
  });

  test('learn page lists 100 concepts and filters by search and module', async ({ page }) => {
    await page.goto(`${BASE}/learn`, { waitUntil: 'load' });

    await expect(page.getByRole('heading', { level: 1, name: 'JavaScript curriculum' })).toBeVisible();
    const conceptLinks = page.locator('section[aria-labelledby^="jsviz-"] a');
    await expect(conceptLinks).toHaveCount(100);

    const search = page.getByLabel('Search concepts');
    await search.fill('closure');
    await expect(conceptLinks.first()).toBeVisible();
    const matches = await conceptLinks.count();
    expect(matches).toBeGreaterThan(1);
    expect(matches).toBeLessThan(100);
    await expect(page.getByRole('heading', { name: 'Closures & Lexical Environment', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Reset filters' }).click();
    await page.getByLabel('Module', { exact: true }).selectOption('Module 03: Data Structures & Programming Fundamentals');
    await expect(conceptLinks).toHaveCount(10);
    await expect(page.getByText(/Showing 10 of 100 concepts/)).toBeVisible();

    await page.getByLabel('Search concepts').fill('zzzz-no-match');
    await expect(page.getByRole('heading', { name: /No concepts match those filters/i })).toBeVisible();
    await page.getByRole('button', { name: /Clear search and module/i }).click();
    await expect(conceptLinks).toHaveCount(100);
  });

  test('mobile navigation opens and navigates to Learn', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE, { waitUntil: 'load' });

    const menuButton = page.locator('button[aria-controls="jsviz-mobile-nav"]');
    await expect(menuButton).toHaveAttribute('aria-label', 'Open navigation menu');
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(menuButton).toHaveAttribute('aria-label', 'Close navigation menu');

    const mobileNav = page.getByRole('navigation', { name: 'Mobile primary' });
    await mobileNav.getByRole('link', { name: 'Learn' }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/learn$`));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
