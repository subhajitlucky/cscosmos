export const JSVIZ_CANONICAL_BASE = '/fullstack/jsviz';
export const JSVIZ_TOPIC_SLUG = 'jsviz';
export const JSVIZ_TOPIC_NAME = 'JavaScript Visualizer';
export const JSVIZ_TOPIC_DOMAIN = 'fullstack';

export function getJsvizBase(pathname: string | null | undefined): string {
  return (pathname || '').startsWith(JSVIZ_CANONICAL_BASE) ? JSVIZ_CANONICAL_BASE : '/jsviz';
}
