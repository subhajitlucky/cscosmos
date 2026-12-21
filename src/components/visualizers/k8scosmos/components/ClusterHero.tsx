'use client';

import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Cpu,
  Database,
  Gauge,
  Network,
  Play,
  Server,
  ShieldAlert,
  Terminal,
  Waypoints,
  Workflow,
} from 'lucide-react';

interface HeroNodeState {
  name: string;
  zone: string;
  cpu: number;
  memory: number;
  pods: { name: string; tone: 'cobalt' | 'mint' | 'amber' | 'red' | 'muted' }[];
  taint?: string;
}

interface HeroStep {
  title: string;
  narration: string;
  active: string[];
  nodes: HeroNodeState[];
  pending: string | null;
  event: string;
  eventTone: 'info' | 'schedule' | 'reject' | 'preempt';
}

interface HeroScenario {
  id: string;
  label: string;
  command: string;
  blurb: string;
  steps: HeroStep[];
}

const BASE_NODES: HeroNodeState[] = [
  {
    name: 'worker-1',
    zone: 'zone a',
    cpu: 31,
    memory: 38,
    pods: [
      { name: 'ingress-7d', tone: 'mint' },
      { name: 'search-2f', tone: 'cobalt' },
    ],
  },
  {
    name: 'worker-2',
    zone: 'zone b',
    cpu: 18,
    memory: 24,
    pods: [{ name: 'queue-9a', tone: 'cobalt' }],
  },
  {
    name: 'worker-3',
    zone: 'zone c',
    cpu: 0,
    memory: 0,
    pods: [],
  },
];

const cloneNodes = (nodes: HeroNodeState[]): HeroNodeState[] =>
  nodes.map((node) => ({ ...node, pods: node.pods.map((pod) => ({ ...pod })) }));

const HERO_SCENARIOS: HeroScenario[] = [
  {
    id: 'deploy',
    label: 'Deploy',
    command: 'kubectl apply -f web.yaml',
    blurb: 'Watch a Deployment become Ready Pods across the scheduler pipeline.',
    steps: [
      {
        title: 'API server persists desired state',
        narration:
          'The Deployment object is validated, admitted, and committed to etcd. Nothing is running yet — the desired state simply exists.',
        active: ['client', 'apiserver', 'etcd', 'controller'],
        nodes: cloneNodes(BASE_NODES),
        pending: null,
        event: 'etcd ✓ deployment/web created · revision 48121',
        eventTone: 'info',
      },
      {
        title: 'Controllers create ReplicaSet + Pods',
        narration:
          'The Deployment controller creates a ReplicaSet; the ReplicaSet controller creates three Pods with an empty nodeName so the scheduler can place them.',
        active: ['apiserver', 'controller'],
        nodes: cloneNodes(BASE_NODES),
        pending: 'web-7f9c-2x · web-7f9c-8n · web-7f9c-4k',
        event: 'controller → apiserver : create 3 Pods · pod-template-hash=7f9c9d',
        eventTone: 'info',
      },
      {
        title: 'Scheduler filters, scores, binds',
        narration:
          'All three nodes pass resource and taint filters. LeastAllocated favors worker-3 and worker-2 because worker-1 carries more requests. Bindings are written.',
        active: ['scheduler', 'apiserver'],
        nodes: [
          {
            ...BASE_NODES[0],
            cpu: 38,
            memory: 44,
            pods: [...BASE_NODES[0].pods, { name: 'web-7f9c-4k', tone: 'mint' }],
          },
          {
            ...BASE_NODES[1],
            cpu: 31,
            memory: 34,
            pods: [...BASE_NODES[1].pods, { name: 'web-7f9c-8n', tone: 'mint' }],
          },
          {
            ...BASE_NODES[2],
            cpu: 25,
            memory: 26,
            pods: [{ name: 'web-7f9c-2x', tone: 'mint' }],
          },
        ],
        pending: null,
        event: 'scheduler → apiserver : bound web-7f9c-2x → worker-3 (score 82.5)',
        eventTone: 'schedule',
      },
      {
        title: 'Kubelets start containers, probes pass',
        narration:
          'Each kubelet pulls the image through containerd, starts the container, and readiness probes pass. EndpointSlices now route Service traffic to all three Pods.',
        active: ['apiserver', 'kubelet', 'runtime'],
        nodes: [
          {
            ...BASE_NODES[0],
            cpu: 41,
            memory: 46,
            pods: [
              ...BASE_NODES[0].pods,
              { name: 'web-7f9c-4k', tone: 'mint' },
            ],
          },
          {
            ...BASE_NODES[1],
            cpu: 33,
            memory: 36,
            pods: [...BASE_NODES[1].pods, { name: 'web-7f9c-8n', tone: 'mint' }],
          },
          {
            ...BASE_NODES[2],
            cpu: 28,
            memory: 29,
            pods: [{ name: 'web-7f9c-2x', tone: 'mint' }],
          },
        ],
        pending: null,
        event: 'kubelet: 3/3 web Pods Ready · EndpointSlice web-svc → 3 addresses',
        eventTone: 'schedule',
      },
    ],
  },
  {
    id: 'pending',
    label: 'Pending',
    command: 'kubectl apply -f ml-job.yaml',
    blurb: 'A Pod needs a GPU, a toleration, and labels. Watch filters reject every node.',
    steps: [
      {
        title: 'ML job arrives requesting a GPU',
        narration:
          'The Pod requests `nvidia.com/gpu: 1` and carries nodeSelector `accelerator=nvidia`. It enters the scheduler queue at priority 100000.',
        active: ['apiserver', 'scheduler'],
        nodes: [
          { ...BASE_NODES[0], pods: [...BASE_NODES[0].pods, { name: 'gpu-1', tone: 'red', }] },
          cloneNodes(BASE_NODES)[1],
          cloneNodes(BASE_NODES)[2],
        ],
        pending: 'trainer-0 · gpu:1 · 2 CPU / 4Gi',
        event: 'scheduler: no feasible node yet — running filter plugins',
        eventTone: 'info',
      },
      {
        title: 'Filter plugins eliminate all three nodes',
        narration:
          'worker-1 and worker-2 do not carry `accelerator=nvidia` and lack GPU capacity. worker-3 has the taint `dedicated=gpu:NoSchedule` and no matching toleration or selector.',
        active: ['scheduler'],
        nodes: [
          { ...BASE_NODES[0], taint: undefined },
          cloneNodes(BASE_NODES)[1],
          { ...cloneNodes(BASE_NODES)[2], taint: 'dedicated=gpu:NoSchedule' },
        ],
        pending: 'trainer-0 · gpu:1 · 2 CPU / 4Gi',
        event:
          "FailedScheduling: 0/3 nodes available — 2 didn't match node affinity/selector, 3 insufficient nvidia.com/gpu, 1 untolerated taint {dedicated: gpu}",
        eventTone: 'reject',
      },
      {
        title: 'The Pod stays Pending — and that is correct',
        narration:
          'The scheduler does not weaken constraints or start the Pod anyway. It retries when node labels, taints, or capacity change. The fix belongs in the node pool or the Pod contract.',
        active: ['apiserver', 'scheduler'],
        nodes: [
          cloneNodes(BASE_NODES)[0],
          cloneNodes(BASE_NODES)[1],
          { ...cloneNodes(BASE_NODES)[2], taint: 'dedicated=gpu:NoSchedule' },
        ],
        pending: 'trainer-0 · Unschedulable',
        event: 'retry queue: waits for node add/update · 5m backoff · pod stays Pending',
        eventTone: 'reject',
      },
    ],
  },
  {
    id: 'preempt',
    label: 'Preempt',
    command: 'kubectl apply -f payments.yaml',
    blurb: 'A critical Pod meets a full cluster. Priority decides who gets evicted.',
    steps: [
      {
        title: 'Critical payments Pod cannot fit',
        narration:
          'Both worker nodes are full of requests. The new Pod has priority 100000 (customer-facing); two batch Pods have priority 100 and a protected database has priority 5000 with a PDB.',
        active: ['apiserver', 'scheduler'],
        nodes: [
          {
            ...BASE_NODES[0],
            cpu: 92,
            memory: 88,
            pods: [
              { name: 'db-1 · p=5000', tone: 'cobalt' },
              { name: 'batch-1 · p=100', tone: 'amber' },
            ],
          },
          {
            ...BASE_NODES[1],
            cpu: 95,
            memory: 82,
            pods: [{ name: 'batch-2 · p=100', tone: 'amber' }],
          },
          { ...BASE_NODES[2], name: 'worker-3', zone: 'not ready', cpu: 0, memory: 0, pods: [], taint: 'node not ready' },
        ],
        pending: 'payments-0 · p=100000 · 1 CPU / 1Gi',
        event: 'FailedScheduling: 0/3 nodes available — 1 insufficient cpu, 1 node unschedulable, 1 insufficient memory',
        eventTone: 'reject',
      },
      {
        title: 'Scheduler nominates a lower-priority victim',
        narration:
          'It simulates removing batch Pods and finds a feasible node. The PDB-protected database is not a valid victim. Eviction starts with graceful termination; the payments Pod waits in the queue.',
        active: ['scheduler', 'apiserver'],
        nodes: [
          {
            ...BASE_NODES[0],
            cpu: 56,
            memory: 64,
            pods: [
              { name: 'db-1 · p=5000', tone: 'cobalt' },
              { name: 'payments-0 · p=100000', tone: 'mint' },
            ],
          },
          {
            ...BASE_NODES[1],
            cpu: 45,
            memory: 30,
            pods: [{ name: 'batch-2 · p=100', tone: 'amber' }],
          },
          { ...BASE_NODES[2], name: 'worker-3', zone: 'not ready', cpu: 0, memory: 0, pods: [], taint: 'node not ready' },
        ],
        pending: 'payments-0 · nominated on worker-1',
        event: 'Preempted batch-1 on worker-1 for higher-priority payments-0',
        eventTone: 'preempt',
      },
      {
        title: 'Resources release, then binding succeeds',
        narration:
          'Once batch-1 terminates and usage updates, the payments Pod is retried and bound. The evicted Job’s controller creates a replacement that stays Pending until capacity exists.',
        active: ['scheduler', 'kubelet'],
        nodes: [
          {
            ...BASE_NODES[0],
            cpu: 58,
            memory: 66,
            pods: [
              { name: 'db-1 · p=5000', tone: 'cobalt' },
              { name: 'payments-0 · p=100000', tone: 'mint' },
            ],
          },
          {
            ...BASE_NODES[1],
            cpu: 45,
            memory: 30,
            pods: [{ name: 'batch-2 · p=100', tone: 'amber' }],
          },
          { ...BASE_NODES[2], name: 'worker-3', zone: 'not ready', cpu: 0, memory: 0, pods: [], taint: 'node not ready' },
        ],
        pending: 'batch-1-replacement · Pending',
        event: 'scheduler → apiserver : bound payments-0 → worker-1 · score 86.4',
        eventTone: 'schedule',
      },
    ],
  },
];

const COMPONENTS = [
  { id: 'client', label: 'kubectl', icon: Terminal },
  { id: 'apiserver', label: 'apiserver', icon: Network },
  { id: 'etcd', label: 'etcd', icon: Database },
  { id: 'scheduler', label: 'scheduler', icon: Waypoints },
  { id: 'controller', label: 'controllers', icon: Workflow },
  { id: 'kubelet', label: 'kubelet', icon: Server },
  { id: 'runtime', label: 'containerd', icon: Boxes },
];

export function HeroClusterConsole() {
  const [scenarioId, setScenarioId] = useState('deploy');
  const [stepIndex, setStepIndex] = useState(0);
  const scenario = HERO_SCENARIOS.find((item) => item.id === scenarioId) ?? HERO_SCENARIOS[0];
  const step = scenario.steps[stepIndex] ?? scenario.steps[0];

  function chooseScenario(id: string) {
    setScenarioId(id);
    setStepIndex(0);
  }

  function advance() {
    setStepIndex((current) => (current + 1) % scenario.steps.length);
  }

  return (
    <div className="k8-console" aria-label="Interactive Kubernetes cluster simulator">
      <div className="k8-console-top">
        <div className="k8-console-id">
          <span className="k8-live-dot" aria-hidden="true" />
          <span>prod-us-east</span>
          <span className="k8-console-sep">/</span>
          <span>control room</span>
        </div>
        <div className="k8-console-scenarios" role="group" aria-label="Simulation scenario">
          {HERO_SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === scenarioId ? 'is-active' : ''}
              aria-pressed={item.id === scenarioId}
              onClick={() => chooseScenario(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="k8-console-command">
        <span>$</span>
        <code>{scenario.command}</code>
        <span className="k8-console-blurb">{scenario.blurb}</span>
      </div>

      <div className="k8-topology">
        <div className="k8-topology-control">
          <span className="k8-micro">Control plane</span>
          <div className="k8-component-row">
            {COMPONENTS.map((component) => {
              const Icon = component.icon;
              const active = step.active.includes(component.id);
              return (
                <div
                  key={component.id}
                  className={`k8-component${active ? ' is-hot' : ''}`}
                  data-component={component.id}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{component.label}</span>
                  {active && <i className="k8-component-pulse" aria-hidden="true" />}
                </div>
              );
            })}
          </div>
        </div>

        <div className="k8-topology-body">
          <div className="k8-topology-nodes">
            {step.nodes.map((node) => (
              <div key={node.name} className={`k8-hnode${node.taint ? ' has-taint' : ''}`}>
                <div className="k8-hnode-head">
                  <div>
                    <strong>{node.name}</strong>
                    <span>{node.zone}</span>
                  </div>
                  <span className={`k8-hnode-state${node.taint ? ' is-warn' : ''}`}>
                    {node.taint ? <ShieldAlert className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                    {node.taint ? 'Tainted' : 'Ready'}
                  </span>
                </div>
                <div className="k8-hnode-pods">
                  {node.pods.length === 0 ? (
                    <span className="k8-empty-pod">empty slot</span>
                  ) : (
                    node.pods.map((pod) => (
                      <span key={pod.name} className={`k8-pod-tag tone-${pod.tone}`}>{pod.name}</span>
                    ))
                  )}
                </div>
                <div className="k8-hnode-meters">
                  <div className="k8-hnode-meter">
                    <Cpu className="h-3 w-3" aria-hidden="true" />
                    <span className="k8-hbar"><i style={{ width: `${node.cpu}%` }} /></span>
                    <em>{node.cpu}% req</em>
                  </div>
                  <div className="k8-hnode-meter">
                    <Gauge className="h-3 w-3" aria-hidden="true" />
                    <span className="k8-hbar"><i style={{ width: `${node.memory}%` }} /></span>
                    <em>{node.memory}% req</em>
                  </div>
                </div>
                {node.taint && (
                  <div className="k8-hnode-taint">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" /> {node.taint}
                  </div>
                )}
              </div>
            ))}
          </div>

          <aside className="k8-queue" aria-label="Scheduler queue">
            <div className="k8-queue-head">
              <span className="k8-micro">Scheduler queue</span>
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            {step.pending ? (
              <div className="k8-queue-card">
                <span className="k8-queue-dot" aria-hidden="true" />
                <strong>{step.pending.split(' · ')[0]}</strong>
                <span>{step.pending.split(' · ').slice(1).join(' · ') || 'waiting for node'}</span>
              </div>
            ) : (
              <div className="k8-queue-empty">
                <Check className="h-4 w-4" aria-hidden="true" />
                Queue drained
                <span>bindings persisted in etcd</span>
              </div>
            )}
            <div className="k8-queue-meta">
              <span>Algorithm</span>
              <strong>LeastAllocated</strong>
              <span>Preemption</span>
              <strong>enabled</strong>
            </div>
          </aside>
        </div>
      </div>

      <div className="k8-console-readout" aria-live="polite">
        <div className="k8-console-step">
          <span className="k8-micro">Step {String(stepIndex + 1).padStart(2, '0')} / {String(scenario.steps.length).padStart(2, '0')}</span>
          <strong>{step.title}</strong>
          <p>{step.narration}</p>
        </div>
        <div className="k8-console-event">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          <span className={`tone-${step.eventTone}`}>{step.event}</span>
        </div>
      </div>

      <div className="k8-console-controls">
        <div className="k8-console-dots" role="group" aria-label="Simulation steps">
          {scenario.steps.map((item, index) => (
            <button
              key={item.title}
              type="button"
              className={index === stepIndex ? 'is-active' : ''}
              aria-label={`Step ${index + 1}: ${item.title}`}
              aria-pressed={index === stepIndex}
              onClick={() => setStepIndex(index)}
            />
          ))}
        </div>
        <div className="k8-console-buttons">
          <button
            type="button"
            className="k8-icon-btn"
            onClick={() => setStepIndex((current) => (current - 1 + scenario.steps.length) % scenario.steps.length)}
            aria-label="Previous simulation step"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="k8-console-next"
            onClick={advance}
          >
            {stepIndex === scenario.steps.length - 1 ? (
              <>
                <ArrowLeft className="h-3.5 w-3.5" /> Replay sequence
              </>
            ) : (
              <>
                Next event <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
