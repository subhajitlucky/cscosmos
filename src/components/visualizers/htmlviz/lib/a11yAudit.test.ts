import { describe, expect, it } from 'vitest';
import { auditHtml, STARTER_CHECK_COUNT } from './a11yAudit';

const GOOD_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Accessible starter</title>
</head>
<body>
  <main>
    <h1>Welcome</h1>
    <img src="chart.png" alt="Revenue rose 20% in June">
    <img src="divider.svg" alt="">
    <label for="email">Email</label>
    <input id="email" name="email" type="email">
    <label>
      <input type="checkbox" name="terms"> I accept the terms
    </label>
    <input type="hidden" name="token" value="abc">
    <input type="submit" value="Send">
    <button type="button" aria-label="Close">×</button>
    <label for="plan">Plan</label>
    <select id="plan" name="plan"><option>Team</option></select>
    <label for="notes">Notes</label>
    <textarea id="notes" name="notes"></textarea>
  </main>
</body>
</html>`;

describe('auditHtml', () => {
  it('passes all starter checks for accessible markup', () => {
    const result = auditHtml(GOOD_HTML);
    expect(result.issues).toEqual([]);
    expect(result.score).toBe(100);
    expect(result.checksPassed).toBe(STARTER_CHECK_COUNT);
    expect(result.checksTotal).toBe(STARTER_CHECK_COUNT);
  });

  it('reports missing doctype, language, title, and h1', () => {
    const result = auditHtml('<div>Hello</div>');
    const rules = result.issues.map((issue) => issue.rule).sort();
    expect(rules).toEqual(['doctype', 'h1', 'lang', 'title']);
    expect(result.checksPassed).toBe(2);
    expect(result.score).toBe(60);
  });

  it('accepts an empty alt for decorative images but flags missing alt', () => {
    expect(auditHtml(GOOD_HTML.replace('alt=""', '')).issues.map((issue) => issue.rule)).toEqual(['img-alt']);
    const missingAlt = auditHtml(GOOD_HTML.replace('alt="Revenue rose 20% in June"', ''));
    expect(missingAlt.issues).toHaveLength(1);
    expect(missingAlt.issues[0].severity).toBe('error');
    expect(missingAlt.score).toBe(80);
  });

  it('requires a programmatic label for inputs, selects, and textareas', () => {
    const unlabeled = GOOD_HTML
      .replace('<label for="email">Email</label>', '')
      .replace('<input id="email" name="email" type="email">', '<input id="email" name="email" type="email" placeholder="Email">');
    const result = auditHtml(unlabeled);
    expect(result.issues.map((issue) => issue.rule)).toEqual(['control-label']);
    expect(result.issues[0].title).toContain('input');

    const wrappedRemoved = GOOD_HTML.replace('<label>\n      <input type="checkbox" name="terms"> I accept the terms\n    </label>', '<input type="checkbox" name="terms">');
    expect(auditHtml(wrappedRemoved).issues.map((issue) => issue.rule)).toEqual(['control-label']);
  });

  it('accepts aria-label and aria-labelledby without a visible label', () => {
    const ariaLabel = GOOD_HTML.replace('<label for="email">Email</label>', '').replace(
      '<input id="email" name="email" type="email">',
      '<input id="email" name="email" type="email" aria-label="Email address">',
    );
    expect(auditHtml(ariaLabel).issues).toEqual([]);

    const ariaLabelledBy = GOOD_HTML.replace('<label for="email">Email</label>', '<span id="email-label">Email address</span>').replace(
      '<input id="email" name="email" type="email">',
      '<input id="email" name="email" type="email" aria-labelledby="email-label">',
    );
    expect(auditHtml(ariaLabelledBy).issues).toEqual([]);
  });

  it('flags multiple unlabeled controls individually and respects quoted for attributes', () => {
    const markup = `<!DOCTYPE html><html lang="en"><head><title>Test</title></head><body><main><h1>Hi</h1>
      <label for='first'>First</label><input id="first" type="text">
      <input type="text"><textarea name="notes"></textarea>
    </main></body></html>`;
    const result = auditHtml(markup);
    expect(result.issues.filter((issue) => issue.rule === 'control-label')).toHaveLength(2);
  });

  it('treats an empty title as missing', () => {
    const result = auditHtml(GOOD_HTML.replace('<title>Accessible starter</title>', '<title>   </title>'));
    expect(result.issues.map((issue) => issue.rule)).toEqual(['title']);
  });
});
