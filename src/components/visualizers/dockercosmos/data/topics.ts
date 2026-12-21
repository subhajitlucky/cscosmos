export type DockerPhaseId = 'engine' | 'layers' | 'networks' | 'operations';

export type DockerWidgetId =
  | 'namespaces'
  | 'cgroups'
  | 'runtime-stack'
  | 'overlayfs'
  | 'build-cache'
  | 'volume-mounts'
  | 'bridge-nat'
  | 'container-dns'
  | 'security-posture'
  | 'signals-exit'
  | 'compose-stack'
  | 'debug-workflow';

export type DockerDifficulty = 'starter' | 'intermediate' | 'advanced' | 'expert';

export interface DockerPhaseGate {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DockerPhase {
  id: DockerPhaseId;
  number: string;
  name: string;
  kicker: string;
  summary: string;
  gate: DockerPhaseGate;
}

export interface DockerTopicCheck {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DockerTopic {
  id: string;
  number: number;
  phase: DockerPhaseId;
  title: string;
  kicker: string;
  category: 'isolation' | 'runtime' | 'storage' | 'build' | 'networking' | 'security' | 'operations';
  difficulty: DockerDifficulty;
  minutes: number;
  summary: string;
  definition: string;
  mentalModel: string;
  whyItMatters: string;
  controls: string[];
  steps: { title: string; detail: string }[];
  artifact: { label: string; language: string; code: string };
  pitfall: { mistake: string; fix: string };
  check: DockerTopicCheck;
  widget: DockerWidgetId;
  related: string[];
}

export const DOCKER_PHASES: DockerPhase[] = [
  {
    id: 'engine',
    number: '01',
    name: 'Engine & Isolation',
    kicker: 'Namespaces / cgroups / OCI runtime',
    summary: 'See how one docker run becomes an isolated Linux process with limits and a tiny runtime chain.',
    gate: {
      id: 'gate-engine',
      prompt:
        'A container process hits its memory.max limit and the kernel OOM killer terminates it. Which exit code does Docker report?',
      options: [
        'Exit code 0 — the kernel stopped it cleanly.',
        'Exit code 137 — 128 + SIGKILL (signal 9).',
        'Exit code 143 — 128 + SIGTERM (signal 15).',
        'Exit code 1 — Docker always reports generic failure.',
      ],
      correctIndex: 1,
      explanation:
        'The kernel OOM killer sends SIGKILL (9). Shell convention reports signal termination as 128 + signal, so SIGKILL is 137. cgroups enforce the memory limit; namespaces only isolate visibility.',
    },
  },
  {
    id: 'layers',
    number: '02',
    name: 'Layers & Storage',
    kicker: 'OverlayFS / Dockerfile cache / volumes',
    summary: 'Understand what is read-only, what is Copy-on-Write, what survives recreation, and how build cache gets busted.',
    gate: {
      id: 'gate-layers',
      prompt:
        'A database container writes data to /var/lib/postgresql inside its writable layer. You run docker rm on the container and start a new one from the same image. Where did the data go?',
      options: [
        'It is still in the image layer because images are persistent.',
        'It was stored in upperdir with the container and deleted on removal — use a named volume or bind mount for persistence.',
        'OverlayFS automatically copies upperdir back into the image.',
        'It moved into the Linux kernel page cache permanently.',
      ],
      correctIndex: 1,
      explanation:
        'The container writable layer is ephemeral and tied to that container instance. Named volumes or bind mounts live outside it and survive container removal.',
    },
  },
  {
    id: 'networks',
    number: '03',
    name: 'Networks & Hardening',
    kicker: 'bridge / veth / DNS / least privilege',
    summary: 'Trace packets through bridge NAT, understand embedded DNS, and cut container privileges before an escape becomes root.',
    gate: {
      id: 'gate-networks',
      prompt:
        'Two containers on the default bridge network cannot reach each other by container name, only by IP. What is the cleanest fix?',
      options: [
        'Add static /etc/hosts entries inside every image at build time.',
        'Put them on a user-defined bridge network so Docker’s embedded DNS resolves service/container names.',
        'Run both with --network host so they share localhost.',
        'Expose port 22 inside each container.',
      ],
      correctIndex: 1,
      explanation:
        'The default bridge does not provide automatic name resolution. A user-defined bridge creates embedded DNS at 127.0.0.11 and lets containers resolve names and aliases.',
    },
  },
  {
    id: 'operations',
    number: '04',
    name: 'Run & Operate',
    kicker: 'Signals / Compose / debugging',
    summary: 'Make containers stop gracefully, compose multi-container stacks with real readiness, and debug with the right evidence.',
    gate: {
      id: 'gate-operations',
      prompt:
        'docker stop waits its grace period, then a Node.js container exits with code 137 instead of 143. The app logs no shutdown line. What is the likely cause?',
      options: [
        'Node.js cannot handle SIGTERM; it must always return 137.',
        'The app process is not PID 1 or does not forward signals, so it ignores SIGTERM until Docker sends SIGKILL after the timeout.',
        'The container ran out of disk space.',
        'Docker stop always sends SIGKILL first.',
      ],
      correctIndex: 1,
      explanation:
        'PID 1 has special signal handling, and a shell wrapper may not forward SIGTERM. Without an init/entrypoint or handler, Docker waits then sends SIGKILL, producing exit 137. Use --init or exec-form entrypoint and handle SIGTERM.',
    },
  },
];

export const DOCKER_TOPICS: DockerTopic[] = [
  {
    id: 'linux-namespaces-isolation',
    number: 1,
    phase: 'engine',
    title: 'Linux Namespaces: The Isolation Illusion',
    kicker: 'Engine / 01',
    category: 'isolation',
    difficulty: 'starter',
    minutes: 7,
    summary:
      'Six Linux namespaces give a process private views of PIDs, network, mounts, hostname, IPC, and user IDs — without a guest kernel.',
    definition:
      'A container is a normal Linux process whose view of the machine is reshaped by namespaces. PID, NET, MNT, UTS, IPC, and USER namespaces isolate what the process can see and name, while all containers still share the host kernel. That is why containers start in milliseconds and also why kernel isolation and User Namespaces matter.',
    mentalModel:
      'Think of a hotel room inside one shared building. Every guest gets a private room number, bathroom, and door key (namespaces), but the building still has one foundation and plumbing system (the host kernel).',
    whyItMatters:
      'Misunderstanding namespaces leads to false assumptions like “containers are tiny VMs” or “root inside is harmless.” Namespaces explain both fast startup and where security boundaries really sit.',
    controls: [
      'Use PID + MNT + NET namespaces to isolate process trees, root filesystem, and network stacks.',
      'Enable User Namespaces/rootless Docker so container root maps to an unprivileged host UID.',
      'Remember namespaces isolate visibility — they do not enforce CPU or memory limits (cgroups do).',
      'Treat the shared host kernel as part of the attack surface and keep it patched.',
    ],
    steps: [
      { title: 'CLONE flags create namespaces', detail: 'runc asks the kernel for new namespaces when spawning the container process.' },
      { title: 'PID 1 inside the container', detail: 'The first process sees a private PID tree; host processes are invisible.' },
      { title: 'Private root filesystem', detail: 'The MNT namespace plus pivot_root makes the image look like the whole filesystem.' },
      { title: 'User namespace maps IDs', detail: 'Container UID 0 can map to an unprivileged UID on the host when user namespaces are enabled.' },
    ],
    artifact: {
      label: 'namespaces.sh',
      language: 'bash',
      code: `# Enter new PID, NET, MNT, UTS, IPC and USER namespaces without Docker:
unshare --user --map-root-user --fork --pid --mount-proc --net --uts --ipc /bin/bash

# Inside the namespace:
ps aux        # only your shell and children — host PID 48291 is invisible
hostname      # private UTS hostname
ip addr       # private loopback + network stack

# The process still runs on the host kernel.`,
    },
    pitfall: {
      mistake: 'Assuming root inside a container (UID 0) is safely isolated just because the container has a PID namespace.',
      fix: 'Run rootless / enable User Namespaces, drop capabilities, use a non-root USER, and keep seccomp/AppArmor profiles enabled.',
    },
    check: {
      id: 'check-namespaces',
      question: 'Which kernel feature makes a container see its own process tree starting at PID 1?',
      options: ['PID namespace', 'cgroups v2 memory.max', 'OverlayFS lowerdir', 'iptables PREROUTING'],
      correctIndex: 0,
      explanation: 'PID namespaces provide a private process ID hierarchy. cgroups limit resources; OverlayFS layers files; iptables handles packets.',
    },
    widget: 'namespaces',
    related: ['cgroups-v2-resource-limits', 'container-security-hardening', 'overlayfs-union-layers'],
  },
  {
    id: 'cgroups-v2-resource-limits',
    number: 2,
    phase: 'engine',
    title: 'cgroups v2: CPU Quotas, Memory & OOM Killer',
    kicker: 'Engine / 02',
    category: 'isolation',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'Control Groups enforce how much CPU, memory, PIDs, and I/O a container may consume. Breach memory.max and the kernel OOM killer sends SIGKILL.',
    definition:
      'cgroups v2 provides a unified Linux resource-control hierarchy. Docker writes container limits into files like memory.max and cpu.max under /sys/fs/cgroup. Memory pressure beyond memory.max (with no swap headroom) triggers the OOM killer, producing Exit Code 137. CPU quota throttles tasks through the CFS scheduler using a 100ms period.',
    mentalModel:
      'Namespaces are the hotel room; cgroups are the room’s utility meters and circuit breakers. Exceed the water allowance and the main breaker (OOM killer) trips the whole room.',
    whyItMatters:
      'Container limits are the difference between one noisy process and a whole host outage. They also explain the most common container death: Exit 137 / OOMKilled.',
    controls: [
      'Set `--memory` and `--memory-swap` (or Compose `mem_limit`) deliberately; equal values disable swap overflow.',
      'Set CPU requests/quotas based on workload; avoid aggressive CPU limits on latency-sensitive services.',
      'Inspect `docker inspect` for `OOMKilled` and exit code 137 before guessing at app bugs.',
      'Use `docker stats` and cgroup metrics to size limits from real usage.',
    ],
    steps: [
      { title: 'Docker creates a cgroup', detail: 'Each container gets a cgroup v2 path with memory, CPU, PIDs, and I/O controllers.' },
      { title: 'kernel enforces limits', detail: 'memory.max is a hard ceiling; cpu.max sets quota per 100ms CFS period.' },
      { title: 'memory pressure hits ceiling', detail: 'Reclaim fails and the kernel OOM killer selects a process in the cgroup.' },
      { title: 'SIGKILL becomes exit 137', detail: 'Docker reports 128 + 9 = 137 and marks State.OOMKilled when applicable.' },
    ],
    artifact: {
      label: 'cgroups-v2.sh',
      language: 'bash',
      code: `# Hard limits: 512MB RAM, no extra swap, 0.5 CPU quota
docker run -d --name api \\
  --memory=512m --memory-swap=512m \\
  --cpus=0.5 \\
  nginx:alpine

# Same idea under cgroups v2 files:
# /sys/fs/cgroup/.../memory.max = 536870912
# /sys/fs/cgroup/.../cpu.max    = 50000 100000

docker inspect -f '{{.State.OOMKilled}} exit={{.State.ExitCode}}' api`,
    },
    pitfall: {
      mistake: 'Giving every container a tight CPU limit and wondering why p99 latency spikes under load.',
      fix: 'Use CPU requests/shares for scheduling and generous quotas or no hard CPU quota for latency-sensitive services; benchmark CFS throttling.',
    },
    check: {
      id: 'check-cgroups',
      question: 'A container exits with code 137 and `OOMKilled=true`. Which mechanism acted?',
      options: [
        'The Linux kernel OOM killer sent SIGKILL because the cgroup memory limit was exceeded.',
        'Docker sent SIGTERM and the app returned 137.',
        'OverlayFS deleted the writable layer.',
        'The container was stopped with `docker stop -t 137`.',
      ],
      correctIndex: 0,
      explanation: 'Exit 137 = 128 + 9 (SIGKILL). Combined with OOMKilled, the kernel terminated the container for crossing its memory cgroup limit.',
    },
    widget: 'cgroups',
    related: ['linux-namespaces-isolation', 'signals-exit-codes', 'container-debugging-observability'],
  },
  {
    id: 'container-runtime-oci',
    number: 3,
    phase: 'engine',
    title: 'OCI, containerd & runc: The Runtime Stack',
    kicker: 'Engine / 03',
    category: 'runtime',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'Docker CLI talks to dockerd, which delegates to containerd and runc. OCI specs standardize images and runtime behavior.',
    definition:
      'The container runtime is layered. The Docker CLI sends API requests to dockerd, which builds images and manages networking/volumes. Image pulls, snapshots, and task lifecycle are delegated to containerd; containerd starts a shim and invokes runc, which creates namespaces, cgroups, and the root filesystem from an OCI bundle. OCI image and runtime specs keep images portable across engines.',
    mentalModel:
      'A restaurant chain: the front counter (Docker CLI) takes your order; the kitchen manager (dockerd) coordinates; the line cook (containerd) tracks ingredients and tickets; the specialist (runc) actually lights the stove and sears the dish.',
    whyItMatters:
      'Runtime errors become easier to diagnose when you know which layer failed: CLI connection, daemon/image store, containerd task, runc/kernel, or the app inside.',
    controls: [
      'Know the chain: Docker CLI → dockerd API → containerd → containerd-shim → runc → kernel.',
      'Configure the Docker daemon behind a Unix socket or trusted TLS; never expose unauthenticated TCP.',
      'Use OCI-compatible images and minimal base images so containerd/runc can run them consistently.',
      'Inspect `docker info`, `ctr`, and `runc`/container logs when `docker run` fails before app startup.',
    ],
    steps: [
      { title: 'CLI → dockerd', detail: 'The docker command sends REST requests over /var/run/docker.sock.' },
      { title: 'dockerd orchestrates', detail: 'Builds, image resolution, networks, volumes, and API state live here.' },
      { title: 'containerd runs tasks', detail: 'Pulls OCI images, snapshots layers, writes OCI runtime bundles, and starts a shim per container.' },
      { title: 'runc talks to kernel', detail: 'runc calls clone/unshare, sets cgroups, mounts rootfs, then execs the container process.' },
    ],
    artifact: {
      label: 'runtime-chain',
      language: 'text',
      code: `docker run nginx:alpine
   │
   ▼
dockerd  ──► image store / networks / volumes / API
   │
   ▼
containerd ──► content store / snapshots / task + shim
   │
   ▼
runc ──► namespaces + cgroups + mounts + seccomp + caps
   │
   ▼
PID 1 inside container: nginx

# Orchestration-by-hand equivalents:
# ctr -n moby images ls
# ctr -n moby tasks ls
# ps -ef | grep containerd-shim`,
    },
    pitfall: {
      mistake: 'Blaming the container image when the failure is actually dockerd unable to reach containerd or a socket/permission error.',
      fix: 'Check each layer in order: CLI/socket, dockerd logs, containerd/ctr state, runc start, then app logs. Do not expose dockerd TCP without TLS.',
    },
    check: {
      id: 'check-runtime',
      question: 'Which component actually creates the container namespaces and runs the process?',
      options: ['The Docker CLI', 'dockerd', 'containerd-shim only', 'runc (invoked via containerd)'],
      correctIndex: 3,
      explanation: 'runc is the OCI runtime that performs the kernel-level setup (namespaces, cgroups, rootfs) and execs the process; containerd manages the task and shim.',
    },
    widget: 'runtime-stack',
    related: ['linux-namespaces-isolation', 'overlayfs-union-layers', 'cgroups-v2-resource-limits'],
  },
  {
    id: 'overlayfs-union-layers',
    number: 4,
    phase: 'layers',
    title: 'OverlayFS Layers & Copy-on-Write',
    kicker: 'Layers / 01',
    category: 'storage',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'Image layers live read-only in lowerdir. Container writes go to upperdir through Copy-on-Write; whiteouts hide deleted lower files.',
    definition:
      'OverlayFS stacks read-only image layers (lowerdir) under a thin writable container layer (upperdir) and presents one merged view. Editing a lower file copies the entire file up before writing (Copy-on-Write). Deleting a lower file creates a whiteout marker in upperdir. Images stay immutable and shared; the container layer is ephemeral and disappears with docker rm.',
    mentalModel:
      'Stack transparent projector sheets. The printed sheets are read-only image layers. A blank glass sheet on top is upperdir: writing copies the printed sheet onto the glass first; deleting a sheet means hiding it with an opaque marker.',
    whyItMatters:
      'Layering explains image sharing, why build order matters, why deleting build tools in a later RUN does not shrink the image, and where container data disappears.',
    controls: [
      'Order Dockerfile instructions from least-changing to most-changing to maximize cache hits.',
      'Use multi-stage builds to keep toolchains out of final image layers.',
      'Remove files in the same RUN layer that created them; later deletion only adds a whiteout.',
      'Never store persistent data in the container writable layer — use volumes.',
    ],
    steps: [
      { title: 'Pull image layers', detail: 'Each immutable layer is a content-addressed diff stored once on disk.' },
      { title: 'Mount overlay', detail: 'lowerdirs are image layers, upperdir is the container layer, merged is the visible rootfs.' },
      { title: 'Write triggers copy-up', detail: 'On first write to a lower file, the kernel copies the full file into upperdir, then modifies it.' },
      { title: 'Delete creates whiteout', detail: 'A whiteout hides the lower file; lower layers remain untouched and shared.' },
    ],
    artifact: {
      label: 'layer-anatomy.txt',
      language: 'text',
      code: `Image layers (read-only, shared)           Container layer (rw, per container)
┌──────────────────────────────┐          ┌─────────────────────────────┐
│ COPY app.js /app  [sha256:4f] │          │ /app/app.js (copied-up v2)  │
├──────────────────────────────┤          │ /.wh.old.log (whiteout)     │
│ RUN npm ci        [sha256:91] │  ◄────   └─────────────────────────────┘
├──────────────────────────────┤                    │
│ FROM node:22-alpine [3a11]   │                    ▼
└──────────────────────────────┘          merged view inside container
                                            (overlay2 on Linux)

docker run --rm -it alpine sh
rm /etc/hosts      # creates whiteout in upperdir, not a delete of lower layer`,
    },
    pitfall: {
      mistake: 'Installing build tools in one RUN and deleting them in a later RUN to reduce image size.',
      fix: 'Combine install + cleanup in one RUN, or use a multi-stage build so only final artifacts reach the production layer.',
    },
    check: {
      id: 'check-overlayfs',
      question: 'What happens when a container modifies a file that came from an image layer?',
      options: [
        'The base image layer is edited in place for every container using it.',
        'OverlayFS copies the file up into the container writable layer, then applies the write.',
        'The file is stored in a cgroup memory.max file.',
        'The container is paused while the registry rebuilds the image.',
      ],
      correctIndex: 1,
      explanation: 'Copy-on-Write copies the full file from lowerdir to upperdir on first modification; the image layer stays immutable and shared.',
    },
    widget: 'overlayfs',
    related: ['dockerfile-build-cache', 'container-volumes-storage', 'container-runtime-oci'],
  },
  {
    id: 'dockerfile-build-cache',
    number: 5,
    phase: 'layers',
    title: 'Images, Dockerfile & BuildKit Cache',
    kicker: 'Layers / 02',
    category: 'build',
    difficulty: 'intermediate',
    minutes: 8,
    summary:
      'A Dockerfile is a recipe of instructions; each instruction creates a cached layer keyed by its inputs. Reordering builds determines whether you rebuild in 1s or 60s.',
    definition:
      'A Docker image is an OCI manifest pointing to a config and a stack of layer diffs. Docker/BuildKit executes Dockerfile instructions (FROM, COPY, RUN, CMD, ENTRYPOINT) and caches each step. Cache keys include the instruction, build context inputs, and parent layer. Changing package.json after copying it busts npm ci and everything after; copying package files first keeps dependencies cached while source changes.',
    mentalModel:
      'A build cache is a stack of labeled trays. Each instruction looks at the tray below and its own ingredient label. Change the label and everything above must be built again; keep labels stable and the rest is instant.',
    whyItMatters:
      'Bad Dockerfile ordering is the difference between a 1-second source rebuild and a multi-minute dependency reinstall. Multi-stage builds also keep compilers, tests, and secrets out of the final image.',
    controls: [
      'Copy dependency manifests first, run `npm ci`/dependency install, then copy source code.',
      'Use multi-stage builds and minimal/distroless runtime images for final artifacts.',
      'Use `.dockerignore` to keep node_modules, .git, secrets, and build output out of the build context.',
      'Pin base images by digest/tag and never bake secrets into ARG/ENV or image layers.',
    ],
    steps: [
      { title: 'Resolve base image', detail: 'FROM selects the starting OCI image/digest and platform.' },
      { title: 'Copy manifests → install deps', detail: 'Cacheable layer; rebuilds only when lockfile/package config changes.' },
      { title: 'Copy source → build', detail: 'Source edits bust this layer and anything after, not dependency install.' },
      { title: 'Multi-stage copy artifact', detail: 'Only compiled output moves into a small runtime image; build tools stay behind.' },
    ],
    artifact: {
      label: 'Dockerfile',
      language: 'dockerfile',
      code: `# Stage 1: dependencies + build (discarded from final image)
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: minimal runtime (only production artifacts)
FROM gcr.io/distroless/nodejs22-debian12
WORKDIR /app
COPY --from=builder /app/dist ./dist
USER 10001
EXPOSE 8080
CMD ["dist/server.js"]

# docker build -t payments:v1.8.0 . --no-cache   # bypass cache when needed`,
    },
    pitfall: {
      mistake: 'Putting COPY . . before npm ci and treating a 1.2GB single-stage build as production-ready.',
      fix: 'Order COPY package files before source, use multi-stage builds, .dockerignore, and a minimal non-root runtime image.',
    },
    check: {
      id: 'check-build-cache',
      question: 'You edit src/app.ts. Which Dockerfile layer should stay cached?',
      options: [
        'The `RUN npm ci` dependency layer if package.json/lockfile were copied first and are unchanged.',
        'None — every edit busts every layer back to FROM.',
        'Only the base image layer; dependency install always reruns.',
        'The final multi-stage runtime image is never rebuilt.',
      ],
      correctIndex: 0,
      explanation: 'Docker compares instruction inputs plus parent cache. If manifests and install layer come before source copy, source edits do not invalidate dependency install.',
    },
    widget: 'build-cache',
    related: ['overlayfs-union-layers', 'container-runtime-oci', 'container-security-hardening'],
  },
  {
    id: 'container-volumes-storage',
    number: 6,
    phase: 'layers',
    title: 'Volumes, Bind Mounts & tmpfs',
    kicker: 'Layers / 03',
    category: 'storage',
    difficulty: 'intermediate',
    minutes: 6,
    summary:
      'Container writable layers are ephemeral. Named volumes, bind mounts, and tmpfs each trade persistence, host coupling, and speed differently.',
    definition:
      'Docker offers three main mount types. Named volumes are managed by Docker under its data root and survive container removal. Bind mounts map a host path directly and couple container paths, permissions, and host layout. tmpfs mounts live in memory and vanish on stop. Anonymous volumes are created when an image declares VOLUME without a name and are harder to manage.',
    mentalModel:
      'The container is a rented workshop. The writable layer is scrap paper left on the bench (thrown away). A named volume is a storage locker Docker manages for you. A bind mount is a door straight into a specific room in your own house. tmpfs is a whiteboard in RAM.',
    whyItMatters:
      'Data loss after `docker compose down` or recreation is usually a writable-layer mistake. Bind mounts also cause permission/UUID surprises across hosts.',
    controls: [
      'Use named volumes for databases and persistent state; back them up explicitly.',
      'Use bind mounts for local development source; use read-only `:ro` where writes are unnecessary.',
      'Avoid tmpfs for durable data; reserve it for secrets/cache and remember it uses RAM.',
      'Never commit data or secrets into image layers; inspect mounts with `docker inspect --format ...`.',
    ],
    steps: [
      { title: 'Pick lifecycle', detail: 'Should data die with container, survive recreation, or live only in RAM?' },
      { title: 'Choose mount type', detail: 'Named volume = Docker-managed persistence; bind = host path; tmpfs = memory.' },
      { title: 'Set ownership/permissions', detail: 'Container UID/GID must be able to read/write the mount; avoid root-owned host files.' },
      { title: 'Back up and verify', detail: 'Test restore from a throwaway container; inspect mounts rather than guessing paths.' },
    ],
    artifact: {
      label: 'mounts.sh',
      language: 'bash',
      code: `# Named volume: Docker-managed, survives container removal
docker volume create pgdata
docker run -d --name db \\
  -v pgdata:/var/lib/postgresql/data \\
  postgres:16-alpine

# Bind mount: host directory (read-only for config)
docker run --rm -v "$(pwd)/nginx.conf:/etc/nginx/nginx.conf:ro" nginx:alpine

# tmpfs: memory-backed, disappears on stop
docker run --rm --tmpfs /run/secrets:rw,size=16m alpine

# Inspect mounts
docker inspect -f '{{json .Mounts}}' db`,
    },
    pitfall: {
      mistake: 'Writing database files into the container writable layer and expecting them to survive `docker rm` or `docker compose down`.',
      fix: 'Mount a named volume at the data directory and verify it appears in `docker inspect` before relying on it.',
    },
    check: {
      id: 'check-volumes',
      question: 'Which storage option survives `docker rm` of a container and is managed by Docker rather than a host path?',
      options: ['Named volume', 'tmpfs mount', 'Writable container layer', 'Image lowerdir'],
      correctIndex: 0,
      explanation: 'Named volumes live outside the container layer and are managed by Docker. tmpfs is memory-only; upperdir dies with the container.',
    },
    widget: 'volume-mounts',
    related: ['overlayfs-union-layers', 'docker-compose-multicontainer', 'container-debugging-observability'],
  },
  {
    id: 'docker-networking-bridge-iptables',
    number: 7,
    phase: 'networks',
    title: 'Docker Bridge, veth Pairs & iptables NAT',
    kicker: 'Networks / 01',
    category: 'networking',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'Docker connects containers with veth pairs to a Linux bridge and publishes ports through iptables DNAT rules on the host.',
    definition:
      'Each container gets a network namespace with its own interfaces. A veth pair connects the container side to the host bridge (docker0 or a user-defined bridge). Published ports (`-p 8080:80`) add iptables PREROUTING DNAT rules that rewrite arriving traffic to the container IP and port; outbound traffic uses MASQUERADE. The host bridge is a virtual switch, not a physical NIC.',
    mentalModel:
      'The host bridge is a virtual Ethernet switch. Every container gets a veth patch cable: one end in the container, one end in the switch. Published ports are a receptionist rule forwarding calls from the building’s public number to a specific room extension.',
    whyItMatters:
      'Port publishing, connectivity, and NAT failures are everyday container issues. Knowing the path from host port to veth to container IP explains why exposing a port inside a Dockerfile does not publish it.',
    controls: [
      'Publish only required host ports; bind to 127.0.0.1 when the service should stay local.',
      'Remember EXPOSE is documentation; `-p`/Compose `ports` actually programs NAT.',
      'Use user-defined networks for custom subnet, embedded DNS, and isolation.',
      'Use `--network host` only when you accept losing network namespace isolation.',
    ],
    steps: [
      { title: 'Create network namespace', detail: 'Container NET namespace has lo and a private eth0.' },
      { title: 'Attach veth to bridge', detail: 'veth pair connects container eth0 to docker0/user-defined bridge on the host.' },
      { title: 'Publish port via DNAT', detail: 'Incoming host:8080 traffic is rewritten by iptables PREROUTING to containerIP:80.' },
      { title: 'Return path and outbound NAT', detail: 'Conntrack reverses translations; MASQUERADE lets containers reach external networks.' },
    ],
    artifact: {
      label: 'bridge-nat.sh',
      language: 'bash',
      code: `# Default bridge: docker0 = 172.17.0.1/16
ip link show docker0
ip link show veth9a42f

docker run -d --name web -p 8080:80 nginx:alpine

# Look at the published-port NAT rule Docker installed:
sudo iptables -t nat -S DOCKER
# -A DOCKER ! -i docker0 -p tcp --dport 8080 -j DNAT --to-destination 172.17.0.2:80

# Host -> 8080 -> PREROUTING DNAT -> veth -> container eth0:80`,
    },
    pitfall: {
      mistake: 'Adding EXPOSE 80 to a Dockerfile and expecting it to make the container reachable from the host.',
      fix: 'Publish the port at run time (`-p 127.0.0.1:8080:80`) or in Compose `ports`; keep internal ports documented with EXPOSE.',
    },
    check: {
      id: 'check-bridge',
      question: 'A container listens on port 80 and was started with `-p 8080:80`. How does host traffic on 8080 reach it?',
      options: [
        'Docker copies traffic into the image with OverlayFS.',
        'An iptables DNAT rule rewrites the destination to the container IP and port 80.',
        'The container joins the host network namespace automatically.',
        'Docker sends the packet through the CFS scheduler.',
      ],
      correctIndex: 1,
      explanation: 'Published ports install DNAT rules (PREROUTING/DOCKER chain) mapping host port 8080 to the container IP on port 80 via the bridge and veth.',
    },
    widget: 'bridge-nat',
    related: ['container-networking-dns', 'container-runtime-oci', 'container-security-hardening'],
  },
  {
    id: 'container-networking-dns',
    number: 8,
    phase: 'networks',
    title: 'User-Defined Networks & Embedded DNS',
    kicker: 'Networks / 02',
    category: 'networking',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'User-defined bridge networks provide embedded DNS at 127.0.0.11 so containers resolve names and aliases; the default bridge does not give automatic name resolution.',
    definition:
      'Docker’s embedded DNS server runs inside each user-defined network at 127.0.0.11. Containers on the same user-defined network resolve each other by container name, network alias, or Compose service name. The default bridge is the legacy network: containers are not isolated from each other by default and do not get automatic DNS name resolution. Network scoping also controls which containers can talk.',
    mentalModel:
      'A user-defined network is a private company directory with internal extensions (127.0.0.11). The default bridge is a lobby where everyone is connected but nobody gave you a directory — you need raw IP addresses.',
    whyItMatters:
      '“Connection refused/timeout by service name” is often a network topology problem, not an application bug. Choosing the right network fixes DNS, names, and blast radius.',
    controls: [
      'Create a user-defined bridge network for each app/stack instead of relying on the default bridge.',
      'Use Compose service names on the default Compose network; add aliases when needed.',
      'Use `--network none` for jobs that need no network, and avoid `--network host` unless required.',
      'Debug with `docker network inspect`, `getent hosts`, and `docker exec` from the same network.',
    ],
    steps: [
      { title: 'Create network', detail: 'docker network create app-net assigns a subnet, bridge, and embedded DNS.' },
      { title: 'Attach containers', detail: 'Containers get names/aliases registered in that network’s DNS.' },
      { title: 'Resolve service name', detail: 'A container sends DNS to 127.0.0.11; Docker returns the container IP on that network.' },
      { title: 'Enforce scoping', detail: 'Containers on different user-defined networks do not resolve or reach each other unless attached.' },
    ],
    artifact: {
      label: 'docker-dns.sh',
      language: 'bash',
      code: `docker network create app-net
docker run -d --name api --network app-net nginx:alpine
docker run -d --name db  --network app-net redis:7-alpine

# From a container on app-net:
docker run --rm --network app-net alpine:3.20 getent hosts db
# 172.18.0.3  db

docker network inspect app-net --format '{{json .Containers}}'
# Default bridge has no embedded DNS names for other containers.
# Compose automatically creates a project network with service DNS.`,
    },
    pitfall: {
      mistake: 'Running containers with `--link` or hardcoded IPs on the default bridge because service-name resolution fails.',
      fix: 'Create a user-defined network and put communicating containers on it; use service/container names or aliases.',
    },
    check: {
      id: 'check-dns',
      question: 'What does a user-defined bridge network provide that the default bridge does not?',
      options: [
        'Automatic DNS resolution of container names/aliases via embedded DNS at 127.0.0.11.',
        'A guarantee that containers run without namespaces.',
        'CPU quota enforcement.',
        'Persistent storage volumes.',
      ],
      correctIndex: 0,
      explanation: 'User-defined networks get embedded DNS for name/alias resolution. Default bridge requires manual links or raw IPs.',
    },
    widget: 'container-dns',
    related: ['docker-networking-bridge-iptables', 'docker-compose-multicontainer', 'container-debugging-observability'],
  },
  {
    id: 'container-security-hardening',
    number: 9,
    phase: 'networks',
    title: 'Container Hardening: Rootless, Caps & Seccomp',
    kicker: 'Networks / 03',
    category: 'security',
    difficulty: 'advanced',
    minutes: 8,
    summary:
      'Namespaces isolate views, but shared kernel attack surface remains. Drop capabilities, run non-root/rootless, use read-only filesystems, seccomp/AppArmor, and small trusted images.',
    definition:
      'Container security is layered defense. Rootless Docker/User Namespaces reduce the blast radius if a process escapes. Running a non-root USER, dropping Linux capabilities, setting `--security-opt no-new-privileges`, `--read-only`, seccomp/AppArmor profiles, and using minimal updated base images reduce kernel attack surface. Image provenance/signing and scanning catch supply-chain issues before run time.',
    mentalModel:
      'A container is a hotel room inside your house, not another house. Locks on the room door are useful, but you still lock the front door, restrict the keys, and check who delivered the furniture.',
    whyItMatters:
      'A privileged container or root container with extra capabilities can effectively own the host. Most container compromises become severe only after privilege escalation or a kernel escape.',
    controls: [
      'Run rootless Docker or enable User Namespaces; set a non-root USER (e.g. 10001).',
      'Drop all capabilities, add back only needed ones; disable privilege escalation.',
      'Use `--read-only` with tmpfs for required writable paths; keep seccomp/AppArmor enabled.',
      'Pin minimal images by digest, scan them, and avoid embedding secrets in layers.',
    ],
    steps: [
      { title: 'Reduce identity', detail: 'Non-root user and rootless/userns map remove container-root host equivalence.' },
      { title: 'Trim capabilities', detail: 'Drop CAP_NET_RAW, CAP_SYS_ADMIN, etc.; most services need none.' },
      { title: 'Constrain filesystem/syscalls', detail: 'Read-only rootfs, no-new-privileges, seccomp, AppArmor reduce breakout paths.' },
      { title: 'Verify supply chain', detail: 'Pin digests, scan CVEs, sign/attest images, and deploy from trusted registries.' },
    ],
    artifact: {
      label: 'hardened-run.sh',
      language: 'bash',
      code: `docker run -d --name hardened-api \\
  --user 10001:10001 \\
  --cap-drop=ALL \\
  --security-opt=no-new-privileges:true \\
  --read-only \\
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \\
  --pids-limit=128 \\
  --memory=512m --cpus=1 \\
  --restart=unless-stopped \\
  payments-api:v1.8.0

# Rootless daemon (user-level):
# dockerd-rootless-setuptool.sh install
# docker context use rootless`,
    },
    pitfall: {
      mistake: 'Running `--privileged` or mounting `/var/run/docker.sock` into an internet-facing container because it “just needs Docker”.',
      fix: 'Treat privileged/socket mounts as host root access. Use rootless/userns, drop caps, read-only rootfs, seccomp/AppArmor, and a narrow non-root API if needed.',
    },
    check: {
      id: 'check-security',
      question: 'Why is running container root (UID 0) dangerous when User Namespaces/rootless are disabled?',
      options: [
        'Container UID 0 maps directly to host UID 0, so a kernel/escape bug can yield host root.',
        'Root containers cannot read their own filesystem.',
        'Docker refuses to run root containers.',
        'It only affects network speed, not security.',
      ],
      correctIndex: 0,
      explanation: 'Without userns/rootless, UID 0 in the container is host UID 0. A container escape or misconfigured privileged mount then gives host root.',
    },
    widget: 'security-posture',
    related: ['linux-namespaces-isolation', 'dockerfile-build-cache', 'container-networking-dns'],
  },
  {
    id: 'signals-exit-codes',
    number: 10,
    phase: 'operations',
    title: 'PID 1, Signals & Exit Codes (137 vs 143)',
    kicker: 'Operations / 01',
    category: 'operations',
    difficulty: 'advanced',
    minutes: 7,
    summary:
      'Docker stops containers with SIGTERM then SIGKILL after a timeout. PID 1 must forward/handle signals; exit codes reveal OOM, forced kill, crash, or graceful stop.',
    definition:
      'Inside a PID namespace, the first process is PID 1 and has special signal semantics. `docker stop` sends SIGTERM to PID 1 and waits (default 10s), then sends SIGKILL if it has not exited. Shell-form entrypoints often wrap the app in `/bin/sh -c`, which may not forward signals; the app never sees SIGTERM and is killed after timeout. Exit code 137 = 128 + SIGKILL (9); 143 = 128 + SIGTERM (15); 139 = 128 + SIGSEGV (11); 0 = clean exit.',
    mentalModel:
      'The conductor of an orchestra (PID 1) must pass the “stop playing” cue to every musician. If the conductor ignores the cue, the venue cuts the power after 10 seconds — that is exit 137 instead of a graceful 143.',
    whyItMatters:
      'Graceful shutdown closes HTTP connections, drains queues, and flushes logs. Confusing OOM (137) with app crash (1) or graceful SIGTERM (143) sends debugging in the wrong direction.',
    controls: [
      'Use exec-form ENTRYPOINT/CMD so the app is PID 1, or run `docker run --init`/tini to forward signals.',
      'Handle SIGTERM in the app by stopping accepts, draining requests, then exiting 0 or letting signal termination map to 143.',
      'Set `stop_grace_period`/`--stop-timeout` to match your real drain time; never rely on default blindly.',
      'Check `State.OOMKilled`, `State.ExitCode`, and `docker logs` together before changing code.',
    ],
    steps: [
      { title: 'Stop request arrives', detail: 'Docker sends SIGTERM to PID 1 and starts its grace timer.' },
      { title: 'App handles or ignores it', detail: 'Handler drains work and exits; ignored signal means timer expires.' },
      { title: 'SIGKILL if needed', detail: 'After timeout Docker sends SIGKILL; exit code becomes 137.' },
      { title: 'Read evidence', detail: 'Exit 143 = SIGTERM, 137 = SIGKILL/OOM, 139 = segfault, 1 = generic app failure.' },
    ],
    artifact: {
      label: 'signals.Dockerfile',
      language: 'dockerfile',
      code: `FROM node:22-alpine
WORKDIR /app
COPY . .
# Exec-form keeps node as PID 1 (no shell wrapper swallowing signals)
ENTRYPOINT ["node", "server.js"]

# If you cannot change the entrypoint, add an init shim:
# docker run --init payments-api:v1.8.0
# Compose: init: true, stop_grace_period: 30s

# server.js
process.on('SIGTERM', async () => {
  server.close(() => process.exit(0));
});`,
    },
    pitfall: {
      mistake: 'Using shell-form `CMD npm start` with no init/signal forwarding and assuming `docker stop` is graceful.',
      fix: 'Use exec-form ENTRYPOINT, add an init process (`--init`/tini), handle SIGTERM, and align grace timeout with drain time.',
    },
    check: {
      id: 'check-signals',
      question: 'A container was stopped with docker stop and exited with code 137. What most likely happened?',
      options: [
        'The app handled SIGTERM and exited cleanly with status 137.',
        'SIGTERM was ignored or not forwarded, so Docker sent SIGKILL after the grace period.',
        'The container had a syntax error in its Dockerfile.',
        '137 is the standard code for a successful health check.',
      ],
      correctIndex: 1,
      explanation: '137 = 128 + SIGKILL. docker stop sends SIGTERM first; if PID 1 does not exit within the timeout, Docker sends SIGKILL.',
    },
    widget: 'signals-exit',
    related: ['cgroups-v2-resource-limits', 'container-runtime-oci', 'container-debugging-observability'],
  },
  {
    id: 'docker-compose-multicontainer',
    number: 11,
    phase: 'operations',
    title: 'Compose: Multi-Container Stacks & Readiness',
    kicker: 'Operations / 02',
    category: 'operations',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'Compose declares services, networks, and volumes in one YAML file. depends_on starts order, not readiness — pair it with healthchecks to wait for a dependency.',
    definition:
      'Docker Compose models an application as services (containers), networks, and volumes. `docker compose up` creates a project-scoped network where service names resolve via embedded DNS. `depends_on` controls startup order, but short syntax only waits for the container to start; long syntax with `condition: service_healthy` waits for a healthcheck to pass. Named volumes persist; `down -v` removes them. Compose runs on the same Docker engine and is not Kubernetes.',
    mentalModel:
      'Compose is a stage manager’s cue sheet. Listing actors (depends_on) gets them on stage, but waiting for the lead actor’s microphone check (healthcheck: service_healthy) ensures they can actually perform.',
    whyItMatters:
      'The classic Compose race is an app starting before Postgres accepts connections and crash-looping. Healthchecks and sensible restart policies turn a flaky local stack into a repeatable one.',
    controls: [
      'Use long-form `depends_on` with `condition: service_healthy` plus real healthchecks for databases.',
      'Declare named volumes for state; use `docker compose down` (not `-v`) when you need to keep data.',
      'Keep one Compose project/network per stack; service names become DNS names.',
      'Use `.env`/secrets carefully; do not bake production secrets into the compose file.',
    ],
    steps: [
      { title: 'Define services', detail: 'Each service declares image/build, ports, env, volumes, and dependencies.' },
      { title: 'Compose creates network', detail: 'A project network gives each service a DNS name and isolated subnet.' },
      { title: 'Start order + readiness', detail: 'depends_on orders starts; service_healthy waits for healthcheck success.' },
      { title: 'Reconcile and clean', detail: '`docker compose up -d`, `ps`, `logs -f`, `down`; named volumes persist unless `-v`.' },
    ],
    artifact: {
      label: 'compose.yaml',
      language: 'yaml',
      code: `services:
  api:
    build: .
    ports:
      - "8080:8080"
    environment:
      DATABASE_URL: postgres://app:secret@db:5432/app
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  pgdata:`,
    },
    pitfall: {
      mistake: 'Using short `depends_on: [db]` and assuming the API can connect immediately when `db` container is created.',
      fix: 'Add a database healthcheck and use `depends_on: db: condition: service_healthy`, plus retry/backoff in the app.',
    },
    check: {
      id: 'check-compose',
      question: 'What does `depends_on` with `condition: service_healthy` add over short `depends_on`?',
      options: [
        'It waits until the dependency healthcheck reports healthy before starting the dependent service.',
        'It gives the dependency a public IP address.',
        'It makes volumes persistent.',
        'It bypasses Docker networking and uses localhost.',
      ],
      correctIndex: 0,
      explanation: 'Short depends_on only controls start order. Long-form condition service_healthy waits for the dependency’s healthcheck to pass.',
    },
    widget: 'compose-stack',
    related: ['container-networking-dns', 'container-volumes-storage', 'container-debugging-observability'],
  },
  {
    id: 'container-debugging-observability',
    number: 12,
    phase: 'operations',
    title: 'Debugging Containers: Inspect, Logs & Stats',
    kicker: 'Operations / 03',
    category: 'operations',
    difficulty: 'intermediate',
    minutes: 7,
    summary:
      'Docker’s debugging loop is evidence-first: check state and exit code, read logs, inspect config/mounts/network, exec into the container, then look at host resource evidence.',
    definition:
      'A container that exits immediately is gone from `docker ps` unless you use `docker ps -a`; its logs and exit metadata remain. `docker logs` shows stdout/stderr according to the log driver, `docker inspect` shows state, mounts, network, env, and healthcheck data, `docker exec` enters a running container, and `docker stats`/`system df` show live resource and disk usage. For containers without a shell (distroless), use a debug sidecar sharing the target network/PID namespace or `docker debug`.',
    mentalModel:
      'You are a site electrician: first read the breaker panel (state/exit code), then check the event log (logs/events), trace the wiring (inspect/network/mounts), and only then open the panel (exec).',
    whyItMatters:
      'Guessing leads to random restarts and image rebuilds. A consistent evidence order finds the failing layer — app, config, mount, network, resource limit, or image — quickly.',
    controls: [
      'Start with `docker ps -a` and `docker inspect` for status, exit code, OOMKilled, health, and mounts.',
      'Read logs without truncating evidence: `docker logs --tail 200 --since 10m`; check log driver if logs are empty.',
      'Use `docker stats --no-stream` and `docker system df` for resources/disk pressure.',
      'For slim images, attach a debug container or use `docker exec` on the live process; never rely on SSH in containers.',
    ],
    steps: [
      { title: 'State & exit code', detail: 'docker ps -a; docker inspect exit/OOM/status/mounts/networks.' },
      { title: 'Logs & events', detail: 'docker logs --tail/--since; docker events for restart/kill context.' },
      { title: 'Live probe', detail: 'docker stats; docker exec -it sh/curl/dns tools; docker diff for filesystem changes.' },
      { title: 'Sidecar/debug', detail: 'Distroless/minimal images: run ephemeral debug container on same network/pid.' },
    ],
    artifact: {
      label: 'debug-loop.sh',
      language: 'bash',
      code: `# 1. State, exit code, OOM, mounts, health
docker ps -a
docker inspect -f 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}' api

# 2. Logs and events
docker logs --tail 200 --since 10m api
docker events --filter container=api --since 10m

# 3. Live resources and network diagnosis
docker stats --no-stream api
docker exec -it api sh -c 'getent hosts db; wget -qO- http://localhost:8080/health'

# 4. Distroless / no shell: ephemeral debug container
docker run --rm -it --network container:api nicolaka/netshoot`,
    },
    pitfall: {
      mistake: 'Running `docker ps` (without -a), seeing nothing, and concluding the container never existed — losing its logs and exit code evidence.',
      fix: 'Use `docker ps -a` and `docker inspect` first; keep logs/events evidence before restarting or recreating.',
    },
    check: {
      id: 'check-debug',
      question: 'A container has no shell (distroless) and you need curl/DNS tools to test its network. What is the best approach?',
      options: [
        'Rebuild the image with bash and debug packages for production.',
        'Run an ephemeral debug container sharing the target’s network namespace (e.g. `--network container:<id>`).',
        'Expose port 22 inside the container.',
        'Delete the container and stop debugging.',
      ],
      correctIndex: 1,
      explanation: 'An ephemeral debug container on the same network namespace gives tools without modifying the production image. Rebuilding with debug tools bloats and widens attack surface.',
    },
    widget: 'debug-workflow',
    related: ['signals-exit-codes', 'container-volumes-storage', 'container-networking-dns'],
  },
];

export const DOCKER_CONCEPT_BY_ID = new Map(DOCKER_TOPICS.map((topic) => [topic.id, topic]));
export const DOCKER_PHASE_BY_ID = new Map(DOCKER_PHASES.map((phase) => [phase.id, phase]));

export const DOCKER_PHASE_TOPICS = DOCKER_PHASES.map((phase) => ({
  phase,
  topics: DOCKER_TOPICS.filter((topic) => topic.phase === phase.id),
}));

export const DOCKER_CONCEPT_IDS = new Set(DOCKER_TOPICS.map((topic) => topic.id));

export function getDockerTopic(id: string): DockerTopic | undefined {
  return DOCKER_CONCEPT_BY_ID.get(id);
}

export function getDockerPhase(id: DockerPhaseId): DockerPhase {
  return DOCKER_PHASE_BY_ID.get(id) ?? DOCKER_PHASES[0];
}
