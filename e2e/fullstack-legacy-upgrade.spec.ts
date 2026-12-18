import { expect, test } from '@playwright/test';

const UPGRADED_ROUTES = [
  '/fullstack/tsviz/learn',
  '/fullstack/browseruniverse/learn',
  '/fullstack/browseruniverse/problems',
  '/fullstack/reactcosmos/problems',
  '/fullstack/nextjscosmos/problems',
  '/fullstack/nodecosmos/learn',
  '/fullstack/nodecosmos/problems/1',
  '/fullstack/apiviz/problems',
  '/fullstack/apiviz/concepts',
  '/fullstack/apiviz/protocols-lab',
  '/fullstack/apiviz/graphql-lab',
  '/fullstack/apiviz/dataloader-lab',
  '/fullstack/apiviz/idempotency-lab',
  '/fullstack/apiviz/flashcards',
  '/fullstack/apiviz/cheatsheet',
  '/fullstack/sqlcosmos/learn',
  '/fullstack/sqlcosmos/problems/ch-1',
  '/fullstack/mongocosmos/learn',
  '/fullstack/mongocosmos/problems/mp-1',
  '/fullstack/redisviz/learn',
  '/fullstack/redisviz/problems/rp-1',
  '/fullstack/vuecosmos/problems',
  '/fullstack/sveltecosmos/problems',
  '/fullstack/tailwindcosmos/problems',
  '/fullstack/golangviz/problems',
  '/fullstack/rustviz/learn',
  '/fullstack/fastapicosmos/problems',
  '/fullstack/fastapicosmos/cheatsheet',
] as const;

test.describe('legacy Full Stack topic upgrades', () => {
  test('serves every new learning, practice, detail, and wired route with one heading', async ({ page }) => {
    test.setTimeout(120_000);
    for (const route of UPGRADED_ROUTES) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), route).toBe(200);
      await expect(page.locator('h1'), route).toHaveCount(1);
    }
  });

  test('tsviz blueprint tracks reviewed lessons and checks phase gates', async ({ page }) => {
    await page.goto('/fullstack/tsviz/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Mark as reviewed: Primitives/i }).click();
    await expect(page.getByRole('button', { name: /Mark as not reviewed: Primitives/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: /Narrow it with runtime checks/i }).click();
    await expect(page.getByText(/Correct\./i).first()).toBeVisible();
    const stored = await page.evaluate(() => window.localStorage.getItem('tsviz_learn_progress'));
    expect(stored).toContain('primitives');
  });

  test('browseruniverse mobile navigation reaches forensics and logs exploration', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fullstack/browseruniverse', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await page.locator('#browseruniverse-mobile-nav').getByRole('link', { name: 'Practice' }).click();
    await expect(page).toHaveURL(/\/fullstack\/browseruniverse\/problems$/);
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Run diagnosis/i }).click();
    await expect(page.getByText(/Diagnosis confirmed/i)).toBeVisible();
    await page.goto('/fullstack/browseruniverse/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Log beacon explored: HTML Parsing/i }).click();
    expect(
      await page.evaluate(() => window.localStorage.getItem('browseruniverse_learn_progress')),
    ).toContain('parsing-tokenization');
  });

  test('reactcosmos render clinic verifies diagnoses', async ({ page }) => {
    await page.goto('/fullstack/reactcosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Confirm diagnosis/i }).click();
    await expect(page.getByText(/Root cause confirmed/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Next case/i })).toBeVisible();
  });

  test('nextjscosmos route cockpit and incident console work', async ({ page }) => {
    await page.goto('/fullstack/nextjscosmos', { waitUntil: 'load' });
    await page.getByRole('button', { name: '/checkout' }).click();
    await expect(page.getByText(/Personal data must never enter a shared cache/i)).toBeVisible();
    await page.goto('/fullstack/nextjscosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Apply fix/i }).click();
    await expect(page.getByText(/Fix verified/i)).toBeVisible();
  });

  test('nodecosmos learning path and standalone problem share progress semantics', async ({ page }) => {
    await page.goto('/fullstack/nodecosmos/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Log lesson complete: 1\. Introduction to Node\.js/i }).click();
    expect(await page.evaluate(() => window.localStorage.getItem('nodecosmos_learn_progress'))).toContain(
      'introduction-to-node-js',
    );
    await page.goto('/fullstack/nodecosmos/problems/1', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Check answer/i }).click();
    await expect(page.getByText(/Correct — runtime rationale/i)).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('nodecosmos_solved_problems'))).toContain(
      '"isCorrect":true',
    );
  });

  test('apiviz contract review and wired lab routes are usable', async ({ page }) => {
    await page.goto('/fullstack/apiviz/problems', { waitUntil: 'load' });
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Record ruling/i }).click();
    await expect(page.getByText(/Ruling approved/i)).toBeVisible();
    await page.goto('/fullstack/apiviz/idempotency-lab', { waitUntil: 'load' });
    const input = page.getByLabel('Idempotency key');
    await input.fill('e2e-idempotency-key');
    await expect(input).toHaveValue('e2e-idempotency-key');
    await page.goto('/fullstack/apiviz/cheatsheet', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/API|Cheat|REST|Protocol/i);
  });

  test('sqlcosmos ledger and standalone SQL challenge evaluate locally', async ({ page }) => {
    await page.goto('/fullstack/sqlcosmos/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Mark entry read: Introduction to SQL/i }).click();
    expect(await page.evaluate(() => window.localStorage.getItem('sqlcosmos_learn_progress'))).toContain(
      'intro-to-sql',
    );
    await page.goto('/fullstack/sqlcosmos/problems/ch-1', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Evaluate challenge/i }).click();
    await expect(page.getByText(/All validation assertions passed/i)).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('sqlcosmos_solved_problems'))).toContain(
      'ch-1',
    );
  });

  test('mongocosmos document atlas and standalone MQL challenge validate', async ({ page }) => {
    await page.goto('/fullstack/mongocosmos/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Log field note: BSON Binary Format/i }).click();
    expect(await page.evaluate(() => window.localStorage.getItem('mongocosmos_learn_progress'))).toContain(
      'bson-binary-serialization',
    );
    await page.goto('/fullstack/mongocosmos/problems/mp-1', { waitUntil: 'load' });
    await page.locator('textarea').fill('db.users.find({ role: "developer", status: "active" })');
    await page.getByRole('button', { name: /Evaluate challenge/i }).click();
    await expect(page.getByText(/Validation passed/i)).toBeVisible();
  });

  test('redisviz signal path and standalone command challenge validate', async ({ page }) => {
    await page.goto('/fullstack/redisviz/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Log lesson complete: Single-Threaded Event Loop/i }).click();
    expect(await page.evaluate(() => window.localStorage.getItem('redisviz_learn_progress'))).toContain(
      'engine-model',
    );
    await page.goto('/fullstack/redisviz/problems/rp-1', { waitUntil: 'load' });
    const input = page.getByLabel(/Redis command input/i);
    await input.fill('SET sess:tok1 user42 EX 300');
    await input.press('Enter');
    await page.getByRole('button', { name: /Check solution/i }).click();
    await expect(page.getByText(/Store state matches the challenge goal/i)).toBeVisible();
  });

  test('vue, svelte, and tailwind practice pages check answers locally', async ({ page }) => {
    await page.goto('/fullstack/vuecosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Confirm diagnosis/i }).click();
    await expect(page.getByText(/Signal understood/i)).toBeVisible();

    await page.goto('/fullstack/sveltecosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Strike rune/i }).click();
    await expect(page.getByText(/Rune forged cleanly/i)).toBeVisible();

    await page.goto('/fullstack/tailwindcosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Compile selection/i }).click();
    await expect(page.getByText(/Spec compiled/i)).toBeVisible();
  });

  test('golangviz harbor drills and fastapi transit drills + cheatsheet work', async ({ page }) => {
    await page.goto('/fullstack/golangviz/problems', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Dispatch repair/i }).click();
    await expect(page.getByText(/Harbor cleared/i)).toBeVisible();

    await page.goto('/fullstack/fastapicosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Dispatch fix/i }).click();
    await expect(page.getByText(/Arrived on schedule/i)).toBeVisible();

    await page.goto('/fullstack/fastapicosmos/cheatsheet', { waitUntil: 'load' });
    await page.getByRole('searchbox').fill('HTTPBearer');
    await expect(page.getByText('Bearer auth dependency raising 401')).toBeVisible();
    await page.getByRole('button', { name: /Copy Bearer auth dependency/i }).click();
  });

  test('rustviz schematic path and fixed lab lesson links work', async ({ page }) => {
    await page.goto('/fullstack/rustviz/learn', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Log blueprint complete: Variables & Mutability/i }).click();
    expect(await page.evaluate(() => window.localStorage.getItem('rustviz_learn_progress'))).toContain(
      'c01-variables-and-mutability',
    );
    await page.goto('/fullstack/rustviz/lab', { waitUntil: 'load' });
    const link = page.getByRole('link', { name: /Lesson 16: Stack & Heap/i });
    await expect(link).toHaveAttribute('href', '/rustviz/concepts/stack-vs-heap-memory');
    expect((await page.request.get('/fullstack/rustviz/concepts/stack-vs-heap-memory')).status()).toBe(200);
  });
});
