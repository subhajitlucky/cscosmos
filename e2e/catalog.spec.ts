import { expect, test } from '@playwright/test';
import { topics } from '../src/data/topics';
import { livePaths } from './live-routes';

test('live filter combines with concept search and clears back to the whole catalog', async ({ page }) => {
  await page.goto('/topics');
  const live = page.getByRole('checkbox', { name: 'Live topics only' });
  const search = page.getByRole('searchbox', { name: 'Search all topics' });
  const links = page.getByRole('list', { name: 'Topics', exact: true }).getByRole('link');
  await live.check();
  await expect(links).toHaveCount(livePaths.size);
  expect(await links.evaluateAll(items => items.map(item => item.getAttribute('href')))).toEqual([...livePaths]);
  await search.fill('ETag');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', '/fullstack/webprotocols');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(live).not.toBeChecked();
  await expect(search).toHaveValue('');
  await expect(links).toHaveCount(topics.length);
});
