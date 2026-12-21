import type { K8sPhaseId } from './topics';

export type K8sProblemDifficulty = 'Starter' | 'Intermediate' | 'Advanced';

export interface K8sProblem {
  id: string;
  number: number;
  title: string;
  conceptId: string;
  phase: K8sPhaseId;
  category: string;
  difficulty: K8sProblemDifficulty;
  minutes: number;
  situation: string;
  evidenceLabel: string;
  evidence: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  fix: string;
}

export const K8S_PROBLEMS: K8sProblem[] = [
  {
    id: 'kp-01-taint-mismatch',
    number: 1,
    title: 'The GPU Pod That Refuses the GPU Node',
    conceptId: 'taints-tolerations',
    phase: 'rules',
    category: 'Taints',
    difficulty: 'Starter',
    minutes: 4,
    situation:
      'The ML team deployed a GPU trainer into a dedicated GPU node pool, but every replica is stuck Pending even though the GPU node is idle.',
    evidenceLabel: 'kubectl describe pod + node taints',
    evidence: `$ kubectl describe pod trainer-0-abc | sed -n '/Events:/,$p'
Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
  Warning  FailedScheduling  18s   default-scheduler  0/4 nodes are available:
           3 node(s) didn't match Pod's node affinity/selector,
           1 node(s) had untolerated taint {dedicated: gpu}.

$ kubectl get pod trainer-0-abc -o jsonpath='{.spec.tolerations}'
[{"key":"dedicated","operator":"Equal","value":"gpu","effect":"NoExecute"}]

$ kubectl get node gpu-1 -o jsonpath='{.spec.taints}'
[{"key":"dedicated","value":"gpu","effect":"NoSchedule"}]`,
    question: 'Why is the GPU node still rejecting the Pod, even though the key and value match?',
    options: [
      'The toleration uses effect NoExecute, which never matches a NoSchedule taint. Change the effect to NoSchedule (or omit effect only if intentional).',
      'The Pod needs a ServiceAccount token before it can tolerate taints.',
      'The node has too many GPU pods already.',
      'Tolerations must use operator Exists for all GPU taints.',
    ],
    answer: 0,
    explanation:
      'A toleration matches a taint on key, value (for Equal), and effect. NoExecute is a different effect from NoSchedule, so it leaves the NoSchedule taint active as a hard rejection.',
    fix: 'Set the toleration effect to NoSchedule (and keep the accelerator=nvidia nodeSelector). Optionally use operator: Exists only when any value should be tolerated.',
  },
  {
    id: 'kp-02-selector-label',
    number: 2,
    title: 'Selector Says SSD, Nodes Say NVME',
    conceptId: 'node-selection',
    phase: 'scheduling',
    category: 'Node Selection',
    difficulty: 'Starter',
    minutes: 3,
    situation:
      'A cache workload is Pending on an empty cluster. The manifest sets a hard nodeSelector that was copied from a different environment.',
    evidenceLabel: 'Pod spec and node labels',
    evidence: `$ kubectl get pod cache-0 -o jsonpath='{.spec.nodeSelector}'
{"disk":"ssd"}

$ kubectl get nodes --show-labels
NAME       STATUS   ROLES    AGE   LABELS
worker-1   Ready    <none>   9d    kubernetes.io/hostname=worker-1,disk=nvme,zone=us-east-1a
worker-2   Ready    <none>   9d    kubernetes.io/hostname=worker-2,disk=nvme,zone=us-east-1b

$ kubectl describe pod cache-0 | sed -n '/Events:/,$p'
Warning  FailedScheduling  2s  default-scheduler  0/2 nodes are available:
         2 node(s) didn't match Pod's node affinity/selector.`,
    question: 'What is the most accurate repair?',
    options: [
      'Delete and recreate the nodes so they advertise disk=ssd.',
      'Change the Pod selector to match the label the nodes actually carry (disk=nvme), or label the intended node pool through IaC.',
      'Remove all resource requests so the scheduler ignores labels.',
      'Add a toleration for disk=ssd.',
    ],
    answer: 1,
    explanation:
      'nodeSelector requires exact label matches. Nodes carry disk=nvme, so `disk=ssd` filters out every node regardless of free capacity. Align the selector with the actual pool labels (preferably managed as code).',
    fix: 'Update the Pod template nodeSelector to `disk: nvme` and verify with `kubectl get nodes -l disk=nvme`.',
  },
  {
    id: 'kp-03-cpu-math',
    number: 3,
    title: 'Plenty of Idle CPU, Still Insufficient CPU',
    conceptId: 'requests-vs-limits',
    phase: 'scheduling',
    category: 'Resources',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A new API Pod cannot schedule on any node. Monitoring shows nodes sitting around 20% CPU, which confuses the team.',
    evidenceLabel: 'Scheduler event + node allocatable',
    evidence: `$ kubectl describe pod api-7c9d | sed -n '/Events:/,$p'
Warning  FailedScheduling  14s  default-scheduler  0/3 nodes are available:
         3 Insufficient cpu.

$ kubectl get pod api-7c9d -o jsonpath='{.spec.containers[*].resources}'
{"requests":{"cpu":"3","memory":"1Gi"},"limits":{"cpu":"4","memory":"2Gi"}}

$ kubectl describe node worker-1 | sed -n '/Allocatable:/,/System Info/p'
Allocatable:
  cpu:     4
  memory:  14Gi
$ kubectl describe node worker-1 | sed -n '/Allocated resources:/,/Events/p'
Allocated resources:
  Resource  Requests
  cpu       3200m (80%)
  memory    9Gi (64%)`,
    question: 'What is the real reason the scheduler rejects every node?',
    options: [
      'CPU limits above 1 core are illegal in Kubernetes.',
      'Each node has 4 CPU allocatable and 3200m already requested, leaving 800m free — less than the 3000m request. Actual usage is irrelevant to scheduling.',
      'Memory requests cannot exceed 512Mi.',
      'The Pod must be in the kube-system namespace.',
    ],
    answer: 1,
    explanation:
      'Scheduling uses requests, not live utilization. With 3200m of 4000m already reserved, only 800m remains, so a 3000m request fails NodeResourcesFit on every node.',
    fix: 'Profile the workload and lower the CPU request if 3 CPU is over-reserved, or add capacity. Keep limits for runtime enforcement and requests for scheduling.',
  },
  {
    id: 'kp-04-anti-affinity-cap',
    number: 4,
    title: 'Fourth Replica Has Nowhere to Land',
    conceptId: 'pod-anti-affinity',
    phase: 'rules',
    category: 'Topology',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'A Deployment was scaled to 4 replicas for a traffic spike. Three Pods run fine; the fourth stays Pending and events point at anti-affinity.',
    evidenceLabel: 'Deployment + scheduler event',
    evidence: `$ kubectl get deploy api -o jsonpath='{.spec.replicas} {.spec.template.spec.affinity}'
4 {"podAntiAffinity":{"requiredDuringSchedulingIgnoredDuringExecution":[
  {"labelSelector":{"matchLabels":{"app":"api"}},"topologyKey":"kubernetes.io/hostname"}]}}

$ kubectl get pods -l app=api -o wide
NAME                 READY   STATUS    NODE
api-5d7f-2xk9p       1/1     Running   worker-1
api-5d7f-8nq2m       1/1     Running   worker-2
api-5d7f-v7t1c       1/1     Running   worker-3
api-5d7f-z9l4r       0/1     Pending   <none>

$ kubectl describe pod api-5d7f-z9l4r | sed -n '/Events:/,$p'
Warning  FailedScheduling  11s  default-scheduler  0/3 nodes are available:
         3 node(s) didn't match pod anti-affinity rules.`,
    question: 'What is the cleanest fix if the cluster genuinely has only three nodes?',
    options: [
      'Raise replicas to 6 so there are more Pending Pods to spread.',
      'Change required anti-affinity to preferred anti-affinity or replace it with a topologySpreadConstraint that allows skew — or add a fourth node if hard separation is required.',
      'Change topologyKey to kubernetes.io/os.',
      'Delete two running replicas so the fourth can schedule.',
    ],
    answer: 1,
    explanation:
      'Three nodes provide three hostname domains. Required anti-affinity caps the Deployment at three replicas. Preferred anti-affinity or topology spread balances without hard-capping; adding a node preserves hard separation.',
    fix: 'For soft spreading, use preferredDuringScheduling anti-affinity or topologySpreadConstraints with maxSkew: 1 and whenUnsatisfiable: ScheduleAnyway. Use hard anti-affinity only when max replicas equals domains.',
  },
  {
    id: 'kp-05-oom-limit',
    number: 5,
    title: 'Exit 137 Every Evening Peak',
    conceptId: 'requests-vs-limits',
    phase: 'scheduling',
    category: 'Resources',
    difficulty: 'Intermediate',
    minutes: 5,
    situation:
      'The checkout API restarts every evening with exit code 137. CPU is low and nodes have plenty of free memory.',
    evidenceLabel: 'Pod status + previous logs + node memory',
    evidence: `$ kubectl get pod checkout-6b7f9-4k2p -o jsonpath='{.status.containerStatuses[0].lastState.terminated}'
{"exitCode":137,"reason":"OOMKilled","signal":9}

$ kubectl get pod checkout-6b7f9-4k2p -o jsonpath='{.spec.containers[0].resources}'
{"requests":{"cpu":"200m","memory":"256Mi"},"limits":{"cpu":"1","memory":"512Mi"}}

$ kubectl top pod checkout-6b7f9-4k2p
NAME                      CPU(cores)   MEMORY(bytes)
checkout-6b7f9-4k2p       180m         508Mi

$ kubectl describe node worker-2 | grep -A6 'Conditions:'
  MemoryPressure   False`,
    question: 'Which layer killed the container, and what is the right fix?',
    options: [
      'The node ran out of memory and evicted the Pod; add a node.',
      'The container hit its 512Mi cgroup memory limit and the kernel OOM killer sent SIGKILL (exit 137). Raise the limit with real headroom and/or fix the memory growth.',
      'The scheduler rejected it because limits cannot exceed requests.',
      'The readiness probe killed it after 512 seconds.',
    ],
    answer: 1,
    explanation:
      'Reason OOMKilled with signal 9 at ~508Mi points to the container cgroup limit of 512Mi, not node memory pressure. CPU limits throttle; memory limits kill.',
    fix: 'Profile heap usage, increase memory request/limit with headroom (or remove the leak), and add OOMKilled/restart alerts.',
  },
  {
    id: 'kp-06-rollout-stall',
    number: 6,
    title: 'Rollout Stuck at 1 of 4 Updated',
    conceptId: 'deployments',
    phase: 'operations',
    category: 'Rollouts',
    difficulty: 'Intermediate',
    minutes: 5,
    situation:
      'A Deployment rollout has been stuck for ten minutes. The new Pod is Running but never Ready, and old Pods keep serving.',
    evidenceLabel: 'rollout status + probe events',
    evidence: `$ kubectl rollout status deploy/api
Waiting for deployment "api" rollout to finish: 1 out of 4 new replicas have been updated...

$ kubectl describe deploy api | grep -A4 Strategy
StrategyType:           RollingUpdate
RollingUpdateStrategy:  0 max unavailable, 1 max surge

$ kubectl describe pod api-7f9c-new | sed -n '/Readiness:/,/Events:/p'
Readiness:  http-get http://:8080/readyz delay=0s timeout=1s period=5s
  Warning  Unhealthy  3s (x12 over 2m)  kubelet  Readiness probe failed: HTTP probe failed with statuscode: 404

$ kubectl logs api-7f9c-new --tail=5
INFO server listening on :8080
INFO health endpoint is /healthz, readiness endpoint is /readyz (mounted at /ready)`,
    question: 'Why did the rollout stop instead of replacing the old Pods?',
    options: [
      'The scheduler refuses to schedule new Pods during a rollout.',
      'maxUnavailable is 0, so old Pods remain while waiting for new Pods to become Available; the readiness probe 404s, so the rollout cannot progress.',
      'The Deployment controller deletes the ReplicaSet after five minutes.',
      'Readiness probes only run on the first Pod.',
    ],
    answer: 1,
    explanation:
      'With maxUnavailable: 0, availability must be preserved; the controller does not proceed until new Pods are Ready. The probe hits a wrong path (/readyz returns 404), keeping the new Pod unready.',
    fix: 'Fix the readiness path (or probe config) and monitor rollout status; if needed, roll back with `kubectl rollout undo deploy/api`.',
  },
  {
    id: 'kp-07-preemption-priority',
    number: 7,
    title: 'Critical Payment Pod Stuck Behind Batch',
    conceptId: 'priority-classes',
    phase: 'rules',
    category: 'Priority',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'A production payments Deployment is Pending during a batch crunch. Batch Pods have no priority class. Preemption is enabled in the scheduler profile.',
    evidenceLabel: 'Pod priority + events',
    evidence: `$ kubectl get pod payments-0 -o jsonpath='{.spec.priorityClassName} {.spec.priority}'
"" 0

$ kubectl get pods -n batch -o custom-columns='NAME:.metadata.name,PRIORITY:.spec.priority,STATUS:.status.phase'
NAME            PRIORITY   STATUS
report-1        0          Running
report-2        0          Running

$ kubectl describe pod payments-0 | sed -n '/Events:/,$p'
Warning  FailedScheduling  20s  default-scheduler  0/3 nodes are available:
         3 Insufficient cpu.

$ kubectl get priorityclasses
NAME                      VALUE        GLOBAL-DEFAULT   PREEMPTIONPOLICY
system-cluster-critical   2000000000   false            PreemptLowerPriority
system-node-critical      2000001000   false            PreemptLowerPriority
# no custom classes exist`,
    question: 'Why is the scheduler not preempting batch Pods for payments?',
    options: [
      'Preemption requires all Pods to be Pending.',
      'payments has default priority 0 and no PriorityClass; everything has equal priority, so there is no lower-priority victim to preempt.',
      'Batch Pods are in a different namespace and preemption never crosses namespaces.',
      'PDBs forbid preemption.',
    ],
    answer: 1,
    explanation:
      'Preemption only evicts lower-priority Pods. With payments at priority 0 and batch also at 0, the scheduler finds no valid victim set. Namespaces do not block preemption.',
    fix: 'Create a PriorityClass for customer-facing workloads (e.g. production-critical 100000) and a low non-preempting batch class; set priorityClassName on the Pod templates.',
  },
  {
    id: 'kp-08-image-pull',
    number: 8,
    title: 'Bound Pod, Waiting Forever for Image',
    conceptId: 'why-pods-pending',
    phase: 'operations',
    category: 'Node Prep',
    difficulty: 'Starter',
    minutes: 4,
    situation:
      'A Pod is assigned to a healthy node but has been Pending for six minutes. The application is hosted in a private registry.',
    evidenceLabel: 'Pod events',
    evidence: `$ kubectl get pod api-7d9f -o wide
NAME        READY   STATUS              NODE
api-7d9f    0/1     Pending             worker-2

$ kubectl describe pod api-7d9f | sed -n '/Events:/,$p'
  Type     Reason     Age                Message
  ----     ------     ----               -------
  Normal   Scheduled  6m                 Successfully assigned prod/api-7d9f to worker-2
  Normal   Pulling    5m (x3 over 6m)    Pulling image "registry.internal.example/payments/api:1.8.0"
  Warning  Failed     4m (x3 over 5m)    Failed to pull image: 401 Unauthorized
  Warning  Failed     4m (x3 over 5m)    Error: ErrImagePull
  Normal   BackOff    90s (x5 over 4m)   Back-off pulling image`,
    question: 'What should you fix first?',
    options: [
      'Scheduler filters — the Pod should be rebound to another node.',
      'The private registry authentication: attach an imagePullSecret to the Pod’s ServiceAccount or Pod spec and verify the secret exists in the namespace.',
      'Increase the Pod memory limit.',
      'Change the Deployment strategy to Recreate.',
    ],
    answer: 1,
    explanation:
      'The Pod is already scheduled on worker-2. The event 401 Unauthorized means kubelet cannot authenticate to the private registry. Pending here is node-side image preparation, not scheduling.',
    fix: 'Create/verify the registry credential secret and reference it via `imagePullSecrets` or the ServiceAccount, then watch events for a successful pull.',
  },
  {
    id: 'kp-09-pvc-topology',
    number: 9,
    title: 'Volume Node Affinity Conflict',
    conceptId: 'node-affinity',
    phase: 'rules',
    category: 'Storage',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'After a zonal failover, a StatefulSet database Pod is Pending with a volume node affinity conflict, even though two nodes in the other zone are empty.',
    evidenceLabel: 'Scheduler event + PVC + node zones',
    evidence: `$ kubectl describe pod db-1 | sed -n '/Events:/,$p'
Warning  FailedScheduling  9s  default-scheduler  0/4 nodes are available:
         3 node(s) had volume node affinity conflict,
         1 node(s) didn't match Pod's node affinity/selector.

$ kubectl get pvc data-db-1 -o jsonpath='{.status.accessModes} {.metadata.annotations}'
["ReadWriteOnce"] {"volume.kubernetes.io/selected-node":"old-worker-1"}

$ kubectl get nodes -L topology.kubernetes.io/zone
NAME       STATUS   ZONE
worker-1   Ready    us-east-1a
worker-2   Ready    us-east-1a
worker-3   Ready    us-east-1b
worker-4   Ready    us-east-1b`,
    question: 'Which explanation matches the evidence?',
    options: [
      'The scheduler requires all PVCs to be ReadWriteMany.',
      'The zonal PV backing the PVC exists only in us-east-1a, so only nodes in that zone pass volume topology filtering; other nodes are rejected by volume node affinity, not by CPU.',
      'Zone labels disable scheduling on nodes without taints.',
      'StatefulSet Pods can only run on worker-1.',
    ],
    answer: 1,
    explanation:
      'Volume topology is a scheduler filter: a zonal disk pins the Pod to nodes in the same zone. The empty nodes in us-east-1b cannot attach a volume that only exists in us-east-1a.',
    fix: 'Run the Pod in the volume’s zone, provision a new volume in the target zone (and migrate data), or use a topology-aware storage class with delayed binding for future replicas.',
  },
  {
    id: 'kp-10-daemonset-toleration',
    number: 10,
    title: 'Log Collector Missing on GPU Pool',
    conceptId: 'daemonsets',
    phase: 'operations',
    category: 'DaemonSets',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'After adding a tainted GPU node pool, logging dashboards show no logs from Pods on those nodes. The logging DaemonSet is Running elsewhere.',
    evidenceLabel: 'DaemonSet status + taints',
    evidence: `$ kubectl get ds -n logging fluent-bit
NAME                 DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE
fluent-bit           3         3         3       3            3

$ kubectl get nodes -L accelerator
NAME       STATUS   ACCELERATOR
worker-1   Ready    <none>
worker-2   Ready    <none>
gpu-1      Ready    nvidia
gpu-2      Ready    nvidia

$ kubectl get node gpu-1 -o jsonpath='{.spec.taints}'
[{"key":"dedicated","value":"gpu","effect":"NoSchedule"}]

$ kubectl get ds -n logging fluent-bit -o jsonpath='{.spec.template.spec.tolerations}'
[{"key":"node.kubernetes.io/not-ready","operator":"Exists","effect":"NoExecute","tolerationSeconds":300},
 {"key":"node.kubernetes.io/unreachable","operator":"Exists","effect":"NoExecute","tolerationSeconds":300}]`,
    question: 'Why is DESIRED 3 instead of 5?',
    options: [
      'The DaemonSet controller only supports three nodes.',
      'The Pod template lacks a toleration for the GPU pool taint `dedicated=gpu:NoSchedule`, so the controller does not consider gpu-1/gpu-2 eligible nodes.',
      'DaemonSet Pods cannot mount hostPath volumes on GPU nodes.',
      'The logging Namespace has a ResourceQuota that hides the nodes.',
    ],
    answer: 1,
    explanation:
      'DaemonSets schedule one Pod per eligible node after applying node selectors, affinity, and taints/tolerations. Without a matching toleration, the GPU nodes are not eligible, so they are not counted in DESIRED.',
    fix: 'Add a targeted toleration for `dedicated=gpu:NoSchedule` to the DaemonSet Pod template (and ensure requests fit the GPU pool), then verify DESIRED/READY increase to 5.',
  },
  {
    id: 'kp-11-readiness-restart',
    number: 11,
    title: 'Fresh Deploy Killed Every 30 Seconds',
    conceptId: 'scheduling-lifecycle',
    phase: 'scheduling',
    category: 'Probes',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A Java service takes ~90 seconds to warm caches. After deployment, containers restart roughly every 30 seconds with exit code 137 despite low memory use.',
    evidenceLabel: 'Pod events + probe config',
    evidence: `$ kubectl describe pod orders-5c8f | sed -n '/Containers:/,/Events:/p' | head -28
Liveness:   http-get http://:8080/actuator/health delay=10s timeout=1s period=10s #failure=3
Readiness:  http-get http://:8080/actuator/health/readiness delay=5s timeout=1s period=5s
Startup:    <none>
...
State:      Waiting
  Reason:   CrashLoopBackOff
Last State: Terminated
  Reason:   Error
  Exit Code: 137

$ kubectl logs orders-5c8f --previous --tail=4
INFO  Cache warmup 18% ...
# connection closed before log line completes`,
    question: 'Which setting is causing the restarts?',
    options: [
      'The Pod has no startupProbe, so the liveness probe begins during slow warmup, fails three times, and kubelet kills/restarts the container (SIGKILL after grace period can show 137).',
      'Readiness probes are illegal on Java containers.',
      'The scheduler filters the Pod during warmup.',
      'The Deployment maxSurge is too low.',
    ],
    answer: 0,
    explanation:
      'Liveness probes decide restarts. Without a startupProbe, the 10s delay plus three failures at 10s periods fires during the 90s warmup and kills a healthy starting app. Readiness would only remove traffic, not restart.',
    fix: 'Add a startupProbe with enough failureThreshold × periodSeconds for warmup (e.g. 30 × 5s = 150s); keep liveness/readiness for post-startup checks.',
  },
  {
    id: 'kp-12-autoscaler-profile',
    number: 12,
    title: 'Autoscaler Declines to Rescue Pending Pods',
    conceptId: 'cluster-autoscaling',
    phase: 'operations',
    category: 'Autoscaling',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'The HPA asked for 8 replicas of the inference service. Two Pods are Pending, but the cluster autoscaler has not added a node for ten minutes.',
    evidenceLabel: 'Autoscaler events + node pool template',
    evidence: `$ kubectl get hpa inference -o wide
NAME        REFERENCE              TARGETS   MINPODS   MAXPODS   REPLICAS
inference   Deployment/inference   78%/60%   2         10        8

$ kubectl get pod inference-7f9c -o jsonpath='{.spec.containers[0].resources}'
{"requests":{"cpu":"2","memory":"4Gi","nvidia.com/gpu":"1"},"limits":{"nvidia.com/gpu":"1"}}

$ kubectl get events -n kube-system --field-selector reason=NotTriggerScaleUp
Warning  NotTriggerScaleUp  2m  cluster-autoscaler
  pod inference-7f9c didn't trigger scale-up: 1 node(s) didn't match node selector,
  1 node(s) had untolerated taint, no node group with labels accelerator=nvidia

$ kubectl get nodes -L accelerator
NAME     STATUS   ACCELERATOR
worker-1 Ready    <none>
worker-2 Ready    <none>`,
    question: 'What is the smallest correct fix?',
    options: [
      'Raise HPA maxReplicas to 20.',
      'Create or update a node group/node template that matches the Pod’s constraints (GPU extended resource, required labels/taints, zone) and keep autoscaler limits high enough.',
      'Remove all CPU/memory requests from inference Pods.',
      'Taint the existing CPU nodes with nvidia.com/gpu.',
    ],
    answer: 1,
    explanation:
      'The autoscaler only simulates node templates. Every existing template would still fail the GPU request/labels/taints, so it refuses to scale. More replicas or fewer requests do not create GPUs.',
    fix: 'Define a GPU node pool (or Karpenter NodePool) with the matching instance type/device plugin labels and allowances, and ensure the pod tolerates its taints; confirm NotTriggerScaleUp events stop.',
  },
];

export function getK8sProblem(id: string): K8sProblem | undefined {
  return K8S_PROBLEMS.find((problem) => problem.id === id);
}
