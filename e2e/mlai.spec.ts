import { expect, test } from '@playwright/test';
import { CONCEPTS } from '../src/components/visualizers/mlai/data/concepts';
import { MLAI_PROBLEMS } from '../src/components/visualizers/mlai/data/problems';

const BASE = '/ai/ml-ai-engineering';

const ALL_ROUTES = [
  BASE,
  `${BASE}/learn`,
  `${BASE}/concepts`,
  ...CONCEPTS.map((concept) => `${BASE}/concepts/${concept.id}`),
  `${BASE}/labs`,
  `${BASE}/lab`,
  ...['training', 'evaluation', 'rag', 'serving'].map((id) => `${BASE}/labs/${id}`),
  `${BASE}/playground`,
  `${BASE}/problems`,
  ...MLAI_PROBLEMS.map((problem) => `${BASE}/problems/${problem.id}`),
  `${BASE}/flashcards`,
  `${BASE}/cheatsheet`,
];

test.describe('ML/AI Engineering flagship site', () => {
  test('serves all 55 routes with one main, one h1, and no mobile overflow', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(ALL_ROUTES).toHaveLength(55);

    for (const path of ALL_ROUTES) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('main'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).not.toBeEmpty();
      const overflow = await page.evaluate(() => {
        const root = document.querySelector('.mlai-root');
        return Math.max(
          document.documentElement.scrollWidth - window.innerWidth,
          document.body.scrollWidth - window.innerWidth,
          root ? root.scrollWidth - window.innerWidth : 0,
        );
      });
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });

  test('direct engine paths redirect to canonical /ai/ml-ai-engineering URLs', async ({
    request,
  }) => {
    for (const suffix of ['', '/learn', '/labs/rag', '/concepts/rag-retrieval']) {
      const response = await request.get(`/ml-ai-engineering${suffix}`, {
        maxRedirects: 0,
      });
      expect(response.status(), suffix).toBe(308);
      expect(response.headers()['location']).toBe(`${BASE}${suffix}`);
    }
  });

  test('home gradient descent hero trains, diverges, and steps', async ({ page }) => {
    await page.goto(BASE, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('From first');

    await page.getByRole('button', { name: /^lr 1\.4$/ }).click();
    await expect(page.getByRole('button', { name: /^lr 1\.4$/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: 'Train linear regression' }).click();
    await expect(page.getByText(/Diverged — the learning rate is too high/)).toBeVisible({
      timeout: 6_000,
    });

    await page.getByRole('button', { name: /^lr 0\.18$/ }).click();
    await page.getByRole('button', { name: 'Step one gradient descent update' }).click();
    await expect(page.getByText('01 / 80', { exact: true })).toBeVisible();
    await expect(page.getByText(/Press Train to run gradient descent/)).toBeVisible();
  });

  test('guided path logs dossiers and clears a chapter checkpoint', async ({ page }) => {
    await page.goto(`${BASE}/learn`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('Train your instinct');

    await page
      .getByRole('button', { name: /Mark reviewed: Framing ML Problems & Metrics/i })
      .click();
    expect(await page.evaluate(() => localStorage.getItem('mlai_progress'))).toContain(
      'ml-problem-framing',
    );
    await expect(
      page.getByRole('progressbar', { name: 'Curriculum progress' }),
    ).toHaveAttribute('aria-valuenow', '3');

    const gate = page.locator('#framing');
    await gate.getByRole('radio').nth(0).check();
    await gate.getByRole('button', { name: /Verify checkpoint/i }).click();
    await expect(gate.getByRole('alert')).toContainText(/Not quite/i);

    await gate.getByRole('radio').nth(1).check();
    await gate.getByRole('button', { name: /Verify checkpoint/i }).click();
    await expect(gate).toContainText('Checkpoint cleared');
    await expect(gate).toContainText(/Random splits let future observations/i);
    expect(await page.evaluate(() => localStorage.getItem('mlai_progress'))).toContain(
      'framing',
    );
  });

  test('curriculum index searches and filters chapters and difficulty', async ({
    page,
  }) => {
    await page.goto(`${BASE}/concepts`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toHaveText('The ML/AI engineering index.');
    const cards = page.getByTestId('concept-card');
    await expect(cards).toHaveCount(30);

    await page.getByRole('searchbox', { name: 'Search dossiers' }).fill('LoRA');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('LoRA');

    await page.getByRole('searchbox', { name: 'Search dossiers' }).fill('zzzz');
    await expect(cards).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear all filters' }).click();
    await expect(cards).toHaveCount(30);

    await page.getByRole('button', { name: '05 Production' }).click();
    await expect(cards).toHaveCount(6);
    await page.getByRole('button', { name: 'Advanced', exact: true }).click();
    await expect(cards).toHaveCount(4);
  });

  test('dossier widget, copy, quiz, and review state work and persist', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${BASE}/concepts/bias-variance`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toHaveText('Bias, Variance & Overfitting');

    const degree = page.locator('#ml-degree-slider');
    await expect(degree).toHaveValue('3');
    await degree.focus();
    await page.keyboard.press('End');
    await expect(degree).toHaveValue('9');
    await expect(page.getByText(/High variance: the curve wiggles/)).toBeVisible();

    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Copied', exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'learning_curve',
    );

    await page.getByRole('button', { name: 'Mark reviewed', exact: true }).first().click();
    await expect(
      page.getByRole('button', { name: 'Reviewed', exact: true }).first(),
    ).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('mlai_progress'))).toContain(
      'bias-variance',
    );

    await page.getByRole('radio', { name: /^Increase model capacity$/ }).check();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/Not quite/i);

    await page.getByRole('radio', { name: /^Reduce variance:/ }).check();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('p[role="status"]')).toContainText(/Correct\./i);

    await page.reload({ waitUntil: 'load' });
    await expect(
      page.getByRole('button', { name: 'Reviewed', exact: true }).first(),
    ).toBeVisible();
    await expect(page.locator('p[role="status"]')).toContainText(/Correct\./i);
  });

  test('training lab trains a real network, pauses, steps, and resets', async ({
    page,
  }) => {
    await page.goto(`${BASE}/labs/training`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('Training Run');
    const epoch = page.getByTestId('training-epoch');
    await expect(epoch).toHaveText('0');
    const canvas = page.locator('canvas.ml-lab-canvas');
    await expect(canvas).toHaveAttribute('aria-label', /epochs/);

    await page.getByRole('button', { name: 'Train', exact: true }).click();
    await expect
      .poll(async () => Number(await epoch.textContent()), { timeout: 6_000 })
      .toBeGreaterThan(3);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    const pausedEpoch = Number(await epoch.textContent());
    await page.waitForTimeout(300);
    expect(Number(await epoch.textContent())).toBe(pausedEpoch);

    await page.getByRole('button', { name: '+10 epochs' }).click();
    expect(Number(await epoch.textContent())).toBeGreaterThanOrEqual(pausedEpoch + 10);
    await expect(page.getByTestId('training-train-loss')).not.toHaveText('0.713');

    await page.getByRole('button', { name: 'Two spirals' }).click();
    await expect(epoch).toHaveText('0');
    await expect(canvas).toHaveAttribute('aria-label', /Two spirals/);

    await page.getByRole('button', { name: '8', exact: true }).click();
    await page.getByRole('button', { name: '+10 epochs' }).click();
    expect(Number(await epoch.textContent())).toBeGreaterThan(0);
  });

  test('evaluation lab recomputes metrics, confusion matrix, and presets', async ({
    page,
  }) => {
    await page.goto(`${BASE}/labs/evaluation`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('Evaluation & Threshold Lab');
    const threshold = page.locator('#eval-threshold');
    const precision = page.getByTestId('eval-precision');
    const recall = page.getByTestId('eval-recall');
    await expect(threshold).toHaveValue('46');
    const initialPrecision = parseFloat((await precision.textContent()) ?? '0');
    const initialRecall = parseFloat((await recall.textContent()) ?? '0');

    await threshold.focus();
    await page.keyboard.press('End');
    await expect(threshold).toHaveValue('98');
    expect(parseFloat((await precision.textContent()) ?? '0')).toBeGreaterThanOrEqual(
      initialPrecision,
    );
    expect(parseFloat((await recall.textContent()) ?? '0')).toBeLessThan(initialRecall);

    await page.getByRole('button', { name: 'Rare fraud' }).click();
    await expect(page.getByText(/8% positives/)).toBeVisible();
    await page.getByRole('button', { name: /Precision ≥ 90% \(max recall\)/ }).click();
    expect(parseFloat((await precision.textContent()) ?? '0')).toBeGreaterThanOrEqual(90);

    await page.getByRole('button', { name: 'Balanced risk' }).click();
    await page.getByRole('button', { name: 'Maximize F1' }).click();
    expect(parseFloat((await page.getByTestId('eval-f1').textContent()) ?? '0')).toBeGreaterThan(
      0.5,
    );
  });

  test('RAG workbench retrieves, cites, switches queries, and abstains on noise', async ({
    page,
  }) => {
    await page.goto(`${BASE}/labs/rag`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('RAG Workbench');
    await expect(page.getByTestId('rag-result-0')).toContainText('Refund & Cancellation Policy');
    const answer = page.getByTestId('rag-answer');
    await expect(answer).toContainText('30 days');
    await expect(answer).toContainText('Refund & Cancellation Policy');

    await page
      .getByRole('button', { name: 'What uptime SLA credits apply below 99.9%?' })
      .click();
    await expect(page.getByTestId('rag-result-0')).toContainText('Service Level Agreement (SLA)');
    await expect(answer).toContainText('Service Level Agreement (SLA)');

    await page.getByLabel('Query').fill('zzzz qqqq xxxx');
    await expect(answer).toContainText(/No sufficiently relevant passage found/);
  });

  test('serving lab handles OOM, quantization, presets, and cache cost', async ({
    page,
  }) => {
    await page.goto(`${BASE}/labs/serving`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('Serving & GPU Cost Lab');
    const cost = page.getByTestId('serving-cost');
    await expect(cost).toContainText('$');

    await page.locator('#serving-lab-gpu').selectOption('a10g');
    await page.locator('#serving-lab-model').selectOption('70');
    await page.getByRole('button', { name: 'FP16', exact: true }).click();
    await expect(page.getByTestId('serving-status')).toContainText(/Out of memory|OOM/i);

    await page.locator('#serving-lab-gpu').selectOption('h100');
    await page.getByRole('button', { name: 'INT4', exact: true }).click();
    await expect(page.getByTestId('serving-latency')).toBeVisible();
    const before = parseFloat((await cost.textContent())?.replace('$', '') ?? '99');
    const cacheSlider = page.locator('#serving-lab-cache');
    await cacheSlider.focus();
    await page.keyboard.press('End');
    await expect(cacheSlider).toHaveValue('80');
    const after = parseFloat((await cost.textContent())?.replace('$', '') ?? '99');
    expect(after).toBeLessThan(before);

    await page.getByRole('button', { name: 'Balanced 7B' }).click();
    await expect(page.getByTestId('serving-advice')).toContainText(/Within both SLOs/i);
  });

  test('incident file grades diagnosis, shows fix playbook, and persists', async ({
    page,
  }) => {
    await page.goto(`${BASE}/problems/mp-01-target-leak`, { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('The Churn Model With 0.99 AUC');
    await page
      .getByRole('radio', { name: /Target leakage — retention_offer_accepted/i })
      .check();
    await page.getByRole('button', { name: 'Submit diagnosis' }).click();
    await expect(page.locator('.ml-feedback[role="status"]')).toContainText(/Correct\./i);
    await expect(page.getByRole('heading', { name: 'Fix playbook' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('mlai_problem_progress'))).toContain(
      'mp-01-target-leak',
    );
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByText('Solved', { exact: true }).first()).toBeVisible();
    await expect(page.locator('.ml-feedback[role="status"]')).toContainText(/Correct\./i);
  });

  test('flashcards flip, filter, and persist known cards', async ({ page }) => {
    await page.goto(`${BASE}/flashcards`, { waitUntil: 'load' });
    await expect(page.getByTestId('flashcard-front')).toContainText('What is target leakage?');
    await page.getByRole('button', { name: /Mark known/ }).click();
    await expect(page.getByText('Known', { exact: true }).first()).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('mlai_flashcard_progress'))).toContain(
      'fc-01',
    );

    const card = page.locator('.ml-flashcard');
    await card.click();
    await expect(page.getByTestId('flashcard-back')).toContainText('prediction time');
    await card.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('flashcard-front')).toContainText('What is target leakage?');

    await page.getByRole('button', { name: 'LLM', exact: true }).click();
    await expect(page.getByTestId('flashcard-front')).toContainText(
      'Why evaluate retrieval and generation separately',
    );
  });

  test('recipe book filters and copies snippets', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${BASE}/cheatsheet`, { waitUntil: 'load' });
    await expect(page.getByTestId('cheat-card')).toHaveCount(18);
    await page.getByRole('searchbox', { name: 'Search recipes' }).fill('calibration');
    await expect(page.getByTestId('cheat-card')).toHaveCount(1);
    await page
      .getByRole('button', { name: /Copy recipe: Check probability calibration/i })
      .click();
    await expect(page.getByRole('button', { name: /Copied/i })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'calibration_curve',
    );
    await page.getByRole('searchbox', { name: 'Search recipes' }).fill('zzzz');
    await expect(page.getByText('No recipes match that search')).toBeVisible();
  });

  test('mobile navigation and theme toggle work', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const mobileNav = page.locator('#mlai-mobile-nav');
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('link', { name: /Labs/ }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}/labs$`));
    await expect(page.locator('h1')).toContainText('Four labs');

    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  });

  test('mobile menu Escape closes the menu and restores focus to its toggle', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE, { waitUntil: 'load' });
    const toggle = page.getByRole('button', { name: 'Open navigation menu' });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#mlai-mobile-nav')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator('#mlai-mobile-nav').getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mlai-mobile-nav')).toHaveCount(0);
    await expect(toggle).toBeFocused();
  });
});
