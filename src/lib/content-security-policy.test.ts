import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy } from './content-security-policy';
import { unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import nextConfig from '../../next.config';

describe('buildContentSecurityPolicy', () => {
  it('allows only same-origin framing on app pages', () => {
    const csp = buildContentSecurityPolicy('/tutor');
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).not.toContain('frame-ancestors *');
  });

  it('allows cross-origin framing for /embed and nested embed paths only', () => {
    expect(buildContentSecurityPolicy('/embed')).toContain('frame-ancestors *');
    expect(buildContentSecurityPolicy('/embed/topic/solidityviz')).toContain(
      'frame-ancestors *',
    );
    expect(buildContentSecurityPolicy('/embedding')).toContain("frame-ancestors 'self'");
  });

  it('no longer trusts third-party script or font CDNs', () => {
    const csp = buildContentSecurityPolicy('/');
    expect(csp).not.toContain('cdn.jsdelivr.net');
    expect(csp).not.toContain('binaries.soliditylang.org');
    expect(csp).not.toContain('fonts.googleapis.com');
    expect(csp).not.toContain('fonts.gstatic.com');
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
  });

  it('keeps required production and analytics origins with a narrow connect-src', () => {
    const csp = buildContentSecurityPolicy('/');
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'");
    expect(csp).toContain('https://va.vercel-scripts.com');
    expect(csp).toContain('https://vitals.vercel-insights.com');
    expect(csp).toContain("connect-src 'self' https:");
    expect(csp).not.toContain(' http:');
    expect(csp).not.toContain(' ws:');
    expect(csp).toContain("frame-src 'self' blob: data:");
    expect(csp).toContain("worker-src 'self' blob:");
  });
});


describe('static CSP routing in next.config', () => {
  it.each(['/', '/tutor', '/login', '/progress', '/certificate/example', '/embedding', '/api/auth/me', '/nextjs/caching'])('preserves same-origin framing for %s', async (pathname) => {
    const response = await unstable_getResponseFromNextConfig({ url: `https://example.com${pathname}`, nextConfig });
    expect(response.headers.get('Content-Security-Policy')).toBe(buildContentSecurityPolicy('/'));
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it.each(['/embed', '/embed/', '/embed/topic/solidityviz'])('preserves only the explicit embed policy for %s', async (pathname) => {
    const response = await unstable_getResponseFromNextConfig({ url: `https://example.com${pathname}`, nextConfig });
    expect(response.headers.get('Content-Security-Policy')).toBe(buildContentSecurityPolicy('/embed'));
    expect(response.headers.has('X-Frame-Options')).toBe(false);
  });

  it.each(['/_next/static/chunk.js', '/_next/image', '/favicon.ico'])('preserves asset exclusions for %s', async (pathname) => {
    const response = await unstable_getResponseFromNextConfig({ url: `https://example.com${pathname}`, nextConfig });
    expect(response.headers.has('Content-Security-Policy')).toBe(false);
  });

  it.each(['/login', '/progress', '/certificate/example'])('retains explicit frame denial on %s', async (pathname) => {
    const response = await unstable_getResponseFromNextConfig({ url: `https://example.com${pathname}`, nextConfig });
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
  });
});
