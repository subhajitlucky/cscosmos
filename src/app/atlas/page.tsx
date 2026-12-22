import type { Metadata } from 'next';
import { Orbit } from 'lucide-react';
import { SkillAtlas } from '@/components/learning/SkillAtlas';
import { getCatalog } from '@/lib/catalog-server';

export const metadata: Metadata = {
  title: 'Skill Atlas - CSCosmos',
  description:
    'Explore the CSCosmos curriculum as an interactive knowledge graph: 253 computer science modules across 8 disciplines with prerequisites, connected live lessons, progress rings, and generated paths.',
  alternates: { canonical: '/atlas' },
};

export default function AtlasPage() {
  const catalog = getCatalog();
  return (
    <div className="csc-page">
      <header className="pb-8 sm:pb-10">
        <p className="csc-kicker csc-rise">
          <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
          Skill atlas
        </p>
        <h1 className="csc-page-title csc-rise csc-rise-1 mt-5 max-w-4xl">
          The whole curriculum,{' '}
          <span className="font-serif-accent font-medium italic text-[var(--csc-accent-2)]">
            connected.
          </span>
        </h1>
        <p className="csc-lede csc-rise csc-rise-2 mt-5">
          Every live module and planned blueprint mapped across eight disciplines. Follow
          prerequisite threads, inspect your local progress, and jump from any node into a
          generated path.
        </p>
      </header>
      <div className="csc-rise csc-rise-2">
        <SkillAtlas catalog={catalog} />
      </div>
    </div>
  );
}
