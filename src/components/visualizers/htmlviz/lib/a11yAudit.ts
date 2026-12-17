export type A11yIssueSeverity = 'error' | 'warning';

export interface A11yIssue {
  id: string;
  rule: 'doctype' | 'lang' | 'title' | 'img-alt' | 'control-label' | 'h1';
  severity: A11yIssueSeverity;
  title: string;
  desc: string;
}

export interface A11yAuditResult {
  score: number;
  issues: A11yIssue[];
  checksTotal: number;
  checksPassed: number;
}

export const STARTER_CHECK_COUNT = 6;

function hasAttribute(tag: string, name: string): boolean {
  return new RegExp(`\\b${name}\\s*=`, 'i').test(tag);
}

function getAttribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  if (!match) return null;
  return match[2] ?? match[3] ?? match[4] ?? '';
}

function isWrappedInLabel(code: string, controlIndex: number): boolean {
  const before = code.slice(0, controlIndex);
  const openIndex = before.toLowerCase().lastIndexOf('<label');
  if (openIndex === -1) return false;
  const closeIndex = before.toLowerCase().lastIndexOf('</label>');
  return closeIndex < openIndex;
}

/**
 * Runs six high-signal starter checks on an HTML string.
 *
 * This is deliberately a quick lint, not a WCAG conformance audit: it looks for a
 * doctype, a language on <html>, a document title, alt attributes on images,
 * programmatically associated labels on form controls, and a top-level <h1>.
 */
export function auditHtml(code: string): A11yAuditResult {
  const issues: A11yIssue[] = [];

  if (!/<!doctype\s+html/i.test(code)) {
    issues.push({
      id: 'doctype',
      rule: 'doctype',
      severity: 'warning',
      title: 'Missing <!DOCTYPE html>',
      desc: 'Add <!DOCTYPE html> as the first line so browsers render the page in standards mode instead of quirks mode.',
    });
  }

  const htmlTag = code.match(/<html\b[^>]*>/i)?.[0] ?? '';
  const langValue = getAttribute(htmlTag, 'lang')?.trim();
  if (!htmlTag || !langValue) {
    issues.push({
      id: 'lang',
      rule: 'lang',
      severity: 'warning',
      title: 'Missing lang attribute on <html>',
      desc: 'Set the page language, for example <html lang="en">, so screen readers choose the right pronunciation rules.',
    });
  }

  const titleMatch = code.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!titleMatch || !titleMatch[1].replace(/<[^>]+>/g, '').trim()) {
    issues.push({
      id: 'title',
      rule: 'title',
      severity: 'warning',
      title: 'Missing or empty <title>',
      desc: 'Add a short, unique <title> inside <head> so browser tabs, bookmarks, and search results name the page.',
    });
  }

  const imgTags = code.match(/<img\b[^>]*>/gi) ?? [];
  imgTags.forEach((imgTag, index) => {
    if (!hasAttribute(imgTag, 'alt')) {
      issues.push({
        id: `img-alt-${index}`,
        rule: 'img-alt',
        severity: 'error',
        title: `Image missing alt attribute: ${imgTag.slice(0, 48)}${imgTag.length > 48 ? '…' : ''}`,
        desc: 'Describe what the image conveys, or use alt="" if it is purely decorative.',
      });
    }
  });

  const controlPattern = /<(input|select|textarea)\b[^>]*>/gi;
  let controlMatch: RegExpExecArray | null;
  let controlIndex = 0;
  while ((controlMatch = controlPattern.exec(code)) !== null) {
    const tag = controlMatch[0];
    const element = controlMatch[1].toLowerCase();
    const type = (getAttribute(tag, 'type') ?? '').toLowerCase();
    const skippedInputTypes = new Set(['hidden', 'submit', 'reset', 'button', 'image']);
    if (element === 'input' && skippedInputTypes.has(type)) continue;

    const hasAriaLabel = hasAttribute(tag, 'aria-label') || hasAttribute(tag, 'aria-labelledby');
    const id = getAttribute(tag, 'id');
    const escapedId = id ? id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
    const hasForLabel = Boolean(
      id &&
        new RegExp(`<label\\b[^>]*\\bfor\\s*=\\s*["']?${escapedId}["']?[^>]*>`, 'i').test(code),
    );
    const wrapped = isWrappedInLabel(code, controlMatch.index);

    if (!hasAriaLabel && !hasForLabel && !wrapped) {
      controlIndex += 1;
      issues.push({
        id: `control-label-${controlIndex}`,
        rule: 'control-label',
        severity: 'error',
        title: `Form control missing a label: ${tag.slice(0, 48)}${tag.length > 48 ? '…' : ''}`,
        desc: 'Connect a <label for="id"> to the control’s id, wrap the control in a label, or add aria-label. Placeholder text is not a label.',
      });
    }
  }

  if (!/<h1\b/i.test(code)) {
    issues.push({
      id: 'h1',
      rule: 'h1',
      severity: 'warning',
      title: 'No top-level <h1> heading found',
      desc: 'Give the page one clear <h1> that names its main topic so headings form a readable outline.',
    });
  }

  const penalty = issues.reduce((total, issue) => total + (issue.severity === 'error' ? 20 : 10), 0);
  const failingRules = new Set(issues.map((issue) => issue.rule));
  const checksPassed = STARTER_CHECK_COUNT - failingRules.size;

  return {
    score: Math.max(0, 100 - penalty),
    issues,
    checksTotal: STARTER_CHECK_COUNT,
    checksPassed,
  };
}
