'use client';

import { useEffect, useState } from 'react';
import { List } from 'lucide-react';

export interface LessonTocItem {
  id: string;
  label: string;
}

export function LessonToc({ items, ariaLabel = 'On this page' }: { items: LessonTocItem[]; ariaLabel?: string }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '');

  useEffect(() => {
    if (items.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-110px 0px -70% 0px', threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    setActiveId(items[0]?.id ?? '');
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav aria-label={ariaLabel} className="rounded-2xl border border-border bg-card p-4">
      <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        <List className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        On this page
      </p>
      <ul className="mt-3 max-h-[calc(100vh-14rem)] space-y-0.5 overflow-y-auto pr-1">
        {items.map((item) => {
          const active = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={active ? 'location' : undefined}
                className={`block rounded-lg border-l-2 px-2.5 py-1.5 text-[12px] leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'border-primary bg-primary/10 font-bold text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
