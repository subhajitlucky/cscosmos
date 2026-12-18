import { describe, expect, it } from 'vitest';
import { buildCssPreviewDocument } from './cssPreview';

describe('buildCssPreviewDocument', () => {
  it('wraps lesson HTML and CSS in a complete, language-tagged document', () => {
    const doc = buildCssPreviewDocument('<h1>Hello</h1>', 'h1 { color: teal; }');

    expect(doc.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(doc).toContain('<html lang="en">');
    expect(doc).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(doc).toContain('<h1>Hello</h1>');
    expect(doc).toContain('h1 { color: teal; }');
    expect(doc.indexOf('h1 { color: teal; }')).toBeLessThan(doc.indexOf('</head>'));
    expect(doc.indexOf('<h1>Hello</h1>')).toBeGreaterThan(doc.indexOf('<body>'));
  });

  it('keeps a minimal baseline so box-model lessons use real browser defaults', () => {
    const doc = buildCssPreviewDocument('<div class="box">Box</div>', '.box { padding: 12px; }');

    expect(doc).toContain('font-family: system-ui');
    expect(doc).toContain('padding: 24px');
    expect(doc).not.toContain('box-sizing: border-box');
  });
});
