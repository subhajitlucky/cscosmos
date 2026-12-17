import { expect, test } from '@playwright/test';

const SETTINGS = {
  mode: 'adaptive',
  domains: [],
  topics: [],
  count: 3,
  startDifficulty: 'medium',
};

test.describe('Adaptive Problem Arena', () => {
  test('start API never leaks answers or explanations before submission', async ({ request }) => {
    const response = await request.post('/api/arena/start', {
      data: { settings: SETTINGS, weakTopics: ['dbms'], weakDomains: [] },
    });
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('no-store');
    const payload = await response.json();
    expect(payload.ok).toBe(true);
    expect(payload.session.seed).toMatch(/^[0-9a-f]{32}$/);
    expect(payload.session.step).toBe(0);
    expect(payload.session.total).toBe(3);
    expect(payload.session.question.options.length).toBeGreaterThanOrEqual(2);
    expect(payload.session.question.topicPath).toMatch(/^\/[a-z]+\/[a-z0-9-]+$/);

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain('correctIndex');
    expect(serialized).not.toContain('explanation');
    expect(Object.keys(payload.session.question)).not.toContain('answer');
  });

  test('runs a server-validated session end-to-end and stores local history', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/arena', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: 'Adaptive Problem Arena' })
    ).toBeVisible();

    await page.locator('label:has(input[name="arena-mode"][value="mixed"])').click();
    await page.locator('label:has(input[name="arena-count"][value="3"])').click();
    await page.getByRole('button', { name: /start session/i }).click();

    await expect(page.locator('#arena-question-heading')).toBeVisible();
    await expect(page.getByText(/Question 1 of 3/)).toBeVisible();

    for (let step = 0; step < 3; step += 1) {
      await page.locator('label:has(input[name="arena-answer"][value="0"])').click();
      await expect(page.locator('input[name="arena-answer"][value="0"]')).toBeChecked();
      await page.getByRole('button', { name: /submit answer/i }).click();
      await expect(page.locator('section[aria-live="polite"] h3')).toBeVisible();
      const label = step === 2 ? /view session summary/i : /next question/i;
      await page.getByRole('button', { name: label }).click();
      if (step < 2) {
        await expect(page.locator('section[aria-live="polite"]')).toHaveCount(0);
      }
    }

    await expect(page.getByText('Session complete')).toBeVisible();
    await expect(page.getByRole('button', { name: /retake this setup/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /new session/i })).toBeVisible();

    const stored = await page.evaluate(() => {
      const raw = window.localStorage.getItem('cscosmos:arena:history:v1');
      return raw ? (JSON.parse(raw) as unknown[]) : [];
    });
    expect(stored).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  test('setup and active session fit a 390px viewport without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/arena', { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible();

    const readWidths = () =>
      page.evaluate(() => ({
        scrollWidth: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth
        ),
        innerWidth: window.innerWidth,
      }));

    let widths = await readWidths();
    expect(widths.scrollWidth).toBeLessThanOrEqual(widths.innerWidth + 1);

    await page.locator('label:has(input[name="arena-count"][value="3"])').click();
    await page.getByRole('button', { name: /start session/i }).click();
    await expect(page.locator('#arena-question-heading')).toBeVisible();

    widths = await readWidths();
    expect(widths.scrollWidth).toBeLessThanOrEqual(widths.innerWidth + 1);
    await expect(page.getByRole('button', { name: /submit answer/i })).toBeDisabled();
    await expect(page.locator('section[aria-live="polite"]')).toHaveCount(0);
  });
});
