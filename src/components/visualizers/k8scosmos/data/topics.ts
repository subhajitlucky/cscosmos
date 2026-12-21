export type K8sPhaseId = 'control' | 'scheduling' | 'rules' | 'operations';

export type K8sWidgetId =
  | 'cluster-map'
  | 'control-plane-flow'
  | 'pod-lifecycle'
  | 'scheduling-pipeline'
  | 'resources-fit'
  | 'requests-limits'
  | 'labels-selectors'
  | 'affinity-map'
  | 'taint-gate'
  | 'priority-preemption'
  | 'replica-scaling'
  | 'autoscale-loop';

export type K8sDifficulty = 'starter' | 'intermediate' | 'advanced' | 'expert';

export interface K8sPhaseGate {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface K8sPhase {
  id: K8sPhaseId;
  number: string;
  name: string;
  kicker: string;
  summary: string;
  outcomes: string[];
  gate: K8sPhaseGate;
}

export interface K8sConceptCheck {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface K8sConcept {
  id: string;
  number: number;
  phase: K8sPhaseId;
  title: string;
  kicker: string;
  difficulty: K8sDifficulty;
  minutes: number;
  summary: string;
  definition: string;
  mentalModel: string;
  whyItMatters: string;
  steps: { title: string; detail: string }[];
  controls: string[];
  artifact: { label: string; language: string; code: string };
  pitfall: { mistake: string; fix: string };
  check: K8sConceptCheck;
  widget: K8sWidgetId;
  related: string[];
  tags: string[];
}

export const K8S_PHASES: K8sPhase[] = [
  {
    id: 'control',
    number: '01',
    name: 'Control Plane & Objects',
    kicker: 'API server / etcd / desired state',
    summary:
      'Learn what actually stores cluster state, which components watch it, and how Nodes, Pods, and containers fit together.',
    outcomes: [
      'Trace a request from kubectl through the API server to etcd.',
      'Separate control plane processes from worker node agents.',
      'Explain why the Pod — not the container — is the scheduling unit.',
    ],
    gate: {
      id: 'gate-control',
      prompt:
        'You run `kubectl apply -f pod.yaml`. Which pair does the work — where desired state is stored, and what chooses a Node?',
      options: [
        'kubelet stores the Pod on its local disk; kube-proxy chooses the Node.',
        'etcd persists the API object; kube-scheduler filters and scores Nodes, then binds the Pod.',
        'containerd stores the manifest; kube-scheduler starts the container image.',
        'The Ingress controller writes the Pod; kubelet decides the node.',
      ],
      correctIndex: 1,
      explanation:
        'The API server validates and persists objects in etcd. Controllers reconcile them toward reality, kube-scheduler chooses a node for unbound Pods, and each node’s kubelet executes the bound Pod.',
    },
  },
  {
    id: 'scheduling',
    number: '02',
    name: 'The Scheduling Pipeline',
    kicker: 'Queue / filter / score / bind',
    summary:
      'Open the scheduler: how pending Pods enter the queue, which nodes are filtered out, how survivors are scored, and what gets recorded.',
    outcomes: [
      'Distinguish requests (scheduling) from limits (runtime enforcement).',
      'Read `FailedScheduling` events and identify the exact filter that rejected a node.',
      'Predict placement under LeastAllocated vs MostAllocated scoring.',
    ],
    gate: {
      id: 'gate-scheduling',
      prompt:
        'A Pod requests 1500m CPU. A node has 2000m free. During scheduling, what happens to that node?',
      options: [
        'The scheduler subtracts 1500m from node capacity before scoring, so the node is filtered out immediately.',
        'It passes the resource filter; scoring plugins rank it against other feasible nodes.',
        'The scheduler starts the Pod and lets the kubelet reject it if CPU is unavailable.',
        'It is rejected by the taint filter because CPU is not a taint.',
      ],
      correctIndex: 1,
      explanation:
        'Resource fit is a filter plugin. If the node can satisfy every request, it survives filtering and receives a score from score plugins such as LeastAllocated. Only if no node survives does the scheduler emit FailedScheduling or attempt preemption.',
    },
  },
  {
    id: 'rules',
    number: '03',
    name: 'Placement Rules & Policy',
    kicker: 'Labels / affinity / taints / priority',
    summary:
      'Control where Pods may and should land with labels, selectors, node affinity, inter-pod affinity, taints, tolerations, priorities, and preemption.',
    outcomes: [
      'Use required rules for hard constraints and preferred rules for soft scoring hints.',
      'Explain why a toleration allows a Pod onto a node but never pulls it there.',
      'Trace preemption: who gets nominated, who is evicted, and who is retried.',
    ],
    gate: {
      id: 'gate-rules',
      prompt:
        'A Pod tolerates `dedicated=gpu:NoSchedule` but has no node affinity or selector. Which placement is possible?',
      options: [
        'It is guaranteed to land on the GPU node because tolerations attract matched taints.',
        'It may land on any node whose taints it tolerates and whose resources and affinity constraints allow it — possibly a regular node.',
        'It cannot schedule unless every node has the taint.',
        'The scheduler ignores tolerations unless priority is greater than 1000.',
      ],
      correctIndex: 1,
      explanation:
        'Taints repel; tolerations only remove the repulsion. To attract a Pod to a GPU node, pair the toleration with `nodeSelector` or required node affinity.',
    },
  },
  {
    id: 'operations',
    number: '04',
    name: 'Workloads, Failure & Scale',
    kicker: 'Controllers / rollouts / autoscaling / debugging',
    summary:
      'Move from one Pod to durable workloads: ReplicaSets, Deployments, DaemonSets, autoscaling, and a reliable debugging sequence.',
    outcomes: [
      'Explain how desired replica counts become Pods and how rollouts stay available.',
      'Diagnose Pending, CrashLoopBackOff, eviction, and unschedulable clusters.',
      'Decide when to add capacity, relax constraints, or change a workload controller.',
    ],
    gate: {
      id: 'gate-operations',
      prompt:
        'A Deployment uses `maxUnavailable: 0` and `maxSurge: 1`. New Pods start but never pass readiness probes. What happens?',
      options: [
        'The Deployment deletes all old Pods immediately to free resources.',
        'The rollout stalls: old Pods keep serving because unavailable Pods may not replace them, and the rollout waits until readiness improves or you roll back.',
        'The scheduler forces new Pods into Ready state to finish the rollout.',
        'The readiness probe is ignored during rollouts.',
      ],
      correctIndex: 1,
      explanation:
        'Rollout progress depends on availability. With maxUnavailable 0, the controller keeps old replicas available and waits for new Pods to become Ready. Fix readiness or publish a rollback instead of forcing traffic to unhealthy Pods.',
    },
  },
];

export const K8S_TOPICS: K8sConcept[] = [
  {
    id: 'what-is-kubernetes',
    number: 1,
    phase: 'control',
    title: 'What Is Kubernetes',
    kicker: 'Control / 01',
    difficulty: 'starter',
    minutes: 6,
    summary:
      'Kubernetes is a control loop for declarative workloads: you write desired state, controllers reconcile actual state toward it.',
    definition:
      'Kubernetes is an open-source orchestration platform that manages containerized workloads across a cluster of machines. You submit declarative objects — Pods, Deployments, Services, ConfigMaps — through the API server, Kubernetes stores them durably in etcd, and a set of distributed controllers continuously compare desired state with observed state and take corrective action. It does not run containers itself; the kubelet, container runtime, and networking agents on each node do that work.',
    mentalModel:
      'A Kubernetes cluster is a building with a front desk (API server), a secure records room (etcd), floor managers who re-plan constantly (scheduler and controllers), and workers on each floor (kubelet plus container runtime). You file a request at the front desk; you never walk to a floor to start a container yourself.',
    whyItMatters:
      'Teams that treat Kubernetes as “Docker with extra steps” misread its guarantees. It promises eventual convergence toward declared state, not instant action. Knowing the API/controller loop explains rollouts, retries, self-healing, and why a failed object can keep retrying.',
    steps: [
      {
        title: 'Declare the desired state',
        detail: 'A manifest names the kind, spec, and namespace. kubectl submits it to kube-apiserver over HTTPS.',
      },
      {
        title: 'Persist the object',
        detail: 'The API server validates admission policies and writes the object to etcd; the new resourceVersion becomes state.',
      },
      {
        title: 'Watch and reconcile',
        detail: 'Controllers watch for changes and create/update other objects — for example a Deployment creating a ReplicaSet and Pods.',
      },
      {
        title: 'Node agents execute',
        detail: 'kube-scheduler binds Pods to Nodes; kubelet asks the container runtime to pull images and start containers.',
      },
    ],
    controls: [
      'Think in objects and controllers: describe what should exist, then watch what the cluster creates.',
      'Use `kubectl get -o yaml` and `.status` to distinguish your declared spec from observed state.',
      'Treat etcd as the source of truth; never edit cluster state by hand on a node.',
      'Keep manifests in version control and apply through review, not imperative one-offs.',
    ],
    artifact: {
      label: 'nginx-pod.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: nginx-pod
  labels:
    app: web
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - containerPort: 80
---
# Apply, then inspect desired vs observed state:
# kubectl apply -f nginx-pod.yaml
# kubectl get pod nginx-pod -o wide`,
    },
    pitfall: {
      mistake: 'Expecting an applied object to be healthy immediately and treating Pending as a failure of the API server.',
      fix: 'Read `kubectl describe pod` events: the object was accepted and stored; scheduling, image pull, and probes happen asynchronously afterwards.',
    },
    check: {
      id: 'check-what-is-kubernetes',
      question: 'Which statement best describes Kubernetes’ core operating model?',
      options: [
        'It executes one-shot commands directly on whichever node is free.',
        'It stores declared objects and runs controllers that reconcile observed state toward them.',
        'It replaces the Linux kernel with a virtual machine per container.',
        'It only schedules containers during initial installation.',
      ],
      correctIndex: 1,
      explanation:
        'Declarative objects are persisted and controllers reconcile continuously. That reconciliation loop is the heart of the platform.',
    },
    widget: 'cluster-map',
    related: ['control-plane', 'cluster-architecture', 'pod'],
    tags: ['fundamentals', 'declarative', 'controllers'],
  },
  {
    id: 'control-plane',
    number: 2,
    phase: 'control',
    title: 'The Control Plane',
    kicker: 'Control / 02',
    difficulty: 'starter',
    minutes: 8,
    summary:
      'API server, etcd, scheduler, and controller manager coordinate every decision from desired state to binding.',
    definition:
      'The control plane is the set of processes that manage cluster-wide state. kube-apiserver is the only component that talks directly to etcd and exposes the Kubernetes REST API. etcd is the consistent key-value store holding all objects. kube-scheduler watches for Pods without a node and binds them. kube-controller-manager runs built-in controllers such as Deployment, ReplicaSet, and Node lifecycles. In managed clusters you operate their configuration rather than their machines; in self-managed clusters they may run as static Pods or external services.',
    mentalModel:
      'The control plane is a dispatch office. The API server is the front counter where every request enters; etcd is the filing cabinet behind it; the scheduler assigns jobs to workers; and the controller manager keeps checking that each department has the right number of workers.',
    whyItMatters:
      'When something is “stuck,” you need to know which control-plane component owns the next move. A Pod without a node is a scheduler story; repeated Pod creation is a controller story; API server errors are authentication, admission, or etcd health.',
    steps: [
      {
        title: 'kube-apiserver authenticates and validates',
        detail: 'Every request passes authentication, authorization, and admission. The API server is stateless; it reads and writes etcd.',
      },
      {
        title: 'etcd commits the object',
        detail: 'etcd uses Raft consensus across control-plane members. A committed write becomes visible to watchers.',
      },
      {
        title: 'kube-scheduler binds Pods',
        detail: 'The scheduler watches for Pods with empty `spec.nodeName`, runs filter and score plugins, then writes a Binding.',
      },
      {
        title: 'kube-controller-manager reconciles',
        detail: 'Built-in controllers run loops: Deployment → ReplicaSet → Pod, Node monitoring, Service account token, endpoints, and more.',
      },
    ],
    controls: [
      'Use `kubectl get --raw=/readyz?verbose` (or `/livez`) to check control-plane health.',
      'Follow API server logs for admission, authorization, and etcd latency errors in managed clusters.',
      'Keep etcd quorum healthy: 3 or 5 members in production; never treat etcd as an app database.',
      'Use webhooks and admission controllers carefully — they sit on the critical path of every write.',
    ],
    artifact: {
      label: 'control-plane-checks.sh',
      language: 'bash',
      code: `# Who serves the API?
kubectl cluster-info

# Control-plane component health (flat or verbose output)
kubectl get --raw='/readyz?verbose'

# Inspect component pods in a self-managed control plane
kubectl -n kube-system get pods -l tier=control-plane -o wide

# API resources and short names
kubectl api-resources | head -n 20`,
    },
    pitfall: {
      mistake: 'Assuming kube-scheduler runs containers or that kubelet is part of the control plane.',
      fix: 'Scheduler only decides and binds; kubelet on each worker node starts containers. Keep the control plane responsible for decisions and state.',
    },
    check: {
      id: 'check-control-plane',
      question: 'Which control-plane component is the only one designed to read and write etcd directly?',
      options: ['kube-scheduler', 'kube-apiserver', 'kubelet', 'kube-proxy'],
      correctIndex: 1,
      explanation:
        'kube-apiserver owns etcd access. Scheduler, controllers, kubelets, and users all go through the API server.',
    },
    widget: 'control-plane-flow',
    related: ['cluster-architecture', 'scheduler-overview', 'cluster-autoscaling'],
    tags: ['control-plane', 'etcd', 'api-server'],
  },
  {
    id: 'cluster-architecture',
    number: 3,
    phase: 'control',
    title: 'Cluster Architecture',
    kicker: 'Control / 03',
    difficulty: 'starter',
    minutes: 7,
    summary:
      'A cluster is control-plane state plus worker-node capacity, joined by the API server, kubelet, runtime, CNI, and kube-proxy.',
    definition:
      'A Kubernetes cluster contains a control plane and one or more worker nodes. Every node runs kubelet (the node agent), a CRI-compatible container runtime such as containerd, kube-proxy or an eBPF dataplane, and a CNI plugin for Pod networking. The control plane can be co-located with workers in small clusters or separated in production. Nodes register with the API server, report status and capacity, and receive Pod specs to run.',
    mentalModel:
      'Think of a shipping company: headquarters (control plane) plans routes and keeps records; each depot (worker node) has a foreman (kubelet) who receives work orders, a loading dock (runtime), and roads (CNI and kube-proxy). Headquarters never drives the truck itself.',
    whyItMatters:
      'Placement, networking, and failure domains all follow cluster topology. Knowing which node components exist explains why a node can be Ready while a Pod on it still fails networking, and why control-plane outages behave differently from worker outages.',
    steps: [
      {
        title: 'Nodes register and report',
        detail: 'kubelet registers a Node object, publishes capacity, allocatable resources, conditions, and heartbeats via Lease.',
      },
      {
        title: 'Control plane assigns work',
        detail: 'The API server stores Pod bindings; each kubelet watches for Pods assigned to its node name.',
      },
      {
        title: 'Node agent starts containers',
        detail: 'kubelet calls the container runtime through CRI, mounts volumes, and runs probes.',
      },
      {
        title: 'Networking is attached',
        detail: 'The CNI plugin gives Pods IPs and routes; kube-proxy or eBPF programs implement Service virtual IPs.',
      },
    ],
    controls: [
      'Run at least three control-plane nodes in production for etcd quorum and API availability.',
      'Spread worker nodes across failure domains (zones, racks) that match your replica and pod topology rules.',
      'Monitor Node conditions (`Ready`, `MemoryPressure`, `DiskPressure`, `PIDPressure`) and kubelet certificates.',
      'Keep node images immutable and upgrade kubelet/runtime versions with a drain-and-cordon workflow.',
    ],
    artifact: {
      label: 'cluster-topology.txt',
      language: 'text',
      code: `CONTROL PLANE
  kube-apiserver  ──▶ etcd (quorum)
  kube-scheduler  ──▶ watches Pods, writes Binding
  controller-manager ──▶ reconciles objects

WORKER NODE (each)
  kubelet ──▶ CRI runtime ──▶ container
     │
     ├─ CSI plugin  (volumes)
     ├─ CNI plugin  (Pod network)
     └─ kube-proxy / eBPF (Service dataplane)`,
    },
    pitfall: {
      mistake: 'Assuming every node is identical and that a node being Ready means all Pods on it can reach each other.',
      fix: 'Check allocatable resources, labels, taints, CNI health, and kube-proxy/eBPF separately. Ready covers kubelet health, not every dataplane path.',
    },
    check: {
      id: 'check-cluster-architecture',
      question: 'Which set of components runs on every worker node?',
      options: [
        'kube-apiserver, etcd, and kube-scheduler',
        'kubelet, container runtime, CNI plugin, and kube-proxy or eBPF dataplane',
        'kube-controller-manager and etcd',
        'Only the kube-scheduler and kube-proxy',
      ],
      correctIndex: 1,
      explanation:
        'Worker nodes run kubelet, a CRI runtime, Pod networking (CNI), and the Service dataplane. Control-plane components may also run there only in small or co-located setups.',
    },
    widget: 'cluster-map',
    related: ['control-plane', 'node', 'pod'],
    tags: ['architecture', 'nodes', 'networking'],
  },
  {
    id: 'node',
    number: 4,
    phase: 'control',
    title: 'Nodes & Allocatable Capacity',
    kicker: 'Control / 04',
    difficulty: 'starter',
    minutes: 7,
    summary:
      'A Node is a schedulable machine with labels, taints, capacity, allocatable resources, and conditions.',
    definition:
      'A Node is a cluster-scoped object representing a worker machine. Its status reports capacity (total hardware), allocatable (capacity minus system-reserved resources), conditions such as Ready and DiskPressure, addresses, and runtime info. Schedulers place Pods onto nodes based on requests, labels, taints, and affinity. Administrators shape placement with labels, taints, cordon, and drain, without necessarily deleting nodes.',
    mentalModel:
      'Each node is a workstation with a spec sheet taped to it: “8 CPU, 32 GiB memory, zone=us-east-1a, gpu=true, keep out unless you tolerate dedicated=ml.” The scheduler reads that sheet; the kubelet keeps the workstation healthy.',
    whyItMatters:
      'Most “insufficient capacity” incidents are really about allocatable resources and node shape. System daemons reserve CPU and memory, so a 4-core node never offers 4000m to Pods. Labels and taints make nodes deliberately heterogeneous.',
    steps: [
      {
        title: 'Inspect capacity vs allocatable',
        detail: '`kubectl describe node` shows Capacity and Allocatable; system-reserved and eviction thresholds reduce what Pods can request.',
      },
      {
        title: 'Labels identify pools',
        detail: 'Labels such as `topology.kubernetes.io/zone`, `node.kubernetes.io/instance-type`, or `accelerator=nvidia` drive selectors and affinity.',
      },
      {
        title: 'Taints repel workloads',
        detail: 'A taint on a node blocks Pods that lack matching tolerations, useful for dedicated pools or NoExecute maintenance.',
      },
      {
        title: 'Cordon and drain safely',
        detail: 'Cordon marks a node unschedulable; drain evicts Pods so you can upgrade the kubelet or runtime.',
      },
    ],
    controls: [
      'Size node pools from allocatable capacity, not raw instance memory or CPU.',
      'Use standardized labels (`topology.kubernetes.io/zone`, `node.kubernetes.io/instance-type`) for topology-aware scheduling.',
      'Cordon before maintenance and drain with PodDisruptionBudgets so evictions respect availability.',
      'Monitor node conditions and pressure signals before the kubelet begins evicting Pods.',
    ],
    artifact: {
      label: 'node-operations.sh',
      language: 'bash',
      code: `# Capacity, allocatable, labels, taints, and conditions
kubectl describe node worker-2

# See who is consuming requested resources
kubectl describe node worker-2 | sed -n '/Non-terminated Pods/,/Allocated resources/p'

# Maintenance workflow
kubectl cordon worker-2
kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data
# ... upgrade kubelet/runtime, then:
kubectl uncordon worker-2`,
    },
    pitfall: {
      mistake: 'Sizing Pods against node `Capacity` while ignoring `Allocatable` and DaemonSet overhead.',
      fix: 'Compare requests to allocatable minus already-requested resources from DaemonSets and running Pods; leave headroom for spikes and eviction thresholds.',
    },
    check: {
      id: 'check-node',
      question: 'Why can a Pod be Pending on a node advertising 4 CPU when only 2 CPU of Pods are running?',
      options: [
        'Capacity is always fictional until a Pod runs.',
        'Allocatable is lower than capacity and system/DaemonSet requests plus pending requests may consume the difference.',
        'CPU requests are ignored by the scheduler.',
        'Only kubelet can decide CPU fit.',
      ],
      correctIndex: 1,
      explanation:
        'The scheduler checks requests against allocatable minus all existing requests (including DaemonSet Pods). Capacity alone overstates usable space.',
    },
    widget: 'resources-fit',
    related: ['node-resources', 'taints-tolerations', 'node-affinity'],
    tags: ['nodes', 'allocatable', 'maintenance'],
  },
  {
    id: 'pod',
    number: 5,
    phase: 'control',
    title: 'Pods: The Scheduling Unit',
    kicker: 'Control / 05',
    difficulty: 'starter',
    minutes: 7,
    summary:
      'A Pod is one or more containers sharing a network namespace, volumes, and lifecycle, scheduled together on one node.',
    definition:
      'A Pod is the smallest deployable object in Kubernetes. It wraps one or more containers that share an IP address and port space, can share volumes, and are always scheduled onto the same node. Containers in a Pod start together on a node but have independent restart policies within the Pod. Pods are ephemeral: controllers create replacements with new names and IPs when Pods fail or are rescheduled.',
    mentalModel:
      'A Pod is a small shared apartment. Roommates (containers) have their own rooms (filesystems) but share the front door (IP address), mailbox (volumes), and lease (node placement and lifetime). If the apartment is demolished, a new one is built with a new address.',
    whyItMatters:
      'Pods explain Kubernetes’ scaling and failure behavior: you do not repair a Pod in place; you replace it. Sidecars work because containers share network and volumes, but co-location also means a Pod cannot span nodes.',
    steps: [
      {
        title: 'One Pod, one IP',
        detail: 'The Pod sandbox (pause container) holds the network namespace; app and sidecar containers join it.',
      },
      {
        title: 'Shared volumes and lifecycle',
        detail: 'Volumes declared at Pod level mount into multiple containers; init containers run sequentially before app containers.',
      },
      {
        title: 'Pods are immutable and replaceable',
        detail: 'Most Pod spec fields cannot be updated in place; controllers create new Pods for rollout or recovery.',
      },
      {
        title: 'Controllers own Pods',
        detail: 'Deployments use ReplicaSets; Jobs, StatefulSets, and DaemonSets manage Pods with different lifecycle guarantees.',
      },
    ],
    controls: [
      'Prefer one main application container per Pod; add sidecars only for tightly coupled concerns such as proxies or collectors.',
      'Set resource requests and limits on every container so scheduling and runtime enforcement have real numbers.',
      'Handle SIGTERM cleanly and add `terminationGracePeriodSeconds` where drains need time.',
      'Never rely on Pod names or Pod IPs for stable identity; use Services and controllers.',
    ],
    artifact: {
      label: 'web-pod.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: web-pod
  labels:
    app: web
spec:
  initContainers:
    - name: migrate
      image: example/migrate:1.4
  containers:
    - name: web
      image: nginx:1.27-alpine
      ports:
        - name: http
          containerPort: 80
      resources:
        requests: { cpu: 100m, memory: 128Mi }
        limits:   { cpu: 500m, memory: 256Mi }
    - name: log-tail
      image: busybox:1.36
      command: ["sh", "-c", "tail -F /var/log/app.log"]
      volumeMounts:
        - name: logs
          mountPath: /var/log
  volumes:
    - name: logs
      emptyDir: {}`,
    },
    pitfall: {
      mistake: 'Trying to patch a Pod’s container image or resources directly and expecting a new container to roll in place.',
      fix: 'Change the owning controller’s Pod template (Deployment, StatefulSet, DaemonSet) so a new generation of Pods is created.',
    },
    check: {
      id: 'check-pod',
      question: 'Two containers in one Pod share which of the following?',
      options: [
        'They each get a separate Pod IP address.',
        'They share the Pod IP and can mount shared Pod volumes, and they are scheduled together.',
        'They can be scheduled onto different nodes for high availability.',
        'They share a single filesystem root by default.',
      ],
      correctIndex: 1,
      explanation:
        'Pod containers share network namespace, Pod IP, optional volumes, and node placement; their filesystems remain separate unless shared through a volume.',
    },
    widget: 'pod-lifecycle',
    related: ['container-vs-pod', 'scheduling-lifecycle', 'deployments'],
    tags: ['pods', 'containers', 'sidecars'],
  },
  {
    id: 'container-vs-pod',
    number: 6,
    phase: 'control',
    title: 'Container vs Pod',
    kicker: 'Control / 06',
    difficulty: 'starter',
    minutes: 5,
    summary:
      'Containers are isolated processes; Pods are Kubernetes’ co-scheduling and shared-context wrapper around them.',
    definition:
      'A container is an isolated Linux process built from an OCI image with its own filesystem, namespaces, and resource limits. A Pod is a Kubernetes API object that groups one or more containers so they share networking, active deadline, restart behavior, and optional volumes, and are scheduled as a unit. Kubernetes schedules Pods, not individual containers; the kubelet then starts each container through the container runtime.',
    mentalModel:
      'A container is a musician; a Pod is the stage combo. Solo acts are one musician per stage (most common), but a duo sharing a monitor mix and backline can be better for a proxy-plus-app pattern. The tour bus (scheduler) books the stage combo, not individual musicians.',
    whyItMatters:
      'The distinction keeps designs honest. Sidecars are not microservices free-for-all; they share fate and IP. And when someone says “the container was killed,” ask whether the Pod was evicted, the container restarted, or the Pod was replaced entirely.',
    steps: [
      {
        title: 'Docker/OCI builds and runs containers',
        detail: 'An OCI image contains layers and config; a runtime launches an isolated process from it.',
      },
      {
        title: 'Kubernetes wraps containers in Pods',
        detail: 'The Pod adds shared network namespace, volumes, scheduling constraints, restart policy, and metadata.',
      },
      {
        title: 'kubelet maps Pod specs to containers',
        detail: 'It creates a Pod sandbox first, then starts init containers and application containers inside that sandbox.',
      },
      {
        title: 'Restart semantics differ by unit',
        detail: 'A container crashes → kubelet restarts it per Pod restartPolicy. A Pod fails/evicts → the owning controller creates a replacement Pod.',
      },
    ],
    controls: [
      'Use one container per Pod unless containers truly need localhost, shared volumes, or shared lifecycle.',
      'Remember `kubectl logs <pod>` targets one container; add `-c` when a Pod has several.',
      'Do not store persistent state in a container filesystem; use volumes with a lifecycle independent of the Pod.',
      'Debug with `kubectl get pod` (Pod phase), `kubectl describe pod` (events), and `kubectl logs -c` (container).',
    ],
    artifact: {
      label: 'pod-vs-container.sh',
      language: 'bash',
      code: `# Pod-level view: phase, node, IP
kubectl get pod web-pod -o wide

# Container-level status and restart count
kubectl get pod web-pod -o jsonpath='{range .status.containerStatuses[*]}{.name}{" restarts="}{.restartCount}{"\\n"}{end}'

# Logs are per container
kubectl logs web-pod -c web --tail=50
kubectl logs web-pod -c log-tail --tail=20`,
    },
    pitfall: {
      mistake: 'Assuming all containers in a Pod are automatically on localhost ports and can be restarted independently by Kubernetes controllers.',
      fix: 'Containers in a Pod share localhost, so ports must not collide; restarts happen per container by kubelet, while replacement Pods are created by controllers.',
    },
    check: {
      id: 'check-container-vs-pod',
      question: 'Which component decides which node runs a group of co-located containers?',
      options: [
        'The container runtime schedules each container independently.',
        'The Kubernetes scheduler places the Pod as a single scheduling unit.',
        'kube-proxy assigns nodes to containers.',
        'Each container in a multi-container Pod can be placed on a different node.',
      ],
      correctIndex: 1,
      explanation:
        'The scheduler places Pods. All containers inside a Pod run on the same node and share the Pod sandbox.',
    },
    widget: 'pod-lifecycle',
    related: ['pod', 'what-is-kubernetes', 'daemonsets'],
    tags: ['pods', 'containers', 'oci'],
  },
  {
    id: 'scheduler-overview',
    number: 7,
    phase: 'control',
    title: 'Scheduler Overview',
    kicker: 'Control / 07',
    difficulty: 'starter',
    minutes: 7,
    summary:
      'kube-scheduler watches for unbound Pods and chooses a Node through a pluggable pipeline of filters, scores, and bindings.',
    definition:
      'kube-scheduler runs as a control-plane component (or as a custom scheduler configured by `schedulerName`). It watches Pods with no `spec.nodeName`, maintains a scheduling queue, runs filter plugins to eliminate unsuitable nodes, runs score plugins to rank the survivors, selects the best node, and sends a Binding to the API server. If no node fits, it records a `FailedScheduling` event and retries when cluster state changes.',
    mentalModel:
      'The scheduler is an air-traffic controller. It never flies the plane. It checks weather and runway length (filters), scores the usable runways by preference (scores), then sends one clearance (binding). Pilots and ground crew (kubelet and runtime) do the flying.',
    whyItMatters:
      'All placement questions route through one pipeline. Once you know the plugin stages, you can predict why a Pod went to node-2, why it stayed Pending, or how changing taints, affinity, and resource requests changes the answer.',
    steps: [
      {
        title: 'Watch the queue',
        detail: 'The scheduler watches Pod events and puts unscheduled Pods into active, backoff, or unschedulable queues.',
      },
      {
        title: 'Filter feasible nodes',
        detail: 'Filter plugins reject nodes for resources, taints, selectors, affinity, topology, and volume constraints.',
      },
      {
        title: 'Score surviving nodes',
        detail: 'Score plugins weight preferences such as LeastAllocated, BalancedAllocation, or inter-pod affinity; highest total wins.',
      },
      {
        title: 'Bind and record',
        detail: 'The scheduler writes a Binding to the API server. Events record the decision, and kubelet on the chosen node begins work.',
      },
    ],
    controls: [
      'Read `kubectl describe pod` events to see which filter rejected which nodes — the message names the reason.',
      'Use Pod `spec.schedulerName` only when you actually run a custom scheduler.',
      'Keep scheduling fast: avoid thousands of tiny nodes or excessive webhook overhead on scheduling paths.',
      'Use preemption and priority classes deliberately; they can evict other workloads under pressure.',
    ],
    artifact: {
      label: 'scheduler-reading.sh',
      language: 'bash',
      code: `# Which node was chosen and why?
kubectl get pod api-7d9f -o wide
kubectl describe pod api-7d9f | sed -n '/Events:/,$p'

# Compare requested resources with node allocatable
kubectl describe node worker-2 | sed -n '/Allocatable/,/System Info/p'
kubectl describe node worker-2 | sed -n '/Non-terminated Pods/,/Events/p'`,
    },
    pitfall: {
      mistake: 'Believing the scheduler enforces CPU/memory limits at runtime or that it starts containers itself.',
      fix: 'The scheduler makes placement decisions from requests and policy; kubelet and the container runtime enforce limits and start containers.',
    },
    check: {
      id: 'check-scheduler-overview',
      question: 'What does kube-scheduler write when it chooses a node for a Pod?',
      options: [
        'A Pod manifest into etcd with a nodeName field via a Binding subresource.',
        'A container process directly on the node.',
        'A kubelet configuration file on the host.',
        'A Service object pointing to the node IP.',
      ],
      correctIndex: 0,
      explanation:
        'Binding sets the selected node through the API server; the object is then persisted in etcd. kubelet watches for bound Pods assigned to its node.',
    },
    widget: 'scheduling-pipeline',
    related: ['scheduling-lifecycle', 'pending-pods', 'bin-packing'],
    tags: ['scheduler', 'filtering', 'scoring'],
  },
  {
    id: 'scheduling-lifecycle',
    number: 8,
    phase: 'scheduling',
    title: 'Scheduling Lifecycle',
    kicker: 'Scheduling / 08',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'A Pod moves through queueing, filtering, scoring, binding, kubelet admission, and container startup — each with distinct failure modes.',
    definition:
      'The scheduling lifecycle spans more than the scheduler. A new Pod is queued for scheduling, filtered and scored, then bound to a node. The kubelet on that node admits the Pod against local resources, mounts volumes, pulls images, starts containers, and runs probes. The Pod phase reflects the furthest stage reached: Pending covers waiting for scheduling or image pulls; Running means at least one container is running or starting; Succeeded/Failed reflect completion and restart policy.',
    mentalModel:
      'It is a relay race with six handoffs: API server accepts the baton, scheduler assigns a lane, kubelet accepts at the stadium gate, runtime prepares the track, containers start, and readiness opens the finish line for traffic. A dropped baton anywhere looks like “not running yet” unless you read events.',
    whyItMatters:
      '“Pod Pending” is not one bug. It can mean unscheduled, image pull blocked, volume mount stuck, or init container running. Reading phase + events + container statuses separately cuts debugging time dramatically.',
    steps: [
      {
        title: 'Pod accepted and queued',
        detail: 'Admission webhooks, ResourceQuota, and LimitRanger may mutate or reject the Pod before the scheduler sees it.',
      },
      {
        title: 'Scheduler filters, scores, binds',
        detail: 'No feasible node → FailedScheduling event; feasible node → Binding written.',
      },
      {
        title: 'kubelet admits and prepares',
        detail: 'The chosen kubelet checks node resources, mounts volumes, pulls images, creates the Pod sandbox, and runs init containers.',
      },
      {
        title: 'Containers run and probes decide readiness',
        detail: 'Startup/liveness probes control restart; readiness decides whether the Pod enters Service endpoints.',
      },
    ],
    controls: [
      'Separate “scheduled?” from “started?” by reading `PodScheduled` condition and events.',
      'Use init containers for setup work that must finish before app containers start.',
      'Give slow-starting apps a startupProbe so liveness probes do not kill them during warmup.',
      'Check imagePullSecrets, registry reachability, and volume mounts when a bound Pod never starts.',
    ],
    artifact: {
      label: 'pod-lifecycle.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: slow-api
spec:
  containers:
    - name: api
      image: ghcr.io/example/api:2.3.1
      ports:
        - containerPort: 8080
      startupProbe:
        httpGet: { path: /healthz, port: 8080 }
        failureThreshold: 30
        periodSeconds: 2
      readinessProbe:
        httpGet: { path: /readyz, port: 8080 }
        periodSeconds: 5
      livenessProbe:
        httpGet: { path: /healthz, port: 8080 }
        periodSeconds: 10
      resources:
        requests: { cpu: 250m, memory: 256Mi }
        limits:   { cpu: "1", memory: 512Mi }`,
    },
    pitfall: {
      mistake: 'Jumping straight to “cluster is broken” when a Pod is Pending, without checking whether the scheduler actually bound it.',
      fix: 'Use `kubectl describe pod` Events: `FailedScheduling` is a scheduler problem; missing images or volume mount errors on a bound Pod are kubelet/node problems.',
    },
    check: {
      id: 'check-scheduling-lifecycle',
      question: 'A Pod shows Node `worker-2` but phase Pending with `ContainerCreating` for two minutes. Where should you look first?',
      options: [
        'kube-scheduler filter plugin logs for the Pod',
        'kubelet events and image pull / volume mount status for the Pod on worker-2',
        'etcd compaction settings',
        'PodDisruptionBudget in kube-system',
      ],
      correctIndex: 1,
      explanation:
        'Once Node is set, scheduling is complete. Pending while ContainerCreating points to kubelet-side preparation such as image pulls, volume mounts, or sandbox creation.',
    },
    widget: 'scheduling-pipeline',
    related: ['pending-pods', 'pod', 'debugging'],
    tags: ['lifecycle', 'probes', 'events'],
  },
  {
    id: 'pending-pods',
    number: 9,
    phase: 'scheduling',
    title: 'Pending Pods: Read the Event',
    kicker: 'Scheduling / 09',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'A Pending Pod is either waiting for a feasible node or bound but still preparing; the Events section tells you which.',
    definition:
      'Pending is a Pod phase meaning the Pod has been created but not yet running. Before scheduling, it shows `PodScheduled=False` with reason `Unschedulable` when no node matches. After binding, Pending can persist while kubelet pulls images, mounts volumes, or starts init containers, often with `ContainerCreating` in container statuses. The phase is deliberately broad; the `conditions`, container statuses, and Events pinpoint the actual stage.',
    mentalModel:
      'Pending is the “not yet boarded” status at an airport. It covers both “no plane assigned” and “plane assigned, still boarding.” You check the gate display (events) to know which line to stand in.',
    whyItMatters:
      'The single most common Kubernetes support question is “why is my Pod Pending?” A structured triage path avoids random cluster edits and fixes the real constraint on the first pass.',
    steps: [
      {
        title: 'Check whether nodeName is set',
        detail: 'If `spec.nodeName` is empty, the scheduler has not bound the Pod; look for FailedScheduling events.',
      },
      {
        title: 'Read the scheduler message',
        detail: 'A message like `0/3 nodes are available: 1 Insufficient cpu, 2 node(s) had untolerated taint` names the blocking filters.',
      },
      {
        title: 'If bound, check kubelet preparation',
        detail: 'Look for `Failed`, `ErrImagePull`, `FailedMount`, or `FailedCreatePodSandBox` events; inspect container statuses.',
      },
      {
        title: 'Apply the smallest unblock',
        detail: 'Reduce request, add a toleration/selectors intentionally, free capacity, fix image pull secret, or correct the selector — do not delete constraints blindly.',
      },
    ],
    controls: [
      'Run `kubectl describe pod <name>` and read Events from newest to oldest.',
      'Compare Pod requests with `kubectl describe node` allocatable and allocated resources.',
      'Check node labels/taints and Pod `nodeSelector`, affinity, and tolerations when the event names those filters.',
      'For bound Pods, inspect `kubectl get pod -o jsonpath` containerStatuses and node events.',
    ],
    artifact: {
      label: 'pending-triage.sh',
      language: 'bash',
      code: `# 1. Was the Pod scheduled?
kubectl get pod api-7d9f -o jsonpath='{.spec.nodeName}{"\\n"}'

# 2. Scheduler message
kubectl describe pod api-7d9f | sed -n '/Events:/,$p'

# 3. Find nodes with space and matching labels
kubectl describe nodes | grep -E 'Name:|Taints:|Allocatable:|cpu:|memory:'

# 4. If bound: container states and events
kubectl get pod api-7d9f -o jsonpath='{range .status.containerStatuses[*]}{.name}{": "}{.state}{"\\n"}{end}'`,
    },
    pitfall: {
      mistake: 'Seeing “Pending” and immediately deleting/recreating the Pod or adding nodes without reading the event message.',
      fix: 'Read the event first. If it says `node(s) had untolerated taint`, adding nodes will not help; the rule or taint is the blocker.',
    },
    check: {
      id: 'check-pending-pods',
      question:
        'A Pod is Pending with event `0/4 nodes are available: 4 Insufficient memory`. What is the best first action?',
      options: [
        'Increase every node’s max Pods limit.',
        'Compare the Pod’s memory request with allocatable/free memory, then lower the request if realistic or add/free capacity.',
        'Delete the scheduler Deployment.',
        'Add a toleration to the Pod for all taints.',
      ],
      correctIndex: 1,
      explanation:
        'The filter is memory fit. Memory requests are the scheduling contract; the fix is right-sizing requests or adding/freeing memory capacity, not altering unrelated fields.',
    },
    widget: 'scheduling-pipeline',
    related: ['scheduling-lifecycle', 'node-resources', 'why-pods-pending'],
    tags: ['pending', 'triage', 'events'],
  },
  {
    id: 'node-resources',
    number: 10,
    phase: 'scheduling',
    title: 'Node Resources: Requests, Allocatable & Fit',
    kicker: 'Scheduling / 10',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'The scheduler compares CPU and memory requests with allocatable capacity minus every existing Pod request on the node.',
    definition:
      'Every Node reports capacity and allocatable resources. kube-scheduler tracks the sum of container `resources.requests` for all Pods assigned to a node and accepts a new Pod only if its effective requests fit the remaining CPU and memory. Actual usage is not consulted during scheduling; a node with idle CPU but fully requested CPU is considered full. Extended resources such as `nvidia.com/gpu` are tracked the same way and must be requested in whole units.',
    mentalModel:
      'A node is a hotel with a fixed number of rooms. Requests are reservations, not actual guests in beds. The desk will not accept a reservation once rooms are reserved, even if some guests are out for the day. Actual occupancy matters at runtime, not at booking time.',
    whyItMatters:
      'Requests are the currency of Kubernetes capacity planning. Setting them too low causes CPU throttling, memory pressure, and eviction; setting them too high wastes capacity and produces Pending Pods. Understanding fit makes both incidents predictable.',
    steps: [
      {
        title: 'Compute allocatable',
        detail: 'Capacity minus kube-reserved, system-reserved, and eviction thresholds is what Pods may request.',
      },
      {
        title: 'Sum existing requests',
        detail: 'Every container request (including sidecars and DaemonSets) consumes the node’s allocatable budget.',
      },
      {
        title: 'Check each resource dimension',
        detail: 'CPU, memory, and extended resources must all fit; exceeding one dimension rejects the node.',
      },
      {
        title: 'Reservation changes only on bind/delete',
        detail: 'Actual usage does not free reserved space; deleting or rescheduling Pods changes requests.',
      },
    ],
    controls: [
      'Set requests from measured steady-state usage and limits from peak or policy; do not leave requests empty.',
      'Account for DaemonSet overhead (CNI, logging) when sizing node pools.',
      'Use VerticalPodAutoscaler recommendations or metrics to tune requests over time.',
      'Use GPU or other extended resources only via integer requests and matching node labels/taints.',
    ],
    artifact: {
      label: 'node-capacity.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: trainer-1
spec:
  containers:
    - name: train
      image: example/trainer:1.0
      resources:
        requests:
          cpu: "3"
          memory: 12Gi
          nvidia.com/gpu: 1
        limits:
          cpu: "3"
          memory: 12Gi
          nvidia.com/gpu: 1
---
# On the node:
# kubectl describe node gpu-1 | grep -A12 Allocatable
# Allocatable includes nvidia.com/gpu: 1 only if the device plugin reports it.`,
    },
    pitfall: {
      mistake: 'Reading `kubectl top nodes` (actual usage) to predict scheduling and concluding there is plenty of space.',
      fix: 'Use `kubectl describe node` Allocated resources (requests) and allocatable. Scheduling uses requests, not live utilization.',
    },
    check: {
      id: 'check-node-resources',
      question:
        'A node has 8 CPU allocatable and 7.5 CPU of existing Pod requests. What happens to a new Pod requesting 500m CPU?',
      options: [
        'It schedules because actual usage might be lower.',
        'It fits exactly (8 CPU total requests) and can be considered by scoring plugins.',
        'It is rejected with `Insufficient cpu` because 7.5 + 0.5 exceeds 8 after overhead.',
        'The scheduler waits for a node reboot.',
      ],
      correctIndex: 1,
      explanation:
        '7.5 + 0.5 = 8.0 CPU, which fits within allocatable 8 CPU. It passes the NodeResourcesFit filter and moves to scoring.',
    },
    widget: 'resources-fit',
    related: ['requests-vs-limits', 'node', 'bin-packing'],
    tags: ['resources', 'allocatable', 'requests'],
  },
  {
    id: 'requests-vs-limits',
    number: 11,
    phase: 'scheduling',
    title: 'Requests vs Limits',
    kicker: 'Scheduling / 11',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'Requests reserve capacity for scheduling; limits enforce runtime ceilings with CPU throttling and memory OOM kills.',
    definition:
      'For each container and resource, `requests` is the amount the scheduler reserves on a node. `limits` is the ceiling the kernel/runtime enforces once the container runs. CPU limits are enforced with CFS quota throttling, while memory limits are enforced by the kernel: exceeding memory causes OOM kills. If a limit is set without a request, Kubernetes defaults the request to the limit; if a request is set without a limit, the container may use more than requested when available, subject to eviction risk.',
    mentalModel:
      'Requests are the seat you paid for on a flight (guaranteed space and the basis for booking). Limits are the luggage allowance enforced at the gate (CPU quota throttles; memory gate kills the bag with OOM). Paying for one seat does not stop you from being throttled if you bring extra bags.',
    whyItMatters:
      'Misconfigured requests/limits is the top cause of unexplained latency and OOM kills. QoS classes (Guaranteed, Burstable, BestEffort) determine eviction order under node pressure, and memory limits without headroom turn ordinary traffic spikes into CrashLoopBackOff.',
    steps: [
      {
        title: 'Requests drive scheduling',
        detail: 'The scheduler sums requests per node. Guarded (Guaranteed) QoS requires request = limit for CPU and memory on every container.',
      },
      {
        title: 'CPU limit throttles, not kills',
        detail: 'When a container hits its CPU limit, the kernel CFS quota pauses it until the next period; latency spikes even if the Pod stays Running.',
      },
      {
        title: 'Memory limit kills',
        detail: 'Memory is not compressible: exceeding the limit triggers the cgroup OOM killer (exit code 137) and kubelet restarts the container.',
      },
      {
        title: 'QoS affects eviction order',
        detail: 'Under node memory pressure, BestEffort is evicted first, then Burstable exceeding requests, then Guaranteed last.',
      },
    ],
    controls: [
      'Set memory requests close to steady-state working set and limits with realistic spike headroom.',
      'Be cautious with CPU limits: they cause throttling; use requests to guarantee CPU and test limits against latency SLOs.',
      'Avoid Guaranteed QoS unless you need it; understand the cost of locking requests equal to limits.',
      'Watch `container_cpu_cfs_throttled_seconds` and OOMKilled events; alert on restarts and throttling, not just CPU usage.',
    ],
    artifact: {
      label: 'api-resources.yaml',
      language: 'yaml',
      code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      containers:
        - name: api
          image: ghcr.io/example/api:2.3.1
          resources:
            requests:
              cpu: 250m
              memory: 256Mi
            limits:
              cpu: "1"
              memory: 512Mi
          # memory > 512Mi -> OOMKilled (exit 137)
          # CPU busy > 1000m -> throttled by CFS quota`,
    },
    pitfall: {
      mistake: 'Setting low memory limits “to be safe” and assuming the app will slow down instead of crashing.',
      fix: 'Memory exceeding the cgroup limit triggers OOM kills, not backpressure. Profile heap and set limits above peak with margin, or leave request-based headroom.',
    },
    check: {
      id: 'check-requests-vs-limits',
      question:
        'A container has memory request 128Mi and limit 128Mi. At runtime it allocates 160Mi. What is the most likely outcome?',
      options: [
        'The kernel throttles memory allocation until usage drops.',
        'The cgroup OOM killer terminates the container (commonly exit 137) and kubelet restarts it.',
        'The scheduler adds memory to the node automatically.',
        'The Pod moves to another node with free memory.',
      ],
      correctIndex: 1,
      explanation:
        'Memory limits are enforced by the kernel cgroup OOM killer. CPU is throttled; memory is not compressible. A Pod does not migrate in place.',
    },
    widget: 'requests-limits',
    related: ['node-resources', 'pending-pods', 'debugging'],
    tags: ['requests', 'limits', 'qos'],
  },
  {
    id: 'bin-packing',
    number: 12,
    phase: 'scheduling',
    title: 'Bin Packing vs Spreading',
    kicker: 'Scheduling / 12',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'Scoring plugins decide whether the scheduler consolidates Pods on a few nodes or spreads them for resilience.',
    definition:
      'After filtering, kube-scheduler ranks feasible nodes with score plugins. `NodeResourcesFit` supports strategies such as LeastAllocated (prefers nodes with the most free fraction — spreads load) and MostAllocated (prefers nodes already most utilized — bin-packs and leaves empty nodes to scale down). Other plugins add weights: BalancedAllocation, ImageLocality, NodeAffinity, PodTopologySpread, and InterPodAffinity. The highest total score wins; equal scores break by random selection.',
    mentalModel:
      'Bin packing is stacking luggage in the fewest suitcases so the empty ones can be stored. Spreading is leaving each suitcase light so a broken wheel does not ruin the whole trip. Kubernetes lets you choose the trade-off with scoring weights and topology spread.',
    whyItMatters:
      'Packing improves utilization and makes autoscaler scale-down possible, but concentrates failure blast radius and increases contention. Spreading improves resilience and tail latency, but increases cost. The naive “default LeastAllocated” is a policy choice, not universal best practice.',
    steps: [
      {
        title: 'Filter first',
        detail: 'Only feasible nodes survive; no scoring strategy can rescue an insufficient or tainted node.',
      },
      {
        title: 'Normalize resource fractions',
        detail: 'Each plugin computes a 0–100 score per node, often from requested vs allocatable CPU/memory fractions.',
      },
      {
        title: 'Weight and combine',
        detail: 'Plugin weights multiply scores. MostAllocated favors fuller nodes; LeastAllocated favors emptier nodes.',
      },
      {
        title: 'Pick winner and record',
        detail: 'Highest total score wins; ties are random. `kubectl describe pod` records the chosen node, not all scores.',
      },
    ],
    controls: [
      'Use topology spread constraints or pod anti-affinity for availability; do not assume default scoring spreads evenly.',
      'Configure scheduler profiles when you need custom weights or strategies for a workload class.',
      'Pair bin-packing with PodDisruptionBudgets and headroom checks so draining a packed node does not stall.',
      'Measure node utilization and empty-node count before tuning scoring; default plugins already include spread signals.',
    ],
    artifact: {
      label: 'spread-constraint.yaml',
      language: 'yaml',
      code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 6
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels: { app: web }
      containers:
        - name: web
          image: nginx:1.27-alpine`,
    },
    pitfall: {
      mistake: 'Equating “default scheduler” with “balanced” and expecting replicas to be evenly spread across nodes.',
      fix: 'Resource-based scoring fills feasible nodes by fractions and other plugins dominate; enforce topology spread constraints or anti-affinity when balance is a requirement.',
    },
    check: {
      id: 'check-bin-packing',
      question:
        'You set NodeResourcesFit to MostAllocated. Which placement is preferred after filtering?',
      options: [
        'The node with the most free CPU and memory proportionally.',
        'The node already using the largest fraction of its requested resources, leaving other nodes empty.',
        'A random node regardless of utilization.',
        'Always the first node in alphabetical order.',
      ],
      correctIndex: 1,
      explanation:
        'MostAllocated scores fuller nodes higher (bin packing). LeastAllocated does the opposite and spreads Pods toward emptier nodes.',
    },
    widget: 'scheduling-pipeline',
    related: ['scheduler-overview', 'node-resources', 'cluster-autoscaling'],
    tags: ['scoring', 'bin-packing', 'topology'],
  },
  {
    id: 'node-selection',
    number: 13,
    phase: 'scheduling',
    title: 'Node Selection: Labels & nodeSelector',
    kicker: 'Scheduling / 13',
    difficulty: 'intermediate',
    minutes: 6,
    summary:
      'nodeSelector is the simplest hard placement rule: every key/value pair must match a node label.',
    definition:
      'A Pod can set `spec.nodeSelector` to a map of labels. During filtering, a node is feasible only if it carries every label with the exact value. `nodeSelector` is an AND of equality requirements; it cannot express “or”, “not equals”, or numeric comparisons — use node affinity for those. Nodes receive labels from the kubelet or administrators (cloud provider topology labels are common). Node names themselves can also be matched with `nodeName`, which bypasses the scheduler entirely.',
    mentalModel:
      'nodeSelector is a luggage tag with exact requirements: “This bag only goes on the plane with zone=east and disk=ssd.” Every tag must match; there are no partial matches and no preferences.',
    whyItMatters:
      'Most “unschedulable due to node selector mismatch” incidents come from a typo, a missing node label, or a selector that was copied from another cluster. Because nodeSelector is hard, even a nearly empty node is rejected when one label is absent.',
    steps: [
      {
        title: 'List available node labels',
        detail: '`kubectl get nodes --show-labels` reveals what actually exists in this cluster.',
      },
      {
        title: 'Define selector on the Pod template',
        detail: 'Put `nodeSelector` under the Pod spec, not on the Deployment metadata.',
      },
      {
        title: 'Filter nodes by all pairs',
        detail: 'The NodeAffinity/NodeSelector filter rejects nodes missing any required key or value.',
      },
      {
        title: 'Prefer affinity when you need flexibility',
        detail: 'Move to `nodeAffinity` for operators, soft preferences, and future-proofing.',
      },
    ],
    controls: [
      'Label node pools through infrastructure-as-code, not manual kubectl edits.',
      'Use cloud topology labels (`topology.kubernetes.io/zone`, `kubernetes.io/arch`) consistently.',
      'Avoid hard nodeSelectors for non-critical preferences; use preferred node affinity.',
      'Validate selectors in CI against cluster node labels when possible.',
    ],
    artifact: {
      label: 'node-selector.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: ssd-cache
spec:
  nodeSelector:
    disk: ssd
    topology.kubernetes.io/zone: us-east-1a
  containers:
    - name: cache
      image: redis:7-alpine
---
# Verify a node has the labels:
# kubectl get nodes -l disk=ssd,topology.kubernetes.io/zone=us-east-1a
# Label a pool (managed by IaC normally):
# kubectl label node worker-2 disk=ssd`,
    },
    pitfall: {
      mistake: 'Adding a typo in nodeSelector and then blaming the scheduler or deleting Pods repeatedly.',
      fix: 'Check `kubectl get nodes --show-labels` and the FailedScheduling message: `node(s) didn’t match Pod’s node selector/affinity rules` names the exact failure.',
    },
    check: {
      id: 'check-node-selection',
      question: 'A Pod sets `nodeSelector: {disk: ssd}`. Node A has `disk=ssd,zone=east`; Node B has `zone=east`. Which is feasible?',
      options: ['Both nodes', 'Only Node A', 'Only Node B', 'Neither node'],
      correctIndex: 1,
      explanation:
        'Every nodeSelector pair must match. Node A has disk=ssd; Node B does not, so Node B is filtered out.',
    },
    widget: 'labels-selectors',
    related: ['labels-selectors', 'node-affinity', 'taints-tolerations'],
    tags: ['labels', 'nodeSelector', 'filtering'],
  },
  {
    id: 'labels-selectors',
    number: 14,
    phase: 'scheduling',
    title: 'Labels & Selectors',
    kicker: 'Scheduling / 14',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'Labels are key/value metadata; selectors turn labels into sets for controllers, Services, affinity, and scheduling policies.',
    definition:
      'Labels are arbitrary key/value pairs attached to objects for identification and grouping. Selectors express requirements over labels: equality-based (`=`, `==`, `!=`) and set-based (`in`, `notin`, `exists`, `doesnotexist`). Controllers use label selectors to own Pods (Deployment/ReplicaSet), Services select backends, and scheduling constraints use node labels and Pod labels to make placement decisions. `matchLabels` is ANDed; `matchExpressions` adds set membership and absence checks.',
    mentalModel:
      'Labels are sticky notes on objects; selectors are queries. A ReplicaSet continuously asks “which Pods match my selector?” and a Service asks “which Ready Pods match mine?” Change a label and you can transfer ownership or traffic instantly.',
    whyItMatters:
      'Selector mismatches cause orphaned Pods, empty Services, and affinity rules that never match. Label taxonomy is also the foundation of multi-tenant policy (network policies, cost allocation, topology spread).',
    steps: [
      {
        title: 'Design a small label taxonomy',
        detail: 'Use stable keys like `app.kubernetes.io/name`, `app.kubernetes.io/instance`, `tier`, `zone`; avoid high-cardinality values.',
      },
      {
        title: 'Controllers own by selector',
        detail: 'ReplicaSet selector must match Pod template labels, or the API server rejects unsafe ownership overlaps.',
      },
      {
        title: 'Services route by selector',
        detail: 'Endpoints are populated only from Pods matching the Service selector and passing readiness.',
      },
      {
        title: 'Scheduling queries labels',
        detail: 'nodeSelector/affinity query node labels; inter-pod affinity/anti-affinity query Pod labels in namespaces.',
      },
    ],
    controls: [
      'Standardize on recommended Kubernetes labels (`app.kubernetes.io/*`) and document required keys.',
      'Inspect selectors and matched objects with `kubectl get pods -l ... --show-labels` and `kubectl get endpointslices`.',
      'Do not mutate controller-owned Pod labels carelessly; changing labels can make a Pod disappear from a Service or controller.',
      'Keep label values short and bounded; never embed unbounded IDs in labels.',
    ],
    artifact: {
      label: 'labels-and-selectors.sh',
      language: 'bash',
      code: `# See labels on Pods and nodes
kubectl get pods --show-labels
kubectl get nodes -L topology.kubernetes.io/zone,disk

# Query with an equality selector
kubectl get pods -l app.kubernetes.io/name=web,tier=frontend

# Query with a set-based selector
kubectl get pods -l 'environment in (production,staging),!canary'

# Inspect how a Service selects backends
kubectl get service web -o jsonpath='{.spec.selector}{"\\n"}'
kubectl get endpointslices -l kubernetes.io/service-name=web`,
    },
    pitfall: {
      mistake: 'Using overlapping service/controller selectors without understanding that one label change can move a Pod between ownership or traffic groups.',
      fix: 'Keep ownership labels and traffic labels distinct; validate selectors in review and inspect EndpointSlices when a Service has no backends.',
    },
    check: {
      id: 'check-labels-selectors',
      question: 'A Service has selector `app=web`. Which Pods receive traffic?',
      options: [
        'Every Pod in the namespace regardless of labels.',
        'Only Ready Pods with label `app=web` that also match the Service’s endpoints.',
        'All Pods whose name starts with “web”.',
        'Any Pod on the same node as a Pod labeled app=web.',
      ],
      correctIndex: 1,
      explanation:
        'Service selectors match labels, not names. EndpointSlices include only matching Pods that are Ready (unless publishNotReadyAddresses is set).',
    },
    widget: 'labels-selectors',
    related: ['node-selection', 'pod-affinity', 'pod-anti-affinity'],
    tags: ['labels', 'selectors', 'metadata'],
  },
  {
    id: 'node-affinity',
    number: 15,
    phase: 'rules',
    title: 'Node Affinity',
    kicker: 'Rules / 15',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'Node affinity extends nodeSelector with operators, set-based expressions, and soft preferences that influence scoring.',
    definition:
      'Node affinity has two modes. `requiredDuringSchedulingIgnoredDuringExecution` is a hard filter over node labels using nodeSelectorTerms (OR across terms) and matchExpressions/matchFields (AND within a term). `preferredDuringSchedulingIgnoredDuringExecution` assigns weights to terms; the scheduler adds weight-based score when a node matches. “IgnoredDuringExecution” means a label change after binding does not evict the Pod; use taints with NoExecute for that.',
    mentalModel:
      'Required affinity is a visa requirement — no matching node, no entry. Preferred affinity is a frequent-flyer preference — the airline tries to honor it, but it is not worth canceling the trip over. OR of terms means any qualifying passport works.',
    whyItMatters:
      'Affinity lets one workload span heterogeneous node pools safely (e.g., AMD or Intel, zone/gpu/arch requirements) and express soft placement preferences without hard-coding a single node. Misreading OR vs AND is the classic affinity bug.',
    steps: [
      {
        title: 'Choose hard vs soft',
        detail: 'Put must-have constraints in required; encode preferences with preferred weights (1–100).',
      },
      {
        title: 'Compose expressions carefully',
        detail: 'Multiple matchExpressions inside one term are ANDed; multiple nodeSelectorTerms are ORed.',
      },
      {
        title: 'Filter or score',
        detail: 'Required terms become filters; preferred terms score feasible nodes and are added to other plugin scores.',
      },
      {
        title: 'Validate against real labels',
        detail: 'Check node labels and FailedScheduling events; add labels through node pool configuration.',
      },
    ],
    controls: [
      'Use `kubernetes.io/arch`, `kubernetes.io/os`, and topology labels for portability.',
      'Keep required terms broad enough to survive a zone or pool outage.',
      'Prefer `Gt`/`Lt` for numeric labels only when labels are guaranteed numeric strings.',
      'Combine with tolerations on dedicated tainted pools; affinity does not bypass taints.',
    ],
    artifact: {
      label: 'node-affinity.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: analytics
spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
          - matchExpressions:
              - key: kubernetes.io/arch
                operator: In
                values: ["amd64", "arm64"]
              - key: node-pool
                operator: In
                values: ["analytics"]
      preferredDuringSchedulingIgnoredDuringExecution:
        - weight: 80
          preference:
            matchExpressions:
              - key: disk
                operator: In
                values: ["nvme"]
  containers:
    - name: analytics
      image: example/analytics:3.1`,
    },
    pitfall: {
      mistake: 'Putting two nodeSelectorTerms with two requirements thinking they are ANDed, when terms are ORed.',
      fix: 'Put all must-have expressions in one term (ANDed) and use a separate term only when an alternative combination is acceptable.',
    },
    check: {
      id: 'check-node-affinity',
      question: 'A Pod has two required nodeSelectorTerms, one matching `zone=a` and one matching `zone=b`. When is a node feasible?',
      options: [
        'Only if it has both zone=a and zone=b labels.',
        'If it matches either term — zone=a or zone=b — plus every expression inside that term.',
        'Never; multiple terms are invalid.',
        'Only if preferred terms also match.',
      ],
      correctIndex: 1,
      explanation:
        'nodeSelectorTerms are ORed; matchExpressions inside each term are ANDed. Preferred terms only affect scores.',
    },
    widget: 'affinity-map',
    related: ['node-selection', 'labels-selectors', 'pod-affinity'],
    tags: ['affinity', 'labels', 'constraints'],
  },
  {
    id: 'pod-affinity',
    number: 16,
    phase: 'rules',
    title: 'Pod Affinity: Co-location',
    kicker: 'Rules / 16',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'Inter-pod affinity pulls a Pod onto nodes that already run Pods matching a label selector in a topology domain.',
    definition:
      'Pod affinity constrains a Pod relative to other Pods rather than node labels. A required pod affinity term names a label selector and a topologyKey (usually `kubernetes.io/hostname` for same-node co-location or `topology.kubernetes.io/zone` for same-zone). The scheduler filters out nodes whose topology domain does not contain a matching Pod. Preferred pod affinity adds weights to matching domains. Affinity evaluates Pods in matching namespaces (defaults to the Pod’s own namespace).',
    mentalModel:
      'Pod affinity is a “seat next to my colleague” request. If you name the staff member and the row (topology), the usher tries to place you beside them, or refuses if it is required and no matching colleague is in any row.',
    whyItMatters:
      'Co-location reduces latency between chatty services, keeps caches near workers, and satisfies locality constraints. But required pod affinity makes scheduling interdependent: if the target Pod is Pending, the dependent Pod cannot schedule either.',
    steps: [
      {
        title: 'Identify target Pods by label',
        detail: 'Use stable labels such as `app.kubernetes.io/name=redis`; selectors match Pods, not Services.',
      },
      {
        title: 'Choose topologyKey',
        detail: '`kubernetes.io/hostname` means same node; a zone key means same zone; the key must exist on nodes.',
      },
      {
        title: 'Filter domains',
        detail: 'Required affinity rejects nodes whose topology domain has no matching Pod.',
      },
      {
        title: 'Prefer when optional',
        detail: 'Preferred terms add scores when a match exists without blocking placement when it does not.',
      },
    ],
    controls: [
      'Prefer anti-affinity or topology spread for high availability; use affinity only for true locality needs.',
      'Always specify namespaces intentionally; self-namespace is the default.',
      'Avoid circular required affinity between two Pods; one must schedule first.',
      'Use preferred affinity for opportunistic locality instead of hard requirements.',
    ],
    artifact: {
      label: 'pod-affinity.yaml',
      language: 'yaml',
      code: `apiVersion: v1
kind: Pod
metadata:
  name: web-with-cache
  labels: { app: web }
spec:
  affinity:
    podAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        - labelSelector:
            matchLabels:
              app: redis-cache
          topologyKey: kubernetes.io/hostname
  containers:
    - name: web
      image: nginx:1.27-alpine`,
    },
    pitfall: {
      mistake: 'Requiring pod affinity to a Pod that is itself Pending, then wondering why neither ever schedules.',
      fix: 'Make one side independent first, or use preferred affinity / topology spread so scheduling can proceed under partial availability.',
    },
    check: {
      id: 'check-pod-affinity',
      question: 'With required pod affinity to `app=cache` on topologyKey `kubernetes.io/hostname`, which nodes are feasible?',
      options: [
        'Every Ready node, because the scheduler starts a cache Pod there.',
        'Only nodes that already have at least one matching cache Pod running on them.',
        'Nodes in the same zone as any cache Pod, regardless of node.',
        'Only the first node created in the cluster.',
      ],
      correctIndex: 1,
      explanation:
        'With hostname topology, matching Pods must exist on that specific node. The scheduler does not create the target Pod for you.',
    },
    widget: 'affinity-map',
    related: ['pod-anti-affinity', 'labels-selectors', 'node-affinity'],
    tags: ['pod-affinity', 'co-location', 'topology'],
  },
  {
    id: 'pod-anti-affinity',
    number: 17,
    phase: 'rules',
    title: 'Pod Anti-Affinity: Spread & Isolation',
    kicker: 'Rules / 17',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'Anti-affinity repels Pods from topology domains that already contain matching Pods — the backbone of replica separation.',
    definition:
      'Pod anti-affinity is the inverse of affinity: a node/domain is rejected (required) or penalized (preferred) if it already contains a Pod matching the label selector. With `topologyKey: kubernetes.io/hostname`, replicas of an app avoid sharing a node. With a zone key, they avoid sharing a zone. Required anti-affinity can make Pods unschedulable when there are fewer topology domains than replicas; `topologySpreadConstraints` is often a more balanced alternative for spreading.',
    mentalModel:
      'Anti-affinity is “don’t seat two members of the same team at one table.” Spread constraints say “keep team tables within one member of each other.” Both keep failures from taking out all replicas, but anti-affinity is a hard pair rule while spread is a balancing rule.',
    whyItMatters:
      'A Deployment with three replicas on one node is not highly available. Proper anti-affinity/spread across nodes and zones keeps a single node or zone failure from taking down the service, while PodDisruptionBudgets protect voluntary disruptions.',
    steps: [
      {
        title: 'Match replicas by label',
        detail: 'Label selector usually matches the same app label as the Pod itself.',
      },
      {
        title: 'Choose topology domain',
        detail: 'Hostname spreads across nodes; zone spreads across availability zones.',
      },
      {
        title: 'Required vs preferred',
        detail: 'Required enforces hard separation but can leave replicas Pending; preferred allows co-location under capacity pressure.',
      },
      {
        title: 'Pair with PodDisruptionBudget',
        detail: 'Anti-affinity handles placement; PDBs limit how many replicas voluntary disruptions may take at once.',
      },
    ],
    controls: [
      'Use required anti-affinity across zones for critical stateless replicas when enough zones exist.',
      'Use PodTopologySpread with `maxSkew` instead of many anti-affinity terms to balance replicas.',
      'Account for scale-out: required anti-affinity caps replicas at the number of matching topology domains.',
      'Combine with readiness probes and PDBs; placement alone does not guarantee availability during drains.',
    ],
    artifact: {
      label: 'spread-replicas.yaml',
      language: 'yaml',
      code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            - labelSelector:
                matchLabels: { app: api }
              topologyKey: kubernetes.io/hostname
      containers:
        - name: api
          image: ghcr.io/example/api:2.3.1`,
    },
    pitfall: {
      mistake: 'Setting required anti-affinity across zones with replicas greater than available zones; extra Pods stay Pending forever.',
      fix: 'Match replica count to topology domain count, use preferred anti-affinity, or use topologySpreadConstraints with a skew budget that allows overflow.',
    },
    check: {
      id: 'check-pod-anti-affinity',
      question:
        'A 3-replica Deployment has required anti-affinity on `kubernetes.io/hostname`, but the cluster has only two worker nodes. What happens?',
      options: [
        'All three replicas schedule and ignore the rule.',
        'The third replica stays Pending because no node without a matching replica exists.',
        'The scheduler overrides anti-affinity after two replicas.',
        'The Deployment automatically adds a third node.',
      ],
      correctIndex: 1,
      explanation:
        'Required anti-affinity is a hard filter. With only two domains, the third replica has no feasible node until capacity or policy changes.',
    },
    widget: 'affinity-map',
    related: ['pod-affinity', 'deployments', 'cluster-autoscaling'],
    tags: ['anti-affinity', 'availability', 'topology'],
  },
  {
    id: 'taints-tolerations',
    number: 18,
    phase: 'rules',
    title: 'Taints & Tolerations',
    kicker: 'Rules / 18',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'Taints repel Pods from nodes; tolerations allow specific Pods through the gate but never attract them.',
    definition:
      'A taint is a `(key, value, effect)` label on a node that prevents Pods from scheduling unless the Pod declares a matching toleration. Effects include `NoSchedule` (block scheduling), `PreferNoSchedule` (soft penalty), and `NoExecute` (evict Pods that do not tolerate it, with optional `tolerationSeconds`). Tolerations can match by exact value/effect or use operators such as `Exists` (any value for a key) and match empty key with `Exists` to tolerate everything. Taints manage dedicated pools and maintenance; they do not isolate network or runtime by themselves.',
    mentalModel:
      'A taint is a “members only” sign on a door; a toleration is an invitation. Without an invitation you cannot enter. Having an invitation does not force you through that door — you still need affinity or selector to choose it.',
    whyItMatters:
      'Taints protect special hardware, dedicated tenants, and control-plane nodes, and power maintenance evictions. Confusing toleration with attraction produces Pods on the wrong node (or unexpectedly on a regular node). `NoExecute` is also the mechanism behind automatic eviction from unhealthy or unreachable nodes.',
    steps: [
      {
        title: 'Read node taints and effects',
        detail: '`kubectl describe node` lists Taints. `NoSchedule` filters new Pods; `NoExecute` also evicts running ones.',
      },
      {
        title: 'Match tolerations precisely',
        detail: 'A toleration matches on key and effect; value must match for `Equal` operator, or use `Exists` to ignore value.',
      },
      {
        title: 'Still need placement intent',
        detail: 'Add nodeSelector or node affinity to bring the Pod to the tainted pool; otherwise it may land on an untainted node.',
      },
      {
        title: 'Use NoExecute for maintenance',
        detail: 'Taint with NoExecute to evict intolerant Pods; tolerationSeconds lets some linger briefly.',
      },
    ],
    controls: [
      'Taint dedicated GPU or compliance node pools and pair with affinity on workloads that need them.',
      'Taint control-plane nodes `NoSchedule` in self-managed clusters so app Pods stay off them (unless stacked/co-located by design).',
      'Do not use “tolerate everything” unless the workload is a cluster-wide DaemonSet with clear intent.',
      'For maintenance, prefer cordon/drain workflows; NoExecute taints also evict Pods if a node becomes unhealthy.',
    ],
    artifact: {
      label: 'taint-workload.yaml',
      language: 'yaml',
      code: `# Dedicate a GPU pool
kubectl taint nodes gpu-1 dedicated=gpu:NoSchedule
kubectl label node gpu-1 accelerator=nvidia
---
apiVersion: v1
kind: Pod
metadata:
  name: gpu-trainer
spec:
  nodeSelector:
    accelerator: nvidia
  tolerations:
    - key: dedicated
      operator: Equal
      value: gpu
      effect: NoSchedule
  containers:
    - name: trainer
      image: example/trainer:1.0
      resources:
        limits:
          nvidia.com/gpu: 1`,
    },
    pitfall: {
      mistake: 'Adding a toleration and assuming the Pod will run on the tainted node, without affinity or selector.',
      fix: 'Pair tolerations with nodeSelector or required node affinity when targeting a specific pool. Tolerations permit; affinity attracts.',
    },
    check: {
      id: 'check-taints-tolerations',
      question:
        'A node has taint `dedicated=ml:NoSchedule`. Which toleration allows a Pod onto that node?',
      options: [
        'Any toleration for `dedicated=ml` with effect `NoExecute` only.',
        'A toleration with key `dedicated`, value `ml`, effect `NoSchedule` (or matching `Exists`).',
        'A toleration for key `ml` with effect `PreferNoSchedule`.',
        'No toleration can match a NoSchedule taint.',
      ],
      correctIndex: 1,
      explanation:
        'Toleration key, value (for Equal), and effect must match the taint. `operator: Exists` can ignore value when appropriate.',
    },
    widget: 'taint-gate',
    related: ['node-affinity', 'eviction', 'daemonsets'],
    tags: ['taints', 'tolerations', 'dedicated-pools'],
  },
  {
    id: 'priority-classes',
    number: 19,
    phase: 'rules',
    title: 'Priority Classes',
    kicker: 'Rules / 19',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'PriorityClass assigns an integer priority to Pods, controlling queue order and eligibility for preemption.',
    definition:
      'A PriorityClass is a cluster-scoped object with an integer `value` (higher wins; max 1,000,000,000 reserved for system-critical) and optional `preemptionPolicy` (`PreemptLowerPriority` default or `Never`). Pods reference it with `spec.priorityClassName`; admission sets `spec.priority`. kube-scheduler sorts its queue by priority and uses priority values to decide whether a higher-priority Pending Pod may preempt lower-priority running Pods. Priority does not affect scheduling after a Pod is bound; it affects ordering and preemption.',
    mentalModel:
      'Priority classes are boarding groups. Group 1 boards before group 3 and may bump a lower-tier passenger when the flight is full. Once seated (scheduled), a passenger’s group no longer changes the seat.',
    whyItMatters:
      'Without priority classes, a flood of batch Pods can fill a cluster and leave checkout or DNS Pods Pending for minutes. With sane priorities, critical workloads can jump the queue or preempt lower-value work; abused priorities cause priority inversion and starvation.',
    steps: [
      {
        title: 'Define classes in IaC',
        detail: 'Create a small tier set: system-critical, production, default, batch; keep values far apart for clarity.',
      },
      {
        title: 'Assign to Pod templates',
        detail: 'Set `priorityClassName` on the workload; admission fills numeric `priority` from the class.',
      },
      {
        title: 'Queue sorting uses priority',
        detail: 'Higher-priority Pods are attempted before lower ones among pending Pods.',
      },
      {
        title: 'Preemption consults priority',
        detail: 'When no node fits, the scheduler may nominate and evict lower-priority Pods if policy allows.',
      },
    ],
    controls: [
      'Reserve highest values for real system components; use non-preempting classes for lower tiers when disruption is unacceptable.',
      'Keep the number of classes small; document their priority order and value ranges.',
      'Protect stateful workloads with PDBs and consider `preemptionPolicy: Never` where needed.',
      'Alert on Pending high-priority Pods; they indicate a capacity or policy failure worth paging on.',
    ],
    artifact: {
      label: 'priority-classes.yaml',
      language: 'yaml',
      code: `apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: production-critical
value: 100000
globalDefault: false
preemptionPolicy: PreemptLowerPriority
description: "Customer-facing services; may preempt batch work."
---
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: batch-low
value: 1000
preemptionPolicy: Never
description: "Background batch; never preempts other workloads."
---
# Use in a Deployment Pod template:
# spec.template.spec.priorityClassName: production-critical`,
    },
    pitfall: {
      mistake: 'Giving every production workload the same high priority and making every batch workload non-preemptable, then expecting preemption to save critical capacity.',
      fix: 'Create a clear priority ladder with preemption policies per tier; verify that low-priority Pods are actually evictable and protected workloads use PDBs.',
    },
    check: {
      id: 'check-priority-classes',
      question: 'Which Pod is scheduled first when two Pods are pending and resources fit only one?',
      options: [
        'The Pod with the lower priority value.',
        'The Pod referencing the PriorityClass with the higher numeric value.',
        'The older Pod always.',
        'The Pod whose name sorts first.',
      ],
      correctIndex: 1,
      explanation:
        'Higher numeric priority value sorts ahead in the scheduling queue. If neither fits, preemption uses priority to choose victims.',
    },
    widget: 'priority-preemption',
    related: ['preemption', 'eviction', 'pending-pods'],
    tags: ['priority', 'preemption', 'queue'],
  },
  {
    id: 'preemption',
    number: 20,
    phase: 'rules',
    title: 'Preemption & Eviction Nomination',
    kicker: 'Rules / 20',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'When a high-priority Pod cannot fit, the scheduler may nominate a node and evict lower-priority Pods to make room.',
    definition:
      'Preemption is the scheduler’s recovery path when filtering finds no feasible node. If the pending Pod has a priority value and `preemptionPolicy: PreemptLowerPriority`, the scheduler scans nodes for a node where removing lower-priority Pods yields a feasible placement, minimizing victims by priority and disruption. It sets a nomination and evicts victims (respecting PodDisruptionBudgets where possible and graceful termination). Preemption is best-effort: the preempted Pods are deleted, controllers replace them, and the high-priority Pod still must pass scheduling on a later attempt after resources are actually freed.',
    mentalModel:
      'A VIP arrives at a full restaurant. The host looks for a table where moving lower-priority diners would free enough seats, asks them to leave politely, and then seats the VIP — after the table is actually cleared. If everyone has a reservation hold (PDB), the host waits.',
    whyItMatters:
      'Preemption explains why critical Pods sometimes schedule seconds after a lower-priority Pod disappears. It also explains churn: poorly chosen priorities can cause preemption loops where low-priority workloads are repeatedly killed and rescheduled.',
    steps: [
      {
        title: 'Scheduling fails',
        detail: 'No node passes filters for the high-priority Pod; the scheduler checks preemption eligibility.',
      },
      {
        title: 'Search candidate nodes',
        detail: 'For each node, simulate removing lower-priority Pods until resource/policy fit is restored.',
      },
      {
        title: 'Nominate and evict victims',
        detail: 'Pick the best candidate minimizing victims; evict via API server; victims get graceful termination periods.',
      },
      {
        title: 'Retry scheduling',
        detail: 'The pending Pod returns to the queue; once resources are released and nodes update, it is scheduled.',
      },
    ],
    controls: [
      'Use priorities and PDBs together so preemption cannot take out all replicas of a service.',
      'Make high-priority Pods small enough to fit after limited eviction; huge Pods may not find a candidate node.',
      'Watch for eviction/preemption events in `kubectl get events`; alert on repeated preemption churn.',
      'Consider `preemptionPolicy: Never` for best-effort classes so they only run on spare capacity.',
    ],
    artifact: {
      label: 'preemption-triage.sh',
      language: 'bash',
      code: `# Watch eviction and preemption evidence
kubectl get events -A --sort-by=.metadata.creationTimestamp \\
  | grep -Ei 'preempt|evict|FailedScheduling'

# See priorities on Pods
kubectl get pods -A -o custom-columns=\\
'NS:.metadata.namespace,NAME:.metadata.name,PRIORITY:.spec.priority,CLASS:.spec.priorityClassName'

# PDB status for protected workloads
kubectl get pdb -A`,
    },
    pitfall: {
      mistake: 'Assuming preemption immediately schedules the high-priority Pod, or that it respects PDBs as an absolute guarantee in every path.',
      fix: 'Preemption evicts victims first; the Pod is scheduled on a later retry after resources free up. Use PDBs and priorities carefully and observe events for failed nominations.',
    },
    check: {
      id: 'check-preemption',
      question: 'A Pending Pod with priority 100000 cannot fit on any node. What does kube-scheduler do next?',
      options: [
        'It shrinks other Pods’ CPU limits automatically.',
        'It may nominate a node and evict lower-priority Pods, then retry scheduling once resources are released.',
        'It overrides node taints permanently.',
        'It deletes the Pod and never retries.',
      ],
      correctIndex: 1,
      explanation:
        'Preemption removes lower-priority victims to make a node feasible. The pending Pod returns to the queue and schedules after victims release resources.',
    },
    widget: 'priority-preemption',
    related: ['priority-classes', 'eviction', 'pending-pods'],
    tags: ['preemption', 'priority', 'eviction'],
  },
  {
    id: 'eviction',
    number: 21,
    phase: 'rules',
    title: 'Eviction: Pressure, Drains & Disruptions',
    kicker: 'Rules / 21',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'Eviction removes running Pods for node pressure, maintenance drains, or preemption — with different controllers and protections.',
    definition:
      'Eviction is the process of terminating Pods on a node. Kubelet evicts Pods under resource pressure (memory, disk, PID, inode) using QoS and usage-above-request ranking, and evicts Pods on unreachable nodes after tolerationSeconds. `kubectl drain` evicts Pods for maintenance through the Eviction API, which enforces PodDisruptionBudgets. kube-scheduler preemption evicts lower-priority Pods to place higher-priority ones. Controllers then create replacement Pods elsewhere if capacity exists. Eviction is not a Pod phase; you see termination reasons and new Pods with new names.',
    mentalModel:
      'Eviction is fire-drill logic at several levels: kubelet evacuates rooms when the building is over capacity, maintenance crews clear a floor via the booking office (respecting occupancy limits), and VIPs displace lower tiers at the door. The displaced work re-queues elsewhere.',
    whyItMatters:
      'Intermittent restarts with exit 137, disappearing Pods, or failed node drains all involve eviction. Understanding which actor evicted a Pod — kubelet pressure, drain, or preemption — points to different fixes: rightsize, PDB adjust, or priority/capacity tuning.',
    steps: [
      {
        title: 'Classify the eviction source',
        detail: 'Check Pod termination reason, node conditions, events, and whether a drain/preemption happened around the same time.',
      },
      {
        title: 'Node-pressure eviction ranks Pods',
        detail: 'BestEffort and Pods far above requests go first; Guaranteed Pods are last.',
      },
      {
        title: 'Drain enforces PDBs',
        detail: '`kubectl drain` uses the eviction subresource; a PDB with zero disruptions blocks drain until allowed.',
      },
      {
        title: 'Controllers replace Pods',
        detail: 'Deployments/ReplicaSets create replacements; replacement may stay Pending if capacity is gone.',
      },
    ],
    controls: [
      'Set PodDisruptionBudgets for multi-replica services and test drains in staging.',
      'Set requests honestly so kubelet pressure ranking treats workloads fairly.',
      'Reserve node headroom with systemReserved/kubeReserved and eviction thresholds.',
      'Use non-preempting low priority classes for batch work so it yields cleanly to critical services.',
    ],
    artifact: {
      label: 'pdb.yaml',
      language: 'yaml',
      code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels: { app: api }
---
# Safe maintenance (blocks if it would violate the PDB)
kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data

# Check eviction/pressure evidence
kubectl get events -A --sort-by=.lastTimestamp | grep -i evict
kubectl describe node worker-2 | sed -n '/Conditions/,/Addresses/p'`,
    },
    pitfall: {
      mistake: 'Treating a PodDisruptionBudget as protection against node-pressure or preemption evictions rather than only voluntary disruptions.',
      fix: 'PDBs protect the Eviction API (drains). They do not prevent kubelet pressure eviction or scheduler preemption; use resources, priorities, and spread for those.',
    },
    check: {
      id: 'check-eviction',
      question: 'Which mechanism respects PodDisruptionBudgets?',
      options: [
        'kubelet evicting Pods due to memory pressure',
        'kubectl drain using the Eviction API',
        'kube-scheduler preemption of lower-priority Pods',
        'A container restart caused by a failed liveness probe',
      ],
      correctIndex: 1,
      explanation:
        'The Eviction API used by drain honors PDBs. Kubelet node-pressure eviction and scheduler preemption follow their own policies, and container restarts are not Pod evictions.',
    },
    widget: 'taint-gate',
    related: ['taints-tolerations', 'preemption', 'deployments'],
    tags: ['eviction', 'pdb', 'drain'],
  },
  {
    id: 'replicasets',
    number: 22,
    phase: 'operations',
    title: 'ReplicaSets & Desired Count',
    kicker: 'Operations / 22',
    difficulty: 'starter',
    minutes: 6,
    summary:
      'A ReplicaSet keeps a stable number of identical Pods running by creating and deleting Pods that match its selector.',
    definition:
      'A ReplicaSet is a controller object with a label selector, a desired `replicas` count, and a Pod template. Its control loop observes matching Pods and adjusts by creating Pods from the template or deleting healthy Pods to reach the desired count. Deployments manage ReplicaSets for versioned rollouts. Pods created by a ReplicaSet carry an ownerReference; deleting the ReplicaSet garbage-collects its Pods by default. ReplicaSets can also adopt matching orphan Pods if labels set the same selector.',
    mentalModel:
      'A ReplicaSet is a thermostat for Pods. You set the target temperature (replicas: 3). If a Pod disappears, the thermostat adds one; if a label change leaves four matching Pods, it removes one. It does not care about versions or rollout strategy — that is the Deployment’s job.',
    whyItMatters:
      'ReplicaSets explain self-healing and Pod churn. A Deployment rollout creates a new ReplicaSet and scales the old one down. Confusing those two objects makes it hard to diagnose why old and new Pods coexist or why a rollout is scaling sets in a particular order.',
    steps: [
      {
        title: 'Watch matching Pods',
        detail: 'The ReplicaSet controller counts Pods matching `spec.selector` and watches for create/delete/update events.',
      },
      {
        title: 'Calculate delta',
        detail: 'Current matching count minus desired replicas determines how many Pods to create or remove.',
      },
      {
        title: 'Create from template',
        detail: 'New Pods get ownerReferences pointing to the ReplicaSet, labels from the template, and generated names.',
      },
      {
        title: 'Delete excess safely',
        detail: 'When deleting, the controller prefers unhealthy/Pending Pods first, then respects availability heuristics.',
      },
    ],
    controls: [
      'Do not label unrelated Pods with a ReplicaSet’s selector, or the controller may adopt and delete them.',
      'Inspect rollout ownership with `kubectl get rs` and `kubectl get pods --show-labels`.',
      'Use Deployments for stateless apps; manage ReplicaSets directly only for advanced custom rollouts.',
      'Use `kubectl scale` on a Deployment (it scales its ReplicaSets) rather than editing individual replicas casually.',
    ],
    artifact: {
      label: 'replicaset.yaml',
      language: 'yaml',
      code: `apiVersion: apps/v1
kind: ReplicaSet
metadata:
  name: web-rs
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
      release: v1
  template:
    metadata:
      labels:
        app: web
        release: v1
    spec:
      containers:
        - name: web
          image: nginx:1.27-alpine`,
    },
    pitfall: {
      mistake: 'Creating a ReplicaSet with a selector that also matches Pods from another controller or manually created Pods.',
      fix: 'Keep selectors unique with immutable labels such as `app` plus `pod-template-hash` (added by Deployment); verify with `kubectl get pods --show-labels`.',
    },
    check: {
      id: 'check-replicasets',
      question: 'A ReplicaSet has replicas: 2 and currently 2 matching Pods are running. What does it do when Kubernetes discovers a third matching Pod?',
      options: [
        'Leaves it alone because 2 are already running.',
        'Deletes one matching Pod to converge back to 2 replicas.',
        'Adopts it and creates a second ReplicaSet.',
        'Restarts all matching containers.',
      ],
      correctIndex: 1,
      explanation:
        'Controllers reconcile toward desired count. Too many matching Pods means the ReplicaSet deletes excess matching Pods.',
    },
    widget: 'replica-scaling',
    related: ['deployments', 'pod', 'daemonsets'],
    tags: ['replicasets', 'controllers', 'replicas'],
  },
  {
    id: 'deployments',
    number: 23,
    phase: 'operations',
    title: 'Deployments & Rolling Updates',
    kicker: 'Operations / 23',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'Deployments manage ReplicaSets for declarative rollouts, rollbacks, and availability-aware updates.',
    definition:
      'A Deployment owns one or more ReplicaSets and provides declarative updates for stateless workloads. Its Pod template changes create a new ReplicaSet; the rollout controller scales it up while scaling the old one down according to `strategy.rollingUpdate` (`maxSurge`, `maxUnavailable`). Progress depends on Pod readiness. `kubectl rollout undo` switches back to a previous ReplicaSet template. With `Recreate`, old Pods are terminated before new ones start, causing downtime. Deployment selectors are immutable after creation.',
    mentalModel:
      'A Deployment is a release manager. It never touches Pods directly; it spins up a new ReplicaSet for the new version, waits for readiness, then retires the old ReplicaSet gradually. If the new team cannot pass the readiness inspection, the manager stops the handover.',
    whyItMatters:
      'Zero-downtime releases live or die by rollout parameters and probes. Misconfigured `maxUnavailable` and strict readiness probes stall releases; missing probes send traffic to unready Pods. Knowing ReplicaSet history gives you safe rollbacks and clear debugging.',
    steps: [
      {
        title: 'Template change creates a new ReplicaSet',
        detail: 'The Deployment adds a Pod-template-hash to labels and selector; the new ReplicaSet starts at 0 replicas.',
      },
      {
        title: 'Scale according to strategy',
        detail: 'maxSurge allows extra Pods; maxUnavailable allows reducing old capacity. Both can be numbers or percentages.',
      },
      {
        title: 'Wait for readiness',
        detail: 'Available means ready and within minReadySeconds; progress stops if new Pods never become available within progressDeadlineSeconds.',
      },
      {
        title: 'Rollback if needed',
        detail: '`kubectl rollout undo` restores a prior ReplicaSet template and rolls it out with the same rules.',
      },
    ],
    controls: [
      'Use readiness probes on every container; without them rollouts treat starting Pods as available.',
      'Set `maxUnavailable: 0` with `maxSurge` > 0 for conservative zero-downtime releases.',
      'Set `revisionHistoryLimit` and inspect `kubectl rollout history` / `status` regularly.',
      'Match replica count, spread, and PDBs so draining during rollout does not violate service capacity.',
    ],
    artifact: {
      label: 'deployment.yaml',
      language: 'yaml',
      code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 4
  revisionHistoryLimit: 10
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      containers:
        - name: api
          image: ghcr.io/example/api:2.3.1
          readinessProbe:
            httpGet: { path: /readyz, port: 8080 }
            periodSeconds: 5
          resources:
            requests: { cpu: 250m, memory: 256Mi }
---
# kubectl rollout status deployment/api
# kubectl rollout history deployment/api
# kubectl rollout undo deployment/api --to-revision=3`,
    },
    pitfall: {
      mistake: 'Editing the Deployment selector labels after creation or assuming a rollout proceeds even when new Pods never become Ready.',
      fix: 'Treat selectors as immutable; for rollout stalls inspect new Pod events and readiness logs, then fix or roll back. Keep maxUnavailable conservative with maxSurge > 0.',
    },
    check: {
      id: 'check-deployments',
      question: 'Which object does a Deployment create for each new Pod template version?',
      options: [
        'A DaemonSet',
        'A new ReplicaSet',
        'A StatefulSet',
        'A new Node',
      ],
      correctIndex: 1,
      explanation:
        'Each template change gets a new ReplicaSet with a pod-template-hash. Deployments scale old and new ReplicaSets to perform rollouts and rollbacks.',
    },
    widget: 'replica-scaling',
    related: ['replicasets', 'daemonsets', 'eviction'],
    tags: ['deployments', 'rollouts', 'readiness'],
  },
  {
    id: 'daemonsets',
    number: 24,
    phase: 'operations',
    title: 'DaemonSets: One Pod per Node',
    kicker: 'Operations / 24',
    difficulty: 'intermediate',
    minutes: 6,
    summary:
      'A DaemonSet ensures a copy of a Pod runs on every eligible node, including new nodes as they join.',
    definition:
      'A DaemonSet controller runs one Pod on each node that matches its node selector/affinity rules and tolerates node taints. As nodes join, the controller creates Pods; as nodes drain or are removed, it deletes them. DaemonSets are used for cluster-wide agents such as CNI plugins, kube-proxy, log collectors, monitoring exporters, and CSI node plugins. They commonly tolerate control-plane taints or all taints when they must run everywhere. Their Pods still consume node resources and count against allocatable capacity.',
    mentalModel:
      'A DaemonSet is a utility crew assigned one worker per building floor. When a new floor opens, a worker is automatically assigned; when a floor closes, that worker leaves. You never choose a replica count — the node list is the count.',
    whyItMatters:
      'Cluster infrastructure depends on DaemonSets, and their resource overhead is often forgotten during capacity planning. A DaemonSet with missing tolerations silently skips nodes, which can break CNI or logging on a dedicated pool.',
    steps: [
      {
        title: 'Watch eligible nodes',
        detail: 'The controller evaluates node affinity/selectors and taints against the DaemonSet Pod template.',
      },
      {
        title: 'Create one Pod per eligible node',
        detail: 'Scheduling integrates with the controller: one Pod is bound per matching node, regardless of `replicas`.',
      },
      {
        title: 'React to node changes',
        detail: 'New nodes get Pods; deleted/drained nodes cause the corresponding Pod cleanup.',
      },
      {
        title: 'Tolerate what you must',
        detail: 'Agents that must run on tainted or control-plane nodes need explicit tolerations to avoid being skipped.',
      },
    ],
    controls: [
      'Verify DaemonSet desired vs ready counts per node pool: `kubectl get ds -A` and `kubectl get pods -o wide -l ...`.',
      'Include DaemonSet requests in node sizing (CNI + logs + metrics add up quickly).',
      'Use node selectors/affinity to limit agents to intended pools; avoid tolerating every taint unless truly required.',
      'Roll out DaemonSet updates with maxUnavailable settings so cluster networking/logging stays healthy.',
    ],
    artifact: {
      label: 'daemonset.yaml',
      language: 'yaml',
      code: `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-exporter
  namespace: monitoring
spec:
  selector:
    matchLabels: { app: node-exporter }
  updateStrategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 1
  template:
    metadata:
      labels: { app: node-exporter }
    spec:
      tolerations:
        - operator: Exists
      containers:
        - name: exporter
          image: prom/node-exporter:v1.8.2
          resources:
            requests: { cpu: 50m, memory: 64Mi }
            limits:   { cpu: 200m, memory: 128Mi }`,
    },
    pitfall: {
      mistake: 'Forgetting tolerations for control-plane/tainted pools and assuming the DaemonSet runs on every node.',
      fix: 'Inspect `kubectl get ds -o yaml` and events; add targeted tolerations and selectors so required nodes are eligible and unwanted nodes are excluded.',
    },
    check: {
      id: 'check-daemonsets',
      question: 'What determines how many Pods a DaemonSet runs?',
      options: [
        'The `replicas` field in its spec.',
        'The number of nodes eligible under its selectors, affinity, and tolerations.',
        'The number of namespaces in the cluster.',
        'A random scheduler decision each minute.',
      ],
      correctIndex: 1,
      explanation:
        'DaemonSets have no replicas count; the controller creates one Pod for each eligible node and adapts as nodes join or leave.',
    },
    widget: 'replica-scaling',
    related: ['replicasets', 'taints-tolerations', 'node-resources'],
    tags: ['daemonsets', 'node-agents', 'tolerations'],
  },
  {
    id: 'unschedulable-pods',
    number: 25,
    phase: 'operations',
    title: 'Unschedulable Pods',
    kicker: 'Operations / 25',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'A Pod becomes unschedulable when every node fails at least one filter; events name the exact constraints to change.',
    definition:
      'kube-scheduler emits a `FailedScheduling` event with reason `Unschedulable` when no node passes filters. The event aggregates rejection reasons per node/groups, such as insufficient CPU/memory, untolerated taints, node selector/affinity mismatch, volume node affinity conflict, pod anti-affinity, or too many Pods. The scheduler puts the Pod in the unschedulable queue and retries when relevant cluster events occur (node updates, Pod deletions, new nodes, taints changed). A Pod may remain unschedulable indefinitely if no cluster change can satisfy its constraints.',
    mentalModel:
      'Every node is a bouncer checking a different list: capacity, dress code (taints), membership card (labels/affinity), and plus-ones (pod affinity). An unschedulable Pod has been turned away at every door; the event log is the bouncer explaining which rule failed.',
    whyItMatters:
      'Unschedulable Pods are often misdiagnosed as capacity shortages when they are policy bugs. Reading the grouped rejection reasons prevents unnecessary scale-ups and points directly to the constraint that must change.',
    steps: [
      {
        title: 'Read the FailedScheduling event',
        detail: '`kubectl describe pod` lists counts like `1 Insufficient cpu`, `2 node(s) had untolerated taint`, `1 node(s) didn’t match Pod’s node selector`.',
      },
      {
        title: 'Map each reason to a filter',
        detail: 'Resource fit, taints, node selector/affinity, pod affinity/anti-affinity, volume topology, host ports, or max Pods.',
      },
      {
        title: 'Check cluster changes that can help',
        detail: 'Adding a node helps only if it satisfies every filter; lowering requests, adding toleration/label, or removing anti-affinity may help.',
      },
      {
        title: 'Apply the minimal fix',
        detail: 'Changes to Pod template recreate Pods (for controllers); verify scheduling events again after resource or policy change.',
      },
    ],
    controls: [
      'Never blindly add nodes when the event is a taint/selector/anti-affinity failure.',
      'Keep requests, node pools, labels, and tolerations documented together as a placement contract.',
      'Use `kubectl describe pod` and `kubectl get events --field-selector involvedObject.name=<pod>`.',
      'Configure autoscaler node templates that satisfy your constraints, or it cannot help.',
    ],
    artifact: {
      label: 'unschedulable-triage.sh',
      language: 'bash',
      code: `# Exact scheduler reasons, grouped
kubectl describe pod stuck-pod | sed -n '/Events:/,$p'

# Compare requests with free allocatable by node
kubectl describe nodes | grep -E 'Name:|Taints:|Allocatable:|cpu:|memory:'

# Check taints/labels for candidate pools
kubectl get nodes -o custom-columns=\\
'NAME:.metadata.name,TAINTS:.spec.taints[*].key,LABELS:.metadata.labels'

# Recent scheduling events cluster-wide
kubectl get events -A --field-selector reason=FailedScheduling \\
  --sort-by=.metadata.creationTimestamp | tail -n 20`,
    },
    pitfall: {
      mistake: 'Seeing “0/5 nodes are available” and scaling up a node pool that has the same taints/labels as existing nodes.',
      fix: 'Match new capacity to every failed filter (resources, taints, labels, topology). If constraints are the blocker, fix the workload or pool definition instead.',
    },
    check: {
      id: 'check-unschedulable-pods',
      question:
        'Event says `0/3 nodes are available: 3 node(s) had untolerated taint {dedicated: ml}`. What is the real fix?',
      options: [
        'Increase CPU requests on the Pod.',
        'Either add a matching toleration to the Pod (and node affinity if appropriate) or remove/change the taint; more identical nodes will not help.',
        'Delete the kube-scheduler.',
        'Change the Service type to NodePort.',
      ],
      correctIndex: 1,
      explanation:
        'Every node is rejected by the same taint filter. Capacity is irrelevant; the placement contract (taint vs toleration) must be reconciled intentionally.',
    },
    widget: 'scheduling-pipeline',
    related: ['why-pods-pending', 'taints-tolerations', 'pending-pods'],
    tags: ['unschedulable', 'events', 'triage'],
  },
  {
    id: 'why-pods-pending',
    number: 26,
    phase: 'operations',
    title: 'Why Pods Stay Pending',
    kicker: 'Operations / 26',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'Use a decision tree: admission/scheduling, node selection, resource fit, taints, affinity, pod affinity, or bound-but-preparing.',
    definition:
      'There are several distinct Pending states. Before scheduling, the Pod may be rejected by admission or quota; or the scheduler may find no feasible node (capacity, taints, selectors, affinity, anti-affinity, volume topology). After scheduling, kubelet-side Pending often means image pull blocked, volume mount failure, sandbox creation failure, or init containers still running. A structured triage path separates scheduler policy from node execution so you fix the right layer.',
    mentalModel:
      'Pending is a waiting room with several doors. One door is “no node selected,” another is “node chosen, waiting for image/volume,” another is “init container not finished.” Check which door the Pod is standing at before opening random doors.',
    whyItMatters:
      'This concept ties the whole curriculum together: API admission, scheduler filters, node agents, and probes. Interviewers and on-call incidents both hinge on a clean, evidence-driven narrative rather than guessing.',
    steps: [
      {
        title: 'Is it scheduled?',
        detail: 'Check `.spec.nodeName` (empty = scheduler has not bound it) and the `PodScheduled` condition.',
      },
      {
        title: 'If unscheduled: read the scheduler event',
        detail: 'Grouped reasons name capacity, taints, node selector/affinity, pod anti-affinity, volume conflicts, or host ports.',
      },
      {
        title: 'If scheduled: read node-side events',
        detail: 'Check image pull auth, registry DNS, volume mounts, CNI sandbox errors, init containers, and container state waiting reasons.',
      },
      {
        title: 'Fix the smallest layer, then verify',
        detail: 'Change requests/constraints/template or node-side config; re-check events, conditions, and container statuses.',
      },
    ],
    controls: [
      'Automate a diagnostic bundle: Pod YAML, Node info, events, resource quotas, LimitRange, and PVC status.',
      'Check ResourceQuota and LimitRange before blaming scheduling; admission can reject or mutate requests.',
      'For stateful Pods, verify PVC binding and volume topology before scaling nodes.',
      'Prefer precise fixes over removing constraints globally; record the decision.',
    ],
    artifact: {
      label: 'pending-decision-tree.txt',
      language: 'text',
      code: `Is spec.nodeName set?
├─ NO  → PodScheduled=False; read FailedScheduling event
│        ├─ Insufficient cpu/memory → requests vs allocatable
│        ├─ untolerated taint → taint/toleration design
│        ├─ node selector/affinity mismatch → node labels / affinity
│        ├─ pod anti-affinity → topology domain count
│        ├─ volume node affinity → PVC/topology
│        └─ too many pods → maxPods / CNI IP exhaustion
└─ YES → bound; kubelet preparing
         ├─ ImagePullBackOff / ErrImagePull → image, auth, registry
         ├─ FailedMount → PVC, secret/configmap, CSI
         ├─ FailedCreatePodSandBox → CNI/runtime
         └─ Init:x running / CrashLoopBackOff → init or app logs`,
    },
    pitfall: {
      mistake: 'Treating Pending as one problem and applying random fixes (adding nodes, deleting scheduler Pods, editing quotas) without reading events.',
      fix: 'Follow the decision tree: scheduling vs kubelet preparation, then the named filter or container waiting reason. Change only what the evidence names.',
    },
    check: {
      id: 'check-why-pods-pending',
      question:
        'A Pod has `spec.nodeName: worker-3`, phase Pending, and event `FailedMount: volume "data" not found`. What should you inspect?',
      options: [
        'kube-scheduler scoring logs',
        'The PVC and its storage class events, plus Pod volumes referencing it',
        'Node additions because scheduling already failed',
        'Pod priority classes',
      ],
      correctIndex: 1,
      explanation:
        'The Pod is already bound to worker-3. The failure is kubelet-side volume preparation; inspect PVC binding, storage class provisioning, and volume references.',
    },
    widget: 'scheduling-pipeline',
    related: ['pending-pods', 'unschedulable-pods', 'debugging'],
    tags: ['pending', 'triage', 'diagnosis'],
  },
  {
    id: 'cluster-autoscaling',
    number: 27,
    phase: 'operations',
    title: 'Cluster Autoscaling & Capacity Loops',
    kicker: 'Operations / 27',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'The cluster autoscaler adds or removes nodes in response to unschedulable Pods and underutilized nodes within node group limits.',
    definition:
      'Cluster Autoscaler (or Karpenter in AWS environments) adjusts node count from node pools or provisioners. Scale-up triggers when Pending Pods cannot schedule due to insufficient node capacity and a node template could satisfy their constraints (including taints, labels, zones, and resources). Scale-down triggers when nodes stay underutilized long enough that their Pods could fit elsewhere and no PodDisruptionBudget blocks eviction. HPA scales Pod replicas horizontally from metrics; VPA adjusts Pod requests/limits. Autoscaling is a loop of constraints, metrics, and disruption budgets rather than instant elasticity.',
    mentalModel:
      'Pods are customers and nodes are tables. The horizontal autoscaler adds more customers (Pods) based on demand; the cluster autoscaler opens more tables (nodes) when parties are waiting, and closes idle tables when guests can fit at other tables without breaking reservation rules (PDBs).',
    whyItMatters:
      'Autoscaling fails silently when Pending Pods have constraints that node templates cannot satisfy, or when scale-down is blocked by local storage or strict PDBs. Knowing the loop prevents cost blowups and unexplained “we added nodes but Pods are still Pending” incidents.',
    steps: [
      {
        title: 'HPA changes desired replicas',
        detail: 'Metrics-based controllers alter Deployment/StatefulSet replicas; extra Pods may become Pending when capacity runs out.',
      },
      {
        title: 'Cluster autoscaler simulates node templates',
        detail: 'It checks whether a new node from a pool would pass all filters for unschedulable Pods, including taints, labels, architecture, and zone.',
      },
      {
        title: 'Scale-up adds nodes and binds Pods',
        detail: 'The node registers, allocatable is reported, and the scheduler retries the Pending Pods.',
      },
      {
        title: 'Scale-down drains with PDBs',
        detail: 'Underutilized nodes are cordoned and drained if their Pods can move elsewhere without violating PDBs or local storage constraints.',
      },
    ],
    controls: [
      'Align node pool templates with workload constraints: labels, taints, arch, GPU device plugins, and maximum sizes.',
      'Use PDBs with care: impossible PDBs (minAvailable equal replicas) block drains and scale-down/upgrades.',
      'Set pod requests accurately; autoscalers use requests and cannot compensate for missing requests.',
      'Monitor pending reasons, node utilization, and autoscaler events; alert on scale-up failures.',
    ],
    artifact: {
      label: 'autoscaling-checks.sh',
      language: 'bash',
      code: `# Pending Pods that may drive scale-up
kubectl get pods -A --field-selector=status.phase=Pending

# HPA status and targets
kubectl get hpa -A
kubectl describe hpa web -n prod

# Cluster autoscaler / Karpenter events (example namespaces)
kubectl -n kube-system logs deploy/cluster-autoscaler --tail=100
# kubectl -n kube-system get events --field-selector reason=ScaleUp

# Why drain/scale-down may be blocked
kubectl get pdb -A
kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.name}{" "}{.spec.volumes[*].emptyDir}{"\\n"}{end}' | head`,
    },
    pitfall: {
      mistake: 'Assuming the cluster autoscaler can fix any Pending Pod, including taint/label/anti-affinity mismatches that the node templates do not satisfy.',
      fix: 'Verify the unschedulable event matches a node pool template. If not, fix constraints or pool configuration rather than raising max nodes.',
    },
    check: {
      id: 'check-cluster-autoscaling',
      question: 'A Pending Pod requires `nvidia.com/gpu: 1` but every node pool template lacks GPU device plugins and labels. What will Cluster Autoscaler do?',
      options: [
        'Add a CPU node and schedule the Pod anyway.',
        'Refuse to scale up because no node template would make the Pod feasible; the Pod stays Pending.',
        'Convert existing CPU nodes into GPU nodes automatically.',
        'Evict all other Pods and bind it to a CPU node.',
      ],
      correctIndex: 1,
      explanation:
        'Cluster Autoscaler simulates node templates with all scheduling constraints. If no template can satisfy the GPU request/labels/taints, it cannot help.',
    },
    widget: 'autoscale-loop',
    related: ['unschedulable-pods', 'bin-packing', 'deployments'],
    tags: ['autoscaling', 'hpa', 'capacity'],
  },
  {
    id: 'debugging',
    number: 28,
    phase: 'operations',
    title: 'Debugging Scheduling & Runtime Failures',
    kicker: 'Operations / 28',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'Use evidence-first triage across objects, events, conditions, logs, and nodes — in that order.',
    definition:
      'Scheduling and runtime debugging follows the control loop: check the object spec (what you asked for), status and conditions (what the cluster observed), events (what controllers and kubelet tried), Pod/container logs (what the app said), and node state. The most useful commands are `kubectl get -o wide`, `kubectl describe`, `kubectl get events`, `kubectl logs -c`, and node views. Prefer brief, scoped reads over guessing or restarting workloads.',
    mentalModel:
      'Debug like an incident commander: establish scope (one Pod vs node pool vs cluster), locate the failing stage in the loop, collect the smallest set of evidence that distinguishes hypotheses, then make one reversible change and re-observe.',
    whyItMatters:
      'Kubernetes makes failures asynchronous and distributed. A disciplined evidence order prevents wasteful changes and gives you a defensible explanation — the same skill interviewers and postmortems reward.',
    steps: [
      {
        title: 'Scope the blast radius',
        detail: 'Is one Pod affected, all Pods on one node, one Deployment, one zone, or all workloads? Check `kubectl get pods -A -o wide`.',
      },
      {
        title: 'Read object state and events',
        detail: '`describe` shows conditions, events, container states, restart reasons, and mounts; events are timestamped and often enough.',
      },
      {
        title: 'Inspect the failing layer',
        detail: 'Scheduler events → placement; kubelet events → image/volume/sandbox; logs → application; node describe → capacity/conditions.',
      },
      {
        title: 'Change one variable and verify',
        detail: 'Apply the minimal fix, then watch Scheduling/Running/Ready conditions and new events; roll back if the signal changes unexpectedly.',
      },
    ],
    controls: [
      'Use namespaces and label selectors to avoid noisy cluster-wide output.',
      'Capture `previous` logs (`kubectl logs --previous`) for CrashLoopBackOff containers.',
      'Check node events and kubelet logs for CNI, CSI, and runtime errors not visible on Pod events.',
      'Keep a runbook for common reasons: Pending (scheduler), ImagePullBackOff, CrashLoopBackOff, OOMKilled, Evicted, NotReady.',
    ],
    artifact: {
      label: 'debug-runbook.sh',
      language: 'bash',
      code: `# 1. Scope
kubectl get pods -A -o wide | grep -v Running
kubectl get nodes -o wide

# 2. Pod-level evidence
kubectl describe pod api-7d9f -n prod
kubectl get pod api-7d9f -n prod -o yaml

# 3. Events and logs
kubectl get events -n prod --sort-by=.lastTimestamp | tail -n 30
kubectl logs api-7d9f -n prod -c api --tail=100
kubectl logs api-7d9f -n prod -c api --previous

# 4. Node / infrastructure evidence
kubectl describe node worker-2 | sed -n '/Conditions/,/Addresses/p'
kubectl get pods -A -o wide --field-selector spec.nodeName=worker-2`,
    },
    pitfall: {
      mistake: 'Restarting or recreating workloads before collecting events/logs, erasing the evidence needed to find the root cause.',
      fix: 'Collect describe output, previous logs, and events first; restart only after forming and verifying a hypothesis.',
    },
    check: {
      id: 'check-debugging',
      question: 'A Pod is repeatedly restarting with OOMKilled. Which two pieces of evidence best confirm the root cause and guide the fix?',
      options: [
        'EndpointSlice addresses and Service clusterIP.',
        'Exit code 137 plus cgroup memory limit from Pod spec / container status and actual memory usage trend.',
        'Node `Architecture` label and Pod priority class only.',
        'The Deployment’s revisionHistoryLimit.',
      ],
      correctIndex: 1,
      explanation:
        'OOMKilled corresponds to SIGKILL (137 in many reports) and a memory limit breach. Confirm the container memory limit and usage/restart evidence, then adjust memory request/limit or fix the leak.',
    },
    widget: 'pod-lifecycle',
    related: ['why-pods-pending', 'requests-vs-limits', 'pending-pods'],
    tags: ['debugging', 'runbook', 'events'],
  },
];

export const K8S_CONCEPT_IDS = new Set(K8S_TOPICS.map((topic) => topic.id));

export const K8S_PHASE_TOPICS = K8S_PHASES.map((phase) => ({
  phase,
  topics: K8S_TOPICS.filter((topic) => topic.phase === phase.id),
}));

export function getK8sPhase(id: K8sPhaseId): K8sPhase {
  return K8S_PHASES.find((phase) => phase.id === id) ?? K8S_PHASES[0];
}

export function getK8sTopic(id: string): K8sConcept | undefined {
  return K8S_TOPICS.find((topic) => topic.id === id);
}

export const K8S_PHASE_LABELS: Record<K8sPhaseId, string> = {
  control: 'Control Plane & Objects',
  scheduling: 'The Scheduling Pipeline',
  rules: 'Placement Rules & Policy',
  operations: 'Workloads, Failure & Scale',
};
