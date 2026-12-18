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

test.describe('jsviz guided concept reader', () => {
  const VARIABLES_TOPIC = `${BASE}/topic/variables-var-let-const`;
  const CORRECT_OPTIONS = [1, 0, 1, 0, 1, 1, 3, 3, 3, 2];

  test('renders the unified guided lesson structure', async ({ page }) => {
    await page.goto(VARIABLES_TOPIC, { waitUntil: 'load' });

    await expect(page.getByRole('heading', { level: 1, name: 'Variables: var, let & const' })).toBeVisible();
    await expect(page.getByText('Concept 5 of 100')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The big idea' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /By the end of this concept you can/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Syntax at a glance' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Worked examples' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Try it yourself' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Under the hood' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Check your understanding' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeVisible();
    await expect(page.getByLabel('JavaScript editor')).toBeVisible();
    await expect(page.getByRole('log', { name: /Console output for Variables/i })).toBeVisible();
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: /1\. Block Scope vs Function Scope/i })).toBeVisible();
  });

  test('knowledge check gates completion and persists progress', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.removeItem('jsviz:concepts:v1');
        window.localStorage.removeItem('jsviz:concepts:migrated:v1');
        window.localStorage.removeItem('jsviz-storage');
      } catch {
        // storage may be unavailable
      }
    });
    await page.goto(VARIABLES_TOPIC, { waitUntil: 'load' });

    const completeButton = page.getByRole('button', { name: 'Mark concept complete' });
    await expect(completeButton).toBeDisabled();

    // Wrong answer gives feedback and can be retried in place.
    await page.getByRole('group', { name: 'Answer options for question 1' }).getByRole('button').nth(0).click();
    await expect(page.getByText(/Not quite\./)).toBeVisible();
    await page.getByRole('button', { name: 'Try this question again' }).click();
    await expect(completeButton).toBeDisabled();

    for (let index = 0; index < CORRECT_OPTIONS.length; index += 1) {
      await page
        .getByRole('group', { name: `Answer options for question ${index + 1}` })
        .getByRole('button')
        .nth(CORRECT_OPTIONS[index])
        .click();
    }

    await expect(page.getByText('10/10 correct')).toBeVisible();
    await expect(completeButton).toBeEnabled();
    await completeButton.click();

    await expect(page.getByRole('button', { name: 'Completed' })).toBeVisible();
    await expect(page.getByText(/1 of 100 concepts complete/)).toBeVisible();
    await expect(page.getByText('1/100')).toBeVisible();
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem('jsviz:concepts:v1') ?? ''))
      .toContain('"variables-var-let-const":true');
  });

  test('lesson sandbox executes code and reports errors', async ({ page }) => {
    await page.goto(VARIABLES_TOPIC, { waitUntil: 'load' });

    const editor = page.getByLabel('JavaScript editor');
    const output = page.getByRole('log', { name: /Console output for Variables/i });
    await editor.fill('console.log(6 * 7);');
    await page.getByRole('button', { name: 'Run code' }).click();
    await expect(output).toContainText('42');

    await editor.fill('throw new Error("boom");');
    await page.getByRole('button', { name: 'Run code' }).click();
    await expect(output).toContainText('Error: boom');

    await page.locator('#lab').getByRole('button', { name: 'Reset' }).click();
    await expect(editor).toHaveValue(/Block Scope vs Function Scope/);
  });

  test('migrates legacy zustand completion into the versioned store', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.clear();
        window.localStorage.setItem(
          'jsviz-storage',
          JSON.stringify({
            state: {
              theme: 'dark',
              progress: { completedTopics: ['variables-var-let-const'], solvedProblems: [] },
            },
            version: 0,
          }),
        );
      } catch {
        // ignore
      }
    });
    await page.goto(`${BASE}/learn`, { waitUntil: 'load' });

    await expect(page.getByText('1 / 100 (1%)')).toBeVisible();
    await expect(page.getByText('Done').first()).toBeVisible();
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem('jsviz:concepts:v1') ?? ''))
      .toContain('"variables-var-let-const":true');
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem('jsviz:concepts:migrated:v1') ?? ''))
      .toBe('1');
  });
});
