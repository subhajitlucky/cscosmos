export interface K8sRecipeSnippet {
  title: string;
  description: string;
  code: string;
  tip: string;
}

export interface K8sRecipeSection {
  id: string;
  category: string;
  title: string;
  snippets: K8sRecipeSnippet[];
}

export const K8S_CHEATSHEET: K8sRecipeSection[] = [
  {
    id: 'inspect',
    category: 'Inspect',
    title: 'Cluster & object inspection',
    snippets: [
      {
        title: 'Read the current cluster identity',
        description: 'Avoid running commands against the wrong cluster or namespace.',
        code: `kubectl config current-context
kubectl cluster-info
kubectl get ns
kubectl config view --minify --output 'jsonpath={..namespace}'`,
        tip: 'Put `kubectl config set-context --current --namespace=prod` in your shell profile for long-lived contexts, never for shared terminals.',
      },
      {
        title: 'See everything that is not Running',
        description: 'Scope the incident before diving into a single Pod.',
        code: `kubectl get pods -A -o wide | grep -v -E 'Running|Completed'
kubectl get nodes -o wide
kubectl get deploy,rs,sts,ds -A`,
        tip: 'Add `--field-selector=status.phase=Pending` to focus on unscheduled Pods quickly.',
      },
      {
        title: 'Inspect node capacity vs allocatable',
        description: 'Check what Pods can actually request on each node.',
        code: `kubectl describe node worker-2 | sed -n '/Allocatable:/,/System Info/p'
kubectl describe node worker-2 | sed -n '/Allocated resources:/,/Events/p'
kubectl top node --sort-by=cpu`,
        tip: 'Allocated resources are requests (used by the scheduler); `kubectl top` is live usage. Do not confuse them.',
      },
      {
        title: 'Read scheduling events',
        description: 'See every recent scheduling decision and rejection.',
        code: `kubectl get events -A --field-selector reason=FailedScheduling \\
  --sort-by=.metadata.creationTimestamp | tail -n 20
kubectl describe pod api-7d9f | sed -n '/Events:/,$p'`,
        tip: 'Events are sorted by time and namespaced; use `involvedObject.name` when events repeat.',
      },
    ],
  },
  {
    id: 'placement',
    category: 'Placement',
    title: 'Labels, taints, affinity, spreading',
    snippets: [
      {
        title: 'Label a node pool and verify',
        description: 'Labels drive selectors, affinity, and spread constraints.',
        code: `kubectl label node worker-2 disk=ssd topology.kubernetes.io/zone=us-east-1b
kubectl get nodes --show-labels
kubectl get nodes -l disk=ssd,topology.kubernetes.io/zone=us-east-1b`,
        tip: 'Prefer managing node labels from infrastructure-as-code or cloud node groups; manual labels drift on replacement nodes.',
      },
      {
        title: 'Taint a dedicated pool and tolerate it in a Pod',
        description: 'Reserve expensive hardware for workloads that opt in.',
        code: `kubectl taint nodes gpu-1 dedicated=gpu:NoSchedule
# Pod spec:
spec:
  nodeSelector: { accelerator: nvidia }
  tolerations:
    - key: dedicated
      operator: Equal
      value: gpu
      effect: NoSchedule`,
        tip: 'A toleration only permits; add nodeSelector or affinity so the Pod actually chooses the GPU pool.',
      },
      {
        title: 'Required node affinity with alternatives',
        description: 'Use ORed nodeSelectorTerms and ANDed matchExpressions.',
        code: `affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
        - matchExpressions:
            - key: kubernetes.io/arch
              operator: In
              values: ["amd64", "arm64"]
    preferredDuringSchedulingIgnoredDuringExecution:
      - weight: 80
        preference:
          matchExpressions:
            - key: disk
              operator: In
              values: ["nvme"]`,
        tip: 'Multiple terms are ORed; multiple expressions inside one term are ANDed.',
      },
      {
        title: 'Spread replicas without hard-capping',
        description: 'Balance failures across nodes or zones while allowing overflow under pressure.',
        code: `topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: ScheduleAnyway
    labelSelector:
      matchLabels: { app: api }`,
        tip: 'Required anti-affinity caps replicas at the number of domains; topology spread with a skew budget scales better.',
      },
    ],
  },
  {
    id: 'triage',
    category: 'Triage',
    title: 'Pending, crash, and rollout debugging',
    snippets: [
      {
        title: 'Pending Pod decision tree',
        description: 'Separate scheduler rejection from kubelet-side preparation.',
        code: `# 1) Did the scheduler bind it?
kubectl get pod api-7d9f -o jsonpath='{.spec.nodeName}{"\\n"}'
# 2) Scheduling reasons
kubectl describe pod api-7d9f | sed -n '/Events:/,$p'
# 3) If bound, kubelet-side waiting reason
kubectl get pod api-7d9f -o jsonpath='{range .status.containerStatuses[*]}{.name}: {.state}{"\\n"}{end}'`,
        tip: 'Empty nodeName means scheduler filters rejected it; non-empty nodeName with Pending points to image, volume, sandbox, or init containers.',
      },
      {
        title: 'CrashLoopBackOff evidence bundle',
        description: 'Capture previous logs and termination reason before restarting.',
        code: `kubectl describe pod api-7d9f | sed -n '/Last State:/,/Events:/p'
kubectl logs api-7d9f -c api --previous --tail=100
kubectl logs api-7d9f -c api --timestamps --tail=100`,
        tip: 'Exit 137 = SIGKILL (OOM or failed graceful stop); exit 143 = SIGTERM. Confirm `reason` from `lastState.terminated`.',
      },
      {
        title: 'Rollout status and rollback',
        description: 'Check availability-aware progress and recover safely.',
        code: `kubectl rollout status deploy/api --timeout=120s
kubectl rollout history deploy/api
kubectl rollout undo deploy/api --to-revision=3
kubectl describe deploy/api | grep -A4 Strategy`,
        tip: 'With `maxUnavailable: 0`, a rollout stalls whenever new Pods never pass readiness. Fix readiness or roll back.',
      },
      {
        title: 'Why did a Pod disappear?',
        description: 'Distinguish eviction, preemption, deletion, and node loss.',
        code: `kubectl get events -A --sort-by=.lastTimestamp | grep -Ei 'preempt|evict|kill|drain' | tail -n 30
kubectl get pod api-7d9f -o yaml | grep -A6 'lastState'
kubectl describe node worker-2 | sed -n '/Conditions:/,/#/p'`,
        tip: 'PodDisruptionBudgets protect drain evictions only; node-pressure eviction and scheduler preemption follow separate rules.',
      },
    ],
  },
  {
    id: 'operate',
    category: 'Operate',
    title: 'Safe changes, drains, and capacity',
    snippets: [
      {
        title: 'Cordon, drain, and uncordon a node',
        description: 'Upgrade node components without breaking availability.',
        code: `kubectl cordon worker-2
kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data
# upgrade kubelet / runtime ...
kubectl uncordon worker-2
kubectl get pods -A -o wide --field-selector spec.nodeName=worker-2`,
        tip: 'A PodDisruptionBudget with minAvailable equal to replicas blocks drains. Leave room for one voluntary disruption.',
      },
      {
        title: 'Add a protective PodDisruptionBudget',
        description: 'Limit how many replicas a drain may evict at once.',
        code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels: { app: api }`,
        tip: 'PDBs apply to the Eviction API (drains). They do not stop OOM kills or scheduler preemption.',
      },
      {
        title: 'Diagnose HPA and autoscaler gaps',
        description: 'Check whether desired capacity is blocked by node templates.',
        code: `kubectl get hpa -A
kubectl get events -A --field-selector reason=NotTriggerScaleUp | tail -n 20
kubectl get pods -A --field-selector=status.phase=Pending`,
        tip: 'If the node template cannot satisfy labels, taints, architecture, or extended resources (GPUs), the autoscaler will not add a node.',
      },
      {
        title: 'Force a zero-downtime-risky rollout carefully',
        description: 'Use conservative surge and readiness checks; watch progress.',
        code: `kubectl set image deploy/api api=ghcr.io/example/api:2.4.0
kubectl rollout status deploy/api --timeout=180s
kubectl get rs -l app=api
kubectl get pods -l app=api -o wide --watch`,
        tip: 'Setting images imperatively leaves Git out of sync; update manifests in source control next. Use `--record` only as a temporary breadcrumb.',
      },
    ],
  },
];

export const K8S_CHEATSHEET_COUNT = K8S_CHEATSHEET.reduce(
  (total, section) => total + section.snippets.length,
  0,
);
