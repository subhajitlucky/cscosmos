import { expect, test, type Page } from '@playwright/test';

async function pickRadio(page: Page, name: string, value: string) {
  const label = page.locator(`label:has(input[name="${name}"][value="${value}"])`).first();
  await label.scrollIntoViewIfNeeded();
  await label.click();
  await expect(page.locator(`input[name="${name}"][value="${value}"]`).first()).toBeChecked();
}

async function scoreAllCriteria(page: Page, value: '1' | '2' | '3' | '4' | '5') {
  const fieldsets = page.locator('fieldset:has(input[type="radio"][name^="studio-score-"])');
  const count = await fieldsets.count();
  expect(count).toBeGreaterThanOrEqual(4);
  for (let index = 0; index < count; index += 1) {
    const fieldset = fieldsets.nth(index);
    await fieldset.scrollIntoViewIfNeeded();
    await fieldset.locator(`label:has(input[value="${value}"])`).click();
    await expect(fieldset.locator(`input[value="${value}"]`)).toBeChecked();
  }
  return count;
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    inner: window.innerWidth,
  }));
  const width = Math.max(metrics.doc, metrics.body);
  expect(width, `${label} should not overflow horizontally`).toBeLessThanOrEqual(metrics.inner + 1);
}

test.describe('Mock Interview Studio', () => {
  test('runs a timed session with draft recovery, scoring, shareable report and history', async ({ page, context }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    await page.goto('/mock-interview/studio');
    await expect(page.getByRole('heading', { level: 1, name: /Mock Interview Studio/ })).toBeVisible();
    await expect(page.getByText('No saved sessions yet')).toBeVisible();

    await pickRadio(page, 'studio-track', 'backend-engineer');
    await pickRadio(page, 'studio-round', 'behavioral');
    await pickRadio(page, 'studio-count', '1');
    await page.locator('#studio-nickname').fill('Renée 🚀');
    await page.getByRole('button', { name: 'Start mock session' }).click();

    await expect(page.getByRole('heading', { level: 1, name: /Backend Engineer/ })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(/^\d{2}:\d{2}$/);
    await page.getByRole('button', { name: /Show tips/ }).click();
    await expect(page.locator('[id^="studio-tips-"]')).toBeVisible();
    await page.getByRole('button', { name: /Hide tips/ }).click();

    const notes =
      'Context: checkout latency spiked after a release.\n\nAction: traced the regression and rolled back.\n\nResult: p95 fell from 1.8s to 420ms — café 🚀.';
    const answerBox = page.locator('textarea[id^="studio-answer-"]');
    await answerBox.fill(notes);
    await expect(page.getByText('Draft saved in this browser.')).toBeVisible({ timeout: 5000 });

    // Reload and resume from the local draft.
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Pick up where you left off' })).toBeVisible();
    await page.getByRole('button', { name: 'Resume session' }).click();
    await expect(page.locator('textarea[id^="studio-answer-"]')).toHaveValue(notes);

    // Finish early via inline confirmation.
    await page.getByRole('button', { name: 'Finish session' }).click();
    await expect(page.getByRole('region', { name: 'Confirm finish session' })).toBeVisible();
    await page.getByRole('button', { name: /Finish & self-score/ }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Score your answers' })).toBeVisible();
    await expect(page.getByText(/Session finished early — your notes are kept/)).toBeVisible();
    const criteriaCount = await scoreAllCriteria(page, '4');
    expect(criteriaCount).toBe(5);
    await expect(page.getByText('Weighted score for this answer: 75/100')).toBeVisible();
    await page.locator('textarea[id^="studio-reflection-"]').fill('Lead with the measurable outcome next time.');
    await page.getByRole('button', { name: /Save & view report/ }).click();

    await expect(page.getByRole('heading', { level: 1, name: /Backend Engineer/ })).toBeVisible();
    await expect(page.getByRole('img', { name: /Overall self-assessed score: 75 out of 100/ })).toBeVisible();
    await expect(page.getByText('Lead with the measurable outcome next time.')).toBeVisible();
    await expect(page.getByText(notes)).toBeVisible();

    const shareHref = await page.getByRole('link', { name: 'Open shared report' }).getAttribute('href');
    expect(shareHref).toMatch(/^\/mock-interview\/studio\/report#r=[A-Za-z0-9_-]+$/);

    await page.getByRole('button', { name: 'Copy shareable link' }).click();
    await expect(page.getByText(/Shareable link copied/)).toBeVisible();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('/mock-interview/studio/report#r=');

    const historyRaw = await page.evaluate(() =>
      window.localStorage.getItem('cscosmos:interview-studio:history:v1'),
    );
    const history = JSON.parse(historyRaw ?? '[]') as Array<{ overall: number }>;
    expect(history).toHaveLength(1);
    expect(history[0].overall).toBe(75);

    // Shared read-only report page.
    const shared = await context.newPage();
    const sharedErrors: string[] = [];
    shared.on('pageerror', (error) => sharedErrors.push(error.message));
    await shared.goto(new URL(shareHref!, page.url()).toString());
    await expect(shared.getByText('Shared self-assessed mock report')).toBeVisible();
    await expect(shared.getByRole('img', { name: /Overall self-assessed score: 75 out of 100/ })).toBeVisible();
    await expect(shared.getByRole('link', { name: 'Take your own mock interview' }).first()).toHaveAttribute(
      'href',
      '/mock-interview/studio',
    );
    const robots = await shared.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('noindex');

    await shared.goto('/mock-interview/studio/report#r=abc');
    await expect(
      shared.getByRole('heading', { level: 1, name: /This shared report couldn't be read/ }),
    ).toBeVisible();
    await shared.goto('/mock-interview/studio/report');
    await expect(
      shared.getByRole('heading', { level: 1, name: 'No report attached to this link' }),
    ).toBeVisible();
    await shared.close();

    // Back to hub: saved archive persists.
    await page.getByRole('button', { name: 'Back to hub' }).first().click();
    await expect(page.getByRole('heading', { name: 'Build your session' })).toBeVisible();
    await expect(page.getByLabel('Self-assessed score 75 out of 100')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Self-assessed score 75 out of 100')).toBeVisible();

    // Existing routes keep their content and link into the Studio.
    await page.goto('/mock-interview');
    await expect(page.getByRole('heading', { level: 1, name: 'Practice the pressure.' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Open Mock Interview Studio/ })).toHaveAttribute(
      'href',
      '/mock-interview/studio',
    );
    await page.goto('/interview');
    await expect(page.getByRole('link', { name: /Open Mock Interview Studio/ })).toHaveAttribute(
      'href',
      '/mock-interview/studio',
    );

    expect(pageErrors).toEqual([]);
    expect(sharedErrors).toEqual([]);
  });

  test('auto-finishes when the timer expires and supports keyboard scoring', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.clock.install();
    await page.goto('/mock-interview/studio');
    await expect(page.getByText('No saved sessions yet')).toBeVisible();

    await pickRadio(page, 'studio-round', 'behavioral');
    await pickRadio(page, 'studio-count', '1');
    await page.getByRole('button', { name: 'Start mock session' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    await page.locator('textarea[id^="studio-answer-"]').fill('Notes kept across expiry.');

    await page.clock.fastForward('15:00');
    await expect(page.getByRole('heading', { level: 1, name: 'Score your answers' })).toBeVisible();
    await expect(page.getByText(/Time's up — your notes were kept/)).toBeVisible();
    await page.getByText('Review your answer notes').click();
    await expect(page.getByText('Notes kept across expiry.')).toBeVisible();

    const firstFieldset = page
      .locator('fieldset:has(input[type="radio"][name^="studio-score-"])')
      .first();
    const radioThree = firstFieldset.locator('input[value="3"]');
    await radioThree.focus();
    await page.keyboard.press('ArrowRight');
    await expect(firstFieldset.locator('input[value="4"]')).toBeChecked();
    await expect(firstFieldset.getByText(/Strong · 4\/5/)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});

test.describe('Mock Interview Studio mobile at 390px', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });

  test('setup, active, scoring, report and shared report do not overflow horizontally', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/mock-interview/studio');
    await expect(page.getByRole('heading', { level: 1, name: /Mock Interview Studio/ })).toBeVisible();
    await expect(page.getByText('No saved sessions yet')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'landing');

    await pickRadio(page, 'studio-round', 'coding');
    await pickRadio(page, 'studio-count', '1');
    await page.getByRole('button', { name: 'Start mock session' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'active session');

    await page.locator('textarea[id^="studio-answer-"]').fill('Hash map solution with O(n) time and space.');
    await page.getByRole('button', { name: 'Finish session' }).scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Finish session' }).click();
    await page.getByRole('button', { name: /Finish & self-score/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Score your answers' })).toBeVisible();
    await expectNoHorizontalOverflow(page, 'scoring header');

    await scoreAllCriteria(page, '4');
    await expect(page.getByText('Weighted score for this answer: 75/100')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'scoring');

    await page.getByRole('button', { name: /Save & view report/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Frontend Engineer/ })).toBeVisible();
    await expect(page.getByRole('img', { name: /Overall self-assessed score: 75 out of 100/ })).toBeVisible();
    await expectNoHorizontalOverflow(page, 'report');

    const shareHref = await page.getByRole('link', { name: 'Open shared report' }).getAttribute('href');
    await page.goto(shareHref!);
    await expect(page.getByText('Shared self-assessed mock report')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'shared report');

    await page.goto('/mock-interview/studio/report#r=abc');
    await expect(
      page.getByRole('heading', { level: 1, name: /This shared report couldn't be read/ }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page, 'shared invalid state');

    expect(pageErrors).toEqual([]);
  });
});
