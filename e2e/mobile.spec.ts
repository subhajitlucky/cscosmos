import { livePaths, withLiveTopics } from './live-routes';
import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});

const MOBILE_ROUTES = [
  { name: 'home', path: '/' },
  { name: 'topics', path: '/topics' },
  { name: 'atlas', path: '/atlas' },
  { name: 'calibration', path: '/calibrate' },
  { name: 'guided tutor', path: '/tutor' },
  { name: 'topic blueprint', path: '/dsa/red-black-tree-balancing-rules' },
  { name: 'webprotocols home', path: '/fullstack/webprotocols' },
  { name: 'webprotocols lesson', path: '/fullstack/webprotocols/topics/http-semantics' },
  { name: 'webprotocols playground', path: '/fullstack/webprotocols/playground' },
  { name: 'webprotocols problems', path: '/fullstack/webprotocols/problems' },
  { name: 'htmlcosmos home', path: '/fullstack/html-cosmos' },
  { name: 'htmlcosmos learn', path: '/fullstack/html-cosmos/learn' },
  { name: 'htmlcosmos lesson', path: '/fullstack/html-cosmos/learn/section' },
  { name: 'htmlcosmos box model', path: '/fullstack/html-cosmos/learn/box-model' },
  { name: 'htmlcosmos playground', path: '/fullstack/html-cosmos/playground' },
  { name: 'htmlcosmos problems', path: '/fullstack/html-cosmos/problems' },
  { name: 'htmlcosmos challenge', path: '/fullstack/html-cosmos/problems/15' },
  { name: 'memory-allocators home', path: '/corecs/memory-allocators' },
  { name: 'memory-allocators lab', path: '/corecs/memory-allocators/lab' },
  { name: 'memory-allocators lesson', path: '/corecs/memory-allocators/learn/heap-anatomy' },
  { name: 'jsviz home', path: '/fullstack/jsviz' },
  { name: 'jsviz learn', path: '/fullstack/jsviz/learn' },
  { name: 'jsviz topic', path: '/fullstack/jsviz/topic/variables-var-let-const' },
  { name: 'jsviz closures', path: '/fullstack/jsviz/topic/closures-lexical-environment' },
  { name: 'jsviz playground', path: '/fullstack/jsviz/playground' },
  { name: 'digital-logic lab', path: '/corecs/digital-logic/lab' },
  { name: 'computer-architecture lab', path: '/corecs/computer-architecture/lab' },
  { name: 'websecurity lab', path: '/security/websecurity/lab' },
  { name: 'tsviz playground', path: '/fullstack/tsviz/playground' },
  { name: 'css-cosmos home', path: '/fullstack/css-cosmos' },
  { name: 'css-cosmos concepts', path: '/fullstack/css-cosmos/concepts' },
  { name: 'css-cosmos lab', path: '/fullstack/css-cosmos/lab' },
  { name: 'css-cosmos lesson', path: '/fullstack/css-cosmos/topics/flexbox' },
  { name: 'css-cosmos grid lesson', path: '/fullstack/css-cosmos/topics/grid' },
  { name: 'css-cosmos problems', path: '/fullstack/css-cosmos/problems' },
  { name: 'css-cosmos challenge', path: '/fullstack/css-cosmos/problems/1' },
  { name: 'solidityviz playground', path: '/web3/solidityviz/playground' },
] as const;

async function expectNoHorizontalOverflow(page: Page, context = 'page') {
  const metrics = await page.evaluate(() => ({
    documentScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  const scrollWidth = Math.max(metrics.documentScrollWidth, metrics.bodyScrollWidth);
  expect(
    scrollWidth,
    `${context} should not overflow horizontally at 390px (scrollWidth ${scrollWidth}, innerWidth ${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function expectUsableControl(
  locator: Locator,
  options: { minHeight?: number; square?: boolean } = {},
) {
  const { minHeight = 40, square = false } = options;
  await locator.scrollIntoViewIfNeeded();
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  const viewport = locator.page().viewportSize();
  expect(box, 'control should have a layout box').not.toBeNull();
  expect(box!.height, 'control should be tall enough to tap').toBeGreaterThanOrEqual(minHeight);
  if (square) {
    expect(box!.width, 'icon control should be wide enough to tap').toBeGreaterThanOrEqual(minHeight);
  }
  expect(box!.x, 'control should not be clipped on the left').toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width, 'control should not be clipped on the right').toBeLessThanOrEqual(
    (viewport?.width ?? 390) + 1,
  );
}

test.describe('mobile layout at 390x844', () => {
  for (const route of withLiveTopics(MOBILE_ROUTES)) {
    test(`${route.name} (${route.path}) has no horizontal document overflow`, async ({ page }) => {
      const response = await page.goto(route.path, { waitUntil: 'load' });
      expect(response?.status()).toBe(200);
      if (livePaths.has(route.path)) {
        await expect(page.locator('main')).toHaveCount(1);
        await expect(page.locator('h1')).toHaveCount(1);
        expect(new URL(page.url()).pathname).toBe(route.path);
      }
      await expect(page.locator('h1').first()).toBeVisible();
      await page.waitForTimeout(250);
      await expectNoHorizontalOverflow(page, route.path);
    });
  }

  test('memory-allocators home keeps primary actions tappable and in view', async ({ page }) => {
    await page.goto('/corecs/memory-allocators', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /The heap, opened up/i }),
    ).toBeVisible();

    await expectUsableControl(page.getByRole('link', { name: /Start studying/i }));
    await expectUsableControl(page.getByRole('link', { name: /Open the lab/i }));
  });

  test('memory-allocators lab tabs and step controls work on mobile', async ({ page }) => {
    await page.goto('/corecs/memory-allocators/lab', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Carve it\. Fragment it\. mmap it/i }),
    ).toBeVisible();

    const next = page.getByRole('button', { name: 'Next operation' });
    await expectUsableControl(next, { square: true });
    await expectUsableControl(page.getByRole('button', { name: 'Play' }));
    await next.click();
    await expect(page.getByText(/malloc\(A, 6u\)/).first()).toBeVisible();

    await page.getByRole('button', { name: /Allocator Path/i }).click();
    await expect(page.getByText(/Routing ladder \(first hit wins\)/i)).toBeVisible();
    await expectUsableControl(page.getByLabel('Request size'));
    await expectNoHorizontalOverflow(page, 'memory lab path tab');

    await page.getByRole('button', { name: /Threshold/i }).click();
    await expect(page.getByText(/arena cap = 8/)).toBeVisible();
    await expectUsableControl(page.getByLabel('Thread count'));
    await expectUsableControl(page.getByLabel('Core count'));
    await expectNoHorizontalOverflow(page, 'memory lab threshold tab');
  });

  test('memory-allocators lesson quiz and embedded lab are usable on mobile', async ({ page }) => {
    await page.goto('/corecs/memory-allocators/learn/heap-anatomy', { waitUntil: 'load' });
    await expect(page.locator('h1').first()).toBeVisible();

    const quiz = page.locator('section').filter({ hasText: 'Quick check' }).last();
    const firstOption = quiz.locator('button').first();
    await expectUsableControl(firstOption);
    await firstOption.click();

    const embeddedNext = page.getByRole('button', { name: 'Next operation' });
    await expectUsableControl(embeddedNext, { square: true });
    await embeddedNext.click();
    await expect(page.getByText(/malloc\(A, 6u\)/).first()).toBeVisible();
  });

  test('digital-logic lab gates, tabs and K-map cells work on mobile', async ({ page }) => {
    await page.goto('/corecs/digital-logic/lab?lab=gates', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Touch the gates/i }),
    ).toBeVisible();

    const xorGate = page.getByRole('button', { name: 'XOR ⊕' });
    await expectUsableControl(xorGate);
    await xorGate.click();
    await expect(page.getByText('XOR ⊕ = 1')).toBeVisible();

    const toggleB = page.getByRole('button', { name: /^B = 0$/ });
    await expectUsableControl(toggleB);
    await toggleB.click();
    await expect(page.getByText('XOR ⊕ = 0')).toBeVisible();

    await page.getByRole('button', { name: /Karnaugh Minimizer/i }).click();
    await expect(page.getByText(/Minimal SOP/i).first()).toBeVisible();
    const minterm = page.getByRole('button', { name: /minterm 0, value 0/i });
    await expectUsableControl(minterm);
    await minterm.click();
    await expect(page.getByRole('button', { name: /minterm 0, value 1/i })).toBeVisible();
    await expectNoHorizontalOverflow(page, 'digital logic karnaugh tab');
  });

  test('computer-architecture lab steps pipeline and switches tabs on mobile', async ({ page }) => {
    await page.goto('/corecs/computer-architecture/lab?lab=pipeline', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Run the pipeline/i }),
    ).toBeVisible();
    await expect(page.getByText(/cycle 1\/8/)).toBeVisible();

    const next = page.getByRole('button', { name: 'Next cycle' });
    await expectUsableControl(next, { square: true });
    await next.click();
    await expect(page.getByText(/cycle 2\/8/)).toBeVisible();

    await page.getByRole('button', { name: /Cache Simulator/i }).click();
    await expect(page.getByText('hit rate').first()).toBeVisible();
    await expectNoHorizontalOverflow(page, 'architecture cache tab');
  });

  test('jsviz mobile menu and playground Run Code are tappable and usable', async ({ page }) => {
    await page.goto('/fullstack/jsviz', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Learn JavaScript by seeing how it runs/i }),
    ).toBeVisible();

    const menuButton = page.getByRole('button', { name: /Open navigation menu/i });
    await expectUsableControl(menuButton, { square: true });
    await menuButton.click();
    const mobileNav = page.locator('#jsviz-mobile-nav');
    await expect(mobileNav).toBeVisible();
    await expectUsableControl(mobileNav.getByRole('link', { name: 'Practice' }));
    await expectNoHorizontalOverflow(page, 'jsviz mobile nav');

    await page.goto('/fullstack/jsviz/playground', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /JS_PLAYGROUND/i }),
    ).toBeVisible();
    const runButton = page.getByRole('button', { name: /Run Code/i });
    await expectUsableControl(runButton);
    await runButton.click();
    await expect(page.getByText('Hello, JS_VIZ!')).toBeVisible({ timeout: 10_000 });
    await expectNoHorizontalOverflow(page, 'jsviz playground');
  });

  test('tsviz playground wraps controls and can run the sample on mobile', async ({ page }) => {
    await page.goto('/fullstack/tsviz/playground', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /TypeScript Playground/i }),
    ).toBeVisible();

    const runButton = page.getByRole('button', { name: /^Run$/ });
    await expectUsableControl(runButton);
    await runButton.click();
    await expect(page.getByText('Success', { exact: true })).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalOverflow(page, 'tsviz playground');
  });

  test('css-cosmos lab presets and viewport controls are usable on mobile', async ({ page }) => {
    await page.goto('/fullstack/css-cosmos/lab', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Interactive CSS Sandbox/i }),
    ).toBeVisible();

    await expectUsableControl(page.getByRole('button', { name: /^Reset$/ }).first());

    const preset = page.getByRole('button', { name: /Fluid clamp/i });
    await expectUsableControl(preset);
    await preset.click();
    await expect(page.getByText(/Simulated Stage Width/i)).toBeVisible();

    const viewportButton = page.getByRole('button', { name: /375px/ }).first();
    await expectUsableControl(viewportButton);
    await viewportButton.click();
    await expect(page.getByTitle('CSS Tinker Sandbox')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'css lab 375px preview');
  });

  test('websecurity lab tabs switch content on mobile', async ({ page }) => {
    await page.goto('/security/websecurity/lab', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Interactive Web Security Lab/i }),
    ).toBeVisible();

    await page.getByRole('button', { name: /CORS Preflight Matrix/i }).click();
    await expect(page.getByText('Client Request Parameters')).toBeVisible();

    await page.getByRole('button', { name: /XSS Sanitization Sandbox/i }).click();
    await expect(page.getByText(/XSS Payload Injector/i)).toBeVisible();
    await expectNoHorizontalOverflow(page, 'websecurity xss tab');
  });

  test('solidityviz playground editor keeps a usable height on mobile', async ({ page }) => {
    await page.goto('/web3/solidityviz/playground', { waitUntil: 'load' });
    await expect(
      page.getByRole('heading', { level: 1, name: /EVM Playground/i }),
    ).toBeVisible();

    const editor = page.locator('.monaco-editor').first();
    await expect(editor).toBeVisible({ timeout: 15_000 });
    const box = await editor.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(200);
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
    await expectNoHorizontalOverflow(page, 'solidityviz playground');
  });
});
