import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { TrainingLab } from '../components/TrainingLab';
import { EvaluationLab } from '../components/EvaluationLab';
import { RagLab } from '../components/RagLab';
import { ServingLab } from '../components/ServingLab';
import { MLAI_BASE, getLabMeta } from '../lib/routes';

export default function LabPage({ labId }: { labId: string }) {
  const meta = getLabMeta(labId) ?? getLabMeta('training');
  if (!meta) return null;

  let content = <TrainingLab />;
  if (meta.id === 'evaluation') content = <EvaluationLab />;
  else if (meta.id === 'rag') content = <RagLab />;
  else if (meta.id === 'serving') content = <ServingLab />;

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.6rem, 3.5vw, 2.8rem)' }}>
      <div className="ml-row ml-wrap ml-gap-sm" style={{ marginBottom: '1rem', fontSize: '0.78rem' }}>
        <Link href={`${MLAI_BASE}/labs`} className="ml-row ml-gap-xs ml-muted">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Labs
        </Link>
        <span className="ml-muted" aria-hidden="true">
          /
        </span>
        <span className="ml-mono-label">{meta.number}</span>
      </div>

      <header style={{ marginBottom: '1.2rem', maxWidth: '52rem' }}>
        <div className="ml-kicker">{meta.number} · interactive instrument</div>
        <h1
          className="ml-h1"
          style={{ marginTop: '0.55rem', fontSize: 'clamp(2rem, 4.2vw, 3.15rem)' }}
        >
          {meta.title}
        </h1>
        <p className="ml-lead" style={{ marginTop: '0.8rem', fontSize: '1rem' }}>
          {meta.summary}
        </p>
        <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.85rem' }}>
          <Link href={`${MLAI_BASE}/concepts/${meta.conceptId}`} className="ml-btn ml-btn-outline ml-btn-sm">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Matching dossier
          </Link>
          <Link href={`${MLAI_BASE}/labs`} className="ml-btn ml-btn-ghost ml-btn-sm">
            All labs
          </Link>
        </div>
      </header>

      {content}
    </div>
  );
}
