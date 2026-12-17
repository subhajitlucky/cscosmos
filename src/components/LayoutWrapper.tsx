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
  '/rustviz',
  '/solidityviz',
  '/sqlcosmos',
  '/stringalgoviz',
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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:border focus:border-border focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg"
      >
        Skip to content
      </a>
      {!isSelfContained && <Navbar />}
      {!isEmbed && <GlobalSearch />}
      {showEngineWayfinder && <EngineWayfinder />}
      <main
        id="main"
        data-engine-wayfinder={showEngineWayfinder ? 'true' : undefined}
        className={cn('flex-1', !isSelfContained && 'site-main')}
      >
        {children}
      </main>
      {!isSelfContained && <Footer />}
      {!isEmbed && !isTutorPage && <TutorDock />}
    </>
  );
}
