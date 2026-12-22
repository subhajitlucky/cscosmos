'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { GlobalSearch } from './GlobalSearch';
import { EngineWayfinder } from './EngineWayfinder';
import { TutorDock } from './TutorDock';
import { cn } from '../lib/utils';

// Sub-sites that manage their own autonomous navigation and footer
// (with built-in CSCosmos back button, breadcrumbs, and sub-routes)
const SELF_CONTAINED_SUBSITE_ROUTES = new Set([
  '/aicosmos',
  '/ml-ai-engineering',
  '/aimathviz',
  '/apiviz',
  '/arrayviz',
  '/authviz',
  '/blockchainviz',
  '/browseruniverse',
  '/c-programming',
  '/cloudcosmos',
  '/consensusviz',
  '/crossplatformviz',
  '/cryptviz',
  '/css-cosmos',
  '/dbms',
  '/fundamentals-of-it',
  '/dockercosmos',
  '/evminternals',
  '/fastapicosmos',
  '/gitcosmos',
  '/golangviz',
  '/html-cosmos',
  '/jsviz',
  '/k8scosmos',
  '/lldcosmos',
  '/loadbalancing',
  '/merkletreeviz',
  '/microservicesviz',
  '/mongocosmos',
  '/mqviz',
  '/nextjscosmos',
  '/nodecosmos',
  '/operating-systems',
  '/patriciatrie',
  '/program-cosmos',
  '/ptopblockchain',
  '/reactcosmos',
  '/redisviz',
  '/rustviz',
  '/solidityviz',
  '/sqlcosmos',
  '/stringalgoviz',
  '/supplychain',
  '/sveltecosmos',
  '/synccosmos',
  '/systemdesignviz',
  '/tailwindcosmos',
  '/tsviz',
  '/vuecosmos',
  '/wasmcosmos',
  '/webprotocols',
  '/websecurity',
  '/xrcosmos',
  '/digital-logic',
  '/computer-architecture',
  '/memory-allocators',
]);

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const segments = pathname ? pathname.split('/').filter(Boolean) : [];
  const isSelfContained = segments.some((seg) =>
    SELF_CONTAINED_SUBSITE_ROUTES.has(`/${seg}`)
  );
  const isEmbed =
    pathname === '/embed' || (pathname?.startsWith('/embed/') ?? false);
  const isTutorPage =
    pathname === '/tutor' || (pathname?.startsWith('/tutor/') ?? false);
  const showEngineWayfinder = isSelfContained && !isEmbed;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--csc-accent)] focus:px-5 focus:py-2.5 focus:text-sm focus:font-bold focus:text-[var(--csc-accent-ink)] focus:shadow-lg"
      >
        Skip to content
      </a>
      {!isSelfContained && <Navbar />}
      {!isEmbed && <GlobalSearch />}
      {showEngineWayfinder && <EngineWayfinder />}
      {isSelfContained ? (
        // Self-contained engines own their <main> landmark. Keeping the outer
        // wrapper as a plain container prevents nested <main> elements while
        // preserving the #main skip-link target.
        <div
          id="main"
          data-engine-wayfinder={showEngineWayfinder ? 'true' : undefined}
          className="flex-1"
        >
          {children}
        </div>
      ) : (
        <main id="main" className={cn('flex-1', 'site-main')}>
          {children}
        </main>
      )}
      {!isSelfContained && <Footer />}
      {!isEmbed && !isTutorPage && <TutorDock />}
    </>
  );
}
