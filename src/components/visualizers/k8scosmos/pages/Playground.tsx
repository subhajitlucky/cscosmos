'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';

const BASE = '/devops/k8scosmos';

interface KubectlPreset {
  id: string;
  group: 'Inspect' | 'Placement' | 'Operate';
  command: string;
  label: string;
  explains: string;
  output: string;
}

const PRESETS: KubectlPreset[] = [
  {
    id: 'get-pods',
    group: 'Inspect',
    command: 'kubectl get pods -A -o wide',
    label: 'All Pods with nodes and IPs',
    explains:
      'Scope the incident first: find Pending/CrashLoopBackOff Pods, their assigned nodes, and restart counts.',
    output: `NAMESPACE     NAME                       READY   STATUS             RESTARTS   AGE    NODE
default       api-7d9f8c6b5-2xk9p        1/1     Running            0          2d     worker-1
default       api-7d9f8c6b5-8nq2m        1/1     Running            0          2d     worker-2
default       web-6f7b9d5c4-4k2p         1/1     Running            0          5d     worker-1
default       web-6f7b9d5c4-v7t1c         1/1     Running            0          5d     worker-2
default       cache-0                    1/1     Running            0          11d    worker-2
default       trainer-0                  0/1     Pending            0          6m     <none>
prod          payments-6b7f9-4k2p        1/1     Running            0          1d     worker-1
prod          payments-6b7f9-9x2m        1/1     Running            0          1d     worker-2
kube-system   coredns-7db6d8ff4d-q9s2m   1/1     Running            2          41d    worker-1
kube-system   kube-proxy-9x4kz           1/1     Running            0          41d    worker-2`,
  },
  {
    id: 'describe-pending',
    group: 'Inspect',
    command: 'kubectl describe pod trainer-0',
    label: 'Why a Pod is Pending',
    explains:
      'The Events section names filters that rejected nodes. Here it is nodeSelector/affinity, insufficient GPU, and an untolerated taint.',
    output: `Name:             trainer-0
Namespace:        default
Priority:         5000
Priority Class:   ml-training
Node:             <none>
Status:           Pending
Labels:           app=trainer
                  job=training-run-42
Containers:
  trainer:
    Image:      registry.internal.example/trainer:4.2.1
    Requests:
      cpu:               2
      memory:            4Gi
      nvidia.com/gpu:    1
    Limits:
      nvidia.com/gpu:    1
  Tolerations:      dedicated=gpu:NoSchedule
  Node-Selectors:   accelerator=nvidia
Conditions:
  Type           Status
  PodScheduled   False
Events:
  Type     Reason            Age    From               Message
  ----     ------            ----   ----               -------
  Warning  FailedScheduling  25s    default-scheduler  0/4 nodes are available:
           2 node(s) didn't match Pod's node affinity/selector,
           3 Insufficient nvidia.com/gpu,
           1 node(s) had untolerated taint {dedicated: gpu}.`,
  },
  {
    id: 'get-nodes',
    group: 'Inspect',
    command: 'kubectl get nodes -o wide',
    label: 'Node inventory',
    explains:
      'Confirm node readiness, versions, IPs, and whether a node is cordoned (SchedulingDisabled).',
    output: `NAME       STATUS                     ROLES           AGE   VERSION   INTERNAL-IP    OS-IMAGE             KERNEL-VERSION
worker-1   Ready                      <none>          41d   v1.32.2   10.0.1.21      Ubuntu 24.04.1 LTS   6.8.0-51-generic
worker-2   Ready                      <none>          41d   v1.32.2   10.0.1.22      Ubuntu 24.04.1 LTS   6.8.0-51-generic
worker-3   Ready                      <none>          12d   v1.32.2   10.0.1.23      Ubuntu 24.04.1 LTS   6.8.0-51-generic
gpu-1      Ready                      gpu            9d    v1.32.2   10.0.1.31      Ubuntu 24.04.1 LTS   6.8.0-51-generic`,
  },
  {
    id: 'node-labels-taints',
    group: 'Inspect',
    command: 'kubectl get nodes --show-labels',
    label: 'Labels on nodes',
    explains:
      'Selectors and affinity only match labels that actually exist on nodes. Check this before editing a Pod.',
    output: `NAME       STATUS   ROLES   AGE   LABELS
worker-1   Ready    <none>  41d   accelerator=<none>,arch=amd64,disk=nvme,kubernetes.io/hostname=worker-1,topology.kubernetes.io/zone=us-east-1a
worker-2   Ready    <none>  41d   accelerator=<none>,arch=amd64,disk=nvme,kubernetes.io/hostname=worker-2,topology.kubernetes.io/zone=us-east-1b
worker-3   Ready    <none>  12d   accelerator=<none>,arch=arm64,disk=standard,kubernetes.io/hostname=worker-3,topology.kubernetes.io/zone=us-east-1c
gpu-1      Ready    gpu    9d    accelerator=nvidia,arch=amd64,disk=nvme,kubernetes.io/hostname=gpu-1,topology.kubernetes.io/zone=us-east-1b
# Taints shown separately:
# gpu-1: dedicated=gpu:NoSchedule`,
  },
  {
    id: 'describe-node',
    group: 'Inspect',
    command: 'kubectl describe node worker-1',
    label: 'Capacity vs allocatable',
    explains:
      'Scheduling compares requests to Allocatable, not Capacity. The Allocated resources table explains exactly how full the node is.',
    output: `Name:               worker-1
Roles:              <none>
Labels:             topology.kubernetes.io/zone=us-east-1a
                    disk=nvme
                    kubernetes.io/hostname=worker-1
Taints:             <none>
Unschedulable:      false
Capacity:
  cpu:                8
  memory:             32Gi
  pods:               110
Allocatable:
  cpu:                7800m
  memory:             30Gi
  pods:               110
Non-terminated Pods:          (8 in total)
  Namespace    Name                       CPU Requests   CPU Limits   Memory Requests   Memory Limits
  kube-system  kube-proxy-9x4kz           0 (0%)         0 (0%)       0 (0%)            0 (0%)
  kube-system  coredns-7db6d8ff4d-q9s2m   100m (1%)      0 (0%)       70Mi (0%)         170Mi (0%)
  default      web-6f7b9d5c4-4k2p         500m (6%)      1 (12%)      512Mi (1%)        1Gi (3%)
  default      api-7d9f8c6b5-2xk9p         250m (3%)      1 (12%)      256Mi (0%)        512Mi (1%)
  default      cache-0                    500m (6%)      1 (12%)      1Gi (3%)          2Gi (6%)
Allocated resources:
  Resource           Requests          Limits
  cpu                3.15 (40%)        6.4 (82%)
  memory             4.4Gi (14%)       9.2Gi (30%)`,
  },
  {
    id: 'events',
    group: 'Inspect',
    command: 'kubectl get events -A --sort-by=.lastTimestamp | tail -n 12',
    label: 'Latest cluster events',
    explains:
      'Events are the audit trail for scheduling, kubelet, controllers, and autoscaler. Read them newest-last or sort explicitly.',
    output: `kube-system   2m    Warning   NotTriggerScaleUp  cluster-autoscaler  pod trainer-0 didn't trigger scale-up: no node group with accelerator=nvidia and GPU resource
default       25s   Warning   FailedScheduling   default-scheduler   0/4 nodes are available: 2 node(s) didn't match Pod's node affinity/selector, 3 Insufficient nvidia.com/gpu, 1 untolerated taint {dedicated: gpu}
default       18s   Normal    Pulling            kubelet             Pulling image "ghcr.io/example/api:2.4.0"
default       16s   Normal    Pulled             kubelet             Successfully pulled image "ghcr.io/example/api:2.4.0" in 1.842s
default       15s   Normal    Created            kubelet             Created container: api
default       14s   Normal    Started            kubelet             Started container api
prod          9s    Normal    ScalingReplicaSet  deployment-controller  Scaled up replica set payments-6b7f9 from 2 to 3
prod          8s    Normal    SuccessfulCreate   replicaset-controller   Created pod: payments-6b7f9-9x2m
prod          7s    Normal    Scheduled          default-scheduler       Successfully assigned prod/payments-6b7f9-9x2m to worker-2
prod          4s    Normal    Ready              kubelet             Readiness probe passed`,
  },
  {
    id: 'cluster-info',
    group: 'Inspect',
    command: 'kubectl cluster-info',
    label: 'Control plane endpoints',
    explains:
      'Confirms which API server you are talking to. Always check context and cluster-info before destructive commands.',
    output: `Kubernetes control plane is running at https://api.prod-us-east.example:6443
CoreDNS is running at https://api.prod-us-east.example:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy

To further debug and diagnose cluster problems, use 'kubectl cluster-info dump'.

Current context: prod-us-east (namespace: default)
# API server latency over last 5m: p50 18ms · p99 64ms
# etcd members: 3/3 healthy · leader us-east-1a · revision 48121
# kube-scheduler: 1 active · kube-controller-manager: 1 active`,
  },
  {
    id: 'explain-affinity',
    group: 'Placement',
    command: 'kubectl explain pod.spec.affinity.nodeAffinity',
    label: 'Built-in field docs',
    explains:
      '`kubectl explain` reads the OpenAPI schema served by the API server — the exact version your cluster expects.',
    output: `KIND:       Pod
VERSION:    v1

FIELD: nodeAffinity <NodeAffinity>

DESCRIPTION:
    Describes node affinity scheduling rules for the pod.

FIELDS:
  preferredDuringSchedulingIgnoredDuringExecution <[]PreferredSchedulingTerm>
    The scheduler will prefer to schedule pods to nodes that satisfy the affinity
    expressions specified by this field, but it may choose a node that violates
    one or more of the expressions. The node that is most preferred is the one
    with the greatest sum of weights.

  requiredDuringSchedulingIgnoredDuringExecution <NodeSelector>
    If the affinity requirements specified by this field are not met at
    scheduling time, the pod will not be scheduled onto the node. If the affinity
    requirements are no longer met after the pod is scheduled (e.g. during a
    rolling update), the pod continues to run.`,
  },
  {
    id: 'describe-pdb',
    group: 'Placement',
    command: 'kubectl get pdb -A',
    label: 'Disruption budgets',
    explains:
      'PDBs protect availability during drains. If allowed disruptions is 0, `kubectl drain` blocks.',
    output: `NAMESPACE   NAME         MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE
default     api-pdb      2               N/A               1                     14d
default     cache-pdb    N/A             0                 0                     11d
prod        payments-pdb 2               N/A               1                     21d
# cache-pdb: desiredHealthy=3, currentHealthy=3, disruptionsAllowed=0
# A PDB with minAvailable equal to replicas blocks all voluntary eviction.`,
  },
  {
    id: 'root-cause',
    group: 'Placement',
    command: 'kubectl describe pod cache-1 | sed -n \'/Events:/,$p\'',
    label: 'Anti-affinity rejection',
    explains:
      'Read the grouped scheduler rejection: required pod anti-affinity with one Pod per node caps replicas at the node count.',
    output: `Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
  Warning  FailedScheduling  14s   default-scheduler  0/3 nodes are available:
           3 node(s) didn't match pod anti-affinity rules.
  Warning  FailedScheduling  9s    default-scheduler  0/3 nodes are available:
           3 node(s) didn't match pod anti-affinity rules.
# Note: preemption is skipped because no lower-priority victim would make a
# node satisfy the anti-affinity rule. Add a node or relax preferred/anti-affinity.`,
  },
  {
    id: 'describe-preemption',
    group: 'Placement',
    command: 'kubectl get events --field-selector reason=Preempted',
    label: 'Preemption evidence',
    explains:
      'Preemption shows up as Normal/Preempted or Warning/Preempted events; the preempted Pod disappears and its controller creates a replacement.',
    output: `LAST SEEN   TYPE      REASON     OBJECT                     MESSAGE
3m          Normal    Preempted  pod/payments-6b7f9-9x2m   Preempted by higher priority pod payments-6b7f9-4k2p on node worker-2
3m          Warning   Preempted  pod/batch-7c9d-2xk9p      Preempted by higher priority pod payments-6b7f9-4k2p on node worker-2
# Victims: batch-7c9d-2xk9p (priority 100, no protection), preemptor priority 100000
# Scheduler retries payments once victim resources are released.`,
  },
  {
    id: 'apply-web',
    group: 'Operate',
    command: 'kubectl apply -f web.yaml',
    label: 'Apply a Deployment',
    explains:
      'Server-side dry-run shows what will change without persisting. This is the normal rollout entry point.',
    output: `deployment.apps/web configured
service/web unchanged
# server-side diff:
#   deployment.apps/web  replicas 2 → 3
#   deployment.apps/web  template.spec.containers[0].image nginx:1.27.0 → nginx:1.27.1
# rollout started: new ReplicaSet web-7f9c9d5c4 (maxSurge=1, maxUnavailable=0)`,
  },
  {
    id: 'rollout-status',
    group: 'Operate',
    command: 'kubectl rollout status deploy/web',
    label: 'Watch rollout progress',
    explains:
      'Rollout status waits on readiness. A stalled rollout means new Pods are not becoming Available.',
    output: `Waiting for deployment "web" rollout to finish: 1 out of 3 new replicas have been updated...
Waiting for deployment "web" rollout to finish: 2 out of 3 new replicas have been updated...
Waiting for deployment "web" rollout to finish: 2 old replicas are pending termination...
deployment "web" successfully rolled out
# kubectl get rs -l app=web
# NAME              DESIRED   CURRENT   READY   AGE
# web-6f7b9d5c4     0         0         0       5d
# web-7f9c9d5c4     3         3         3       42s`,
  },
  {
    id: 'rollout-undo',
    group: 'Operate',
    command: 'kubectl rollout undo deploy/web --to-revision=2',
    label: 'Roll back a release',
    explains:
      'Rollback re-scales an earlier ReplicaSet and replays its Pod template through the same rolling update rules.',
    output: `deployment.apps/web rolled back
# kubectl rollout history deploy/web
# deployment.apps/web
# REVISION  CHANGE-CAUSE
# 1         kubectl apply --filename=web.yaml --record=true
# 2         kubectl set image deploy/web web=nginx:1.26.3
# 3         kubectl apply --filename=web.yaml (rolled back to 2)
# kubectl rollout status deploy/web
# deployment "web" successfully rolled out`,
  },
  {
    id: 'drain',
    group: 'Operate',
    command: 'kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data',
    label: 'Evict Pods for maintenance',
    explains:
      'Drain cordons a node and evicts Pods through the Eviction API, respecting PDBs. It skips DaemonSet Pods only when told.',
    output: `node/worker-2 cordoned
evicting pod default/web-6f7b9d5c4-v7t1c
evicting pod prod/payments-6b7f9-9x2m
evicting pod default/cache-0
error when evicting pods/"cache-0" -n "default" (will retry after 5s):
  Cannot evict pod as it would violate the pod's disruption budget.
# cache-0 is StatefulSet db with cache-pdb (minAvailable=3, replicas=3) -> 0 allowed disruptions.
# Drain remains blocked until you scale, relax the PDB intentionally, or stop maintenance.`,
  },
  {
    id: 'cordon',
    group: 'Operate',
    command: 'kubectl cordon worker-2 && kubectl uncordon worker-2',
    label: 'Cordon and uncordon',
    explains:
      'Cordon only marks a node unschedulable; running Pods stay. Uncordoning lets new Pods schedule again.',
    output: `node/worker-2 cordoned
# kubectl get node worker-2
# NAME       STATUS                     ROLES    AGE   VERSION
# worker-2   Ready,SchedulingDisabled   <none>   41d   v1.32.2
node/worker-2 uncordoned
# kubectl get node worker-2
# NAME       STATUS   ROLES    AGE   VERSION
# worker-2   Ready    <none>   41d   v1.32.2`,
  },
  {
    id: 'taint-gpu',
    group: 'Operate',
    command: 'kubectl taint nodes gpu-1 dedicated=gpu:NoSchedule',
    label: 'Taint a dedicated pool',
    explains:
      'Taints take effect immediately for new scheduling decisions. Existing Pods are not evicted for NoSchedule.',
    output: `node/gpu-1 tainted
# kubectl describe node gpu-1 | grep Taints
Taints:             dedicated=gpu:NoSchedule
# Existing pods on gpu-1 without a matching toleration keep running for NoSchedule.
# To evict them too, use NoExecute: kubectl taint nodes gpu-1 dedicated=gpu:NoExecute
# Remove a taint: kubectl taint nodes gpu-1 dedicated=gpu:NoSchedule-`,
  },
];

const GROUP_LABELS: KubectlPreset['group'][] = ['Inspect', 'Placement', 'Operate'];

function runCommand(raw: string): { output: string; matched: KubectlPreset | null } {
  const normalized = raw.trim().replace(/\s+/g, ' ');
  const preset = PRESETS.find((item) => item.command === normalized) ??
    PRESETS.find((item) => normalized.startsWith(item.command.split(' | ')[0]) && item.command.startsWith(normalized.split(' | ')[0]));
  if (preset) return { output: preset.output, matched: preset };
  if (!normalized) {
    return { output: 'Enter a kubectl command or choose a guided command from the left.', matched: null };
  }
  if (normalized.startsWith('kubectl get ')) {
    return {
      output: `No live cluster is attached to this simulator.\nTry one of the ${PRESETS.length} guided commands on the left, or check the runbook for copy-ready recipes.`,
      matched: null,
    };
  }
  return {
    output: `Command not simulated: ${raw.trim()}\nThis sandbox ships ${PRESETS.length} realistic kubectl transcripts. Pick a guided command to see exact output and explanations.`,
    matched: null,
  };
}

export default function Playground() {
  const [input, setInput] = useState('kubectl get pods -A -o wide');
  const [active, setActive] = useState<KubectlPreset>(PRESETS[0]);
  const [output, setOutput] = useState(PRESETS[0].output);
  const [history, setHistory] = useState<{ command: string; output: string; matched: KubectlPreset | null }[]>([]);
  const [copied, setCopied] = useState(false);
  const outputRef = useRef<HTMLPreElement>(null);

  const matchedCount = useMemo(() => history.filter((item) => item.matched).length, [history]);

  function execute(command: string) {
    const result = runCommand(command);
    setInput(command);
    setOutput(result.output);
    setHistory((previous) => [{ command: command.trim(), ...result }, ...previous].slice(0, 12));
    if (result.matched) setActive(result.matched);
    setCopied(false);
    outputRef.current?.scrollTo({ top: 0 });
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable; text remains selectable.
    }
  }

  return (
    <div className="k8-container k8-page k8-terminal-page">
      <header className="k8-page-head">
        <div>
          <Link href={`${BASE}/labs`} className="k8-back-link">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Labs
          </Link>
          <p className="k8-kicker">Sandbox · realistic kubectl transcripts</p>
          <h1 className="k8-h1 k8-h1-sm">kubectl Field Terminal</h1>
          <p className="k8-lede">
            Practice reading Kubernetes output before you touch a real cluster. Run{' '}
            {PRESETS.length} guided commands against a fictional production cluster, inspect the
            explanation beside each result, and copy output into your notes.
          </p>
        </div>
        <div className="k8-terminal-stat">
          <span className="k8-micro">Guided commands</span>
          <strong>{PRESETS.length}</strong>
          <small>{matchedCount} run this session · no cluster attached</small>
        </div>
      </header>

      <div className="k8-terminal-layout">
        <aside className="k8-terminal-presets" aria-label="Guided kubectl commands">
          {GROUP_LABELS.map((group) => (
            <div key={group} className="k8-terminal-group">
              <span className="k8-micro">{group}</span>
              <div className="k8-terminal-group-list">
                {PRESETS.filter((preset) => preset.group === group).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={active.id === preset.id ? 'is-active' : ''}
                    aria-pressed={active.id === preset.id}
                    onClick={() => execute(preset.command)}
                  >
                    <code>{preset.command}</code>
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>

        <div className="k8-terminal-main">
          <section className="k8-terminal-window" aria-label="kubectl terminal simulator">
            <div className="k8-terminal-bar">
              <div className="k8-terminal-lights" aria-hidden="true"><i /><i /><i /></div>
              <span>cscosmos-k8s-sandbox · context prod-us-east</span>
              <button type="button" className="k8-terminal-copy" onClick={copyOutput} aria-label="Copy terminal output">
                {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="k8-terminal-body">
              <div className="k8-terminal-cmd">
                <span>operator@control:~$</span>
                <code>{active.command}</code>
              </div>
              <pre ref={outputRef} tabIndex={0} aria-label="Simulated kubectl output">{output}</pre>
            </div>
            <form
              className="k8-terminal-form"
              onSubmit={(event) => {
                event.preventDefault();
                execute(input);
              }}
            >
              <label htmlFor="k8-terminal-input" className="k8-visually-hidden">kubectl command</label>
              <span aria-hidden="true">$</span>
              <input
                id="k8-terminal-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="kubectl describe pod trainer-0"
                spellCheck={false}
                autoComplete="off"
              />
              <button type="submit" className="k8-btn k8-btn-amber k8-btn-sm">
                <Play className="h-3.5 w-3.5" aria-hidden="true" /> Run
              </button>
              <button
                type="button"
                className="k8-btn k8-btn-ghost k8-btn-sm"
                onClick={() => { setHistory([]); execute(PRESETS[0].command); }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
              </button>
            </form>
          </section>

          <section className="k8-terminal-explain" aria-live="polite">
            <div>
              <span className="k8-micro">What to notice</span>
              <h2>{active.label}</h2>
              <p>{active.explains}</p>
            </div>
            <div className="k8-terminal-links">
              <Link href={`${BASE}/concepts/pending-pods`} className="k8-btn k8-btn-outline k8-btn-sm">
                Pending Pods dossier <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href={`${BASE}/problems`} className="k8-btn k8-btn-ghost k8-btn-sm">
                Practice incidents
              </Link>
            </div>
          </section>

          {history.length > 0 && (
            <section className="k8-terminal-history" aria-label="Command history">
              <div className="k8-panel-top">
                <span className="k8-micro">Session history</span>
                <span className="k8-micro">{history.length} recent</span>
              </div>
              <ol>
                {history.map((item, index) => (
                  <li key={`${item.command}-${index}`}>
                    <button type="button" onClick={() => execute(item.command)}>
                      <code>{item.command}</code>
                      <span>{item.matched ? item.matched.label : 'not simulated'}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
