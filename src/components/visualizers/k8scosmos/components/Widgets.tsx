'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Cpu,
  Gauge,
  HardDrive,
  Layers,
  Lock,
  Network,
  Play,
  RefreshCw,
  RotateCcw,
  Scale,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Timer,
  TriangleAlert,
  Workflow,
  X,
} from 'lucide-react';
import type { K8sWidgetId } from '../data/topics';
import {
  createScenarioState,
  formatCpu,
  formatMemory,
  schedulePod,
  type SchedulerAlgorithm,
} from '../lib/scheduler';

function WidgetHead({
  icon,
  title,
  sub,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <div className="k8-widget-head">
      <span className="k8-widget-icon" aria-hidden="true">{icon}</span>
      <div>
        <span className="k8-micro">Interactive model</span>
        <h3>{title}</h3>
        <p>{sub}</p>
      </div>
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="k8-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? 'is-active' : ''}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Meter({ label, value, max, tone = 'cobalt' }: { label: string; value: number; max: number; tone?: 'cobalt' | 'amber' | 'mint' | 'red' }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="k8-meter">
      <div className="k8-meter-top">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div className="k8-meter-track" role="img" aria-label={`${label}: ${percent}% used`}>
        <span className={`k8-meter-fill tone-${tone}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Cluster map                                                      */
/* ------------------------------------------------------------------ */

const CLUSTER_PARTS = [
  {
    id: 'kubectl',
    group: 'You',
    name: 'kubectl / client',
    role: 'Sends HTTPS requests to the API server with your credentials. It never talks to etcd or kubelet directly.',
    wire: 'HTTPS → kube-apiserver:6443',
  },
  {
    id: 'apiserver',
    group: 'Control plane',
    name: 'kube-apiserver',
    role: 'Authenticates, authorizes, runs admission, validates objects, and is the only component that reads/writes etcd.',
    wire: 'REST + watch · reads/writes etcd',
  },
  {
    id: 'etcd',
    group: 'Control plane',
    name: 'etcd',
    role: 'Consistent key-value store for every object and revision. Losing quorum makes the control plane read-only/unavailable.',
    wire: 'Raft consensus · 3 or 5 members',
  },
  {
    id: 'scheduler',
    group: 'Control plane',
    name: 'kube-scheduler',
    role: 'Watches for Pods without a node, filters and scores nodes, and writes a Binding through the API server.',
    wire: 'watch Pods → Binding',
  },
  {
    id: 'controllers',
    group: 'Control plane',
    name: 'kube-controller-manager',
    role: 'Runs reconciliation loops: Deployments create ReplicaSets, ReplicaSets create Pods, Node controllers track health.',
    wire: 'watch objects → create/update desired',
  },
  {
    id: 'kubelet',
    group: 'Worker node',
    name: 'kubelet',
    role: 'Node agent that watches bound Pods, mounts volumes, pulls images via CRI, starts containers, and runs probes.',
    wire: 'watch Pods for this node · CRI + CSI',
  },
  {
    id: 'runtime',
    group: 'Worker node',
    name: 'containerd',
    role: 'CRI container runtime that pulls OCI images, creates the Pod sandbox, and runs containers per kubelet requests.',
    wire: 'CRI gRPC · OCI runtime',
  },
  {
    id: 'network',
    group: 'Worker node',
    name: 'CNI + kube-proxy/eBPF',
    role: 'CNI assigns Pod IPs and routes; kube-proxy or eBPF programs translate Service ClusterIPs into backend endpoints.',
    wire: 'veth · bridge · iptables/eBPF',
  },
];

export function ClusterMapWidget() {
  const [selected, setSelected] = useState('apiserver');
  const part = CLUSTER_PARTS.find((item) => item.id === selected) ?? CLUSTER_PARTS[0];
  const groups = ['You', 'Control plane', 'Worker node'];

  return (
    <section className="k8-widget" aria-label="Cluster architecture explorer">
      <WidgetHead
        icon={<Network className="h-4 w-4" />}
        title="Trace who talks to whom"
        sub="Select any component in the control loop to see its job and the wire it owns."
      />
      <div className="k8-cluster-map">
        {groups.map((group) => (
          <div key={group} className="k8-cluster-col">
            <span className="k8-micro">{group}</span>
            <div className="k8-cluster-col-list">
              {CLUSTER_PARTS.filter((item) => item.group === group).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`k8-node-chip${selected === item.id ? ' is-active' : ''}`}
                  aria-pressed={selected === item.id}
                  onClick={() => setSelected(item.id)}
                >
                  <span className={`k8-dot ${group === 'You' ? 'tone-amber' : group === 'Control plane' ? 'tone-cobalt' : 'tone-mint'}`} />
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="k8-widget-panel" aria-live="polite">
        <div className="k8-panel-top">
          <strong>{part.name}</strong>
          <code>{part.wire}</code>
        </div>
        <p>{part.role}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Control-plane flow                                               */
/* ------------------------------------------------------------------ */

const CONTROL_FLOW = [
  {
    node: 'kubectl',
    title: 'Request leaves the client',
    body: 'kubectl sends `POST /apis/apps/v1/namespaces/default/deployments` to kube-apiserver with your credentials over TLS.',
    event: 'CLIENT → APISERVER : POST deployment/web',
  },
  {
    node: 'kube-apiserver',
    title: 'Authenticated, authorized, admitted',
    body: 'The API server verifies identity and RBAC, runs mutating/validating admission webhooks, validates the schema, and prepares a write.',
    event: 'APISERVER → ETCD : put /registry/deployments/...',
  },
  {
    node: 'etcd',
    title: 'Committed to Raft',
    body: 'etcd replicates the write through Raft; once committed, watchers receive the new object revision. Desired state is now durable.',
    event: 'ETCD ✓ commit revision 48121',
  },
  {
    node: 'kube-controller-manager',
    title: 'Deployment controller reconciles',
    body: 'A Deployment event triggers the controller: it creates a ReplicaSet, which creates Pod objects with `spec.nodeName` empty.',
    event: 'CONTROLLER → APISERVER : create ReplicaSet + 2 Pods',
  },
  {
    node: 'kube-scheduler',
    title: 'Scheduler filters, scores, binds',
    body: 'The scheduler sees unbound Pods, filters nodes by resources/taints/affinity, scores survivors, and writes a Binding for the winner.',
    event: 'SCHEDULER → APISERVER : bind web-7f9c → worker-2',
  },
  {
    node: 'kubelet',
    title: 'Node agent starts containers',
    body: 'The kubelet on worker-2 watches for bound Pods, pulls the image through containerd, starts containers, and reports status back.',
    event: 'KUBELET → CONTAINERD : pull + start · status Running',
  },
];

export function ControlPlaneFlowWidget() {
  const [step, setStep] = useState(1);
  const current = CONTROL_FLOW[step];

  return (
    <section className="k8-widget" aria-label="Control plane request flow simulator">
      <WidgetHead
        icon={<Workflow className="h-4 w-4" />}
        title="One apply, six handoffs"
        sub="Step through how a Deployment becomes running Pods — and where each failure lives."
      />
      <div className="k8-flow-strip">
        {CONTROL_FLOW.map((item, index) => (
          <button
            key={item.node}
            type="button"
            className={`k8-flow-step${index === step ? ' is-active' : ''}${index < step ? ' is-past' : ''}`}
            onClick={() => setStep(index)}
            aria-pressed={index === step}
            aria-label={`Step ${index + 1}: ${item.node}`}
          >
            <span className="k8-flow-num">{String(index + 1).padStart(2, '0')}</span>
            <span>{item.node}</span>
          </button>
        ))}
      </div>
      <div className="k8-widget-panel">
        <span className="k8-event-pill"><Terminal className="h-3 w-3" /> {current.event}</span>
        <strong>{current.title}</strong>
        <p>{current.body}</p>
        <div className="k8-widget-controls">
          <button type="button" className="k8-btn k8-btn-ghost" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="k8-micro">{step + 1} / {CONTROL_FLOW.length}</span>
          <button type="button" className="k8-btn k8-btn-primary" onClick={() => setStep((value) => Math.min(CONTROL_FLOW.length - 1, value + 1))} disabled={step === CONTROL_FLOW.length - 1}>
            Next handoff <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Pod lifecycle                                                    */
/* ------------------------------------------------------------------ */

const POD_STAGES = [
  { name: 'Queued', detail: 'The API object is stored; `spec.nodeName` is empty while kube-scheduler’s queue evaluates it.' },
  { name: 'Scheduled', detail: 'Binding written to API server. `PodScheduled=True`; kubelet on the winner starts admission checks.' },
  { name: 'Pulling', detail: 'kubelet resolves imagePullSecrets and asks containerd to pull layers. Bad auth or registry DNS stalls here.' },
  { name: 'Init', detail: 'Init containers run sequentially to completion. A failed init container blocks app containers and repeats per restartPolicy.' },
  { name: 'Running', detail: 'Container processes start and startup/liveness probes run. Startup probe protects slow boots from liveness kills.' },
  { name: 'Ready', detail: 'Readiness probe passes and kubelet reports Ready=true; EndpointSlice controller adds the Pod IP to Service endpoints.' },
];

export function PodLifecycleWidget() {
  const [stage, setStage] = useState(2);
  const [probeFailing, setProbeFailing] = useState(false);
  const active = POD_STAGES[stage];

  return (
    <section className="k8-widget" aria-label="Pod lifecycle explorer">
      <WidgetHead
        icon={<Boxes className="h-4 w-4" />}
        title="From Pending to endpoints"
        sub="Each step is a different layer of Kubernetes — and a different place to debug."
      />
      <div className="k8-lifecycle-track" role="group" aria-label="Pod lifecycle stages">
        {POD_STAGES.map((item, index) => (
          <button
            key={item.name}
            type="button"
            className={`k8-life-step${index === stage ? ' is-active' : ''}${index < stage ? ' is-done' : ''}${probeFailing && index >= 4 ? ' is-warn' : ''}`}
            onClick={() => setStage(index)}
            aria-pressed={index === stage}
          >
            <span className="k8-life-dot">{index < stage ? <Check className="h-3 w-3" /> : index + 1}</span>
            <span>{item.name}</span>
          </button>
        ))}
      </div>
      <div className="k8-widget-grid-2">
        <div className="k8-widget-panel">
          <div className="k8-panel-top">
            <strong>{probeFailing && stage >= 4 ? 'CrashLoopBackOff' : active.name}</strong>
            <span className={`k8-status-pill ${probeFailing && stage >= 4 ? 'tone-red' : stage >= 5 ? 'tone-mint' : 'tone-amber'}`}>
              {probeFailing && stage >= 4 ? 'Restarting' : stage === 0 ? 'Pending' : stage === 5 ? 'Ready' : 'Preparing'}
            </span>
          </div>
          <p>
            {probeFailing && stage >= 4
              ? 'The readiness/liveness endpoint fails. Readiness removes traffic; liveness restarts the container with backoff. Pods are not rescheduled for container crashes.'
              : active.detail}
          </p>
          <div className="k8-widget-controls">
            <button type="button" className="k8-btn k8-btn-ghost" onClick={() => setStage((value) => Math.max(0, value - 1))} disabled={stage === 0}>
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" className="k8-btn k8-btn-primary" onClick={() => setStage((value) => Math.min(POD_STAGES.length - 1, value + 1))} disabled={stage === POD_STAGES.length - 1}>
              Next stage <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="k8-widget-panel">
          <span className="k8-micro">Fault injection</span>
          <button
            type="button"
            className={`k8-toggle-card${probeFailing ? ' is-on' : ''}`}
            aria-pressed={probeFailing}
            onClick={() => {
              setProbeFailing((value) => !value);
              if (!probeFailing) setStage(5);
            }}
          >
            <span className="k8-toggle-icon"><AlertTriangle className="h-4 w-4" /></span>
            <span>
              <strong>{probeFailing ? 'Probe failing' : 'Simulate failing probe'}</strong>
              <small>{probeFailing ? 'Click to restore healthy probes.' : 'Toggle a bad readiness/liveness response at the Ready stage.'}</small>
            </span>
          </button>
          <p className="k8-small k8-muted">
            Readiness removes a Pod from Service endpoints; liveness restarts the container. Only a controller creates a replacement Pod.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Scheduling pipeline                                              */
/* ------------------------------------------------------------------ */

const PIPELINE_PROFILES = [
  { id: 'web-1', label: 'web-1 · 0.5 CPU / 512Mi' },
  { id: 'api-1', label: 'api-1 · 1 CPU / 1Gi' },
  { id: 'worker-1', label: 'worker-1 · 1.5 CPU / 1Gi' },
  { id: 'batch-1', label: 'batch-1 · 2 CPU / 2Gi' },
];

export function SchedulingPipelineWidget() {
  const [profile, setProfile] = useState('api-1');
  const [algorithm, setAlgorithm] = useState<SchedulerAlgorithm>('least-allocated');

  const decision = useMemo(() => {
    const { state } = createScenarioState('balanced');
    return schedulePod(state, profile, { algorithm, preemption: false }).decision;
  }, [profile, algorithm]);

  return (
    <section className="k8-widget" aria-label="Scheduler filter and score lab">
      <WidgetHead
        icon={<SlidersHorizontal className="h-4 w-4" />}
        title="Filter, then score, then bind"
        sub="Pick a Pod and scoring strategy against three empty nodes. Only feasible nodes are scored."
      />
      <div className="k8-widget-toolbar">
        <div className="k8-field">
          <label htmlFor="k8-pipeline-pod" className="k8-micro">Pod in the queue</label>
          <select id="k8-pipeline-pod" value={profile} onChange={(event) => setProfile(event.target.value)}>
            {PIPELINE_PROFILES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
        <Segmented
          label="Scoring strategy"
          value={algorithm}
          onChange={setAlgorithm}
          options={[
            { value: 'least-allocated', label: 'Least allocated (spread)' },
            { value: 'most-allocated', label: 'Most allocated (bin-pack)' },
            { value: 'balanced', label: 'Balanced allocation' },
          ]}
        />
      </div>
      <div className="k8-score-table" role="table" aria-label="Per-node scheduling evaluation">
        <div className="k8-score-row k8-score-head" role="row">
          <span role="columnheader">Node</span>
          <span role="columnheader">Filter result</span>
          <span role="columnheader">Score</span>
          <span role="columnheader">Outcome</span>
        </div>
        {decision.nodeResults.map((result) => {
          const winner = result.feasible && result.nodeId === decision.nodeId;
          return (
            <div key={result.nodeId} className={`k8-score-row${winner ? ' is-winner' : ''}`} role="row">
              <span role="cell" className="k8-mono">{result.nodeName}</span>
              <span role="cell">
                {result.feasible ? (
                  <span className="k8-pass"><Check className="h-3 w-3" /> Feasible</span>
                ) : (
                  <span className="k8-fail"><X className="h-3 w-3" /> {result.reasons.join(' · ')}</span>
                )}
              </span>
              <span role="cell" className="k8-score-cell">
                {result.score !== null ? (
                  <>
                    <span className="k8-score-bar" aria-hidden="true"><span style={{ width: `${result.score}%` }} /></span>
                    <span className="k8-mono">{result.score.toFixed(1)}</span>
                  </>
                ) : (
                  <span className="k8-muted">not scored</span>
                )}
              </span>
              <span role="cell">{winner ? <span className="k8-status-pill tone-mint">Bound</span> : result.feasible ? <span className="k8-muted">feasible</span> : <span className="k8-muted">filtered</span>}</span>
            </div>
          );
        })}
      </div>
      <div className="k8-widget-event" aria-live="polite">
        <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{decision.nodeName ? `${decision.podName} → ${decision.nodeName} · ${decision.reason}` : `${decision.podName} Pending · ${decision.reason}`}</span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Resource fit                                                     */
/* ------------------------------------------------------------------ */

const FIT_NODES = [
  { name: 'worker-1', cpuCap: 4000, memCap: 8192, cpuUsed: 1500, memUsed: 2048 },
  { name: 'worker-2', cpuCap: 4000, memCap: 8192, cpuUsed: 2500, memUsed: 3072 },
  { name: 'worker-3', cpuCap: 2000, memCap: 4096, cpuUsed: 0, memUsed: 0 },
];

export function ResourcesFitWidget() {
  const [cpu, setCpu] = useState(1000);
  const [memory, setMemory] = useState(1024);
  const [extraUsed, setExtraUsed] = useState(0);

  const results = FIT_NODES.map((node) => {
    const cpuFree = node.cpuCap - node.cpuUsed - extraUsed * 100;
    const memFree = node.memCap - node.memUsed - extraUsed * 128;
    const reasons = [];
    if (cpu > cpuFree) reasons.push('Insufficient cpu');
    if (memory > memFree) reasons.push('Insufficient memory');
    return { ...node, cpuFree, memFree, reasons, feasible: reasons.length === 0 };
  });

  return (
    <section className="k8-widget" aria-label="Node resource fit calculator">
      <WidgetHead
        icon={<Gauge className="h-4 w-4" />}
        title="Fit is about requests, not idle CPU"
        sub="Move the Pod request and background reservation controls. Scheduling checks allocatable minus existing requests."
      />
      <div className="k8-slider-grid">
        <div className="k8-field">
          <label htmlFor="k8-fit-cpu">Pod CPU request <strong>{formatCpu(cpu)}</strong></label>
          <input id="k8-fit-cpu" type="range" min={100} max={3000} step={100} value={cpu} onChange={(event) => setCpu(Number(event.target.value))} />
        </div>
        <div className="k8-field">
          <label htmlFor="k8-fit-mem">Pod memory request <strong>{formatMemory(memory)}</strong></label>
          <input id="k8-fit-mem" type="range" min={128} max={4096} step={128} value={memory} onChange={(event) => setMemory(Number(event.target.value))} />
        </div>
        <div className="k8-field">
          <label htmlFor="k8-fit-extra">Extra DaemonSet requests per node <strong>{formatCpu(extraUsed * 100)}</strong></label>
          <input id="k8-fit-extra" type="range" min={0} max={10} step={1} value={extraUsed} onChange={(event) => setExtraUsed(Number(event.target.value))} />
        </div>
      </div>
      <div className="k8-node-fit-grid">
        {results.map((node) => (
          <div key={node.name} className={`k8-fit-card${node.feasible ? ' is-ok' : ' is-bad'}`}>
            <div className="k8-panel-top">
              <strong className="k8-mono">{node.name}</strong>
              <span className={`k8-status-pill ${node.feasible ? 'tone-mint' : 'tone-red'}`}>{node.feasible ? 'Feasible' : 'Filtered'}</span>
            </div>
            <Meter label="CPU reserved" value={node.cpuUsed + extraUsed * 100 + (node.feasible ? cpu : 0)} max={node.cpuCap} tone={node.feasible ? 'cobalt' : 'red'} />
            <Meter label="Memory reserved" value={node.memUsed + extraUsed * 128 + (node.feasible ? memory : 0)} max={node.memCap} tone={node.feasible ? 'cobalt' : 'red'} />
            <p className="k8-small">
              Free before Pod: <span className="k8-mono">{formatCpu(node.cpuFree)} CPU / {formatMemory(node.memFree)}</span>
              {node.reasons.length > 0 && <span className="k8-fail"> · {node.reasons.join(' · ')}</span>}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Requests vs limits                                               */
/* ------------------------------------------------------------------ */

export function RequestsLimitsWidget() {
  const [request, setRequest] = useState(256);
  const [limit, setLimit] = useState(512);
  const [usage, setUsage] = useState(280);

  const qos = request === limit ? 'Guaranteed' : request > 0 ? 'Burstable' : 'BestEffort';
  const aboveRequest = usage > request;
  const oom = usage > limit;
  const status = oom ? 'OOMKilled' : aboveRequest ? 'Bursting' : 'Within request';

  return (
    <section className="k8-widget" aria-label="Requests and limits simulator">
      <WidgetHead
        icon={<Cpu className="h-4 w-4" />}
        title="Reservations vs ceilings"
        sub="Requests decide scheduling; limits decide runtime consequences. Watch the cgroup boundary."
      />
      <div className="k8-slider-grid">
        <div className="k8-field">
          <label htmlFor="k8-rl-request">Memory request <strong>{request}Mi</strong></label>
          <input id="k8-rl-request" type="range" min={64} max={1024} step={64} value={request} onChange={(event) => setRequest(Number(event.target.value))} />
        </div>
        <div className="k8-field">
          <label htmlFor="k8-rl-limit">Memory limit <strong>{limit}Mi</strong></label>
          <input id="k8-rl-limit" type="range" min={64} max={1024} step={64} value={limit} onChange={(event) => setLimit(Number(event.target.value))} />
        </div>
        <div className="k8-field">
          <label htmlFor="k8-rl-usage">Simulated working set <strong>{usage}Mi</strong></label>
          <input id="k8-rl-usage" type="range" min={64} max={1280} step={32} value={usage} onChange={(event) => setUsage(Number(event.target.value))} />
        </div>
      </div>
      <div className="k8-memory-stage" aria-live="polite">
        <div className="k8-memory-axis">
          <div className="k8-memory-request" style={{ width: `${(request / 1280) * 100}%` }}>
            <span>request {request}Mi</span>
          </div>
          <div className="k8-memory-limit" style={{ left: `${(limit / 1280) * 100}%` }}>
            <span>limit {limit}Mi</span>
          </div>
          <div className={`k8-memory-usage${oom ? ' is-oom' : aboveRequest ? ' is-burst' : ''}`} style={{ width: `${(Math.min(usage, 1280) / 1280) * 100}%` }}>
            <span>{usage}Mi working set</span>
          </div>
        </div>
        <div className="k8-widget-panel">
          <div className="k8-panel-top">
            <strong>{oom ? 'cgroup OOM kill · exit 137' : aboveRequest ? 'Above request, inside limit' : 'Inside request'}</strong>
            <span className={`k8-status-pill ${oom ? 'tone-red' : aboveRequest ? 'tone-amber' : 'tone-mint'}`}>{status}</span>
          </div>
          <p>
            QoS class <strong>{qos}</strong>. {oom
              ? 'The kernel cgroup OOM killer sends SIGKILL. The container dies and kubelet restarts it; the Pod stays on its node.'
              : aboveRequest
                ? 'The container may use spare node capacity up to its limit; under node pressure it is a more likely eviction target than its request suggests.'
                : 'Memory fits the reservation. Requests reserve capacity during scheduling; this does not stop usage from bursting later.'}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Labels & selectors                                               */
/* ------------------------------------------------------------------ */

const SELECTOR_NODES = [
  { name: 'worker-1', labels: { disk: 'ssd', zone: 'east', gpu: 'no' } },
  { name: 'worker-2', labels: { disk: 'ssd', zone: 'west', gpu: 'no' } },
  { name: 'gpu-1', labels: { disk: 'nvme', zone: 'east', gpu: 'yes' } },
];

const SELECTOR_KEYS = [
  { id: 'disk', required: 'ssd', label: 'disk=ssd' },
  { id: 'zone', required: 'east', label: 'zone=east' },
  { id: 'gpu', required: 'yes', label: 'gpu=yes' },
];

export function LabelsSelectorsWidget() {
  const [selected, setSelected] = useState<string[]>(['disk']);

  function toggle(key: string) {
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  const matched = SELECTOR_NODES.filter((node) =>
    SELECTOR_KEYS.every((key) => !selected.includes(key.id) || node.labels[key.id as keyof typeof node.labels] === key.required),
  );

  return (
    <section className="k8-widget" aria-label="Label selector matcher">
      <WidgetHead
        icon={<Layers className="h-4 w-4" />}
        title="Selectors are exact queries"
        sub="Toggle nodeSelector keys. Every key/value pair must match — there is no partial credit."
      />
      <div className="k8-widget-toolbar">
        <div className="k8-check-row" role="group" aria-label="Node selector requirements">
          {SELECTOR_KEYS.map((key) => (
            <label key={key.id} className={`k8-check-chip${selected.includes(key.id) ? ' is-on' : ''}`}>
              <input type="checkbox" checked={selected.includes(key.id)} onChange={() => toggle(key.id)} />
              <span>{key.label}</span>
            </label>
          ))}
        </div>
        <span className="k8-status-pill tone-mint">
          {matched.length}/{SELECTOR_NODES.length} feasible
        </span>
      </div>
      <div className="k8-selector-grid">
        {SELECTOR_NODES.map((node) => {
          const ok = matched.some((item) => item.name === node.name);
          return (
            <div key={node.name} className={`k8-selector-node${ok ? ' is-ok' : ' is-bad'}`}>
              <div className="k8-panel-top">
                <strong className="k8-mono">{node.name}</strong>
                <span className={`k8-status-pill ${ok ? 'tone-mint' : 'tone-red'}`}>{ok ? 'Matches' : 'Filtered'}</span>
              </div>
              <div className="k8-label-stack">
                {Object.entries(node.labels).map(([key, value]) => (
                  <code key={key} className={SELECTOR_KEYS.some((item) => selected.includes(item.id) && item.id === key) ? (ok ? 'is-match' : 'is-miss') : ''}>
                    {key}={value}
                  </code>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="k8-widget-event" aria-live="polite">
        <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {matched.length === 0
            ? '0/3 nodes are available: 3 nodes didn’t match Pod’s node selector.'
            : `${matched.length}/3 nodes available: ${matched.map((node) => node.name).join(', ')}.`}
        </span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Affinity map                                                     */
/* ------------------------------------------------------------------ */

type AffinityMode = 'node' | 'pod' | 'anti';

const AFFINITY_NODES = [
  { name: 'zone-a-1', zone: 'us-east-1a', labels: ['disk=ssd', 'arch=amd64'], pods: ['cache-7f', 'api-2b'] },
  { name: 'zone-b-1', zone: 'us-east-1b', labels: ['disk=nvme', 'arch=amd64'], pods: ['api-9c'] },
  { name: 'zone-c-1', zone: 'us-east-1c', labels: ['disk=ssd', 'arch=arm64'], pods: [] },
];

export function AffinityMapWidget() {
  const [mode, setMode] = useState<AffinityMode>('node');
  const [requireSsd, setRequireSsd] = useState(true);

  const results = AFFINITY_NODES.map((node) => {
    let ok = true;
    let why = 'Feasible';
    if (mode === 'node') {
      ok = !requireSsd || node.labels.includes('disk=ssd');
      why = ok ? 'Required node affinity matches disk=ssd' : 'Rejected: missing required label disk=ssd';
    } else if (mode === 'pod') {
      ok = node.pods.some((pod) => pod.startsWith('api-'));
      why = ok ? 'Hosts a matching Pod with app=api' : 'Rejected: no matching app=api Pod on this node';
    } else {
      ok = !node.pods.some((pod) => pod.startsWith('web-'));
      why = ok ? 'No matching app=web Pod on this node' : 'Rejected: anti-affinity finds app=web here';
    }
    return { ...node, ok, why };
  });

  return (
    <section className="k8-widget" aria-label="Affinity and anti-affinity visualizer">
      <WidgetHead
        icon={<Workflow className="h-4 w-4" />}
        title="Rules that pull or push Pods"
        sub="Node affinity reads node labels. Inter-pod affinity and anti-affinity read other Pods in a topology domain."
      />
      <div className="k8-widget-toolbar">
        <Segmented
          label="Affinity type"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'node', label: 'Required node affinity' },
            { value: 'pod', label: 'Pod affinity' },
            { value: 'anti', label: 'Pod anti-affinity' },
          ]}
        />
        {mode === 'node' && (
          <label className="k8-inline-check">
            <input type="checkbox" checked={requireSsd} onChange={(event) => setRequireSsd(event.target.checked)} />
            Require disk=ssd
          </label>
        )}
      </div>
      <div className="k8-affinity-grid">
        {results.map((node) => (
          <div key={node.name} className={`k8-affinity-node${node.ok ? ' is-ok' : ' is-bad'}`}>
            <div className="k8-panel-top">
              <strong className="k8-mono">{node.name}</strong>
              <span className="k8-micro">{node.zone}</span>
            </div>
            <div className="k8-label-stack">
              {node.labels.map((label) => <code key={label}>{label}</code>)}
            </div>
            <div className="k8-pod-stack">
              {node.pods.length === 0 ? <span className="k8-muted k8-small">no Pods running</span> : node.pods.map((pod) => (
                <span key={pod} className="k8-mini-pod"><span className="k8-dot tone-mint" />{pod}</span>
              ))}
            </div>
            <p className={`k8-small ${node.ok ? 'k8-pass' : 'k8-fail'}`}>
              {node.ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              {node.why}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Taint gate                                                       */
/* ------------------------------------------------------------------ */

export function TaintGateWidget() {
  const [tolerates, setTolerates] = useState(false);
  const [selectsGpu, setSelectsGpu] = useState(false);

  const gpuBlocked = !tolerates;
  const gpuSelected = selectsGpu;

  return (
    <section className="k8-widget" aria-label="Taint and toleration gate">
      <WidgetHead
        icon={<Lock className="h-4 w-4" />}
        title="Toleration opens the gate; selector chooses it"
        sub="The GPU node carries `dedicated=gpu:NoSchedule`. Toggle the Pod contract and watch both nodes."
      />
      <div className="k8-widget-toolbar">
        <div className="k8-check-row" role="group" aria-label="Pod taint contract">
          <label className={`k8-check-chip${tolerates ? ' is-on' : ''}`}>
            <input type="checkbox" checked={tolerates} onChange={(event) => setTolerates(event.target.checked)} />
            <span>tolerate dedicated=gpu:NoSchedule</span>
          </label>
          <label className={`k8-check-chip${selectsGpu ? ' is-on' : ''}`}>
            <input type="checkbox" checked={selectsGpu} onChange={(event) => setSelectsGpu(event.target.checked)} />
            <span>nodeSelector accelerator=nvidia</span>
          </label>
        </div>
      </div>
      <div className="k8-taint-grid">
        <div className="k8-taint-node">
          <div className="k8-panel-top">
            <strong className="k8-mono">gpu-1</strong>
            <span className="k8-status-pill tone-red">taint: dedicated=gpu:NoSchedule</span>
          </div>
          <p className="k8-small">labels: <code>accelerator=nvidia</code></p>
          <div className={`k8-gate-result ${gpuBlocked ? 'tone-red' : gpuSelected ? 'tone-mint' : 'tone-amber'}`}>
            {gpuBlocked ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
            {gpuBlocked
              ? 'Filtered — taint not tolerated.'
              : gpuSelected
                ? 'Feasible and selected by selector.'
                : 'Feasible, but no rule pulls the Pod here — it may choose general-1.'}
          </div>
        </div>
        <div className="k8-taint-node">
          <div className="k8-panel-top">
            <strong className="k8-mono">general-1</strong>
            <span className="k8-status-pill tone-mint">no taints</span>
          </div>
          <p className="k8-small">labels: <code>disk=nvme</code> · no accelerator label</p>
          <div className={`k8-gate-result ${selectsGpu ? 'tone-red' : 'tone-mint'}`}>
            {selectsGpu ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
            {selectsGpu
              ? 'Filtered — nodeSelector accelerator=nvidia does not match.'
              : 'Feasible. Without a selector, the Pod can land here even if it tolerates the GPU taint.'}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 10. Priority & preemption                                           */
/* ------------------------------------------------------------------ */

export function PriorityPreemptionWidget() {
  const [preemption, setPreemption] = useState(true);
  const result = useMemo(() => {
    const { state } = createScenarioState('pressure');
    return schedulePod(state, 'payments-1', { algorithm: 'least-allocated', preemption });
  }, [preemption]);
  const { decision, state } = result;
  const victims = decision.preemptedPodIds;
  const payments = state.pods.find((pod) => pod.id === 'payments-1');
  const queue = [...state.pods].sort((a, b) => b.priority - a.priority);

  return (
    <section className="k8-widget" aria-label="Priority preemption simulator">
      <WidgetHead
        icon={<Scale className="h-4 w-4" />}
        title="Let the high-priority Pod in"
        sub="Both nodes are full. Payments (priority 10000) needs 1 CPU / 1Gi. Toggle preemption to compare outcomes."
      />
      <div className="k8-widget-toolbar">
        <label className={`k8-inline-check${preemption ? ' is-on' : ''}`}>
          <input type="checkbox" checked={preemption} onChange={(event) => setPreemption(event.target.checked)} />
          preemptionPolicy: PreemptLowerPriority
        </label>
        <span className={`k8-status-pill ${decision.nodeName ? 'tone-mint' : 'tone-red'}`}>
          {decision.nodeName ? `Scheduled on ${decision.nodeName}` : 'Pending'}
        </span>
      </div>
      <div className="k8-widget-grid-2">
        <div className="k8-widget-panel">
          <span className="k8-micro">Queue order (priority desc)</span>
          <div className="k8-queue-list">
            {queue.map((pod) => (
              <div key={pod.id} className={`k8-queue-row${pod.status === 'evicted' ? ' is-evicted' : pod.id === 'payments-1' ? (payments?.status === 'running' ? ' is-done' : ' is-pending') : ''}`}>
                <span className="k8-mono">{pod.name}</span>
                <span className="k8-micro">p={pod.priority}</span>
                <span className={`k8-status-pill ${pod.status === 'running' ? 'tone-mint' : pod.status === 'evicted' ? 'tone-red' : 'tone-amber'}`}>
                  {pod.status}{pod.protected ? ' · PDB' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="k8-widget-panel">
          <span className="k8-micro">Scheduler decision</span>
          {decision.nodeName ? (
            <>
              <p>
                <strong>payments-1 → {decision.nodeName}</strong>
                {victims.length > 0
                  ? ` after evicting ${victims.map((id) => state.pods.find((pod) => pod.id === id)?.name ?? id).join(', ')}.`
                  : ' (a node had room without eviction).'}
              </p>
              <div className="k8-widget-event">
                <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{decision.events[decision.events.length - 1]?.message}</span>
              </div>
            </>
          ) : (
            <p>
              <strong>payments-1 stays Pending.</strong> No node can fit it without removing a protected Pod or expanding capacity. Preemption only targets lower-priority, non-protected Pods.
            </p>
          )}
          <p className="k8-small k8-muted">
            PDB-protected pods are skipped in this simplified model; real kube-scheduler also evaluates disruption budgets and retries after victims terminate.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 11. Replica scaling                                                 */
/* ------------------------------------------------------------------ */

type WorkloadMode = 'deployment' | 'replicaset' | 'daemonset';

export function ReplicaScalingWidget() {
  const [mode, setMode] = useState<WorkloadMode>('deployment');
  const [replicas, setReplicas] = useState(3);
  const nodeCount = 3;
  const podCount = mode === 'daemonset' ? nodeCount : replicas;

  return (
    <section className="k8-widget" aria-label="Workload controller scaling model">
      <WidgetHead
        icon={<Server className="h-4 w-4" />}
        title="Who owns how many Pods?"
        sub="Compare Deployment, ReplicaSet, and DaemonSet sizing on the same three-node cluster."
      />
      <div className="k8-widget-toolbar">
        <Segmented
          label="Workload kind"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'deployment', label: 'Deployment' },
            { value: 'replicaset', label: 'ReplicaSet' },
            { value: 'daemonset', label: 'DaemonSet' },
          ]}
        />
        {mode !== 'daemonset' ? (
          <div className="k8-field k8-field-inline">
            <label htmlFor="k8-replicas">replicas <strong>{replicas}</strong></label>
            <input id="k8-replicas" type="range" min={1} max={6} step={1} value={replicas} onChange={(event) => setReplicas(Number(event.target.value))} />
          </div>
        ) : (
          <span className="k8-micro">1 Pod per eligible node · {nodeCount} nodes</span>
        )}
      </div>
      <div className="k8-owner-chain" aria-live="polite">
        <div className="k8-owner-box">
          <span className="k8-micro">Controller</span>
          <strong>{mode === 'deployment' ? 'Deployment' : mode === 'replicaset' ? 'ReplicaSet' : 'DaemonSet'}</strong>
          <small>{mode === 'deployment' ? 'owns ReplicaSets + rollouts' : mode === 'replicaset' ? 'keeps exact count' : 'one Pod per eligible node'}</small>
        </div>
        <ArrowRight className="k8-owner-arrow h-4 w-4" aria-hidden="true" />
        <div className="k8-owner-box">
          <span className="k8-micro">{mode === 'deployment' ? 'Revision RS' : 'Pods'}</span>
          <strong>{mode === 'deployment' ? 'web-7f9c (new)' : `${podCount} Pod${podCount === 1 ? '' : 's'}`}</strong>
          <small>{mode === 'deployment' ? `desired=${replicas} · maxSurge=1 · maxUnavailable=0` : mode === 'replicaset' ? `desired=${replicas} · self-heals` : 'controller ignores replicas'}</small>
        </div>
        <ArrowRight className="k8-owner-arrow h-4 w-4" aria-hidden="true" />
        <div className="k8-pod-dots" aria-label={`${podCount} Pods`}>
          {Array.from({ length: Math.min(6, podCount) }).map((_, index) => (
            <span key={index} className="k8-pod-dot"><Boxes className="h-4 w-4" /></span>
          ))}
          {podCount > 6 && <span className="k8-micro">+{podCount - 6}</span>}
        </div>
      </div>
      <div className="k8-widget-event" aria-live="polite">
        <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {mode === 'deployment'
            ? `deployment.apps/web scaled: old RS draining only after new Pods pass readiness (desired ${replicas}).`
            : mode === 'replicaset'
              ? `replicaset.apps/web: observes ${podCount} Pods and reconciles any deletion back to ${replicas}.`
              : `daemonset.apps/agent: desired=${nodeCount} equals eligible nodes; adding a node adds a Pod automatically.`}
        </span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 12. Autoscaling loop                                                */
/* ------------------------------------------------------------------ */

const LOAD_LEVELS = [
  { id: 'low', label: 'Low traffic', hpa: 2, nodeTemplateMatches: true },
  { id: 'spike', label: 'Traffic spike', hpa: 6, nodeTemplateMatches: true },
  { id: 'constrained', label: 'GPU/special spike', hpa: 6, nodeTemplateMatches: false },
] as const;

export function AutoscaleLoopWidget() {
  const [loadId, setLoadId] = useState<(typeof LOAD_LEVELS)[number]['id']>('spike');
  const load = LOAD_LEVELS.find((item) => item.id === loadId) ?? LOAD_LEVELS[0];
  const nodesInitial = 2;
  const podsPerNode = 2;
  const capacity = nodesInitial * podsPerNode;
  const pending = Math.max(0, load.hpa - capacity);
  const scaledNodes = load.nodeTemplateMatches ? nodesInitial + Math.ceil(pending / podsPerNode) : nodesInitial;
  const remainingPending = load.nodeTemplateMatches ? Math.max(0, load.hpa - scaledNodes * podsPerNode) : pending;

  return (
    <section className="k8-widget" aria-label="Cluster autoscaling loop model">
      <WidgetHead
        icon={<Activity className="h-4 w-4" />}
        title="HPA adds Pods. Cluster Autoscaler adds Nodes."
        sub="Choose a demand profile. Pending Pods trigger scale-up only if a node template satisfies every constraint."
      />
      <div className="k8-widget-toolbar">
        <Segmented
          label="Demand profile"
          value={loadId}
          onChange={setLoadId}
          options={LOAD_LEVELS.map((item) => ({ value: item.id, label: item.label }))}
        />
      </div>
      <div className="k8-autoscale-grid">
        <div className="k8-auto-box">
          <span className="k8-micro">1 · HPA</span>
          <strong>{load.hpa} replicas</strong>
          <small>Desired from CPU target</small>
        </div>
        <ArrowRight className="k8-owner-arrow h-4 w-4" aria-hidden="true" />
        <div className={`k8-auto-box${pending > 0 ? ' is-warn' : ''}`}>
          <span className="k8-micro">2 · Scheduler</span>
          <strong>{pending} Pending</strong>
          <small>{nodesInitial} nodes × {podsPerNode} Pod slots</small>
        </div>
        <ArrowRight className="k8-owner-arrow h-4 w-4" aria-hidden="true" />
        <div className={`k8-auto-box${remainingPending > 0 ? ' is-bad' : ' is-ok'}`}>
          <span className="k8-micro">3 · Cluster Autoscaler</span>
          <strong>{scaledNodes} nodes</strong>
          <small>{load.nodeTemplateMatches ? 'node template matches constraints' : 'no node template matches GPU/labels'}</small>
        </div>
      </div>
      <div className="k8-widget-event" aria-live="polite">
        <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {remainingPending > 0
            ? `NotTriggerScaleUp: ${remainingPending} Pod(s) cannot be helped by any node template — fix constraints or add a matching pool.`
            : pending > 0
              ? `ScaleUp: adding ${scaledNodes - nodesInitial} node(s) so ${pending} Pending Pod(s) can schedule.`
              : `No scale-up needed: ${load.hpa} Pods fit on existing ${nodesInitial} nodes.`}
        </span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Dispatch                                                            */
/* ------------------------------------------------------------------ */

export function K8sWidget({ widget }: { widget: K8sWidgetId }) {
  switch (widget) {
    case 'cluster-map':
      return <ClusterMapWidget />;
    case 'control-plane-flow':
      return <ControlPlaneFlowWidget />;
    case 'pod-lifecycle':
      return <PodLifecycleWidget />;
    case 'scheduling-pipeline':
      return <SchedulingPipelineWidget />;
    case 'resources-fit':
      return <ResourcesFitWidget />;
    case 'requests-limits':
      return <RequestsLimitsWidget />;
    case 'labels-selectors':
      return <LabelsSelectorsWidget />;
    case 'affinity-map':
      return <AffinityMapWidget />;
    case 'taint-gate':
      return <TaintGateWidget />;
    case 'priority-preemption':
      return <PriorityPreemptionWidget />;
    case 'replica-scaling':
      return <ReplicaScalingWidget />;
    case 'autoscale-loop':
      return <AutoscaleLoopWidget />;
    default:
      return <ClusterMapWidget />;
  }
}
