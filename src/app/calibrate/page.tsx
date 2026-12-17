import type { Metadata } from 'next';
import { Gauge } from 'lucide-react';
import { CalibrationExperience } from '@/components/learning/CalibrationExperience';
import { getCatalog } from '@/lib/catalog-server';

export const metadata: Metadata = {
  title: 'Placement Calibration - CSCosmos',
  description:
    'Take a free 60-second adaptive computer science placement scan. Map your strengths across eight disciplines and generate a live starting path — no account or API key required.',
  alternates: { canonical: '/calibrate' },
};

export default function CalibratePage() {
  const catalog = getCatalog();
  return (
    <div className="csc-page">
      <header className="pb-8 sm:pb-10">
        <p className="csc-kicker csc-rise">
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
          Placement calibration
        </p>
        <h1 className="csc-page-title csc-rise csc-rise-1 mt-5 max-w-4xl">
          Know exactly{' '}
          <span className="font-serif-accent font-medium italic text-[var(--csc-accent-2)]">
            where to start.
          </span>
        </h1>
        <p className="csc-lede csc-rise csc-rise-2 mt-5">
          Most learners waste the first week guessing their level. Eight adaptive questions
          calibrate your signal and map a real starting line across CSCosmos.
        </p>
      </header>
      <div className="csc-rise csc-rise-2">
        <CalibrationExperience catalog={catalog} />
      </div>
    </div>
  );
}
