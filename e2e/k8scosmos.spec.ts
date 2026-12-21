import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { K8S_PHASES, K8S_TOPICS } from '../src/components/visualizers/k8scosmos/data/topics';
import { K8S_PROBLEMS } from '../src/components/visualizers/k8scosmos/data/problems';

const K8S_ALL_ROUTES = [
  '/devops/k8scosmos',
  '/devops/k8scosmos/learn',
  '/devops/k8scosmos/concepts',
  ...K8S_TOPICS.map((topic) => `/devops/k8scosmos/concepts/${topic.id}`),
  '/devops/k8scosmos/labs',
  '/devops/k8scosmos/lab',
  '/devops/k8scosmos/playground',
  '/devops/k8scosmos/problems',
  ...K8S_PROBLEMS.map((problem) => `/devops/k8scosmos/problems/${problem.id}`),
  '/devops/k8scosmos/flashcards',
  '/devops/k8scosmos/cheatsheet',
];

const K8S_AXE_ROUTES = [
  '/devops/k8scosmos',
  '/devops/k8scosmos/learn',
  '/devops/k8scosmos/concepts',
  '/devops/k8scosmos/concepts/taints-tolerations',
  '/devops/k8scosmos/concepts/priority-classes',
  '/devops/k8scosmos/concepts/why-pods-pending',
  '/devops/k8scosmos/labs',
  '/devops/k8scosmos/lab',
  '/devops/k8scosmos/playground',
  '/devops/k8scosmos/problems',
  '/devops/k8scosmos/problems/kp-09-pvc-topology',
  '/devops/k8scosmos/flashcards',
  '/devops/k8scosmos/cheatsheet',
];

test.describe('K8sCosmos rebuild', () => {
  test('serves every route with one h1 and no mobile overflow', async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(K8S_ALL_ROUTES).toHaveLength(49);
    for (const path of K8S_ALL_ROUTES) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('main'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).not.toBeEmpty();
      const overflow = await page.evaluate(() => {
        const edges = Array.from(
          document.querySelectorAll('.k8-container, .k8-console, .k8-widget, .k8-flashcard, .k8-case-file'),
        ).map((element) => element.getBoundingClientRect().right);
        return Math.max(
          document.documentElement.scrollWidth - window.innerWidth,
          ...edges.map((edge) => edge - window.innerWidth),
        );
      });
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });

  test('collapses legacy duplicate concept URLs and returns 404 for unknown concepts', async ({ request }) => {
    for (const source of [
      '/k8scosmos/pod',
      '/devops/k8scosmos/pod',
      '/k8scosmos/learn/pod',
      '/devops/k8scosmos/learn/pod',
      '/k8scosmos/topic/pod',
      '/devops/k8scosmos/topic/pod',
    ]) {
      const response = await request.get(source, { maxRedirects: 0 });
      expect(response.status(), source).toBe(308);
      expect(response.headers()['location'], source).toContain('/devops/k8scosmos/concepts/pod');
    }

    for (const source of ['/devops/k8scosmos/concepts/not-a-concept', '/devops/k8scosmos/not-a-concept']) {
      const response = await request.get(source);
      expect(response.status(), source).toBe(404);
    }
  });

  test('hero cluster console plays through deploy, pending, and preemption scenarios', async ({ page }) => {
    await page.goto('/devops/k8scosmos', { waitUntil: 'load' });
    await expect(page.locator('.k8-console-step strong')).toHaveText(/API server persists desired state/i);
    await page.getByRole('button', { name: /Next event/i }).click();
    await expect(page.locator('.k8-console-step strong')).toHaveText(/Controllers create ReplicaSet/i);

    await page.getByRole('button', { name: /^Pending$/ }).click();
    await page.getByRole('button', { name: /Next event/i }).click();
    await expect(page.locator('.k8-console-step strong')).toHaveText(/Filter plugins eliminate all three nodes/i);
    await expect(page.locator('.k8-console-event')).toContainText(/FailedScheduling/i);

    await page.getByRole('button', { name: /^Preempt$/ }).click();
    await page.getByRole('button', { name: /Next event/i }).click();
    await expect(page.locator('.k8-console-step strong')).toHaveText(/Scheduler nominates a lower-priority victim/i);
    await expect(page.locator('.k8-console-event')).toContainText(/Preempted batch-1/i);
  });

  test('guided path logs dossiers and clears a sector gate', async ({ page }) => {
    await page.goto('/devops/k8scosmos/learn', { waitUntil: 'load' });
    await page
      .getByRole('button', { name: /Log dossier reviewed: What Is Kubernetes/i })
      .click();
    expect(await page.evaluate(() => localStorage.getItem('k8scosmos_learn_progress'))).toContain(
      'what-is-kubernetes',
    );
    const gate = page.locator('#sector-control');
    await gate.getByRole('radio').nth(1).check();
    await gate.getByRole('button', { name: /Clear sector gate/i }).click();
    await expect(gate.locator('.k8-feedback')).toContainText(/Gate cleared/i);
    expect(await page.evaluate(() => localStorage.getItem('k8scosmos_learn_progress'))).toContain(
      'gate-control',
    );
    expect(K8S_PHASES).toHaveLength(4);
  });

  test('dossier archive searches, filters, and the taint widget responds', async ({ page }) => {
    await page.goto('/devops/k8scosmos/concepts', { waitUntil: 'load' });
    await page.getByRole('searchbox', { name: /Search dossiers/i }).fill('taint');
    await expect(page.locator('.k8-dossier-row')).toHaveCount(3);
    await page.getByRole('searchbox', { name: /Search dossiers/i }).fill('zzzz');
    await expect(page.locator('.k8-empty')).toBeVisible();

    await page.goto('/devops/k8scosmos/concepts/taints-tolerations', { waitUntil: 'load' });
    const widget = page.locator('.k8-widget');
    await expect(widget.locator('.k8-gate-result').first()).toContainText(/Filtered — taint not tolerated/i);
    await widget.getByLabel(/tolerate dedicated=gpu:NoSchedule/i).check();
    await widget.getByLabel(/nodeSelector accelerator=nvidia/i).check();
    await expect(widget.locator('.k8-gate-result').first()).toContainText(/selected by selector/i);

    const check = page.locator('.k8-check-section');
    await check.getByRole('radio').nth(1).check();
    await check.getByRole('button', { name: /^Check answer$/i }).click();
    await expect(check.getByText(/Correct — contract matched/i)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('k8scosmos_learn_progress'))).toContain(
      'taints-tolerations',
    );
  });

  test('scheduler flight deck filters, scores, caps anti-affinity, and preempts', async ({ page }) => {
    await page.goto('/devops/k8scosmos/lab', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Schedule next Pod/i }).click();
    await expect(page.locator('.k8-decision-verdict')).toContainText(/Bound/i);
    await expect(page.locator('.k8-decision-table')).toContainText(/score/i);

    await page.getByLabel('Scenario').selectOption('gpu-pool');
    await page.getByRole('button', { name: /Schedule all pending/i }).click();
    await expect(page.locator('.k8-lab-stats > div').first()).toContainText('0');
    await expect(page.locator('.k8-floor-node').filter({ hasText: 'gpu-1' })).toContainText('trainer-1');

    await page.getByLabel('Scenario').selectOption('zones');
    await page.getByRole('button', { name: /Schedule all pending/i }).click();
    await expect(page.locator('.k8-decision-verdict')).toContainText(/Unschedulable/i);
    await expect(page.locator('.k8-decision-verdict')).toContainText(/anti-affinity/i);
    await page.getByRole('button', { name: /Add node/i }).click();
    await page.getByRole('button', { name: /Schedule all pending/i }).click();
    await expect(page.locator('.k8-lab-stats > div').first()).toContainText('0');

    await page.getByLabel('Scenario').selectOption('pressure');
    await page.getByLabel(/Preemption enabled/i).uncheck();
    await page.getByRole('button', { name: /Schedule all pending/i }).click();
    await expect(page.locator('.k8-decision-verdict')).toContainText(/Unschedulable/i);
    await page.getByRole('button', { name: /Reset scenario/i }).click();
    await page.getByRole('button', { name: /Schedule all pending/i }).click();
    await expect(page.locator('.k8-decision-verdict')).toContainText(/preempting 1 lower-priority/i);
    await expect(page.locator('.k8-decision-preempted')).toContainText(/batch-2|batch-1/i);
  });

  test('kubectl terminal runs presets and custom commands', async ({ page }) => {
    await page.goto('/devops/k8scosmos/playground', { waitUntil: 'load' });
    await page.getByRole('button', { name: /kubectl describe pod trainer-0/i }).click();
    await expect(page.locator('.k8-terminal-explain h2')).toHaveText(/Why a Pod is Pending/i);
    await expect(page.locator('.k8-terminal-body pre')).toContainText(/FailedScheduling/i);

    await page.locator('#k8-terminal-input').fill('kubectl get nodes --show-labels');
    await page.getByRole('button', { name: /^Run$/i }).click();
    await expect(page.locator('.k8-terminal-body pre')).toContainText(/accelerator=nvidia/i);
    await expect(page.locator('.k8-terminal-history li')).toHaveCount(2);

    await page.locator('#k8-terminal-input').fill('kubectl dance');
    await page.getByRole('button', { name: /^Run$/i }).click();
    await expect(page.locator('.k8-terminal-body pre')).toContainText(/Command not simulated/i);
  });

  test('incident desk grades answers and shares progress with standalone cases', async ({ page }) => {
    await page.goto('/devops/k8scosmos/problems', { waitUntil: 'load' });
    await page.locator('.k8-case-file').getByRole('radio').first().check();
    await page.getByRole('button', { name: /Check diagnosis/i }).click();
    await expect(page.getByText(/Root cause confirmed/i)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem('k8scosmos_practice_progress')),
    ).toContain('kp-01-taint-mismatch');

    await page.goto('/devops/k8scosmos/problems/kp-02-selector-label', { waitUntil: 'load' });
    await page.locator('.k8-case-file').getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Check diagnosis/i }).click();
    await expect(page.getByText(/Root cause confirmed/i)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem('k8scosmos_practice_progress')),
    ).toContain('kp-02-selector-label');
  });

  test('flight cards flip with keyboard and record known cards', async ({ page }) => {
    await page.goto('/devops/k8scosmos/flashcards', { waitUntil: 'load' });
    const card = page.locator('.k8-flashcard');
    await card.focus();
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.k8-flashcard-answer')).toBeVisible();
    await page.getByRole('button', { name: /Next card/i }).click();
    await expect(page.locator('.k8-flashcard-top .k8-micro')).toHaveText(/Card 2 of 16/i);
    await page.getByRole('button', { name: /Mark as known/i }).click();
    expect(
      await page.evaluate(() => localStorage.getItem('k8scosmos_flashcard_progress')),
    ).toContain('fc-02-node-capacity');
  });

  test('runbook filters recipes and copies a command', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/devops/k8scosmos/cheatsheet', { waitUntil: 'load' });
    await page.getByRole('searchbox', { name: /Search runbook recipes/i }).fill('drain');
    await expect(page.locator('.k8-recipe')).toHaveCount(3);
    const copy = page.getByRole('button', { name: /Copy recipe: Cordon, drain, and uncordon a node/i });
    await copy.click();
    await expect(copy).toContainText('Copied');
  });

  test('mobile navigation works and reaches concepts', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/devops/k8scosmos', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.locator('#k8-mobile-nav')).toBeVisible();
    await page.locator('#k8-mobile-nav').getByRole('link', { name: 'Dossiers' }).click();
    await expect(page).toHaveURL(/\/devops\/k8scosmos\/concepts$/);
    await expect(page.locator('h1')).toHaveText(/The cluster field manual/i);
  });

  test('key pages have no serious or critical axe violations in dark and light themes', async ({ page }) => {
    test.setTimeout(240_000);
    for (const path of K8S_AXE_ROUTES) {
      for (const theme of ['dark', 'light'] as const) {
        await page.addInitScript((selected) => {
          try {
            localStorage.setItem('cscosmos-ui-theme', selected);
          } catch {
            // ignore
          }
        }, theme);
        await page.goto(path, { waitUntil: 'load' });
        await page.addStyleTag({
          content: `*, *::before, *::after { animation-duration: 0.001ms !important; animation-delay: 0ms !important; transition-duration: 0.001ms !important; transition-delay: 0ms !important; }`,
        });
        await page.waitForTimeout(150);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const blocked = results.violations.filter(
          (violation) => violation.impact === 'serious' || violation.impact === 'critical',
        );
        expect(blocked, `${path} ${theme}`).toEqual([]);
      }
    }
  });
});
