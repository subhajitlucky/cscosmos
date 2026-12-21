'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookMarked,
  BookOpen,
  CircleCheck,
  Compass,
  Cpu,
  FlaskConical,
  Gauge,
  Layers,
  Radar,
  Route,
  ShieldCheck,
  Terminal,
  Waypoints,
  Workflow,
} from 'lucide-react';
import { K8S_PHASE_TOPICS, K8S_PHASES, K8S_TOPICS } from '../data/topics';
import { K8S_PROBLEMS } from '../data/problems';
import { K8S_CHEATSHEET_COUNT } from '../data/cheatsheet';
import { K8S_FLASHCARDS } from '../data/flashcards';
import { HeroClusterConsole } from '../components/ClusterHero';

const BASE = '/devops/k8scosmos';

const PHASE_ICONS = [Radar, Waypoints, ShieldCheck, Layers];

const TOOLKIT = [
  {
    href: `${BASE}/concepts`,
    icon: BookOpen,
    kicker: 'Atlas',
    title: `${K8S_TOPICS.length} operational dossiers`,
    copy: 'Mechanisms, manifests, failure modes, quick checks, and live models for every scheduler concept.',
  },
  {
    href: `${BASE}/lab`,
    icon: FlaskConical,
    kicker: 'Flight deck',
    title: 'Scheduler lab',
    copy: 'Place Pods on live nodes, inspect every filter rejection and score, and trigger preemption on purpose.',
  },
  {
    href: `${BASE}/problems`,
    icon: CircleCheck,
    kicker: 'Incident desk',
    title: `${K8S_PROBLEMS.length} field failures`,
    copy: 'Read real scheduler events, identify the broken contract, and choose the smallest correct repair.',
  },
  {
    href: `${BASE}/flashcards`,
    icon: BookMarked,
    kicker: 'Recall',
    title: `${K8S_FLASHCARDS.length} flight cards`,
    copy: 'Keyboard-driven spaced recall for the rules interviewers and on-call incidents probe.',
  },
  {
    href: `${BASE}/cheatsheet`,
    icon: Terminal,
    kicker: 'Runbook',
    title: `${K8S_CHEATSHEET_COUNT} kubectl recipes`,
    copy: 'Copy-ready commands for placement, drains, events, rollouts, and capacity diagnosis.',
  },
  {
    href: `${BASE}/playground`,
    icon: Cpu,
    kicker: 'Sandbox',
    title: 'kubectl simulator',
    copy: 'Run guided cluster commands with realistic output — no kubeconfig, no real cluster, no risk.',
  },
];

export default function Home() {
  const totalMinutes = K8S_TOPICS.reduce((sum, topic) => sum + topic.minutes, 0);

  return (
    <div className="k8-home">
      <section className="k8-hero">
        <div className="k8-hero-gridlines" aria-hidden="true" />
        <div className="k8-container k8-hero-inner">
          <div className="k8-hero-copy">
            <div className="k8-hero-tag">
              <span className="k8-live-dot" aria-hidden="true" />
              <span>Kubernetes orchestration</span>
              <span className="k8-slash">/</span>
              <span>Control room</span>
            </div>
            <h1 className="k8-h1">
              Command the
              <span className="k8-h1-accent">cluster.</span>
              <small>Explain every placement.</small>
            </h1>
            <p className="k8-lede">
              Kubernetes is a control loop, not a magic box. Trace how desired state moves from{' '}
              <code>kubectl apply</code> to etcd, through the scheduler&apos;s filters and scores, and
              onto a node — then learn to predict and debug every decision.
            </p>
            <div className="k8-actions">
              <Link href={`${BASE}/learn`} className="k8-btn k8-btn-amber k8-btn-lg">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Enter the guided path
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={`${BASE}/lab`} className="k8-btn k8-btn-outline k8-btn-lg">
                <Activity className="h-4 w-4" aria-hidden="true" />
                Open scheduler lab
              </Link>
            </div>
            <dl className="k8-hero-stats">
              <div>
                <dt>Dossiers</dt>
                <dd>{K8S_TOPICS.length}</dd>
              </div>
              <div>
                <dt>Guided sectors</dt>
                <dd>{K8S_PHASES.length}</dd>
              </div>
              <div>
                <dt>Incident drills</dt>
                <dd>{K8S_PROBLEMS.length}</dd>
              </div>
              <div>
                <dt>Field time</dt>
                <dd>{Math.round(totalMinutes / 60)}h <small>{totalMinutes % 60}m</small></dd>
              </div>
            </dl>
          </div>

          <div className="k8-hero-console">
            <HeroClusterConsole />
          </div>
        </div>
      </section>

      <div className="k8-pipeline-ticker" aria-label="Kubernetes reconciliation flow">
        <div className="k8-container k8-pipeline-ticker-inner">
          {[
            ['01', 'Declare', 'kubectl apply → kube-apiserver'],
            ['02', 'Persist', 'etcd commit · Raft quorum'],
            ['03', 'Reconcile', 'controllers create child objects'],
            ['04', 'Filter + Score', 'kube-scheduler picks a node'],
            ['05', 'Bind', 'Binding written · nodeName set'],
            ['06', 'Run', 'kubelet → containerd → probes'],
          ].map(([number, title, copy]) => (
            <div key={number} className="k8-ticker-step">
              <span>{number}</span>
              <strong>{title}</strong>
              <small>{copy}</small>
            </div>
          ))}
        </div>
      </div>

      <section className="k8-container k8-section k8-sectors">
        <div className="k8-section-head">
          <div>
            <p className="k8-kicker">The guided path</p>
            <h2 className="k8-h2">Four sectors. One control loop.</h2>
          </div>
          <p className="k8-section-note">
            Start at the API server and end with a production debugging habit. Each sector groups
            seven dossiers and a clearance gate.
          </p>
        </div>

        <div className="k8-sector-list">
          {K8S_PHASE_TOPICS.map(({ phase, topics }, index) => {
            const Icon = PHASE_ICONS[index] ?? Radar;
            return (
              <article key={phase.id} className="k8-sector">
                <div className="k8-sector-rail">
                  <span className="k8-sector-number">{phase.number}</span>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="k8-sector-main">
                  <div className="k8-sector-title-row">
                    <div>
                      <span className="k8-micro">{phase.kicker}</span>
                      <h3>{phase.name}</h3>
                    </div>
                    <span className="k8-sector-count">{topics.length} dossiers · {topics.reduce((sum, topic) => sum + topic.minutes, 0)} min</span>
                  </div>
                  <p className="k8-sector-summary">{phase.summary}</p>
                  <ul className="k8-sector-outcomes">
                    {phase.outcomes.map((outcome) => (
                      <li key={outcome}>{outcome}</li>
                    ))}
                  </ul>
                  <div className="k8-sector-topics">
                    {topics.map((topic) => (
                      <Link key={topic.id} href={`${BASE}/concepts/${topic.id}`}>
                        {topic.title}
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="k8-sector-cta">
                  <Link href={`${BASE}/learn#phase-${phase.id}`} className="k8-btn k8-btn-ghost">
                    Open sector <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="k8-band k8-lab-band">
        <div className="k8-container k8-lab-preview">
          <div className="k8-lab-preview-copy">
            <p className="k8-kicker">The scheduler, put under glass</p>
            <h2 className="k8-h2">Stop guessing why a Pod is Pending.</h2>
            <p>
              The Scheduler Flight Deck runs the real filter pipeline on a live cluster: resources,
              labels, node affinity, taints, pod affinity and anti-affinity, priorities, and
              preemption. Every decision prints per-node rejections, weighted scores, and events.
            </p>
            <ul className="k8-check-list">
              <li>Switch LeastAllocated vs MostAllocated scoring and watch placement move.</li>
              <li>Run the anti-affinity cap scenario and see the fourth replica stay Pending.</li>
              <li>Trigger preemption on a full cluster and inspect who gets evicted — and who is protected.</li>
              <li>Test GPU pool tolerations, selectors, and node-template gaps.</li>
            </ul>
            <div className="k8-actions">
              <Link href={`${BASE}/lab`} className="k8-btn k8-btn-amber">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Launch flight deck
              </Link>
              <Link href={`${BASE}/playground`} className="k8-btn k8-btn-outline">
                <Terminal className="h-4 w-4" aria-hidden="true" />
                Try kubectl sandbox
              </Link>
            </div>
          </div>
          <div className="k8-lab-preview-panel" aria-hidden="true">
            <div className="k8-preview-window-top">
              <span>scheduler · filter + score</span>
              <span className="k8-preview-pill">LIVE MODEL</span>
            </div>
            <div className="k8-preview-rows">
              <div className="k8-preview-row">
                <span className="k8-mono">worker-1</span>
                <span className="k8-preview-bar"><i style={{ width: '68%' }} /></span>
                <strong>68.4</strong>
                <em>bound</em>
              </div>
              <div className="k8-preview-row">
                <span className="k8-mono">worker-2</span>
                <span className="k8-preview-bar"><i style={{ width: '54%' }} /></span>
                <strong>54.0</strong>
                <em>feasible</em>
              </div>
              <div className="k8-preview-row is-rejected">
                <span className="k8-mono">gpu-1</span>
                <span className="k8-preview-reject">untolerated taint dedicated=gpu</span>
                <strong>—</strong>
              </div>
            </div>
            <pre className="k8-preview-code">{`$ kubectl describe pod api-7d9f
Events:
  Type   Reason            Message
  ----   ------            -------
  Normal Scheduled         Successfully assigned to worker-1
  Normal Pulling           Pulling image "api:2.3.1"
  Normal Started           Started container api`}</pre>
            <div className="k8-preview-footer">
              <span>4 scenarios</span>
              <span>per-node filter reasons</span>
              <span>preemption + PDB</span>
            </div>
          </div>
        </div>
      </section>

      <section className="k8-container k8-section k8-incidents">
        <div className="k8-section-head">
          <div>
            <p className="k8-kicker">Incident desk</p>
            <h2 className="k8-h2">Read the event. Name the broken contract.</h2>
          </div>
          <Link href={`${BASE}/problems`} className="k8-btn k8-btn-outline">
            All {K8S_PROBLEMS.length} incidents <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="k8-incident-row">
          {K8S_PROBLEMS.slice(0, 3).map((problem) => (
            <Link key={problem.id} href={`${BASE}/problems/${problem.id}`} className="k8-incident-card">
              <div className="k8-incident-top">
                <span className="k8-mono">CASE {String(problem.number).padStart(2, '0')}</span>
                <span className="k8-status-pill tone-amber">{problem.difficulty}</span>
              </div>
              <h3>{problem.title}</h3>
              <p>{problem.situation}</p>
              <code>{problem.evidenceLabel}</code>
              <span className="k8-incident-link">
                Open case <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="k8-container k8-section k8-toolkit">
        <div className="k8-section-head">
          <div>
            <p className="k8-kicker">Field kit</p>
            <h2 className="k8-h2">Everything you need before the pager fires.</h2>
          </div>
        </div>
        <div className="k8-toolkit-grid">
          {TOOLKIT.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link key={tool.href} href={tool.href} className="k8-tool-card">
                <div className="k8-tool-card-top">
                  <span className="k8-tool-icon"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                  <span className="k8-micro">{tool.kicker}</span>
                </div>
                <h3>{tool.title}</h3>
                <p>{tool.copy}</p>
                <span className="k8-tool-link">
                  Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="k8-closing">
        <div className="k8-container k8-closing-inner">
          <div>
            <p className="k8-kicker">No account. No cluster. No cost.</p>
            <h2 className="k8-h2">Read the control loop until it feels obvious.</h2>
          </div>
          <div className="k8-actions">
            <Link href={`${BASE}/learn`} className="k8-btn k8-btn-amber k8-btn-lg">
              Start sector 01 <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href={`${BASE}/concepts`} className="k8-btn k8-btn-outline k8-btn-lg">
              Browse all dossiers
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
