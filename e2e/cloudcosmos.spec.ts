import { expect, test } from '@playwright/test';
import { concepts } from '../src/components/visualizers/cloudcosmos/data/concepts';

const CANONICAL_ROUTES = [
  '/devops/cloudcosmos',
  '/devops/cloudcosmos/learn',
  '/devops/cloudcosmos/concepts',
  '/devops/cloudcosmos/lab',
  '/devops/cloudcosmos/playground',
  ...concepts.map((concept) => `/devops/cloudcosmos/concepts/${concept.id}`),
];

test.describe('CloudCosmos upgrade', () => {
  test('serves canonical routes and legacy aliases with one main, one h1 and no mobile overflow', async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });

    for (const path of CANONICAL_ROUTES) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('main'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).not.toBeEmpty();
      const overflow = await page.evaluate(() => {
        const root = document.querySelector('.cloudcosmos-root');
        return Math.max(
          document.documentElement.scrollWidth - window.innerWidth,
          document.body.scrollWidth - window.innerWidth,
          root ? root.scrollWidth - window.innerWidth : 0,
        );
      });
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(1);
    }

    for (const concept of concepts) {
      for (const alias of [
        `/devops/cloudcosmos/learn/${concept.id}`,
        `/devops/cloudcosmos/topic/${concept.id}`,
        `/devops/cloudcosmos/${concept.id}`,
      ]) {
        const response = await page.goto(alias, { waitUntil: 'domcontentloaded' });
        expect(response?.status(), alias).toBe(200);
        await expect(page.locator('h1'), alias).toContainText(concept.title);
      }
    }

    const legacyEngine = await request.get('/cloudcosmos/lab', { maxRedirects: 0 });
    expect(legacyEngine.status()).toBe(308);
    expect(legacyEngine.headers()['location']).toContain('/devops/cloudcosmos/lab');
  });

  test('home hero preview switches scenarios and CTAs use canonical URLs', async ({
    page,
  }) => {
    await page.goto('/devops/cloudcosmos', { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('Visualize the');

    await page.getByRole('button', { name: 'Flash sale' }).click();
    await expect(page.getByText('Traffic surge', { exact: true })).toBeVisible();
    await expect(page.getByText(/ASG scale-out: \+3 instances/)).toBeVisible();

    await page.getByRole('button', { name: 'AZ outage' }).click();
    await expect(page.getByText('AZ-1C offline', { exact: true })).toBeVisible();
    await expect(page.getByText(/AZ-1C offline → traffic rerouted/)).toBeVisible();

    await page.getByRole('button', { name: 'Steady state' }).click();
    await expect(page.getByText('Traffic stable', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: /Start Learning Path/i }).click();
    await expect(page).toHaveURL(/\/devops\/cloudcosmos\/learn$/);

    await page.goto('/devops/cloudcosmos', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /Enter Cloud Lab/i }).first().click();
    await expect(page).toHaveURL(/\/devops\/cloudcosmos\/lab$/);
  });

  test('guided path tracks reviewed concepts and clears a checkpoint', async ({
    page,
  }) => {
    await page.goto('/devops/cloudcosmos/learn', { waitUntil: 'load' });
    await expect(page.locator('h1')).toContainText('From one server to a resilient');

    await page
      .getByRole('button', { name: /Mark reviewed: What is Cloud Computing/i })
      .click();
    expect(
      await page.evaluate(() =>
        localStorage.getItem('cloudcosmos_progress'),
      ),
    ).toContain('cloud-computing');
    await expect(
      page.getByRole('progressbar', { name: 'Course progress' }),
    ).toHaveAttribute('aria-valuenow', '3');

    const gate = page.locator('#foundations');
    await gate.getByRole('radio').nth(0).check();
    await gate.getByRole('button', { name: /Verify checkpoint/i }).click();
    await expect(gate.getByRole('alert')).toContainText(/Not quite/i);

    await gate.getByRole('radio').nth(1).check();
    await gate.getByRole('button', { name: /Verify checkpoint/i }).click();
    await expect(gate).toContainText('Checkpoint cleared');
    await expect(gate).toContainText(/Availability Zones are isolated data centers/i);
    expect(
      await page.evaluate(() =>
        localStorage.getItem('cloudcosmos_progress'),
      ),
    ).toContain('foundations');
  });

  test('architecture library searches, filters, and shows progress', async ({
    page,
  }) => {
    await page.goto('/devops/cloudcosmos/concepts', { waitUntil: 'load' });
    await expect(page.locator('h1')).toHaveText('Cloud Architecture Library');
    const cards = page.locator('.cc-card-lift');
    await expect(cards).toHaveCount(29);

    const search = page.getByRole('searchbox', { name: 'Search concepts' });
    await search.fill('DynamoDB Concept');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('NoSQL (DynamoDB Concept)');

    await search.fill('zzzz');
    await expect(cards).toHaveCount(0);
    await expect(page.getByText(/No concepts match those filters/i)).toBeVisible();
    await page.getByRole('button', { name: /Clear all filters/i }).click();
    await expect(cards).toHaveCount(29);

    await page.getByRole('button', { name: /Networking & Traffic/i }).click();
    await expect(cards).toHaveCount(4);
    await page.getByRole('button', { name: 'Beginner', exact: true }).click();
    await expect(cards).toHaveCount(2);
  });

  test('concept dossier has deep sections, working widget, quiz and review state', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/devops/cloudcosmos/concepts/asg-concept', {
      waitUntil: 'load',
    });
    await expect(page.locator('h1')).toHaveText('Auto Scaling Groups');
    await expect(page.getByRole('heading', { name: 'The mental model' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
    await expect(
      page.locator('section[aria-labelledby="how-it-works-title"] ol > li'),
    ).toHaveCount(4);
    await expect(page.getByRole('heading', { name: 'Failure modes & fixes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Key terms' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Quick check' })).toBeVisible();

    const sim = page.getByRole('region', { name: 'Interactive simulation' });
    await expect(sim.getByTestId('asg-desired')).toHaveText('4');
    const slider = sim.getByRole('slider', { name: /Incoming traffic/i });
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('120');
    await expect(sim).toContainText('120 req/s');
    await expect(sim.getByTestId('asg-desired')).toHaveText('8');

    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Copied', exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      'aws autoscaling put-scaling-policy',
    );

    await page.getByRole('button', { name: 'Mark reviewed', exact: true }).first().click();
    await expect(page.getByRole('button', { name: 'Reviewed', exact: true }).first()).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem('cloudcosmos_progress')),
    ).toContain('asg-concept');

    await page.getByRole('radio', { name: /^Scheduled scaling$/ }).check();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(/Not quite/i);

    await page
      .getByRole('radio', { name: /ELB health checks combined/i })
      .check();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.getByRole('status')).toContainText(/Correct\./i);
    expect(
      await page.evaluate(() => localStorage.getItem('cloudcosmos_progress')),
    ).toContain('asg-concept');

    await page.reload({ waitUntil: 'load' });
    await expect(page.getByRole('button', { name: 'Reviewed', exact: true }).first()).toBeVisible();
    await expect(page.getByText('Correct.', { exact: false }).first()).toBeVisible();
  });

  test('cloud lab drives traffic, autoscaling, AZ failure, cache and missions live', async ({
    page,
  }) => {
    await page.goto('/devops/cloudcosmos/lab', { waitUntil: 'load' });
    await expect(page.locator('h1')).toHaveText('Cloud Lab');
    await expect(page.getByText('Edge Balancer')).toBeVisible();
    await expect(page.getByText('i-1', { exact: true })).toBeVisible();
    await expect(page.getByText('i-2', { exact: true })).toBeVisible();

    // Deploy and terminate an instance manually.
    await page.getByRole('button', { name: /Deploy New Instance/i }).click();
    await expect(page.getByText('i-3', { exact: true })).toBeVisible();
    await expect(page.getByText(/Deploying instance i-3/i)).toBeVisible();
    await page.getByRole('button', { name: 'Terminate i-3' }).click();
    await expect(page.getByText('i-3', { exact: true })).toHaveCount(0);

    // Inject a fault without Auto Scaling: instance drains.
    await page.getByRole('button', { name: 'Inject fault into i-1' }).click();
    await expect(page.getByText(/failed its health check/i)).toBeVisible();

    // Cost Tune: cache + replica instantly reduce latency and complete a mission.
    await page.getByRole('button', { name: 'Cost Tune', exact: true }).click();
    await expect(page.getByRole('switch', { name: 'Enable cache layer' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('switch', { name: 'Enable read replica' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByText('30 req/s', { exact: true })).toBeVisible();
    await expect(page.getByText('26ms', { exact: true })).toBeVisible();
    await expect(
      page.locator('section[aria-labelledby="lab-missions-title"]'),
    ).toContainText('1/4 complete');
    expect(
      await page.evaluate(() => localStorage.getItem('cloudcosmos_lab_missions')),
    ).toContain('cache');

    // AZ outage scenario: zone status and failure log update.
    await page.getByRole('button', { name: 'AZ Outage', exact: true }).click();
    await expect(page.getByRole('button', { name: /US-EAST-1C/i })).toContainText('FAILURE');
    await page.getByRole('button', { name: /US-EAST-1A/i }).click();
    await expect(page.getByRole('button', { name: /US-EAST-1A/i })).toContainText('FAILURE');
    await expect(page.getByText(/AZ us-east-1a marked OFFLINE/i)).toBeVisible();
    await page.getByRole('button', { name: /US-EAST-1A/i }).click();
    await expect(page.getByRole('button', { name: /US-EAST-1A/i })).toContainText('ONLINE');
    await expect(page.getByText(/AZ us-east-1a back ONLINE/i)).toBeVisible();

    // Traffic preset + Auto Scaling scenario launches extras.
    await page.getByRole('button', { name: 'Flash Sale', exact: true }).click();
    await expect(page.getByRole('switch', { name: 'Auto Scaling' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByText('90 req/s', { exact: true })).toBeVisible();
    await expect(page.getByText(/Scale-out: CPU/i).first()).toBeVisible({ timeout: 8_000 });
    await expect(page.getByText('i-3', { exact: true })).toBeVisible({ timeout: 8_000 });

    await page.getByRole('button', { name: 'Set traffic to 75 requests per second' }).click();
    await expect(page.getByText('75 req/s', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Steady State', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('header navigation and mobile menu work', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/devops/cloudcosmos', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    const mobileNav = page.locator('#cloudcosmos-mobile-nav');
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('link', { name: 'Architecture Library' }).click();
    await expect(page).toHaveURL(/\/devops\/cloudcosmos\/concepts$/);
    await expect(page.locator('h1')).toHaveText('Cloud Architecture Library');

    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  });
});
