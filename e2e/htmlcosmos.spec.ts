import { expect, test } from '@playwright/test';

const BASE = '/fullstack/html-cosmos';

test.describe('htmlcosmos guided lessons', () => {
  test('concept library lists all 55 lessons and filters by search', async ({ page }) => {
    await page.goto(`${BASE}/learn`);

    await expect(page.getByRole('heading', { name: /HTML & Accessibility concepts/i })).toBeVisible();
    const conceptLinks = page.locator('section[aria-labelledby^="track-"] a');
    await expect(conceptLinks).toHaveCount(55);

    const search = page.getByLabel('Search concepts');
    await search.fill('form');
    await expect(conceptLinks.first()).toBeVisible();
    const formMatches = await conceptLinks.count();
    expect(formMatches).toBeGreaterThan(3);
    expect(formMatches).toBeLessThan(55);
    await expect(page.getByRole('heading', { name: '<form>', exact: true })).toBeVisible();

    await search.fill('zzzz-no-match');
    await expect(page.getByRole('heading', { name: /No concepts match/ })).toBeVisible();
    await page.getByRole('button', { name: 'Clear search and show all' }).click();
    await expect(conceptLinks).toHaveCount(55);
  });

  test('lesson page follows the guided reading structure', async ({ page }) => {
    await page.goto(`${BASE}/learn/section`);

    await expect(page.getByRole('heading', { level: 1, name: '<section>' })).toBeVisible();
    await expect(page.getByText('Thematic grouping of content.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The big idea' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /By the end of this concept you can/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A simple analogy' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Try it yourself' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Example markup' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A heading tells you it is a section' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Check your understanding' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Key terms in plain words' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Common mistakes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Go deeper' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeVisible();
    await expect(page.getByText('Concept 15 of 55')).toBeVisible();
    await expect(page.getByLabel('HTML editor')).toBeVisible();
  });

  test('quick checks gate concept completion and persist progress', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.removeItem('htmlcosmos:concepts:v1');
      } catch {
        // storage may be unavailable
      }
    });
    await page.goto(`${BASE}/learn/section`);

    const completeButton = page.getByRole('button', { name: 'Mark concept complete' });
    await expect(completeButton).toBeDisabled();
    await expect(page.getByText(/Unlocks after both Quick check answers are correct/i)).toBeVisible();

    // Wrong answer gives immediate feedback and keeps the concept locked.
    await page.getByRole('group', { name: 'Answer options for question 1' }).getByRole('button', { name: /A cookie banner/ }).click();
    await expect(page.getByText(/Not quite\./)).toBeVisible();
    await expect(completeButton).toBeDisabled();

    await page.locator('#check').getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByRole('group', { name: 'Answer options for question 1' }).getByRole('button', { name: /A heading that names its topic/ }).click();
    await page.getByRole('group', { name: 'Answer options for question 2' }).getByRole('button', { name: /<div>/ }).click();

    await expect(completeButton).toBeEnabled();
    await completeButton.click();

    await expect(page.getByRole('button', { name: 'Completed' })).toBeVisible();
    await expect(page.getByText(/1 of 55 concepts complete/)).toBeVisible();
    await expect(page.getByText('1/55')).toBeVisible();
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem('htmlcosmos:concepts:v1') ?? ''))
      .toContain('"section":true');
  });

  test('lesson sandbox edits run in the live preview', async ({ page }) => {
    await page.goto(`${BASE}/learn/section`);

    const editor = page.getByLabel('HTML editor');
    await editor.fill('<section><h1>Live preview test</h1><p>Rendered by the sandbox.</p></section>');
    await expect(page.getByText('Press Run preview to update')).toBeVisible();

    await page.getByRole('button', { name: 'Run preview' }).click();
    await expect(page.getByText('Up to date')).toBeVisible();

    const frame = page.frameLocator('iframe[title="Live preview of <section>"]');
    await expect(frame.getByRole('heading', { name: 'Live preview test' })).toBeVisible();
    await expect(frame.getByText('Rendered by the sandbox.')).toBeVisible();
  });

  test('box model visualizer recalculates the rendered size from sliders', async ({ page }) => {
    await page.goto(`${BASE}/learn/box-model`);

    const size = page.locator('#lab p[aria-live="polite"]');
    await expect(size).toHaveText('Rendered box: 168px × 136px');
    await page.getByRole('slider', { name: 'Margin' }).fill('32');
    await expect(size).toHaveText('Rendered box: 200px × 168px');
    await page.getByRole('slider', { name: 'Border' }).fill('12');
    await expect(size).toHaveText('Rendered box: 216px × 184px');
    await page.getByRole('slider', { name: 'Padding' }).fill('0');
    await expect(size).toHaveText('Rendered box: 184px × 152px');
  });

  test('playground starter checks pass on the accessible example and explain issues', async ({ page }) => {
    await page.goto(`${BASE}/playground`);

    await expect(page.getByRole('heading', { name: 'Playground', exact: true })).toBeVisible();
    await expect(page.getByText('6 of 6 checks passing')).toBeVisible();
    await expect(page.getByText('Score 100/100')).toBeVisible();

    await page.getByRole('button', { name: 'Example with issues' }).click();
    await expect(page.getByText('1 of 6 checks passing')).toBeVisible();
    await expect(page.getByText('Score 30/100')).toBeVisible();
    await expect(page.getByText(/Image missing alt attribute/)).toBeVisible();
    await expect(page.getByText(/Form control missing a label/)).toBeVisible();
    await expect(page.getByText(/Missing or empty <title>/)).toBeVisible();

    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.getByText('6 of 6 checks passing')).toBeVisible();
    await expect(page.getByText('Score 100/100')).toBeVisible();
  });

  test('practice arena filters challenges and checks a submitted solution', async ({ page }) => {
    await page.goto(`${BASE}/problems`);

    await expect(page.getByRole('heading', { level: 1, name: 'HTML challenges' })).toBeVisible();
    await expect(page.getByText('Showing 50 of 50 challenges')).toBeVisible();

    await page.getByRole('button', { name: 'Easy (20)' }).click();
    await expect(page.getByText('Showing 20 of 50 challenges · Easy')).toBeVisible();

    await page.getByLabel('Search challenges').fill('First Heading');
    await expect(page.getByText('Showing 1 of 50 challenges · Easy · matching “First Heading”')).toBeVisible();
    await page.getByRole('link', { name: /The First Heading/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'The First Heading' })).toBeVisible();

    await page.getByRole('button', { name: 'Submit solution' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Not quite yet.' })).toBeVisible();

    const editor = page.locator('.monaco-editor').first();
    await expect(editor).toBeVisible();
    await editor.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('<h1>My First Website</h1>');
    await page.getByRole('button', { name: 'Submit solution' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Correct —' })).toBeVisible();
  });
});

test.describe('htmlcosmos mobile navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('mobile menu opens and lesson page hides the desktop sidebar', async ({ page }) => {
    await page.goto(`${BASE}/learn/section`, { waitUntil: 'load' });
    await expect(page.locator('h1').first()).toBeVisible();

    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect(toc).toBeHidden();

    const menuButton = page.locator('button[aria-controls="htmlcosmos-mobile-nav"]');
    await expect(menuButton).toHaveAttribute('aria-label', 'Open navigation menu');
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(menuButton).toHaveAttribute('aria-label', 'Close navigation menu');
    const mobileNav = page.getByRole('navigation', { name: 'Mobile primary' });
    await expect(mobileNav.getByRole('link', { name: 'Playground' })).toBeVisible();
    await mobileNav.getByRole('link', { name: 'Playground' }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/playground$`));

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
