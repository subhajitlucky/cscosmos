'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Activity,
  CircleCheck,
  FlaskConical,
  Network,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';
import { K8S_SCENARIOS } from '../lib/scheduler';

const BASE = '/devops/k8scosmos';

export default function Labs() {
  return (
    <div className="k8-container k8-page">
      <header className="k8-page-head">
        <div>
          <p className="k8-kicker">Flight deck · simulation without a cluster</p>
          <h1 className="k8-h1 k8-h1-sm">Train the decisions, not the YAML syntax.</h1>
          <p className="k8-lede">
            Three safe environments for the control loop: a real filter-and-score scheduler you can
            manipulate, a kubectl terminal with realistic cluster output, and a bridge lab for
            Kubernetes networking. Nothing touches a real cluster.
          </p>
        </div>
      </header>

      <div className="k8-labs-feature">
        <article className="k8-lab-feature-card k8-lab-feature-primary">
          <div className="k8-lab-feature-copy">
            <span className="k8-status-pill tone-amber"><Activity className="h-3 w-3" /> Flagship lab</span>
            <h2>Scheduler Flight Deck</h2>
            <p>
              Run kube-scheduler&apos;s pipeline against live nodes. See per-node filter rejections,
              weighted scores, ties, and the exact event emitted — then change the cluster and watch
              every decision change.
            </p>
            <ul className="k8-check-list">
              <li>{K8S_SCENARIOS.length} scenarios: standard cluster, dedicated GPU pool, anti-affinity cap, preemption pressure.</li>
              <li>LeastAllocated, MostAllocated, and BalancedAllocation scoring modes.</li>
              <li>Node selectors, node affinity, taints/tolerations, pod affinity &amp; anti-affinity, GPU extended resources, priorities, preemption, and PDB-protected pods.</li>
              <li>Local completion log + per-node decision table + live event stream.</li>
            </ul>
            <div className="k8-actions">
              <Link href={`${BASE}/lab`} className="k8-btn k8-btn-amber k8-btn-lg">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Launch flight deck
              </Link>
              <Link href={`${BASE}/learn`} className="k8-btn k8-btn-outline">
                Review the rules first
              </Link>
            </div>
          </div>
          <div className="k8-lab-feature-visual" aria-hidden="true">
            <div className="k8-mini-floor">
              {['worker-1', 'worker-2', 'worker-3'].map((node, index) => (
                <div key={node} className="k8-mini-node">
                  <span>{node}</span>
                  <div className="k8-mini-slots">
                    {[0, 1, 2].map((slot) => (
                      <i key={slot} className={slot <= index ? 'is-filled' : ''} />
                    ))}
                  </div>
                  <div className="k8-mini-bar"><i style={{ width: `${38 + index * 21}%` }} /></div>
                </div>
              ))}
            </div>
            <pre>{`> schedule web-4
✕ worker-1  anti-affinity: app=web
✕ worker-2  anti-affinity: app=web
✕ worker-3  anti-affinity: app=web
0/3 nodes available · Pending`}</pre>
          </div>
        </article>

        <div className="k8-labs-secondary">
          <article className="k8-lab-card">
            <span className="k8-tool-icon"><Terminal className="h-4 w-4" /></span>
            <span className="k8-micro">Sandbox</span>
            <h2>kubectl Field Terminal</h2>
            <p>
              Type or select commands against a fictional cluster. Read pod events, node capacity,
              EndpointSlices, and rollout status with output shaped like the real API.
            </p>
            <ul>
              <li>16 guided commands + free input for presets</li>
              <li>Copy any output for notes</li>
              <li>Inline explanations of what each field means</li>
            </ul>
            <Link href={`${BASE}/playground`} className="k8-btn k8-btn-outline">
              Open terminal <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>

          <article className="k8-lab-card">
            <span className="k8-tool-icon"><Network className="h-4 w-4" /></span>
            <span className="k8-micro">Bridge · on DockerCosmos</span>
            <h2>Kubernetes Networking Bridge</h2>
            <p>
              The preserved Pod lifecycle, Service routing, Ingress, and CNI packet-flow visualizers
              live as a labeled bridge lab inside DockerCosmos.
            </p>
            <ul>
              <li>kube-proxy iptables vs IPVS vs eBPF</li>
              <li>Service → EndpointSlice → Pod routing</li>
              <li>Ingress host/path routing &amp; TLS termination</li>
            </ul>
            <Link href="/devops/dockercosmos/k8s-lab" className="k8-btn k8-btn-outline">
              Open bridge lab <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        </div>
      </div>

      <section className="k8-lab-contract">
        <div>
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <h2>How every lab works</h2>
        </div>
        <div className="k8-lab-contract-grid">
          <div><strong>Predict first</strong><p>Each scenario asks you to inspect constraints before scheduling. The model never hides its reasoning.</p></div>
          <div><strong>See every rejection</strong><p>Filters return grouped reasons in kubectl-style language; scores show per-node numbers, not just a winner.</p></div>
          <div><strong>Change one variable</strong><p>Switch the algorithm, toggle preemption, or change a selector so each rule becomes an experiment.</p></div>
        </div>
        <div className="k8-actions">
          <Link href={`${BASE}/problems`} className="k8-btn k8-btn-primary">
            <CircleCheck className="h-4 w-4" aria-hidden="true" /> Try the incident desk
          </Link>
          <Link href={`${BASE}/concepts`} className="k8-btn k8-btn-ghost">
            <Workflow className="h-4 w-4" aria-hidden="true" /> Browse all dossiers
          </Link>
        </div>
      </section>
    </div>
  );
}
