'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Gauge } from 'lucide-react';
import { DOMAIN_LABELS } from '@/lib/catalog';
import {
  PLACEMENT_EVENT,
  PLACEMENT_STORAGE_KEY,
  readPlacementResult,
  type PlacementResult,
} from '@/lib/placement';

export function PlacementCard() {
  const [saved, setSaved] = useState<PlacementResult | null>(null);

  useEffect(() => {
    const sync = () => setSaved(readPlacementResult());
    sync();
    window.addEventListener(PLACEMENT_EVENT, sync);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PLACEMENT_STORAGE_KEY) sync();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PLACEMENT_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const focusLabel = saved?.focusDomain ? DOMAIN_LABELS[saved.focusDomain] : null;

  return (
    <article className="csc-surface flex h-full flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between md:col-span-2 xl:col-span-1">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--csc-accent-2)_35%,transparent)] bg-[color-mix(in_srgb,var(--csc-accent-2)_14%,transparent)] text-[var(--csc-accent-2)]">
          <Gauge className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[var(--csc-muted)]">
            {saved ? `Calibrated · ${saved.level}` : 'Placement scan'}
          </p>
          <p className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-foreground">
            {saved
              ? `${saved.score}% weighted signal${focusLabel ? ` · focus on ${focusLabel}` : ''}`
              : 'Map your level and build a real starting path'}
          </p>
          <p className="mt-1 text-xs text-[var(--csc-muted)]">
            {saved ? 'Saved on this device · adaptive scan' : '8 adaptive questions · 60 seconds'}
          </p>
        </div>
      </div>
      <Link
        href="/calibrate"
        className="csc-btn csc-btn-ghost h-10 min-h-0 shrink-0 px-4 text-xs"
      >
        {saved ? 'Review scan' : 'Start scan'}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </article>
  );
}
