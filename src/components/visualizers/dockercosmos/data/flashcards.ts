export type DockerFlashcardCategory =
  | 'Engine & Isolation'
  | 'Layers & Storage'
  | 'Networks & Security'
  | 'Operations';

export interface DockerFlashcard {
  id: string;
  category: DockerFlashcardCategory;
  question: string;
  answer: string;
  code?: string;
  tip: string;
  difficulty: 'Junior' | 'Mid' | 'Senior' | 'Staff';
}

export const DOCKER_FLASHCARD_CATEGORIES: DockerFlashcardCategory[] = [
  'Engine & Isolation',
  'Layers & Storage',
  'Networks & Security',
  'Operations',
];

export const DOCKER_FLASHCARDS: DockerFlashcard[] = [
  {
    id: 'df-1',
    category: 'Engine & Isolation',
    difficulty: 'Junior',
    question: 'What is the difference between Linux namespaces and cgroups?',
    answer:
      'Namespaces control VISIBILITY: private process IDs, network stack, mount points, hostname, IPC, and user ID mapping. Cgroups control CONSUMPTION: hard limits and accounting for memory, CPU, PIDs, and I/O. Containers need both.',
    code: `# Namespaces = what the process can see
# cgroups    = how much it can consume
# --memory=512m --cpus=1  -> cgroup limits`,
    tip: 'A container is an ordinary Linux process with namespace views plus cgroup limits, not a tiny virtual machine.',
  },
  {
    id: 'df-2',
    category: 'Engine & Isolation',
    difficulty: 'Mid',
    question: 'Walk through the Docker runtime chain from `docker run` to the process.',
    answer:
      'Docker CLI sends an API request to dockerd over the Unix socket. dockerd coordinates images, networks, and volumes, then delegates to containerd. containerd prepares the OCI bundle, snapshot, and task, starts a shim, and invokes runc. runc creates namespaces, cgroups, mounts, and capabilities, then execs PID 1.',
    code: `CLI -> dockerd -> containerd -> shim -> runc -> kernel -> PID 1`,
    tip: 'If app logs never appear, check the failing layer: socket/daemon, image store, containerd task, runc, then app.',
  },
  {
    id: 'df-3',
    category: 'Engine & Isolation',
    difficulty: 'Senior',
    question: 'Why does Exit Code 137 happen, and how do you distinguish OOM from a forced stop?',
    answer:
      '137 = 128 + 9 (SIGKILL). `docker inspect` `State.OOMKilled=true` indicates cgroup memory limit hit the kernel OOM killer. If OOMKilled is false, Docker likely sent SIGKILL after SIGTERM grace timeout because PID 1 ignored or did not receive SIGTERM. Exit 143 = 128 + 15 (SIGTERM).',
    code: `docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}}' api`,
    tip: 'Raise memory for OOM; add --init/exec-form entrypoint and SIGTERM handling for stop-timeout kills.',
  },
  {
    id: 'df-4',
    category: 'Layers & Storage',
    difficulty: 'Mid',
    question: 'How does OverlayFS Copy-on-Write handle a write to a file from the base image?',
    answer:
      'Image layers are read-only lowerdir. On first write to a lower file, the kernel copies the entire file into the writable upperdir, then applies the change to the copy. The image layer remains immutable. Deleting a lower file creates a whiteout in upperdir rather than modifying the lower layer.',
    code: `lowerdir (read-only image layers)
      + upperdir (writable container layer)
      = merged rootfs`,
    tip: 'Because lower layers never change, deleting tools in a later RUN leaves their bytes in earlier layers; use multi-stage builds.',
  },
  {
    id: 'df-5',
    category: 'Layers & Storage',
    difficulty: 'Junior',
    question: 'Named volume vs bind mount vs tmpfs?',
    answer:
      'Named volume: Docker-managed storage that survives container removal and lives outside the writable layer. Bind mount: maps a host path directly, useful in dev but couples host path and permissions. tmpfs: memory-backed mount that disappears on stop, useful for temporary secrets or cache.',
    code: `-v pgdata:/var/lib/postgresql/data   # named volume
-v "$PWD/src:/app/src:ro"            # bind mount
--tmpfs /tmp:rw,noexec,size=32m      # tmpfs`,
    tip: 'Never keep database files in the container writable layer — docker rm deletes them.',
  },
  {
    id: 'df-6',
    category: 'Layers & Storage',
    difficulty: 'Senior',
    question: 'How do you keep Docker build cache hot while editing source code?',
    answer:
      'Copy dependency manifests first (package.json + lockfile), run dependency install, then copy source. Docker caches each instruction keyed by instruction + inputs + parent layer. Source edits only bust later layers. Also add .dockerignore and use multi-stage builds for a small runtime image.',
    code: `COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build`,
    tip: 'A 1-second rebuild means the cache did its job; a full dependency reinstall means COPY . . came too early.',
  },
  {
    id: 'df-7',
    category: 'Networks & Security',
    difficulty: 'Mid',
    question: 'How does a published Docker port reach a container?',
    answer:
      'A veth pair connects the container network namespace to a host bridge (docker0 or user-defined bridge). Publishing `-p 8080:80` adds iptables PREROUTING/DOCKER DNAT rules rewriting host port 8080 to the container IP:80. Outbound traffic is NATed with MASQUERADE.',
    code: `# host:8080 -> DNAT -> container IP:80 -> veth -> app`,
    tip: 'EXPOSE only documents a port. It does not publish anything or add a NAT rule.',
  },
  {
    id: 'df-8',
    category: 'Networks & Security',
    difficulty: 'Mid',
    question: 'Why can two containers resolve each other by name on a user-defined network but not on the default bridge?',
    answer:
      'A user-defined bridge attaches Docker embedded DNS at 127.0.0.11 inside each container network namespace and registers container names/aliases. The default bridge is the legacy network and does not provide automatic name resolution between containers.',
    code: `docker network create app-net
docker run --network app-net --name db postgres:16-alpine
docker run --network app-net --name api ... # getent hosts db works`,
    tip: 'Compose automatically creates a project-scoped network where service names are DNS names.',
  },
  {
    id: 'df-9',
    category: 'Networks & Security',
    difficulty: 'Staff',
    question: 'Why is a privileged container with a mounted Docker socket a host-level risk?',
    answer:
      '`--privileged` grants broad kernel capabilities, device access, and relaxed security profiles. The Docker socket talks directly to the daemon with root-equivalent power; a process can start privileged containers or mount host paths. Together they collapse the container isolation boundary.',
    code: `--privileged + -v /var/run/docker.sock:/var/run/docker.sock  -> host root`,
    tip: 'Use rootless Docker/userns, non-root USER, --cap-drop=ALL, no-new-privileges, read-only rootfs, and seccomp/AppArmor.',
  },
  {
    id: 'df-10',
    category: 'Operations',
    difficulty: 'Senior',
    question: 'What happens during `docker stop` and how do you make it graceful?',
    answer:
      'Docker sends SIGTERM to PID 1 of the container and waits for the grace period (default 10s), then sends SIGKILL. If the entrypoint is shell-form, a wrapper process may be PID 1 and fail to forward SIGTERM. Use exec-form ENTRYPOINT, `--init`/tini, and handle SIGTERM to drain work and exit.',
    code: `docker run --init --stop-timeout=30 my-service
# Dockerfile: ENTRYPOINT ["node", "server.js"]`,
    tip: 'Exit 143 = terminated by SIGTERM; exit 137 after timeout = SIGKILL because the app did not exit in time.',
  },
  {
    id: 'df-11',
    category: 'Operations',
    difficulty: 'Mid',
    question: 'Compose `depends_on` vs `condition: service_healthy`?',
    answer:
      'Short depends_on controls start order only: Compose starts the dependency container and moves on before it is ready. Long-form depends_on with condition: service_healthy waits for the dependency healthcheck to pass before starting the dependent service. Add retries in the app as well.',
    code: `depends_on:
  db:
    condition: service_healthy`,
    tip: 'Pair with a real db healthcheck such as pg_isready, not just a process check.',
  },
  {
    id: 'df-12',
    category: 'Operations',
    difficulty: 'Junior',
    question: 'How do you debug a distroless container with no shell?',
    answer:
      'Start with `docker ps -a`, `docker inspect`, `docker logs`, and `docker stats` from outside. For live network checks, run an ephemeral debug container sharing the target network namespace: `docker run --rm -it --network container:<id> nicolaka/netshoot`. Do not rebuild production with shell/debug tools.',
    code: `docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}}' api
docker run --rm -it --network container:api nicolaka/netshoot`,
    tip: 'docker ps without -a hides exited containers, which are exactly the ones you need for crash evidence.',
  },
];
