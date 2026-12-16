import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Cpu,
  Github,
  Heart,
  Search,
} from 'lucide-react';
import { siteConfig } from '@/config/site';

interface TrustStripProps {
  totalTopics: number;
  liveTopics: number;
  indexedItems: number;
}

export function TrustStrip({
  totalTopics,
  liveTopics,
  indexedItems,
}: TrustStripProps) {
  const formattedTopics = totalTopics.toLocaleString('en-US');
  const formattedLive = liveTopics.toLocaleString('en-US');
  const formattedIndexed = indexedItems.toLocaleString('en-US');

  return (
    <section
      aria-label="CSCosmos facts and resources"
      className="rounded-2xl border border-border/80 bg-card/60 px-4 py-3.5 shadow-sm sm:px-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <li>
            <Link
              href="/topics"
              className="group inline-flex items-center gap-1.5 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-ring"
            >
              <BookOpen
                className="h-3.5 w-3.5 shrink-0 text-foreground transition-colors group-hover:text-primary"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-foreground">
                  {formattedTopics}
                </strong>{' '}
                topics
              </span>
            </Link>
          </li>
          <li className="flex items-center gap-1.5 text-muted-foreground">
            <Cpu
              className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-foreground">
                {formattedLive}
              </strong>{' '}
              live engines
            </span>
          </li>
          <li className="flex items-center gap-1.5 text-muted-foreground">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-foreground"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-foreground">
                {formattedIndexed}
              </strong>{' '}
              indexed items
            </span>
          </li>
        </ul>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-800 dark:text-emerald-300">
            <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
            Free forever
          </span>
          <Link
            href="/developers"
            className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-ring"
          >
            Developer API
          </Link>
          <Link
            href="/about"
            className="rounded-md text-muted-foreground transition-colors hover:text-foreground focus-ring"
          >
            About
          </Link>
          <a
            href={siteConfig.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-ring"
          >
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open source</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
