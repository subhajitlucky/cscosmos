export type K8sFlashcardCategory =
  | 'Control Plane'
  | 'Scheduling'
  | 'Placement Rules'
  | 'Workloads & Ops';

export interface K8sFlashcard {
  id: string;
  category: K8sFlashcardCategory;
  difficulty: 'Starter' | 'Intermediate' | 'Advanced';
  question: string;
  answer: string;
  code?: string;
  tip: string;
}

export const K8S_FLASHCARD_CATEGORIES: K8sFlashcardCategory[] = [
  'Control Plane',
  'Scheduling',
  'Placement Rules',
  'Workloads & Ops',
];

export const K8S_FLASHCARDS: K8sFlashcard[] = [
  {
    id: 'fc-01-apiserver-etcd',
    category: 'Control Plane',
    difficulty: 'Starter',
    question: 'Which component is the only one that reads and writes etcd directly?',
    answer:
      'kube-apiserver. Every other component — scheduler, controllers, kubelet, kube-proxy, users — talks to the API server, which validates, authorizes, admits, and persists objects to etcd.',
    code: `kubectl get --raw='/readyz?verbose'`,
    tip: 'If the API server is down, the cluster’s stored state is safe, but nothing new can be read, scheduled, or updated.',
  },
  {
    id: 'fc-02-node-capacity',
    category: 'Control Plane',
    difficulty: 'Starter',
    question: 'Why is a Node’s Allocatable lower than its Capacity?',
    answer:
      'Allocatable subtracts kube-reserved, system-reserved, and eviction thresholds from raw machine capacity. Schedulers compare Pod requests to Allocatable, so system daemons and reserved headroom are protected before workload Pods are placed.',
    tip: 'Check `kubectl describe node` for both capacity and allocatable before sizing Pods.',
  },
  {
    id: 'fc-03-pod-scheduling-unit',
    category: 'Control Plane',
    difficulty: 'Starter',
    question: 'Why does Kubernetes schedule Pods instead of individual containers?',
    answer:
      'Some containers need tight co-location: shared localhost, shared volumes, same lifecycle. The Pod groups them into one atomic scheduling unit with one network identity and node placement.',
    tip: 'Most Pods should still hold a single app container; add sidecars only for genuinely coupled behavior.',
  },
  {
    id: 'fc-04-filter-vs-score',
    category: 'Scheduling',
    difficulty: 'Starter',
    question: 'What is the difference between scheduler filter plugins and score plugins?',
    answer:
      'Filters eliminate nodes that cannot run the Pod (resources, taints, selectors, affinity, volume topology). Scores rank the surviving feasible nodes from 0–100 using weighted plugins; the highest total wins and ties break randomly.',
    tip: 'A FailedScheduling event lists filter rejections; it never tells you scores.',
  },
  {
    id: 'fc-05-requests-limits',
    category: 'Scheduling',
    difficulty: 'Intermediate',
    question: 'How do requests and limits differ for CPU and memory?',
    answer:
      'Requests reserve capacity for scheduling. Limits are runtime ceilings: CPU throttles via CFS quota when exceeded; memory triggers the cgroup OOM killer (often exit 137). Setting a limit without a request defaults the request to the limit.',
    code: `resources:
  requests: { cpu: 250m, memory: 256Mi }
  limits:   { cpu: "1", memory: 512Mi }`,
    tip: 'Memory is incompressible. Leave real headroom in memory limits and watch OOMKilled events.',
  },
  {
    id: 'fc-06-bin-vs-spread',
    category: 'Scheduling',
    difficulty: 'Intermediate',
    question: 'Which scoring strategy is MostAllocated vs LeastAllocated?',
    answer:
      'MostAllocated prefers nodes already using a high fraction of resources — bin-packing that leaves empty nodes for autoscaler scale-down. LeastAllocated prefers emptier nodes — spreading for headroom and resilience. Neither is a hard guarantee.',
    tip: 'Use topology spread constraints or anti-affinity when even distribution is a requirement.',
  },
  {
    id: 'fc-07-taint-toleration',
    category: 'Placement Rules',
    difficulty: 'Intermediate',
    question: 'What do taints and tolerations do — and what do they not do?',
    answer:
      'Taints on Nodes repel Pods unless the Pod declares a matching toleration (key, value, effect). A toleration only permits scheduling on the tainted Node; it never pulls the Pod there. Pair it with nodeSelector or node affinity to target the pool.',
    code: `kubectl taint nodes gpu-1 dedicated=gpu:NoSchedule
tolerations:
  - key: dedicated
    operator: Equal
    value: gpu
    effect: NoSchedule`,
    tip: 'NoExecute taints also evict already-running intolerant Pods; NoSchedule only blocks new placements.',
  },
  {
    id: 'fc-08-node-affinity-term',
    category: 'Placement Rules',
    difficulty: 'Advanced',
    question: 'How do multiple nodeSelectorTerms and matchExpressions combine?',
    answer:
      'nodeSelectorTerms are ORed: matching any term satisfies the affinity. Inside one term, matchExpressions and matchFields are ANDed. Required rules filter nodes; preferred rules only add weighted scores.',
    tip: 'If two requirements are both mandatory, place them in the same term, not separate terms.',
  },
  {
    id: 'fc-09-pod-anti-affinity',
    category: 'Placement Rules',
    difficulty: 'Advanced',
    question: 'When does required pod anti-affinity make a Deployment unschedulable?',
    answer:
      'When replicas exceed the number of available topology domains. For example, required anti-affinity with topologyKey kubernetes.io/hostname on 4 replicas and 3 nodes leaves the fourth Pending. Use preferred anti-affinity or topologySpreadConstraints to allow overflow.',
    tip: 'Anti-affinity protects availability only if topology domains correspond to real failure domains (node or zone).',
  },
  {
    id: 'fc-10-preemption',
    category: 'Placement Rules',
    difficulty: 'Advanced',
    question: 'How does scheduler preemption actually work?',
    answer:
      'If no node passes filters, the scheduler checks whether the Pending Pod has higher priority than running Pods and can find a node made feasible by evicting lower-priority Pods. It nominates victims and evicts them; the Pending Pod returns to the queue and schedules later once resources actually free up.',
    tip: 'Preemption is best-effort and respects PDBs where possible — it does not shrink or migrate Pods in place.',
  },
  {
    id: 'fc-11-eviction-pdb',
    category: 'Placement Rules',
    difficulty: 'Intermediate',
    question: 'Which evictions respect PodDisruptionBudgets?',
    answer:
      'Voluntary evictions through the Eviction API — notably `kubectl drain` — respect PDBs. Kubelet node-pressure eviction and scheduler preemption do not use PDBs; they follow QoS/demand ranking and priority respectively.',
    tip: 'If a drain hangs, check `kubectl get pdb -A` for budgets that cannot tolerate any disruption.',
  },
  {
    id: 'fc-12-replicaset-deployment',
    category: 'Workloads & Ops',
    difficulty: 'Starter',
    question: 'What is the relationship between a Deployment and ReplicaSets?',
    answer:
      'A Deployment owns ReplicaSets. Each Pod template change creates a new ReplicaSet with a pod-template-hash label. The Deployment scales the new ReplicaSet up and old one down according to maxSurge/maxUnavailable, and can roll back to an earlier ReplicaSet.',
    tip: 'Never edit a Deployment selector after creation; selectors are immutable.',
  },
  {
    id: 'fc-13-rollout-stall',
    category: 'Workloads & Ops',
    difficulty: 'Intermediate',
    question: 'Why can a rollout stall with `maxUnavailable: 0` and a failing readiness probe?',
    answer:
      'With maxUnavailable 0, old Pods cannot be removed until new Pods become Available. A Pod becomes Available only after its readiness probe passes (plus minReadySeconds). If readiness never passes, the controller waits and the rollout never completes.',
    tip: 'Inspect new Pod events and readiness paths, then fix probes or run `kubectl rollout undo`.',
  },
  {
    id: 'fc-14-daemonset-toleration',
    category: 'Workloads & Ops',
    difficulty: 'Intermediate',
    question: 'Why did a DaemonSet skip the new GPU nodes?',
    answer:
      'DaemonSets create Pods only on eligible nodes after applying selectors, affinity, and tolerations. If the GPU pool carries a taint the DaemonSet Pod template does not tolerate, those nodes are not eligible — DESIRED stays lower than total node count.',
    tip: 'Use `kubectl get ds` DESIRED/READY and `kubectl get nodes -L` to reconcile counts.',
  },
  {
    id: 'fc-15-autoscaler-limits',
    category: 'Workloads & Ops',
    difficulty: 'Advanced',
    question: 'Why won’t Cluster Autoscaler add nodes for a Pending Pod?',
    answer:
      'It only adds capacity when a node template (or provisioner) would make the Pod feasible under all filters: resources, extended resources like GPUs, labels, taints, architecture, and zone. If no node group matches, it logs NotTriggerScaleUp and leaves the Pod Pending.',
    tip: 'Read autoscaler events before raising max node counts; constraints are usually the blocker.',
  },
  {
    id: 'fc-16-crash-evidence',
    category: 'Workloads & Ops',
    difficulty: 'Intermediate',
    question: 'What evidence should you collect for a CrashLoopBackOff Pod before restarting it?',
    answer:
      'Capture `kubectl describe pod` (last state, exit code, reason, events), previous logs (`kubectl logs --previous`), container resource limits, liveness/readiness probe config, and node events for the bound node. That distinguishes OOM, startup probe kills, application crashes, and image/volume issues before you change anything.',
    code: `kubectl describe pod <name>
kubectl logs <name> -c <container> --previous --tail=100
kubectl get pod <name> -o jsonpath='{.status.containerStatuses[0].lastState}'`,
    tip: 'Exit 137 with OOMKilled is a memory limit job; exit 1 with stack traces is usually application code.',
  },
];
