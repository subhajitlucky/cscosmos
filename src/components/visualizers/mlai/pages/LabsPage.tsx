import Link from 'next/link';
import { ArrowRight, BrainCircuit, FileSearch, Gauge, Server } from 'lucide-react';
import { MLAI_LABS, MLAI_BASE } from '../lib/routes';

const LAB_ICONS = [BrainCircuit, Gauge, FileSearch, Server] as const;

export default function LabsPage() {
  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.9rem, 4vw, 3.2rem)' }}>
      <header style={{ maxWidth: '50rem', marginBottom: '1.8rem' }}>
        <div className="ml-kicker">
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" /> The instrument bench · 4 labs
        </div>
        <h1 className="ml-h1" style={{ marginTop: '0.65rem', fontSize: 'clamp(2.15rem, 4.8vw, 3.6rem)' }}>
          Four labs. Real math. Zero setup.
        </h1>
        <p className="ml-lead" style={{ marginTop: '1rem' }}>
          Every lab runs locally in your browser with deterministic data and real algorithms:
          backpropagation updates weights, thresholds recompute confusion matrices, retrieval
          ranks real chunks, and the serving planner trades VRAM, latency, and cost. Break
          the settings on purpose and read the diagnostics.
        </p>
        <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '1rem' }}>
          <span className="ml-chip ml-chip-ok">No account</span>
          <span className="ml-chip ml-chip-teal">No network calls</span>
          <span className="ml-chip">No ML library</span>
        </div>
      </header>

      <div className="ml-grid-2">
        {MLAI_LABS.map((lab, index) => {
          const Icon = LAB_ICONS[index] ?? BrainCircuit;
          return (
            <article
              key={lab.id}
              className="ml-card ml-card-hover"
              style={{
                padding: '1.3rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.7rem',
              }}
            >
              <div className="ml-between ml-row ml-gap-sm">
                <span className="ml-row ml-gap-sm">
                  <span className="ml-section-icon">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="ml-mono-label">{lab.number}</span>
                </span>
                <span className="ml-chip ml-chip-accent">Interactive</span>
              </div>
              <h2 className="ml-h2" style={{ fontSize: '1.55rem' }}>
                <Link href={`${MLAI_BASE}/labs/${lab.id}`}>{lab.navTitle}</Link>
              </h2>
              <p className="ml-body" style={{ fontSize: '0.88rem' }}>
                {lab.summary}
              </p>
              <div className="ml-mono-label" style={{ textTransform: 'none', letterSpacing: '0.02em' }}>
                Controls: {lab.controls}
              </div>
              <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                <Link href={`${MLAI_BASE}/labs/${lab.id}`} className="ml-btn ml-btn-primary ml-btn-sm">
                  Open lab <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`${MLAI_BASE}/concepts/${lab.conceptId}`}
                  className="ml-btn ml-btn-outline ml-btn-sm"
                >
                  Read the dossier
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className="ml-grid-2" style={{ marginTop: '1.4rem' }}>
        <div className="ml-card ml-card-tick is-teal" style={{ padding: '1.15rem' }}>
          <h2 className="ml-h3">How to use a lab</h2>
          <ol
            className="ml-body"
            style={{
              margin: '0.55rem 0 0',
              paddingLeft: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
              fontSize: '0.84rem',
            }}
          >
            <li>Predict what will happen before touching a control.</li>
            <li>Change one variable at a time and watch which metric moves.</li>
            <li>Find the failure boundary (divergence, OOM, zero recall).</li>
            <li>Read the explanation, then test the fix.</li>
          </ol>
        </div>
        <div className="ml-card ml-card-tick" style={{ padding: '1.15rem' }}>
          <h2 className="ml-h3">Turn observation into diagnosis</h2>
          <p className="ml-body" style={{ marginTop: '0.55rem', fontSize: '0.84rem' }}>
            After a lab, open an incident file and match the evidence to the mechanism you
            just saw. The 12 cases cover leakage, imbalance, NaNs, RAG mistakes, runaway
            agents, drift, cost spikes, A/B peeking, and prompt injection.
          </p>
          <Link href={`${MLAI_BASE}/problems`} className="ml-link" style={{ display: 'inline-block', marginTop: '0.6rem', fontSize: '0.82rem' }}>
            Open the incident desk →
          </Link>
        </div>
      </div>
    </div>
  );
}
