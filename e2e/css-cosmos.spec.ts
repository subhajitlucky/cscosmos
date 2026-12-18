import { expect, test } from '@playwright/test';

const BASE = '/fullstack/css-cosmos';

test.describe('css-cosmos fullstack smoke', () => {
  test('serves home page with updated navigation and no visualizers link', async ({ page }) => {
    await page.goto(BASE);

    // Navbar links
    const navHrefs = await page.locator('header nav a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    expect(navHrefs).toEqual([
      BASE,
      `${BASE}/concepts`,
      `${BASE}/lab`,
      `${BASE}/problems`,
    ]);

    // Ensure visualizers is NOT in navbar
    const navText = await page.locator('header nav').innerText();
    expect(navText).not.toContain('Visualizers');
    expect(navText).toContain('CSS Lab');
    expect(navText).toContain('Challenges (100 Qs)');

    // Ensure hero CTA buttons exist
    await expect(page.getByRole('link', { name: 'Explore Concepts' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'CSS Tinker Lab' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: '100 Challenges' }).first()).toBeVisible();
  });

  test('renders concepts page with tracks, search, and deep-dive links', async ({ page }) => {
    await page.goto(`${BASE}/concepts`);

    await expect(page.getByRole('heading', { level: 1, name: 'CSS Concepts' })).toBeVisible();
    await expect(page.getByPlaceholder(/Search concepts/i)).toBeVisible();

    // Verify track headings exist
    await expect(page.getByRole('heading', { level: 2, name: /1\. Selectors & Cascade/i })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /2\. Box Model & Geometry/i })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /3\. Flexbox & Grid Systems/i })).toBeVisible();

    // Test search filter
    await page.getByPlaceholder(/Search concepts/i).fill('subgrid');
    await expect(page.getByText('CSS Subgrid', { exact: true })).toBeVisible();
  });

  test('renders CSS Tinker Lab with presets and preview iframe', async ({ page }) => {
    await page.goto(`${BASE}/lab`);

    await expect(page.getByRole('heading', { level: 1, name: /Interactive CSS Sandbox/i })).toBeVisible();
    await expect(page.getByText(/Interactive Presets:/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Bento Grid/i })).toBeVisible();

    // Verify iframe preview exists
    const iframe = page.locator('iframe[title="CSS Tinker Sandbox"]');
    await expect(iframe).toBeVisible();

    // Test preset switching
    const bentoBtn = page.getByRole('button', { name: /Bento Grid/i });
    await bentoBtn.click();
    await expect(bentoBtn).toHaveClass(/border-slate-900/);
  });

  test('renders problem arena with 100 CSS challenges', async ({ page }) => {
    await page.goto(`${BASE}/problems`);

    await expect(page.getByRole('heading', { level: 1, name: /CSS Code Challenges/i })).toBeVisible();
    await expect(page.getByText(/0 \/ 100 Solved/i)).toBeVisible();

    // Verify filter buttons
    await expect(page.getByRole('button', { name: 'All (100)' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Easy \(35\)/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Medium \(40\)/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Hard \(25\)/ })).toBeVisible();

    // Check first challenge link
    const firstChallengeLink = page.locator(`a[href="${BASE}/problems/1"]`);
    await expect(firstChallengeLink).toBeVisible();
    await expect(firstChallengeLink).toContainText('Text Color');
  });

  test('solves Problem #01 and evaluates successfully', async ({ page }) => {
    await page.goto(`${BASE}/problems/1`);

    // Heading
    await expect(page.getByRole('heading', { name: 'Text Color' })).toBeVisible();
    await expect(page.getByText('Category: Colors')).toBeVisible();

    // Evaluation run button
    const runBtn = page.getByRole('button', { name: 'Run Tests' });
    await expect(runBtn).toBeVisible();

    // Look for test criteria item
    await expect(page.getByText(/Target \.title selector/i)).toBeVisible();

    // Click "Reveal Solution" and test solver
    await page.getByRole('button', { name: 'Reveal Solution' }).click();
    await expect(page.getByText('.title { color: red; }')).toBeVisible();
  });
});

test.describe('css-cosmos guided lessons', () => {
  test('lesson page follows the guided reading structure', async ({ page }) => {
    await page.goto(`${BASE}/topics/flexbox`);

    await expect(page.getByRole('heading', { level: 1, name: 'Flexbox Layout' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The big idea' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /By the end of this concept you can/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A simple analogy' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Try it yourself' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Example code' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Axes and alignment' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Check your understanding' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Key terms in plain words' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Common mistakes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Go deeper' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeVisible();
    await expect(page.getByText('Concept 10 of 41')).toBeVisible();
    await expect(page.getByLabel('CSS editor')).toBeVisible();
    await expect(page.getByRole('link', { name: /MDN · Basic concepts of Flexbox/i })).toBeVisible();

    // A non-visualizer topic still gets the full reader and sandbox.
    await page.goto(`${BASE}/topics/rendering`);
    await expect(page.getByRole('heading', { level: 1, name: 'Browser Rendering Pipeline' })).toBeVisible();
    await expect(page.getByLabel('CSS editor')).toBeVisible();
    await expect(page.getByText('Concept 34 of 41')).toBeVisible();
  });

  test('quick checks gate concept completion and persist progress', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        window.localStorage.removeItem('csscosmos:concepts:v1');
      } catch {
        // storage may be unavailable
      }
    });
    await page.goto(`${BASE}/topics/flexbox`);

    const completeButton = page.getByRole('button', { name: 'Mark concept complete' });
    await expect(completeButton).toBeDisabled();
    await expect(page.getByText(/Unlocks after both Quick check answers are correct/i)).toBeVisible();

    await page
      .getByRole('group', { name: 'Answer options for question 1' })
      .getByRole('button', { name: /align-items: center/ })
      .click();
    await expect(page.getByText(/Not quite\./)).toBeVisible();
    await expect(completeButton).toBeDisabled();

    await page.locator('#check').getByRole('button', { name: 'Reset', exact: true }).click();
    await page
      .getByRole('group', { name: 'Answer options for question 1' })
      .getByRole('button', { name: /justify-content: center/ })
      .click();
    await page
      .getByRole('group', { name: 'Answer options for question 2' })
      .getByRole('button', { name: /starting basis 180px/ })
      .click();

    await expect(completeButton).toBeEnabled();
    await completeButton.click();

    await expect(page.getByRole('button', { name: 'Completed' })).toBeVisible();
    await expect(page.getByText(/1 of 41 concepts complete/)).toBeVisible();
    await expect(page.getByText('1/41')).toBeVisible();
    await expect
      .poll(async () => page.evaluate(() => window.localStorage.getItem('csscosmos:concepts:v1') ?? ''))
      .toContain('"/flexbox":true');
  });

  test('lesson sandbox edits update the preview and hand off to the Tinker Lab', async ({ page }) => {
    await page.goto(`${BASE}/topics/flexbox`);

    const cssEditor = page.getByLabel('CSS editor');
    await cssEditor.fill('.toolbar { display: flex; flex-direction: column; gap: 8px; }');
    await expect(page.getByText('Press Run preview to update')).toBeVisible();
    await page.getByRole('button', { name: 'Run preview' }).click();
    await expect(page.getByText('Up to date')).toBeVisible();

    const frame = page.frameLocator('iframe[title="Live preview of Flexbox Layout"]');
    await expect(frame.getByText('Item 1')).toBeVisible();
    await expect
      .poll(async () => frame.locator('.toolbar').evaluate((el) => getComputedStyle(el).flexDirection))
      .toBe('column');

    // Expand the HTML editor and change the structure as well.
    await page.getByText('Edit HTML structure', { exact: true }).click();
    await page.getByLabel(/HTML editor for Flexbox Layout/i).fill('<div class="toolbar"><div class="item">Alpha</div></div>');
    await page.getByRole('button', { name: 'Run preview' }).click();
    await expect(frame.getByText('Alpha')).toBeVisible();

    // Hand the draft to the Tinker Lab.
    await page.getByRole('link', { name: /Open Tinker Lab/i }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/lab$`));
    await expect(page.getByText('Your lesson sandbox draft is loaded.')).toBeVisible();
    await expect(page.getByText('Custom draft from a lesson')).toBeVisible();

    // Picking a preset exits draft mode and restores the guided controls.
    await page.getByRole('button', { name: /Bento Grid/i }).click();
    await expect(page.getByText('Your lesson sandbox draft is loaded.')).toHaveCount(0);
  });

  test('mobile menu opens and lesson pages hide the desktop sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/topics/grid`, { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1, name: 'CSS Grid' })).toBeVisible();

    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeHidden();

    const menuButton = page.locator('button[aria-controls="csscosmos-mobile-nav"]');
    await expect(menuButton).toHaveAttribute('aria-label', 'Open navigation menu');
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(menuButton).toHaveAttribute('aria-label', 'Close navigation menu');

    const mobileNav = page.getByRole('navigation', { name: 'Mobile primary' });
    await expect(mobileNav.getByRole('link', { name: 'Concepts' })).toBeVisible();
    await mobileNav.getByRole('link', { name: 'Concepts' }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/concepts$`));

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
