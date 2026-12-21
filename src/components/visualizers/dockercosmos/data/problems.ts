import type { DockerPhaseId } from './topics';

export type DockerProblemDifficulty = 'Starter' | 'Intermediate' | 'Advanced';

export interface DockerProblem {
  id: string;
  number: number;
  conceptId: string;
  phase: DockerPhaseId;
  title: string;
  category: string;
  difficulty: DockerProblemDifficulty;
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

export const DOCKER_PROBLEMS: DockerProblem[] = [
  {
    id: 'dp-01-pid-visibility',
    number: 1,
    conceptId: 'linux-namespaces-isolation',
    phase: 'engine',
    title: 'The Process List That Saw the Host',
    category: 'Namespaces',
    difficulty: 'Starter',
    minutes: 4,
    situation:
      'A security reviewer notices a container can see the host’s node process and a host PID inside `ps aux`. The team expected PID isolation from `docker run`.',
    evidenceLabel: 'Container inspection',
    evidence: `$ docker run --rm alpine ps aux
PID   USER   COMMAND
1     root   ps aux
... plus host processes? (reported by reviewer)`,
    question: 'Which configuration mistake would remove PID namespace isolation?',
    options: [
      'Running with `--pid=host` or in a privileged/shared-PID setup instead of the default private PID namespace.',
      'Setting `--memory=512m`, because memory limits break PID namespaces.',
      'Using a named volume for /data.',
      'Using `EXPOSE 8080` in the Dockerfile.',
    ],
    answer: 0,
    explanation:
      'The default PID namespace gives the container a private process tree. `--pid=host` shares the host PID namespace and exposes host processes, defeating that isolation.',
    fix: 'Run without `--pid=host` and avoid `--privileged`; verify with `ps aux` inside the container and inspect the HostConfig.',
  },
  {
    id: 'dp-02-exit-137',
    number: 2,
    conceptId: 'cgroups-v2-resource-limits',
    phase: 'engine',
    title: 'Exit 137 Under Load',
    category: 'cgroups',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'An API container exits with code 137 whenever a large import job runs. The app logs no exception. The team reruns it with the same image and it works until the job repeats.',
    evidenceLabel: 'docker inspect + stats',
    evidence: `State.ExitCode = 137
State.OOMKilled = true
HostConfig.Memory = 268435456  (256 MB)
HostConfig.MemorySwap = 268435456

During job: docker stats memory approaches 256MiB`,
    question: 'What is the most likely cause and correct first fix?',
    options: [
      'The app called process.exit(1); add better logging.',
      'The cgroup memory limit was exceeded and the kernel OOM killer sent SIGKILL. Raise the memory limit or stream/batch the job, then verify OOMKilled and memory headroom.',
      'Docker stop always sends SIGKILL; raise the stop timeout.',
      'OverlayFS ran out of inodes; prune images.',
    ],
    answer: 1,
    explanation:
      'Exit 137 + OOMKilled=true is the signature of kernel OOM termination. The app never gets to log an exception because SIGKILL cannot be caught. The import job’s memory profile exceeds the 256MB cgroup ceiling.',
    fix: 'Profile peak memory, set a realistic `--memory` limit (and swap policy), and reduce peak memory (streaming/batching). Recheck `docker stats` and `OOMKilled`.',
  },
  {
    id: 'dp-03-shim-failure',
    number: 3,
    conceptId: 'container-runtime-oci',
    phase: 'engine',
    title: 'Daemon Is Alive, Container Will Not Start',
    category: 'Runtime',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      '`docker version` reaches the daemon, images pull, but every `docker run` fails immediately before app logs appear. The node recently upgraded containerd/runc.',
    evidenceLabel: 'daemon + containerd error',
    evidence: `$ docker run --rm alpine echo ok
docker: Error response from daemon:
  failed to create task for container:
  failed to create shim task: OCI runtime create failed:
  unable to apply cgroup configuration`,
    question: 'Which layer of the stack is failing first?',
    options: [
      'The application entrypoint inside the image.',
      'The Docker CLI cannot reach the daemon.',
      'The OCI runtime/kernel setup path (containerd → runc → cgroups/namespaces) before the container process starts.',
      'DNS resolution on the user-defined network.',
    ],
    answer: 2,
    explanation:
      'The CLI reached dockerd, image pulling worked, and failure happened at OCI runtime create before app execution. That narrows it to runc/cgroup/namespace/rootfs setup (or incompatible runtime versions).',
    fix: 'Inspect dockerd/containerd logs and runc/cgroup compatibility (e.g. cgroup v1/v2 mismatch), verify runtime versions, and test with `runc`/`ctr` diagnostics before rebuilding the image.',
  },
  {
    id: 'dp-04-layer-bloat',
    number: 4,
    conceptId: 'overlayfs-union-layers',
    phase: 'layers',
    title: 'The Deleted Tools Still Shipped',
    category: 'Layers',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A Dockerfile installs compilers and test tools in one RUN layer, then runs `apt-get purge` and `rm -rf` in a later RUN layer. The final image is still over 1GB.',
    evidenceLabel: 'Dockerfile excerpt',
    evidence: `RUN apt-get update && apt-get install -y build-essential python3-dev
RUN npm run build
RUN apt-get purge -y build-essential python3-dev && rm -rf /var/lib/apt/lists/*`,
    question: 'Why did deleting the tools not shrink the image?',
    options: [
      'OverlayFS caches deleted files forever in the final layer.',
      'Earlier lower layers remain immutable and still contain the installed tools; the later RUN only adds a whiteout in the new layer.',
      'Dockerfile ARG instructions are not cached.',
      'The image store compresses layers too well.',
    ],
    answer: 1,
    explanation:
      'Every RUN creates a new layer. Purging in a later layer only records deletions (whiteouts); the bytes from the lower install layer are still shipped and stored.',
    fix: 'Combine install, build, and cleanup in the same RUN, or better use a multi-stage build so build tools never enter the final image.',
  },
  {
    id: 'dp-05-cache-bust',
    number: 5,
    conceptId: 'dockerfile-build-cache',
    phase: 'layers',
    title: 'Every Tiny Edit Reinstalls 1,200 Packages',
    category: 'Build Cache',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'Every source edit triggers a full dependency reinstall and 3-minute build. The Dockerfile starts with `COPY . .` before installing packages.',
    evidenceLabel: 'Dockerfile',
    evidence: `FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build`,
    question: 'Which reordered Dockerfile best preserves dependency caching?',
    options: [
      'Copy package.json and package-lock.json first, run npm ci, then COPY . . and build; keep multi-stage runtime.',
      'Run npm ci before FROM so Docker caches packages globally.',
      'Set NODE_ENV=development so npm ci is skipped.',
      'Put COPY . . twice so Docker treats source as cached.',
    ],
    answer: 0,
    explanation:
      'The dependency install layer should depend only on manifests. Copy manifests first and install, then copy source; source edits bust only later layers.',
    fix: 'Reorder Dockerfile to copy package manifests and run npm ci before copying source. Add .dockerignore; use multi-stage final image.',
  },
  {
    id: 'dp-06-data-lost',
    number: 6,
    conceptId: 'container-volumes-storage',
    phase: 'layers',
    title: 'The Database Forgot Everything',
    category: 'Storage',
    difficulty: 'Starter',
    minutes: 4,
    situation:
      'A Postgres container stores data and works for days. After recreating the container with the same image and env, all tables are gone.',
    evidenceLabel: 'Compose service',
    evidence: `db:
  image: postgres:16-alpine
  environment:
    POSTGRES_USER: app
    POSTGRES_DB: app
  # no volumes configured`,
    question: 'Why was the data lost?',
    options: [
      'Postgres container images never persist writes.',
      'The database wrote into the container writable layer (upperdir), which is deleted with the container; mount a named volume at /var/lib/postgresql/data.',
      'The named volume was deleted by Docker automatically.',
      'Postgres refused to use overlay filesystems.',
    ],
    answer: 1,
    explanation:
      'Without a volume, /var/lib/postgresql/data lives in the container writable layer. Container recreation starts a fresh upperdir from the image.',
    fix: 'Add a named volume (`pgdata:/var/lib/postgresql/data`) and verify it with `docker inspect`. Back up/restore volumes explicitly.',
  },
  {
    id: 'dp-07-port-not-reachable',
    number: 7,
    conceptId: 'docker-networking-bridge-iptables',
    phase: 'networks',
    title: 'EXPOSE Is Not a Published Port',
    category: 'Bridge / NAT',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A web app container works internally on port 8080 and has `EXPOSE 8080` in its Dockerfile. From the host, `curl localhost:8080` fails.',
    evidenceLabel: 'Run output',
    evidence: `$ docker run -d --name web my-web:v1
$ docker port web
(no output)
$ docker exec web wget -qO- http://localhost:8080/health
{"status":"ok"}`,
    question: 'What is missing?',
    options: [
      'Add `--restart=always` so the port opens.',
      'Publish the port with `-p 8080:8080` (or Compose `ports`) so Docker installs the host→container DNAT rule.',
      'Change container port to 80 in the app; EXPOSE must run a proxy.',
      'Use `--network=none` so localhost is shared with the host.',
    ],
    answer: 1,
    explanation:
      'EXPOSE is metadata/documentation for the image. It does not publish anything. `-p` creates the bridge/veth/NAT mapping from host port to container IP:port.',
    fix: 'Run with `-p 127.0.0.1:8080:8080` (or Compose ports) and verify `docker port web`; check iptables DOCKER NAT rule if still blocked.',
  },
  {
    id: 'dp-08-dns-failure',
    number: 8,
    conceptId: 'container-networking-dns',
    phase: 'networks',
    title: 'Service Name Does Not Resolve',
    category: 'DNS',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'Two containers (`api`, `db`) started with plain `docker run` on the default bridge. `api` can ping `db` by IP but `curl http://db:5432` fails to resolve.',
    evidenceLabel: 'DNS check',
    evidence: `$ docker exec api getent hosts db
(no output — exit 2)
$ docker network inspect bridge --format '{{range .Containers}}{{.Name}} {{end}}'
api db`,
    question: 'What is the cleanest fix?',
    options: [
      'Add a static `db` entry to the host /etc/hosts file.',
      'Create a user-defined network and attach both containers (`docker network create app-net`; `--network app-net`), then resolve `db` through embedded DNS 127.0.0.11.',
      'Use `--network=host` for both containers.',
      'Add `EXPOSE 5432` to the db image.',
    ],
    answer: 1,
    explanation:
      'Default bridge has no embedded DNS registration for container names. User-defined networks provide 127.0.0.11 name/alias resolution.',
    fix: 'Move both containers onto a user-defined bridge (or Compose project network) and use service/container names. Verify with `getent hosts db` from api.',
  },
  {
    id: 'dp-09-privileged-container',
    number: 9,
    conceptId: 'container-security-hardening',
    phase: 'networks',
    title: 'The Intern-Facing Admin Panel',
    category: 'Security',
    difficulty: 'Advanced',
    minutes: 5,
    situation:
      'A metrics exporter runs `--privileged` and mounts `/var/run/docker.sock` so it can collect container stats. It is reachable from an internal web dashboard.',
    evidenceLabel: 'docker inspect summary',
    evidence: `HostConfig.Privileged = true
HostConfig.Binds = ["/var/run/docker.sock:/var/run/docker.sock"]
User = ""  (image runs as root)
CapAdd / securityOpt: none`,
    question: 'What does this configuration allow if the exporter is exploited?',
    options: [
      'Nothing beyond its own container namespace; privileged does not matter.',
      'Privileged mode plus the Docker socket and root give host-level control — the container can mount host filesystems or create new privileged containers.',
      'Only read-only access to the image registry.',
      'It only affects DNS resolution.',
    ],
    answer: 1,
    explanation:
      'The Docker socket is effectively root on the daemon; privileged mode grants broad kernel capabilities/devices. Together they collapse the isolation boundary.',
    fix: 'Remove privileged and Docker socket. Use rootless/userns, non-root user, cap-drop ALL, read-only rootfs, seccomp/AppArmor, and a narrow metrics API.',
  },
  {
    id: 'dp-10-stop-timeout',
    number: 10,
    conceptId: 'signals-exit-codes',
    phase: 'operations',
    title: 'docker stop Turns Into 137',
    category: 'Signals',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'Deploys kill connections mid-request. Logs show no shutdown message. Container exits 137 after a `docker stop`; entrypoint is shell-form `CMD npm start`.',
    evidenceLabel: 'Dockerfile + stop behavior',
    evidence: `# Dockerfile
CMD npm start

# deploy log
Sending SIGTERM to container...
(10s pass, no shutdown logs)
Container exited with code 137`,
    question: 'Why does the container exit 137 instead of draining gracefully?',
    options: [
      'Npm always exits with 137 on SIGTERM.',
      'Shell-form CMD wraps npm in /bin/sh; PID 1 does not forward SIGTERM to node, so Docker waits then sends SIGKILL (137).',
      'The container ran out of memory at exactly 10s.',
      'docker stop sends SIGKILL by default, never SIGTERM.',
    ],
    answer: 1,
    explanation:
      'PID 1 receives SIGTERM. A shell wrapper in front of npm/node may not forward it; the signal never reaches the app, grace period expires, and Docker sends SIGKILL (137).',
    fix: 'Use exec-form `ENTRYPOINT ["node","server.js"]` or `--init`/tini; handle SIGTERM in the app; set `stop_grace_period` to match drain time.',
  },
  {
    id: 'dp-11-compose-race',
    number: 11,
    conceptId: 'docker-compose-multicontainer',
    phase: 'operations',
    title: 'API Beats Postgres to the Port',
    category: 'Compose',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      '`docker compose up` starts db and api. The api crashes with “connection refused” to db, while db is still initializing. Compose has `depends_on: [db]`.',
    evidenceLabel: 'compose.yaml excerpt',
    evidence: `services:
  api:
    build: .
    depends_on:
      - db
  db:
    image: postgres:16-alpine
    # no healthcheck defined`,
    question: 'What will make startup reliable?',
    options: [
      'Add `restart: no` so Compose starts slower.',
      'Add a real db healthcheck and use long-form `depends_on: db: condition: service_healthy`; also add retry/backoff in the API.',
      'Switch to `network_mode: host` so localhost is shared.',
      'Rename the service to “database” so DNS waits longer.',
    ],
    answer: 1,
    explanation:
      'Short depends_on only waits for container creation/start, not readiness. A healthcheck plus condition service_healthy waits until Postgres is accepting connections.',
    fix: 'Add `healthcheck: pg_isready`, use `depends_on: db: condition: service_healthy`, and keep app retries for real-world restart resilience.',
  },
  {
    id: 'dp-12-distroless-debug',
    number: 12,
    conceptId: 'container-debugging-observability',
    phase: 'operations',
    title: 'No Shell in the Distroless Image',
    category: 'Debugging',
    difficulty: 'Intermediate',
    minutes: 4,
    situation:
      'A distroless API container cannot reach its dependent service. There is no shell, curl, or DNS tool inside the image, and `docker exec -it api sh` fails.',
    evidenceLabel: 'Debug attempt',
    evidence: `$ docker exec -it api sh
OCI runtime exec failed: exec failed: unable to start container process:
exec: "sh": executable file not found in $PATH

$ docker ps
{{.Names}} api ... Up 3 minutes`,
    question: 'What is the best next debugging move?',
    options: [
      'Rebuild the production image with bash, curl, dig, and ssh installed.',
      'Run an ephemeral debug container sharing the target network (e.g. `docker run --rm -it --network container:api nicolaka/netshoot`) and check `docker inspect`/logs.',
      'Delete the container and assume the network is fine.',
      'Expose port 22 inside the next image.',
    ],
    answer: 1,
    explanation:
      'A debug sidecar on the same network namespace tests DNS, ports, and connectivity without modifying the production image or bloating attack surface.',
    fix: 'Keep production distroless; use ephemeral debug containers (`--network container:<target>`) plus `docker inspect`, `logs`, and `stats` for evidence.',
  },
];

export const DOCKER_PROBLEM_BY_ID = new Map(DOCKER_PROBLEMS.map((problem) => [problem.id, problem]));

export const DOCKER_PROBLEM_IDS = new Set(DOCKER_PROBLEMS.map((problem) => problem.id));

export function getDockerProblem(id: string): DockerProblem | undefined {
  return DOCKER_PROBLEM_BY_ID.get(id);
}
