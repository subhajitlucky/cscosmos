'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  CircleAlert,
  Cpu,
  FlaskConical,
  Gauge,
  HardDrive,
  Layers,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Server,
  SkipForward,
  Terminal,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  K8S_SCENARIOS,
  cloneSchedulerState,
  createScenarioState,
  formatCpu,
  formatMemory,
  getNodeUtilization,
  scheduleAllPending,
  scheduleNextPending,
  schedulePod,
  type K8sNode,
  type K8sPod,
  type SchedulerAlgorithm,
  type SchedulerState,
  type SchedulingDecision,
} from '../lib/scheduler';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_lab_progress';

function podConstraints(pod: K8sPod): string[] {
  const badges: string[] = [];
  if (pod.priority > 0) badges.push(`priority ${pod.priority}`);
  if (pod.gpuRequest > 0) badges.push(`${pod.gpuRequest} GPU`);
  if (pod.nodeSelector) {
    badges.push(`selector ${Object.entries(pod.nodeSelector).map(([k, v]) => `${k}=${v}`).join(',')}`);
  }
  if (pod.nodeAffinity?.length) {
    badges.push(`affinity ${pod.nodeAffinity.map((term) => `${term.key} ${term.operator} ${(term.values ?? []).join('|')}`).join(', ')}`);
  }
  if (pod.tolerations?.length) {
    badges.push(`tolerates ${pod.tolerations.map((tol) => `${tol.key}=${tol.value ?? '*'}:${tol.effect ?? '*'}`).join(', ')}`);
  }
  if (pod.podAffinity) badges.push(`co-locate app=${pod.podAffinity}`);
  if (pod.podAntiAffinity) badges.push(`anti-affinity app=${pod.podAntiAffinity}`);
  if (pod.protected) badges.push('PDB protected');
  return badges;
}

export default function Lab() {
  const initial = useMemo(() => createScenarioState('balanced'), []);
  const [scenarioId, setScenarioId] = useState('balanced');
  const [scenarioMeta, setScenarioMeta] = useState(initial.scenario);
  const [state, setState] = useState<SchedulerState>(initial.state);
  const [algorithm, setAlgorithm] = useState<SchedulerAlgorithm>('least-allocated');
  const [preemption, setPreemption] = useState(true);
  const [decision, setDecision] = useState<SchedulingDecision | null>(null);
  const [logOpen, setLogOpen] = useState(true);
  const { solved, markSolved } = usePracticeProgress(STORAGE_KEY);

  const pendingPods = state.pods.filter((pod) => pod.status === 'pending');
  const runningPods = state.pods.filter((pod) => pod.status === 'running');
  const evictedPods = state.pods.filter((pod) => pod.status === 'evicted');
  const solvedScenarios = K8S_SCENARIOS.filter((scenario) => Boolean(solved[scenario.id])).length;
  const options = { algorithm, preemption };

  function loadScenario(id: string) {
    const next = createScenarioState(id);
    setScenarioId(id);
    setScenarioMeta(next.scenario);
    setState(next.state);
    setAlgorithm(next.scenario.algorithm);
    setPreemption(next.scenario.preemption);
    setDecision(null);
  }

  function handleScenarioChange(id: string) {
    loadScenario(id);
  }

  function runNext() {
    if (pendingPods.length === 0) return;
    const result = scheduleNextPending(state, options);
    if (!result.decision) return;
    setState(result.state);
    setDecision(result.decision);
    if (result.decision.nodeName) markSolved(scenarioId);
  }

  function runAll() {
    if (pendingPods.length === 0) return;
    const result = scheduleAllPending(state, options);
    setState(result.state);
    const last = result.decisions[result.decisions.length - 1] ?? null;
    setDecision(last);
    if (result.decisions.some((item) => item.nodeName)) markSolved(scenarioId);
  }

  function runSingle(podId: string) {
    const result = schedulePod(state, podId, options);
    setState(result.state);
    setDecision(result.decision);
    if (result.decision.nodeName) markSolved(scenarioId);
  }

  function resetScenario() {
    loadScenario(scenarioId);
  }

  function addNode() {
    setState((previous) => {
      const next = cloneSchedulerState(previous);
      const number = next.nodes.length + 1;
      const node: K8sNode = {
        id: `node-extra-${number}`,
        name: `extra-${number}`,
        zone: `us-east-1${String.fromCharCode(96 + Math.min(26, number))}`,
        labels: {
          'topology.kubernetes.io/zone': `us-east-1${String.fromCharCode(96 + Math.min(26, number))}`,
          'kubernetes.io/hostname': `extra-${number}`,
          disk: 'nvme',
        },
        taints: [],
        cpuCapacity: 4000,
        memoryCapacity: 8192,
        gpuCapacity: 0,
        cpuUsed: 0,
        memoryUsed: 0,
        gpuUsed: 0,
        podIds: [],
        ready: true,
      };
      next.nodes.push(node);
      next.events.push({
        id: next.nextEventId++,
        kind: 'info',
        message: `Node ${node.name} joined the cluster · allocatable 4 CPU / 8Gi · zone ${node.zone}`,
        nodeName: node.name,
      });
      return next;
    });
  }

  const decisionRows = decision
    ? Array.from(new Map(decision.nodeResults.map((row) => [row.nodeId, row])).values())
    : [];
  const newestEvents = [...state.events].reverse().slice(0, 22);

  return (
    <div className="k8-lab-page">
      <div className="k8-container k8-lab-head">
        <div>
          <Link href={`${BASE}/labs`} className="k8-back-link">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Labs
          </Link>
          <p className="k8-kicker">Interactive lab · kube-scheduler under glass</p>
          <h1 className="k8-h1 k8-h1-sm">Scheduler Flight Deck</h1>
          <p className="k8-lede">
            Load a scenario, inspect the contracts, then run the scheduler. Every node shows why it
            passed or failed filtering, its score, and the event Kubernetes would record.
          </p>
        </div>
        <div className="k8-lab-progress">
          <div className="k8-progress-ring k8-progress-ring-sm" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" className="k8-ring-track" />
              <circle
                cx="60"
                cy="60"
                r="50"
                className="k8-ring-value"
                strokeDasharray={`${(solvedScenarios / K8S_SCENARIOS.length) * 314.16} 314.16`}
              />
            </svg>
            <span>{solvedScenarios}/{K8S_SCENARIOS.length}</span>
          </div>
          <div>
            <span className="k8-micro">Scenarios completed locally</span>
            <strong>{solvedScenarios === K8S_SCENARIOS.length ? 'Flight deck cleared' : 'Keep experimenting'}</strong>
            <p>Progress is stored in this browser. Every scenario can be replayed.</p>
          </div>
        </div>
      </div>

      <div className="k8-container k8-lab-shell">
        <section className="k8-lab-controls" aria-label="Lab controls">
          <div className="k8-field k8-lab-scenario-field">
            <label htmlFor="k8-lab-scenario" className="k8-micro">Scenario</label>
            <select
              id="k8-lab-scenario"
              value={scenarioId}
              onChange={(event) => handleScenarioChange(event.target.value)}
            >
              {K8S_SCENARIOS.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>{scenario.name}</option>
              ))}
            </select>
            <p className="k8-lab-blurb">{scenarioMeta.blurb}</p>
          </div>

          <div className="k8-field">
            <span className="k8-micro">NodeResourcesFit strategy</span>
            <div className="k8-seg" role="group" aria-label="Scoring strategy">
              {([
                ['least-allocated', 'LeastAllocated · spread'],
                ['most-allocated', 'MostAllocated · bin-pack'],
                ['balanced', 'BalancedAllocation'],
              ] as [SchedulerAlgorithm, string][]).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={algorithm === value ? 'is-active' : ''}
                  aria-pressed={algorithm === value}
                  onClick={() => setAlgorithm(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className={`k8-inline-check${preemption ? ' is-on' : ''}`}>
              <input
                type="checkbox"
                checked={preemption}
                onChange={(event) => setPreemption(event.target.checked)}
              />
              Preemption enabled for higher-priority Pending Pods
            </label>
          </div>

          <div className="k8-lab-action-row">
            <button type="button" className="k8-btn k8-btn-amber" onClick={runNext} disabled={pendingPods.length === 0}>
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Schedule next Pod
            </button>
            <button type="button" className="k8-btn k8-btn-primary" onClick={runAll} disabled={pendingPods.length === 0}>
              <Play className="h-4 w-4" aria-hidden="true" />
              Schedule all pending
            </button>
            <button type="button" className="k8-btn k8-btn-outline" onClick={addNode}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add node
            </button>
            <button type="button" className="k8-btn k8-btn-ghost" onClick={resetScenario}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset scenario
            </button>
          </div>
        </section>

        <div className="k8-lab-stats" role="status" aria-live="polite">
          <div><span className="k8-micro">Pending</span><strong>{pendingPods.length}</strong></div>
          <div><span className="k8-micro">Running</span><strong>{runningPods.length}</strong></div>
          <div><span className="k8-micro">Nodes ready</span><strong>{state.nodes.filter((node) => node.ready).length}/{state.nodes.length}</strong></div>
          <div><span className="k8-micro">Evicted / preempted</span><strong>{evictedPods.length}</strong></div>
          <div className="k8-lab-stats-note">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            {pendingPods.length === 0
              ? 'Queue drained. Reset or add capacity to experiment again.'
              : `${pendingPods.length} Pod(s) waiting in priority order. Configure strategy, then schedule.`}
          </div>
        </div>

        <div className="k8-lab-grid">
          <section className="k8-lab-floor" aria-label="Cluster floor">
            <div className="k8-lab-panel-head">
              <div>
                <span className="k8-micro">Cluster floor</span>
                <h2>Worker nodes &amp; Pod slots</h2>
              </div>
              <span className="k8-lab-floor-controls">
                <Server className="h-3.5 w-3.5" aria-hidden="true" />
                {state.nodes.length} nodes
              </span>
            </div>
            <div className="k8-floor-scroll">
              <div className="k8-floor-nodes">
                {state.nodes.map((node) => {
                  const util = getNodeUtilization(node);
                  const nodePods = node.podIds
                    .map((id) => state.pods.find((pod) => pod.id === id))
                    .filter((pod): pod is K8sPod => Boolean(pod));
                  const runningCount = nodePods.length;
                  return (
                    <article key={node.id} className="k8-floor-node">
                      <div className="k8-floor-node-head">
                        <div>
                          <strong>{node.name}</strong>
                          <span>{node.zone}</span>
                        </div>
                        <span className={`k8-status-pill ${node.ready ? 'tone-mint' : 'tone-red'}`}>
                          {node.ready ? 'Ready' : 'NotReady'}
                        </span>
                      </div>
                      {node.taints.length > 0 && (
                        <div className="k8-floor-taints">
                          {node.taints.map((taint) => (
                            <span key={`${taint.key}-${taint.effect}`} className="k8-taint-chip">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              {taint.key}{taint.value ? `=${taint.value}` : ''}:{taint.effect}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="k8-floor-labels">
                        {Object.entries(node.labels)
                          .filter(([key]) => !key.startsWith('kubernetes.io/') && !key.startsWith('topology.kubernetes.io/'))
                          .map(([key, value]) => <code key={key}>{key}={value}</code>)}
                        {node.gpuCapacity > 0 && <code>gpu={node.gpuCapacity}</code>}
                      </div>
                      <div className="k8-meter-list">
                        <div className={`k8-meter-row${util.cpuPercent > 85 ? ' is-hot' : ''}`}>
                          <span><Cpu className="h-3 w-3" aria-hidden="true" /> CPU requests</span>
                          <div className="k8-meter-track" role="img" aria-label={`CPU requests ${util.cpuPercent}%`}>
                            <span className="k8-meter-fill tone-cobalt" style={{ width: `${util.cpuPercent}%` }} />
                          </div>
                          <em>{formatCpu(node.cpuUsed)} / {formatCpu(node.cpuCapacity)}</em>
                        </div>
                        <div className={`k8-meter-row${util.memoryPercent > 85 ? ' is-hot' : ''}`}>
                          <span><HardDrive className="h-3 w-3" aria-hidden="true" /> Memory requests</span>
                          <div className="k8-meter-track" role="img" aria-label={`Memory requests ${util.memoryPercent}%`}>
                            <span className="k8-meter-fill tone-amber" style={{ width: `${util.memoryPercent}%` }} />
                          </div>
                          <em>{formatMemory(node.memoryUsed)} / {formatMemory(node.memoryCapacity)}</em>
                        </div>
                        {node.gpuCapacity > 0 && (
                          <div className="k8-meter-row">
                            <span><Layers className="h-3 w-3" aria-hidden="true" /> GPU</span>
                            <div className="k8-meter-track" role="img" aria-label={`GPU allocated ${util.gpuPercent}%`}>
                              <span className="k8-meter-fill tone-mint" style={{ width: `${util.gpuPercent}%` }} />
                            </div>
                            <em>{node.gpuUsed} / {node.gpuCapacity}</em>
                          </div>
                        )}
                      </div>
                      <div className="k8-floor-slots" aria-label={`${runningCount} Pods on ${node.name}`}>
                        {nodePods.length === 0 ? (
                          <span className="k8-floor-empty-slot">no Pods bound</span>
                        ) : (
                          nodePods.map((pod) => (
                            <span key={pod.id} className="k8-floor-pod">
                              <Box className="h-3 w-3" aria-hidden="true" />
                              {pod.name}
                              <small>{formatCpu(pod.cpuRequest)} · {formatMemory(pod.memoryRequest)}</small>
                            </span>
                          ))
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          <aside className="k8-lab-decision" aria-label="Latest scheduling decision">
            <div className="k8-lab-panel-head">
              <div>
                <span className="k8-micro">Decision inspector</span>
                <h2>Filter → Score → Bind</h2>
              </div>
              <Gauge className="h-4 w-4" aria-hidden="true" />
            </div>

            {!decision ? (
              <div className="k8-decision-empty">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
                <h3>No decision yet</h3>
                <p>
                  Pick a scenario and press <strong>Schedule next Pod</strong>. Every feasible node
                  gets a score; rejected nodes list the exact filters that failed.
                </p>
                <ol className="k8-decision-steps">
                  <li><span>1</span> Filter plugins eliminate impossible nodes.</li>
                  <li><span>2</span> Score plugins rank survivors for your strategy.</li>
                  <li><span>3</span> The highest score wins and binds.</li>
                </ol>
              </div>
            ) : (
              <>
                <div className={`k8-decision-verdict${decision.nodeName ? ' is-ok' : ' is-bad'}`}>
                  <span className="k8-micro">{decision.nodeName ? 'Bound' : 'Unschedulable'}</span>
                  <strong>{decision.podName}</strong>
                  <p>{decision.reason}</p>
                </div>
                {decision.preemptedPodIds.length > 0 && (
                  <div className="k8-decision-preempted">
                    <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Preempted: {decision.preemptedPodIds.map((id) => state.pods.find((pod) => pod.id === id)?.name ?? id).join(', ')}
                  </div>
                )}
                <div className="k8-decision-table" role="table" aria-label="Node filter and score results">
                  <div className="k8-decision-row k8-decision-head" role="row">
                    <span role="columnheader">Node</span>
                    <span role="columnheader">Filter / Score</span>
                    <span role="columnheader">Result</span>
                  </div>
                  {decisionRows.map((row) => {
                    const winner = decision.nodeName === row.nodeName && row.feasible;
                    return (
                      <div key={row.nodeId} className={`k8-decision-row${winner ? ' is-winner' : ''}`} role="row">
                        <span role="cell" className="k8-mono">{row.nodeName}</span>
                        <span role="cell">
                          {row.feasible ? (
                            <span className="k8-decision-score">
                              <span className="k8-score-bar" aria-hidden="true"><span style={{ width: `${row.score ?? 0}%` }} /></span>
                              <strong>{row.score?.toFixed(1)}</strong>
                            </span>
                          ) : (
                            <span className="k8-fail"><X className="h-3 w-3" aria-hidden="true" /> {row.reasons.join(' · ')}</span>
                          )}
                        </span>
                        <span role="cell">{winner ? <span className="k8-status-pill tone-mint">Winner</span> : row.feasible ? <span className="k8-muted k8-small">feasible</span> : <span className="k8-muted k8-small">filtered</span>}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </aside>
        </div>

        <div className="k8-lab-lower">
          <section className="k8-lab-queue" aria-label="Pod queue">
            <div className="k8-lab-panel-head">
              <div>
                <span className="k8-micro">Workload queue</span>
                <h2>{pendingPods.length} pending · {runningPods.length} running</h2>
              </div>
              <Box className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="k8-queue-table-wrap">
              <table className="k8-queue-table">
                <thead>
                  <tr>
                    <th scope="col">Pod</th>
                    <th scope="col">State</th>
                    <th scope="col">Requests</th>
                    <th scope="col">Placement contract</th>
                    <th scope="col"><span className="k8-visually-hidden">Action</span></th>
                  </tr>
                </thead>
                <tbody>
                  {state.pods.map((pod) => {
                    const badges = podConstraints(pod);
                    return (
                      <tr key={pod.id} className={pod.status === 'pending' ? 'is-pending' : pod.status === 'evicted' ? 'is-evicted' : ''}>
                        <td>
                          <strong>{pod.name}</strong>
                          <small>{pod.kind ?? 'Pod'} · app={pod.app}</small>
                        </td>
                        <td>
                          <span className={`k8-status-pill ${pod.status === 'running' ? 'tone-mint' : pod.status === 'evicted' ? 'tone-red' : 'tone-amber'}`}>
                            {pod.status === 'running' ? `Running · ${state.nodes.find((node) => node.id === pod.nodeId)?.name ?? pod.nodeId}` : pod.status}
                          </span>
                          {pod.schedulingReason && <small className="k8-pod-reason">{pod.schedulingReason}</small>}
                        </td>
                        <td>
                          <span className="k8-mono">{formatCpu(pod.cpuRequest)} CPU</span>
                          <small>{formatMemory(pod.memoryRequest)} mem{pod.gpuRequest > 0 ? ` · ${pod.gpuRequest} GPU` : ''}</small>
                        </td>
                        <td>
                          <div className="k8-constraint-list">
                            {badges.length === 0 ? <span className="k8-muted k8-small">unconstrained</span> : badges.map((badge) => <code key={badge}>{badge}</code>)}
                          </div>
                        </td>
                        <td className="k8-queue-action-cell">
                          {pod.status === 'pending' && (
                            <button
                              type="button"
                              className="k8-btn k8-btn-sm k8-btn-outline"
                              onClick={() => runSingle(pod.id)}
                              aria-label={`Schedule ${pod.name}`}
                            >
                              Schedule <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="k8-lab-events" aria-label="Scheduler event log">
            <div className="k8-lab-panel-head">
              <div>
                <span className="k8-micro">Event stream</span>
                <h2>Scheduler log</h2>
              </div>
              <button
                type="button"
                className="k8-link-btn"
                onClick={() => setLogOpen((open) => !open)}
                aria-expanded={logOpen}
                aria-controls="k8-lab-event-list"
              >
                {logOpen ? 'Collapse' : 'Expand'}
              </button>
            </div>
            {logOpen && (
              <ol id="k8-lab-event-list" className="k8-event-list" reversed>
                {newestEvents.map((event) => (
                  <li key={event.id} className={`k8-event k8-event-${event.kind}`}>
                    <span className="k8-event-id">#{event.id}</span>
                    <p>{event.message}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="k8-lab-foot">
          <span><CaretHint /> Every score is computed from requests — never from live usage.</span>
          <span>
            <Link href={`${BASE}/concepts/scheduling-lifecycle`}>Review scheduling lifecycle</Link>
            {' · '}
            <Link href={`${BASE}/concepts/preemption`}>Review preemption</Link>
          </span>
        </div>
      </div>
    </div>
  );
}

function CaretHint() {
  return <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />;
}
