import { expect, test } from '@playwright/test';

// Exercise the actual HTTP response from a production build, not just the rule
// parser. Public, authentication and embed pages must retain their policies.
for (const pathname of ['/', '/login', '/fullstack/webprotocols', '/api/topics']) {
  test(`normal response retains CSP: ${pathname}`, async ({ request }) => {
    const response = await request.get(pathname);
    expect(response.ok()).toBe(true);
    const headers = response.headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'self'");
    expect(headers['content-security-policy']).toContain("object-src 'none'");
    expect(headers['content-security-policy']).not.toContain('frame-ancestors *');
    expect(headers['x-content-type-options']).toBe('nosniff');
    if (pathname === '/login') expect(headers['x-frame-options']).toBe('DENY');
    expect(response.headersArray().filter(({ name }) => name.toLowerCase() === 'content-security-policy')).toHaveLength(1);
  });
}

test('explicit embed remains externally frameable', async ({ request }) => {
  const response = await request.get('/embed/topic/solidityviz');
  expect(response.ok()).toBe(true);
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain('frame-ancestors *');
  expect(headers['content-security-policy']).toContain("object-src 'none'");
  expect(headers['x-frame-options']).toBeUndefined();
  expect(response.headersArray().filter(({ name }) => name.toLowerCase() === 'content-security-policy')).toHaveLength(1);
});
