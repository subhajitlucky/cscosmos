import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DOCKER_TOPICS } from '../src/components/visualizers/dockercosmos/data/topics';
import { DOCKER_PROBLEMS } from '../src/components/visualizers/dockercosmos/data/problems';

const DOCKER_ALL_ROUTES = [
  '/devops/dockercosmos',
  '/devops/dockercosmos/learn',
  '/devops/dockercosmos/concepts',
  ...DOCKER_TOPICS.map((topic) => `/devops/dockercosmos/concepts/${topic.id}`),
  '/devops/dockercosmos/labs',
  '/devops/dockercosmos/namespaces-lab',
  '/devops/dockercosmos/overlayfs-lab',
  '/devops/dockercosmos/cgroups-lab',
  '/devops/dockercosmos/build-cache-lab',
  '/devops/dockercosmos/k8s-lab',
  '/devops/dockercosmos/playground',
  '/devops/dockercosmos/problems',
  ...DOCKER_PROBLEMS.map((problem) => `/devops/dockercosmos/problems/${problem.id}`),
  '/devops/dockercosmos/flashcards',
  '/devops/dockercosmos/cheatsheet',
];

const DOCKER_AXE_ROUTES = [
  '/devops/dockercosmos',
  '/devops/dockercosmos/learn',
  '/devops/dockercosmos/concepts',
  '/devops/dockercosmos/concepts/overlayfs-union-layers',
  '/devops/dockercosmos/concepts/container-security-hardening',
  '/devops/dockercosmos/labs',
  '/devops/dockercosmos/overlayfs-lab',
  '/devops/dockercosmos/playground',
  '/devops/dockercosmos/problems',
  '/devops/dockercosmos/flashcards',
  '/devops/dockercosmos/cheatsheet',
];

const DOCKER_ROUTES = [
  { name: 'home', path: '/devops/dockercosmos', h1: /A container is a promise the kernel keeps/i },
  { name: 'learn', path: '/devops/dockercosmos/learn', h1: /Assemble the engine model in order/i },
  { name: 'concepts', path: '/devops/dockercosmos/concepts', h1: /The container parts index/i },
  { name: 'concept', path: '/devops/dockercosmos/concepts/overlayfs-union-layers', h1: /OverlayFS Layers & Copy-on-Write/i },
  { name: 'labs', path: '/devops/dockercosmos/labs', h1: /Break the engine on purpose/i },
  { name: 'namespaces-lab', path: '/devops/dockercosmos/namespaces-lab', h1: /Linux Namespaces Isolation Lab/i },
  { name: 'build-cache-lab', path: '/devops/dockercosmos/build-cache-lab', h1: /BuildKit Multi-Stage Cache Lab/i },
  { name: 'playground', path: '/devops/dockercosmos/playground', h1: /Docker CLI Simulator/i },
  { name: 'problems', path: '/devops/dockercosmos/problems', h1: /Read the exit code first/i },
  { name: 'problem', path: '/devops/dockercosmos/problems/dp-02-exit-137', h1: /Exit 137 Under Load/i },
  { name: 'flashcards', path: '/devops/dockercosmos/flashcards', h1: /Pull the mechanism from memory/i },
  { name: 'cheatsheet', path: '/devops/dockercosmos/cheatsheet', h1: /The commands you need at 03:00/i },
  { name: 'k8s-bridge', path: '/devops/dockercosmos/k8s-lab', h1: /From container network to Kubernetes Services/i },
] as const;

test.describe('DockerCosmos rebuild', () => {
  test('serves every surface with one h1 and no mobile overflow', async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 390, height: 844 });
    const visited = new Set<string>();
    const checkOverflow = () =>
      page.evaluate(() => {
        const edges = Array.from(
          document.querySelectorAll('.dd-container, .dd-figure, .dd-plate-card, .dd-sheet, .dd-ticket-sheet, .dd-cargo-card, .dc-widget'),
        ).map((element) => element.getBoundingClientRect().right);
        return Math.max(
          document.documentElement.scrollWidth - window.innerWidth,
          ...edges.map((edge) => edge - window.innerWidth),
        );
      });

    for (const route of DOCKER_ROUTES) {
      visited.add(route.path);
      const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), route.path).toBe(200);
      await expect(page.locator('h1'), route.path).toHaveCount(1);
      await expect(page.locator('h1'), route.path).toHaveText(route.h1);
      expect(await checkOverflow(), `${route.path} horizontal overflow`).toBeLessThanOrEqual(1);
    }

    for (const path of DOCKER_ALL_ROUTES.filter((route) => !visited.has(route))) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('main'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).toHaveCount(1);
      await expect(page.locator('h1'), path).not.toBeEmpty();
      expect(await checkOverflow(), `${path} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });

  test('redirects removed Kubernetes concepts to K8sCosmos or the bridge lab', async ({ request }) => {
    const cases = [
      ['/dockercosmos/concepts/k8s-control-plane-architecture', '/devops/k8scosmos/concepts/control-plane'],
      ['/dockercosmos/concepts/k8s-pod-lifecycle-probes', '/devops/k8scosmos/concepts/pod'],
      ['/dockercosmos/concepts/k8s-services-kube-proxy-iptables', '/devops/dockercosmos/k8s-lab'],
      ['/dockercosmos/concepts/k8s-ingress-controllers', '/devops/dockercosmos/k8s-lab'],
    ];
    for (const [oldPath, destination] of cases) {
      for (const prefix of ['/dockercosmos', '/devops/dockercosmos', '/fullstack/dockercosmos']) {
        const source = oldPath.replace('/dockercosmos', prefix);
        const response = await request.get(source, { maxRedirects: 0 });
        expect(response.status(), source).toBe(308);
        expect(response.headers()['location'], source).toContain(destination);
      }
    }
  });

  test('home exploded cutaway responds to layer selection', async ({ page }) => {
    await page.goto('/devops/dockercosmos', { waitUntil: 'load' });
    await page.getByRole('button', { name: /OverlayFS \+ volumes/i }).click();
    await expect(page.locator('.dd-readout-title h2')).toHaveText(/Read-only layers below/i);
    await page.getByRole('button', { name: /Linux kernel/i }).click();
    await expect(page.locator('.dd-readout-title h2')).toHaveText(/evidence|kernel|boundary/i);
    await page.getByRole('button', { name: /runc/i }).click();
    await expect(page.locator('.dd-readout-title h2')).toHaveText(/new process view/i);
  });

  test('manual path logs plates and signs off a chapter QA gate', async ({ page }) => {
    await page.goto('/devops/dockercosmos/learn', { waitUntil: 'load' });
    await page
      .getByRole('button', { name: /Mark plate reviewed: Linux Namespaces: The Isolation Illusion/i })
      .click();
    expect(await page.evaluate(() => localStorage.getItem('dockercosmos_learn_progress'))).toContain(
      'linux-namespaces-isolation',
    );

    const chapter = page.locator('#chapter-engine');
    await chapter.getByRole('radio').nth(1).check();
    await chapter.getByRole('button', { name: /Sign off QA gate/i }).click();
    await expect(chapter.locator('.dd-feedback')).toContainText(/QA signed/i);
    expect(await page.evaluate(() => localStorage.getItem('dockercosmos_learn_progress'))).toContain(
      'gate-engine',
    );
  });

  test('drawing register filters and bench widgets respond', async ({ page }) => {
    await page.goto('/devops/dockercosmos/concepts', { waitUntil: 'load' });
    await page.getByRole('searchbox', { name: /Search plates/i }).fill('oom');
    await expect(page.getByRole('link', { name: /OOM Killer/i }).first()).toBeVisible();
    await page.getByRole('searchbox', { name: /Search plates/i }).fill('zzzz');
    await expect(page.locator('.dd-empty')).toBeVisible();

    await page.goto('/devops/dockercosmos/concepts/overlayfs-union-layers', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Simulate Editing \/app\/app\.js/i }).click();
    await expect(page.getByText(/COPY-ON-WRITE \(CoW\) TRIGGERED/i).first()).toBeVisible();

    await page.goto('/devops/dockercosmos/concepts/container-security-hardening', { waitUntil: 'load' });
    await page.getByLabel(/Rootless daemon \/ User Namespaces/i).check();
    await page.getByLabel(/Drop all capabilities/i).check();
    await expect(page.locator('.dc-widget-panel')).toContainText(/hardened/i);
  });

  test('test bays track completion and BuildKit/CLI controls respond', async ({ page }) => {
    await page.goto('/devops/dockercosmos/namespaces-lab', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Sign off this bay/i }).click();
    expect(await page.evaluate(() => localStorage.getItem('dockercosmos_lab_progress'))).toContain(
      'namespaces',
    );

    await page.goto('/devops/dockercosmos/build-cache-lab', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Single-Stage Build \(1\.2GB\)/i }).click();
    await expect(page.getByText(/1\.2 GB/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Multi-Stage Build \(48MB\)/i }).click();
    await expect(page.getByText(/48 MB/i).first()).toBeVisible();

    await page.goto('/devops/dockercosmos/playground', { waitUntil: 'load' });
    const input = page.getByLabel('Docker CLI command');
    await input.fill('docker inspect db');
    await page.getByRole('button', { name: /^Run$/i }).click();
    await expect(page.getByText(/State\.OOMKilled\s*=\s*true/i).first()).toBeVisible();
  });

  test('breakdown tickets grade answers and share progress with standalone tickets', async ({ page }) => {
    await page.goto('/devops/dockercosmos/problems', { waitUntil: 'load' });
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /Check diagnosis/i }).click();
    await expect(page.getByText(/Repair confirmed/i)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('dockercosmos_practice_progress'))).toContain(
      'dp-01-pid-visibility',
    );

    await page.goto('/devops/dockercosmos/problems/dp-02-exit-137', { waitUntil: 'load' });
    await page.getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Check diagnosis/i }).click();
    await expect(page.getByText(/Repair confirmed/i)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('dockercosmos_practice_progress'))).toContain(
      'dp-02-exit-137',
    );

    await page.goto('/devops/dockercosmos/problems', { waitUntil: 'load' });
    await expect(page.getByText(/Fixed locally/i).first()).toBeVisible();
  });

  test('cargo tag flashcards flip with keyboard and navigate cards', async ({ page }) => {
    await page.goto('/devops/dockercosmos/flashcards', { waitUntil: 'load' });
    const card = page.locator('.dd-cargo-card');
    await card.focus();
    await page.keyboard.press('Enter');
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.dd-cargo-answer')).toBeVisible();
    await page.getByRole('button', { name: /Next tag/i }).click();
    await expect(page.locator('.dd-cargo-meta')).toContainText(/Tag 2 \/ 12/i);
    await page.getByRole('button', { name: /Mark as known/i }).click();
    expect(await page.evaluate(() => localStorage.getItem('dockercosmos_flashcard_progress'))).toContain(
      'df-2',
    );
  });

  test('ops recipes filter and copy a recipe', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/devops/dockercosmos/cheatsheet', { waitUntil: 'load' });
    await page.getByRole('searchbox', { name: /Search recipes/i }).fill('OOM');
    await expect(page.getByText(/Showing \d+ of 13 recipes/i)).toBeVisible();
    const copy = page.getByRole('button', { name: /Copy recipe: Run with strict cgroup v2 limits/i }).first();
    await copy.click();
    await expect(copy).toContainText('Copied');
  });

  test('mobile navigation opens and reaches breakdown tickets', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/devops/dockercosmos', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.locator('#dockercosmos-mobile-nav')).toBeVisible();
    await page.locator('#dockercosmos-mobile-nav').getByRole('link', { name: /Breakdowns/i }).click();
    await expect(page).toHaveURL(/\/devops\/dockercosmos\/problems$/);
  });

  test('key pages have no serious or critical axe violations in dark and light themes', async ({ page }) => {
    test.setTimeout(240_000);
    for (const path of DOCKER_AXE_ROUTES) {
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
