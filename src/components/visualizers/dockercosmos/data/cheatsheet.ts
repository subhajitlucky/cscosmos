export interface DockerCheatSheetSection {
  id: string;
  title: string;
  category: string;
  snippets: {
    title: string;
    description: string;
    code: string;
    tip: string;
  }[];
}

export const DOCKER_CHEATSHEET: DockerCheatSheetSection[] = [
  {
    id: 'engine-limits',
    title: 'Engine & Resource Limits',
    category: 'Docker CLI',
    snippets: [
      {
        title: 'Run with strict cgroup v2 limits',
        description: 'Cap RAM and CPU, disable swap overflow, keep restart policy explicit.',
        code: `docker run -d --name production-api \\
  --memory=512m --memory-swap=512m \\
  --cpus=1.5 --pids-limit=256 \\
  --restart=unless-stopped \\
  -p 127.0.0.1:8080:8080 \\
  payments-api:v1.8.0`,
        tip: 'Setting --memory-swap equal to --memory disables swap so OOM behavior is deterministic.',
      },
      {
        title: 'Inspect state, exit code, OOM and mounts',
        description: 'Read exact container evidence before restarting or rebuilding.',
        code: `docker inspect -f 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}' api
docker inspect -f '{{json .Mounts}}' api
docker port api`,
        tip: 'Exit 137 with OOMKilled=true means cgroup memory limit hit SIGKILL; exit 143 is SIGTERM.',
      },
      {
        title: 'Live resource usage',
        description: 'Compare cgroup memory/CPU against limits while a workload runs.',
        code: `docker stats --no-stream api
docker top api
docker diff api`,
        tip: 'docker diff shows files added/changed in the container writable layer — usually temporary data you should mount.',
      },
    ],
  },
  {
    id: 'layers-storage',
    title: 'Layers, Build Cache & Volumes',
    category: 'Storage',
    snippets: [
      {
        title: 'Inspect image layers and sizes',
        description: 'See which Dockerfile instructions created the largest layers.',
        code: `docker history --no-trunc payments-api:v1.8.0
docker image inspect payments-api:v1.8.0 --format '{{.RootFS.Layers}}'`,
        tip: 'Deleting files in a later RUN adds a whiteout; it never removes bytes from earlier layers. Use multi-stage builds.',
      },
      {
        title: 'Persist database state with a named volume',
        description: 'Mount a Docker-managed volume outside the writable layer.',
        code: `docker volume create pgdata
docker run -d --name db \\
  -v pgdata:/var/lib/postgresql/data \\
  postgres:16-alpine

docker volume ls
docker volume inspect pgdata`,
        tip: 'docker compose down keeps named volumes; down -v deletes them.',
      },
      {
        title: 'Reclaim disk safely',
        description: 'Check usage first, then prune only what you intend to remove.',
        code: `docker system df
docker image prune -f
docker builder prune -f
# docker volume prune   # deletes unused volumes — inspect first`,
        tip: 'Prune volumes last and only after checking backups; unused volumes may hold the only copy of data.',
      },
      {
        title: 'Back up a named volume',
        description: 'Archive volume contents through a throwaway container.',
        code: `docker run --rm \\
  -v pgdata:/data:ro \\
  -v "$(pwd):/backup" \\
  alpine:3.20 tar czf /backup/pgdata.tgz -C /data .`,
        tip: 'Test restore into a new volume before relying on the backup.',
      },
    ],
  },
  {
    id: 'networking-dns',
    title: 'Bridge, Ports & Embedded DNS',
    category: 'Networking',
    snippets: [
      {
        title: 'Create a user-defined network with service DNS',
        description: 'Embedded DNS at 127.0.0.11 resolves names and aliases on the same network.',
        code: `docker network create app-net
docker run -d --name db --network app-net postgres:16-alpine
docker run -d --name api --network app-net payments-api:v1.8.0

docker exec api getent hosts db
docker network inspect app-net`,
        tip: 'The default bridge does not give automatic container-name resolution. Use a user-defined network or Compose.',
      },
      {
        title: 'Publish ports on localhost only',
        description: 'Bind host port 8080 to container port 8080 without exposing it on all interfaces.',
        code: `docker run -d --name web -p 127.0.0.1:8080:8080 nginx:alpine
docker port web
# Inspect NAT rule:
sudo iptables -t nat -S DOCKER`,
        tip: 'EXPOSE is documentation only; --p / Compose ports installs the DNAT rule.',
      },
      {
        title: 'Check connectivity without installing tools in the app image',
        description: 'Run a temporary network tool container sharing the target network namespace.',
        code: `docker run --rm -it --network container:api nicolaka/netshoot
# inside:
# getent hosts db
# curl -v http://db:5432
# ss -ltnp`,
        tip: 'This tests the exact network namespace without modifying or bloating the production image.',
      },
    ],
  },
  {
    id: 'hardening-debug',
    title: 'Hardening, Signals & Debugging',
    category: 'Operations',
    snippets: [
      {
        title: 'Harden a container runtime',
        description: 'Non-root, drop capabilities, read-only root, no privilege escalation, limits.',
        code: `docker run -d --name safe-api \\
  --user 10001:10001 \\
  --cap-drop=ALL \\
  --security-opt=no-new-privileges:true \\
  --read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m \\
  --memory=512m --cpus=1 --pids-limit=128 \\
  payments-api:v1.8.0`,
        tip: 'Never use --privileged or mount /var/run/docker.sock into an untrusted workload.',
      },
      {
        title: 'Stop gracefully: init + timeout',
        description: 'Let PID 1 forward SIGTERM and give the app time to drain connections.',
        code: `# Run with an init shim if entrypoint is shell-form:
docker run --init --stop-timeout=30 payments-api:v1.8.0

# Prefer exec-form ENTRYPOINT in Dockerfile:
# ENTRYPOINT ["node", "server.js"]`,
        tip: 'Exit 143 = SIGTERM (128+15). Exit 137 = SIGKILL (128+9), usually timeout or OOM.',
      },
      {
        title: 'Logs, events and metadata',
        description: 'Collect evidence before restarting a failing container.',
        code: `docker ps -a
docker logs --tail 200 --since 10m api
docker events --filter container=api --since 10m
docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}}' api`,
        tip: 'docker ps without -a hides exited containers along with their exit evidence.',
      },
    ],
  },
];

export const DOCKER_CHEATSHEET_COUNT = DOCKER_CHEATSHEET.reduce(
  (total, section) => total + section.snippets.length,
  0,
);
