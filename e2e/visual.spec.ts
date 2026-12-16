import { expect, test, type Locator, type Page } from '@playwright/test';

const STABLE_ROUTES = [
  { name: 'topics', path: '/topics', maskCounters: false },
  { name: 'memory-allocators', path: '/corecs/memory-allocators', maskCounters: true },
  { name: 'jsviz', path: '/fullstack/jsviz', maskCounters: false },
] as const;

const DISABLE_MOTION_CSS = `
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    transition-delay: 0ms !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
`;

async function prepareStablePage(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.addInitScript(() => {
    try {
      window.localStorage.clear();
      window.localStorage.setItem('cscosmos-ui-theme', 'dark');
    } catch {
      // Ignore storage errors; screenshots still use the default theme.
    }
  });

  await page.goto(path, { waitUntil: 'load' });
  await page.addStyleTag({ content: DISABLE_MOTION_CSS });
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

test.describe('visual regression', () => {
  for (const route of STABLE_ROUTES) {
    test(`${route.name} page matches its snapshot`, async ({ page }) => {
      await prepareStablePage(page, route.path);
      const masks: Locator[] = [];

      if (route.maskCounters) {
        // Count-up stat values are the only client-timed content on this page.
        const counters = page.locator('.tabular-nums');
        await expect(counters.first()).toBeVisible();
        masks.push(counters);
      }

      await expect(page).toHaveScreenshot(`${route.name}-dark.png`, {
        animations: 'disabled',
        caret: 'hide',
        scale: 'css',
        maxDiffPixelRatio: 0.01,
        mask: masks,
      });
    });
  }
});
