import Link from 'next/link';
import { ArrowRight, Gauge } from 'lucide-react';
import { LabPreview } from '../components/LabPreview';
import { MLAI_LABS, MLAI_BASE } from '../lib/routes';

export default function LabsPage() {
  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(2.4rem, 5vw, 4rem)' }}>
      <header style={{ maxWidth: '52rem', marginBottom: '2rem' }}>
        <p className="ml-kicker">
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" /> Instrument bench · 4 labs
        </p>
        <h1
          className="ml-h1"
          style={{ marginTop: '0.65rem', fontSize: 'clamp(2.3rem, 5vw, 3.7rem)' }}
        >
          Four labs. Real math. Zero setup.
        </h1>
        <p className="ml-lead" style={{ marginTop: '1rem' }}>
          Every lab runs locally in your browser with deterministic data and real algorithms:
          backpropagation updates weights, thresholds recompute confusion matrices, retrieval
          ranks real chunks, and the serving planner trades VRAM, latency, and cost. Break
          the settings on purpose and read the diagnostics.
        </p>
        <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '1.15rem' }}>
          <span className="ml-chip ml-chip-ok">No account</span>
          <span className="ml-chip ml-chip-teal">No network calls</span>
          <span className="ml-chip">No ML library</span>
        </div>
      </header>

      <div className="ml-lab-grid">
        {MLAI_LABS.map((lab) => (
          <article key={lab.id} className="ml-lab-card">
            <div className="ml-lab-card-media">
              <LabPreview id={lab.id} />
            </div>
            <div className="ml-lab-card-body">
              <p className="ml-lab-card-meta">
                {lab.number}
                <span>Interactive</span>
              </p>
              <h2 className="ml-lab-card-title">{lab.navTitle}</h2>
              <p className="ml-lab-card-summary">{lab.summary}</p>
              <p className="ml-lab-card-controls">
                <strong>Controls</strong>
                {lab.controls}
              </p>
              <div className="ml-lab-card-actions">
                <Link
                  href={`${MLAI_BASE}/labs/${lab.id}`}
                  className="ml-btn ml-btn-primary ml-btn-sm"
                >
                  Open lab <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`${MLAI_BASE}/concepts/${lab.conceptId}`}
                  className="ml-btn ml-btn-outline ml-btn-sm"
                >
                  Read the dossier
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="ml-grid-2" style={{ marginTop: '2.6rem', gap: '2rem' }}>
        <section className="ml-note-block">
          <h2 className="ml-h3">How to use a lab</h2>
          <ol
            className="ml-body"
            style={{
              margin: '0.75rem 0 0',
              paddingLeft: '1.15rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
              fontSize: '0.92rem',
            }}
          >
            <li>Predict what will happen before touching a control.</li>
            <li>Change one variable at a time and watch which metric moves.</li>
            <li>Find the failure boundary: divergence, OOM, zero recall.</li>
            <li>Read the explanation, then test the fix.</li>
          </ol>
        </section>
        <section className="ml-note-block">
          <h2 className="ml-h3">Turn observation into diagnosis</h2>
          <p className="ml-body" style={{ marginTop: '0.75rem', fontSize: '0.92rem' }}>
            After a lab, open an incident file and match the evidence to the mechanism you
            just saw. The 12 cases cover leakage, imbalance, NaNs, RAG mistakes, runaway
            agents, drift, cost spikes, A/B peeking, and prompt injection.
          </p>
          <Link
            href={`${MLAI_BASE}/problems`}
            className="ml-text-link"
            style={{ marginTop: '0.8rem' }}
          >
            Open the incident desk
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
