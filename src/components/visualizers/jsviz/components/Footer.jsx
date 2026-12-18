'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Braces, ExternalLink, Github } from 'lucide-react';
import { getJsvizBase } from '../constants';
import { topics } from '../data/topics';
import { problems } from '../data/problems';

const Footer = () => {
  const pathname = usePathname() || '';
  const base = getJsvizBase(pathname);
  const totalConcepts = topics.reduce((sum, module) => sum + module.items.length, 0);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border bg-card text-foreground">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-lime-300">
              <Braces className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="jsviz-mono">
              <p className="text-lg font-bold leading-tight tracking-tight">
                JS<span className="text-primary">Viz</span>
              </p>
              <p className="text-[10px] font-medium text-muted-foreground">// javascript runtime</p>
            </div>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {totalConcepts} JavaScript concepts across {topics.length} modules, an interactive playground for the event loop and V8 garbage collection, and {problems.length} coding challenges. Free and natively part of CSCosmos.
          </p>
          <Link
            href="/topics"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft size={12} aria-hidden="true" />
            CSCosmos topics
          </Link>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Curriculum</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/learn`}>All {totalConcepts} concepts</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/topic/variables-var-let-const`}>Variables: var, let &amp; const</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/topic/closures-lexical-environment`}>Closures &amp; lexical scope</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/topic/event-loop-javascript-concurrency-model`}>Event loop &amp; microtasks</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/topic/javascript-engine-architecture-execution`}>Engine architecture</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Hands-on &amp; practice</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/learn`}>Concept library</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/playground`}>JS playground &amp; simulators</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href={`${base}/practice`}>{problems.length} practice challenges</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href="/fullstack/html-cosmos">HTMLCosmos engine</Link></li>
            <li><Link className="transition-colors hover:text-foreground" href="/fullstack/css-cosmos">CSS Visualizer engine</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Standards &amp; source</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <a href="https://tc39.es/ecma262/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                ECMAScript specification
                <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                MDN JavaScript guide
                <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href="https://github.com/subhajitlucky/cscosmos" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                <Github size={13} aria-hidden="true" /> CSCosmos on GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>© {currentYear} <span className="font-semibold text-foreground">CSCosmos</span>. Free computer science education.</p>
          <p className="font-mono">{totalConcepts} concepts · {topics.length} modules · {problems.length} challenges</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
