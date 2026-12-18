'use client';

import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { CSS_CURRICULUM } from '../../data/curriculum';
import { cssProblems } from '../../data/problems';

const BASE = '/fullstack/css-cosmos';

const Footer = () => {
  const quickLinks = CSS_CURRICULUM.slice(0, 6);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border bg-card text-foreground">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 grid-cols-2 gap-0.5 rounded-2xl bg-slate-950 p-1.5" aria-hidden="true">
              <span className="rounded-sm bg-amber-300" />
              <span className="rounded-sm bg-rose-500" />
              <span className="rounded-sm bg-emerald-400" />
              <span className="rounded-sm bg-indigo-400" />
            </span>
            <div>
              <p className="csscosmos-display text-lg font-extrabold leading-tight tracking-tight">
                CSS<span className="text-primary">Cosmos</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">CSS Universe</p>
            </div>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {CSS_CURRICULUM.length} guided CSS concepts with plain-English explanations, editable live previews, and {cssProblems.length} hands-on challenges. Free and natively part of CSCosmos.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/topics"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft size={12} aria-hidden="true" />
              CSCosmos topics
            </Link>
            <Link
              href="/fullstack"
              className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Full Stack hub
            </Link>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Popular topics</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            {quickLinks.map((topic) => (
              <li key={topic.path}>
                <Link className="transition-colors hover:text-foreground" href={`${BASE}/topics${topic.path}`}>
                  {topic.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Hands-on &amp; practice</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <Link className="transition-colors hover:text-foreground" href={`${BASE}/concepts`}>
                All {CSS_CURRICULUM.length} concepts
              </Link>
            </li>
            <li>
              <Link className="transition-colors hover:text-foreground" href={`${BASE}/lab`}>
                CSS Tinker Lab
              </Link>
            </li>
            <li>
              <Link className="transition-colors hover:text-foreground" href={`${BASE}/problems`}>
                {cssProblems.length} CSS challenges
              </Link>
            </li>
            <li>
              <Link className="transition-colors hover:text-foreground" href={`${BASE}/topics/flexbox`}>
                Flexbox lesson
              </Link>
            </li>
            <li>
              <Link className="transition-colors hover:text-foreground" href={`${BASE}/topics/grid`}>
                CSS Grid lesson
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Standards &amp; related</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <a
                href="https://developer.mozilla.org/en-US/docs/Web/CSS"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                MDN CSS documentation
                <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://www.w3.org/Style/CSS/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                W3C CSS standards
                <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <Link className="transition-colors hover:text-foreground" href="/fullstack/html-cosmos">
                HTMLCosmos engine
              </Link>
            </li>
            <li>
              <Link className="transition-colors hover:text-foreground" href="/fullstack/jsviz">
                JavaScript Runtime engine
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {currentYear} <span className="font-semibold text-foreground">CSCosmos</span>. Free computer science education.
          </p>
          <p className="font-mono">{CSS_CURRICULUM.length} concepts · {cssProblems.length} challenges · Free</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
