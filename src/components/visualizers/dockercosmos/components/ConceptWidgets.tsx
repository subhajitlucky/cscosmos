'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Box,
  Cable,
  Check,
  CircleCheck,
  Clock,
  Container,
  Cpu,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  LockKeyhole,
  Network,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';
import type { DockerWidgetId } from '../data/topics';
import { LinuxNamespacesVisualizer } from './LinuxNamespacesVisualizer';
import { CgroupsV2Visualizer } from './CgroupsV2Visualizer';
import { OverlayFsLayersVisualizer } from './OverlayFsLayersVisualizer';
import { MultiStageCacheVisualizer } from './MultiStageCacheVisualizer';
import {
  evaluateComposeReadiness,
  evaluateHardening,
  resolveContainerDns,
  signalOutcome,
  type ContainerDnsTarget,
  type ContainerNetworkMode,
  type HardeningControls,
} from '../lib/containerModel';

function WidgetHead({
  icon,
  title,
  sub,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <div className="dc-widget-head">
      <div className="dc-widget-title">
        {icon}
        <span>{title}</span>
      </div>
      <span className="dc-badge">Interactive model</span>
      <p className="dc-widget-sub">{sub}</p>
    </div>
  );
}

/* 3. Runtime stack */
const RUNTIME_STAGES = [
  {
    name: 'docker CLI',
    icon: Terminal,
    role: 'Sends REST requests to /var/run/docker.sock.',
    failure: '“Cannot connect to the Docker daemon” — socket permission or daemon stopped.',
  },
  {
    name: 'dockerd',
    icon: Box,
    role: 'Coordinates builds, images, networks, volumes, and the Docker API.',
    failure: 'Image pull or network creation fails; daemon logs show the cause.',
  },
  {
    name: 'containerd',
    icon: Layers,
    role: 'Pulls OCI content, manages snapshots, creates runtime bundle + shim + task.',
    failure: '“failed to create task” or snapshot/content-store errors before app logs.',
  },
  {
    name: 'runc',
    icon: KeyRound,
    role: 'Creates namespaces, cgroups, mounts, seccomp/caps, then execs PID 1.',
    failure: '“OCI runtime create failed” — cgroup, mount, or kernel compatibility problem.',
  },
  {
    name: 'Linux kernel',
    icon: Cpu,
    role: 'Enforces namespaces, cgroups, OverlayFS, veth/bridge, seccomp.',
    failure: 'OOM kill, mount denial, networking drop, or permission denial.',
  },
];

function RuntimeStackWidget() {
  const [stageIndex, setStageIndex] = useState(2);
  const stage = RUNTIME_STAGES[stageIndex];
  const Icon = stage.icon;

  return (
    <section className="dc-widget" aria-label="Container runtime stack explorer">
      <WidgetHead
        icon={<Workflow className="h-4 w-4" aria-hidden="true" />}
        title="Runtime chain explorer"
        sub="Pick a layer in docker run → PID 1 to see its responsibility and the failure symptom it produces."
      />
      <div className="dc-engine-stages">
        {RUNTIME_STAGES.map((item, index) => {
          const ItemIcon = item.icon;
          return (
            <button
              key={item.name}
              type="button"
              className="dc-engine-stage"
              aria-pressed={stageIndex === index}
              onClick={() => setStageIndex(index)}
            >
              <span className="dc-engine-stage-index">0{index + 1}</span>
              <ItemIcon className="h-4 w-4" aria-hidden="true" />
              <span className="dc-engine-stage-title">{item.name}</span>
              {index < RUNTIME_STAGES.length - 1 && (
                <ArrowRight className="ml-auto h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
      <div className="dc-widget-panel">
        <div className="dc-between">
          <strong className="dc-row" style={{ gap: '0.35rem' }}>
            <Icon className="h-4 w-4" aria-hidden="true" />
            {stage.name}
          </strong>
          <span className="dc-badge dc-badge-primary">Stage 0{stageIndex + 1}</span>
        </div>
        <p>
          <strong style={{ color: 'var(--dc-ink)' }}>Responsibility:</strong> {stage.role}
        </p>
        <p>
          <strong style={{ color: 'var(--dc-alert)' }}>Failure signature:</strong> {stage.failure}
        </p>
      </div>
    </section>
  );
}

/* 6. Volume mounts */
const MOUNT_TYPES = [
  {
    id: 'layer',
    label: 'Writable layer',
    location: 'upperdir in /var/lib/docker/overlay2',
    persists: false,
    use: 'Temporary files created by the container process.',
    result: 'Deleted with the container. Never store database data here.',
  },
  {
    id: 'volume',
    label: 'Named volume',
    location: '/var/lib/docker/volumes/<name>/_data',
    persists: true,
    use: 'Databases, uploads, persistent service state managed by Docker.',
    result: 'Survives docker rm / compose down; removed only explicitly with docker volume rm or down -v.',
  },
  {
    id: 'bind',
    label: 'Bind mount',
    location: 'Any absolute host path (your choice)',
    persists: true,
    use: 'Local development source, host config files (often :ro).',
    result: 'Survives container removal, but couples host path and UID/GID permissions.',
  },
  {
    id: 'tmpfs',
    label: 'tmpfs mount',
    location: 'RAM (not on disk)',
    persists: false,
    use: 'Secrets, sockets, scratch cache that should vanish on stop.',
    result: 'Disappears on stop and consumes memory; never durable storage.',
  },
] as const;

function VolumeMountWidget() {
  const [selected, setSelected] = useState<(typeof MOUNT_TYPES)[number]['id']>('volume');
  const mount = MOUNT_TYPES.find((item) => item.id === selected) ?? MOUNT_TYPES[1];

  return (
    <section className="dc-widget" aria-label="Volume and mount lifecycle explorer">
      <WidgetHead
        icon={<HardDrive className="h-4 w-4" aria-hidden="true" />}
        title="Mount lifecycle explorer"
        sub="Select a mount type to compare where data lives, whether it survives docker rm, and what it is good for."
      />
      <div className="dc-filter-row" role="group" aria-label="Mount type">
        {MOUNT_TYPES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="dc-pill"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="dc-widget-grid">
        <div className={`dc-widget-panel${mount.persists ? ' is-ok' : ' is-bad'}`}>
          <div className="dc-between">
            <strong>{mount.label}</strong>
            <span className={mount.persists ? 'dc-badge dc-badge-teal' : 'dc-badge dc-badge-alert'}>
              {mount.persists ? 'Survives rm' : 'Ephemeral'}
            </span>
          </div>
          <p>{mount.use}</p>
          <p>{mount.result}</p>
        </div>
        <div className="dc-widget-panel">
          <strong>Storage location</strong>
          <pre className="dc-evidence" style={{ margin: 0 }}>{mount.location}</pre>
          <p>
            Docker inspect <code>.Mounts</code> shows exactly what is mounted where for a running container.
          </p>
        </div>
      </div>
    </section>
  );
}

/* 7. Bridge / NAT */
const NAT_HOPS = [
  'Host packet arrives on 127.0.0.1:8080 (or 0.0.0.0:8080)',
  'iptables PREROUTING / DOCKER chain DNATs to 172.17.0.2:80',
  'Packet crosses docker0 bridge → veth pair → container eth0',
  'Container nginx receives request on port 80 and replies; conntrack reverses NAT',
];

function BridgeNatWidget() {
  const [published, setPublished] = useState(true);
  const [hop, setHop] = useState(0);

  function advance() {
    if (!published) return;
    setHop((current) => (current + 1) % NAT_HOPS.length);
  }

  return (
    <section className="dc-widget" aria-label="Published port NAT path simulator">
      <WidgetHead
        icon={<Network className="h-4 w-4" aria-hidden="true" />}
        title="Published port path"
        sub="Stepping through host:8080 → container:80 shows why EXPOSE alone does nothing and where DNAT happens."
      />
      <div className="dc-widget-grid">
        <label className="dc-check">
          <input
            type="checkbox"
            checked={published}
            onChange={(event) => {
              setPublished(event.target.checked);
              setHop(0);
            }}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">Publish with -p 8080:80</span>
            <span className="dc-check-note">Unchecked = Dockerfile EXPOSE only (documentation, no NAT rule).</span>
          </span>
        </label>
        <button
          type="button"
          className="dc-btn dc-btn-primary"
          onClick={advance}
          disabled={!published}
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          Advance packet hop
        </button>
      </div>
      <div className={`dc-widget-panel${published ? ' is-ok' : ' is-bad'}`}>
        <div className="dc-between">
          <strong>{published ? `Hop ${hop + 1} / ${NAT_HOPS.length}` : 'Blocked: no published port'}</strong>
          <span className={published ? 'dc-badge dc-badge-teal' : 'dc-badge dc-badge-alert'}>
            {published ? 'DNAT rule exists' : 'No host listener'}
          </span>
        </div>
        <p>
          {published
            ? NAT_HOPS[hop]
            : 'The container listens on :80 inside its namespace, but the host never installed a DNAT rule. curl localhost:8080 cannot connect.'}
        </p>
      </div>
    </section>
  );
}

/* 8. DNS */
const DNS_TARGETS: ContainerDnsTarget[] = ['api', 'db', 'redis'];
const NETWORKS: { id: ContainerNetworkMode; label: string }[] = [
  { id: 'default-bridge', label: 'default bridge' },
  { id: 'user-defined', label: 'user-defined bridge' },
  { id: 'host', label: 'host network' },
  { id: 'none', label: 'no network' },
];

function ContainerDnsWidget() {
  const [network, setNetwork] = useState<ContainerNetworkMode>('default-bridge');
  const [target, setTarget] = useState<ContainerDnsTarget>('db');
  const result = resolveContainerDns(network, target);

  return (
    <section className="dc-widget" aria-label="Container DNS resolution simulator">
      <WidgetHead
        icon={<Globe className="h-4 w-4" aria-hidden="true" />}
        title="Embedded DNS resolver"
        sub="Choose a network mode and target name. Only user-defined networks register names in Docker DNS at 127.0.0.11."
      />
      <div className="dc-filter-row" role="group" aria-label="Container network mode">
        {NETWORKS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="dc-pill"
            aria-pressed={network === item.id}
            onClick={() => setNetwork(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="dc-filter-row" role="group" aria-label="Target container name">
        {DNS_TARGETS.map((item) => (
          <button
            key={item}
            type="button"
            className="dc-pill"
            aria-pressed={target === item}
            onClick={() => setTarget(item)}
          >
            getent hosts {item}
          </button>
        ))}
      </div>
      <div className={`dc-widget-panel${result.resolved ? ' is-ok' : ' is-bad'}`} role="status" aria-live="polite">
        <div className="dc-between">
          <strong>{network} → resolve “{target}”</strong>
          <span className={result.resolved ? 'dc-badge dc-badge-teal' : 'dc-badge dc-badge-alert'}>
            {result.resolved ? result.address : 'NXDOMAIN / no answer'}
          </span>
        </div>
        <p>{result.reason}</p>
      </div>
    </section>
  );
}

/* 9. Security posture */
const HARDENING_ROWS: { key: keyof HardeningControls; label: string; note: string }[] = [
  { key: 'rootlessUserns', label: 'Rootless daemon / User Namespaces', note: 'Container UID 0 maps to unprivileged host UID.' },
  { key: 'nonRootUser', label: 'Non-root USER in image', note: 'Process runs as UID 10001, not container root.' },
  { key: 'capDropAll', label: 'Drop all capabilities', note: 'No CAP_NET_RAW, CAP_SYS_ADMIN, or other extra kernel powers.' },
  { key: 'noNewPrivileges', label: 'no-new-privileges', note: 'Setuid binaries cannot escalate privileges.' },
  { key: 'readOnlyRootfs', label: 'Read-only root filesystem', note: 'Only declared tmpfs/volumes are writable.' },
  { key: 'seccompAppArmor', label: 'Seccomp / AppArmor profile', note: 'Restrict syscall and file access surface.' },
  { key: 'pinnedMinimalImages', label: 'Pinned minimal base images', note: 'Digest-pinned, scanned, no compilers in runtime.' },
];

function SecurityPostureWidget() {
  const [controls, setControls] = useState<HardeningControls>({
    rootlessUserns: false,
    nonRootUser: true,
    capDropAll: false,
    noNewPrivileges: false,
    readOnlyRootfs: false,
    seccompAppArmor: true,
    pinnedMinimalImages: true,
  });
  const result = evaluateHardening(controls);
  const tone = result.level === 'hardened' ? ' is-ok' : result.level === 'exposed' ? ' is-bad' : '';

  return (
    <section className="dc-widget" aria-label="Container hardening simulator">
      <WidgetHead
        icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        title="Hardening posture check"
        sub="Toggle controls and watch the remaining host-level blast radius. Layers beat any single flag."
      />
      <div className="dc-widget-grid">
        {HARDENING_ROWS.map((row) => (
          <label key={row.key} className="dc-check">
            <input
              type="checkbox"
              checked={controls[row.key]}
              onChange={(event) =>
                setControls((previous) => ({ ...previous, [row.key]: event.target.checked }))
              }
            />
            <span className="dc-check-body">
              <span className="dc-check-title">{row.label}</span>
              <span className="dc-check-note">{row.note}</span>
            </span>
          </label>
        ))}
      </div>
      <div className={`dc-widget-panel${tone}`}>
        <div className="dc-between">
          <strong>{result.score} / {result.maxScore} controls active</strong>
          <span className={result.level === 'hardened' ? 'dc-badge dc-badge-teal' : result.level === 'exposed' ? 'dc-badge dc-badge-alert' : 'dc-badge dc-badge-primary'}>
            {result.level}
          </span>
        </div>
        <p>{result.verdict}</p>
        {result.missing.length > 0 && (
          <p>
            <strong style={{ color: 'var(--dc-ink)' }}>Still missing:</strong> {result.missing.join('; ')}.
          </p>
        )}
      </div>
    </section>
  );
}

/* 10. Signals */
function SignalExitWidget() {
  const [pid1Forwards, setPid1Forwards] = useState(true);
  const [handlesSigterm, setHandlesSigterm] = useState(false);
  const [oomKilled, setOomKilled] = useState(false);
  const outcome = signalOutcome({ pid1Forwards, handlesSigterm, oomKilled });

  return (
    <section className="dc-widget" aria-label="Signal and exit code simulator">
      <WidgetHead
        icon={<Activity className="h-4 w-4" aria-hidden="true" />}
        title="docker stop signal simulator"
        sub="Change how PID 1 and the app behave during shutdown, or trigger the OOM killer, and inspect the exit code."
      />
      <div className="dc-widget-grid">
        <label className="dc-check">
          <input
            type="checkbox"
            checked={pid1Forwards}
            onChange={(event) => setPid1Forwards(event.target.checked)}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">PID 1 forwards SIGTERM to the app</span>
            <span className="dc-check-note">Exec-form entrypoint or --init/tini.</span>
          </span>
        </label>
        <label className="dc-check">
          <input
            type="checkbox"
            checked={handlesSigterm}
            onChange={(event) => setHandlesSigterm(event.target.checked)}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">App handles SIGTERM and drains</span>
            <span className="dc-check-note">Closes server, finishes requests, exits cleanly.</span>
          </span>
        </label>
        <label className="dc-check">
          <input
            type="checkbox"
            checked={oomKilled}
            onChange={(event) => setOomKilled(event.target.checked)}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">Force an OOM kill event</span>
            <span className="dc-check-note">Memory limit exceeded → kernel SIGKILL.</span>
          </span>
        </label>
      </div>
      <div className={`dc-widget-panel${outcome.graceful ? ' is-ok' : ' is-bad'}`} role="status" aria-live="polite">
        <div className="dc-between">
          <strong>{outcome.label}</strong>
          <span className={outcome.exitCode === 0 ? 'dc-badge dc-badge-teal' : 'dc-badge dc-badge-alert'}>
            Exit {outcome.exitCode}
          </span>
        </div>
        <p>{outcome.evidence}</p>
      </div>
    </section>
  );
}

/* 11. Compose readiness */
function ComposeStackWidget() {
  const [dbHealthcheck, setDbHealthcheck] = useState(true);
  const [waitsForHealthy, setWaitsForHealthy] = useState(false);
  const [apiRetries, setApiRetries] = useState(false);
  const outcome = evaluateComposeReadiness({ dbHealthcheck, waitsForHealthy, apiRetries });

  return (
    <section className="dc-widget" aria-label="Compose startup readiness simulator">
      <WidgetHead
        icon={<Server className="h-4 w-4" aria-hidden="true" />}
        title="Compose readiness simulator"
        sub="Compose creates a project network where service names resolve. Toggle healthchecks and depends_on conditions to fix the startup race."
      />
      <div className="dc-widget-grid">
        <label className="dc-check">
          <input
            type="checkbox"
            checked={dbHealthcheck}
            onChange={(event) => setDbHealthcheck(event.target.checked)}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">db has healthcheck (pg_isready)</span>
            <span className="dc-check-note">Required for service_healthy condition.</span>
          </span>
        </label>
        <label className="dc-check">
          <input
            type="checkbox"
            checked={waitsForHealthy}
            onChange={(event) => setWaitsForHealthy(event.target.checked)}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">api uses depends_on: condition: service_healthy</span>
            <span className="dc-check-note">Long-form dependency waits for probe success.</span>
          </span>
        </label>
        <label className="dc-check">
          <input
            type="checkbox"
            checked={apiRetries}
            onChange={(event) => setApiRetries(event.target.checked)}
          />
          <span className="dc-check-body">
            <span className="dc-check-title">api retries database connection</span>
            <span className="dc-check-note">Backoff loop helps during db restarts too.</span>
          </span>
        </label>
      </div>
      <div className={`dc-widget-panel${outcome.ready ? ' is-ok' : ' is-bad'}`} role="status" aria-live="polite">
        <div className="dc-between">
          <strong>{outcome.status}</strong>
          <span className={outcome.ready ? 'dc-badge dc-badge-teal' : 'dc-badge dc-badge-alert'}>
            {outcome.ready ? 'Stack reaches ready' : 'Startup race / blocked'}
          </span>
        </div>
        <p>{outcome.detail}</p>
        <p>
          Project network DNS: <code>db</code> → <code>172.20.0.3</code> · service dependency drawn as{' '}
          <code>api → db</code>.
        </p>
      </div>
    </section>
  );
}

/* 12. Debugging workflow */
const DEBUG_CASES = [
  {
    id: 'exit',
    label: 'Container exited immediately',
    commands: `docker ps -a\ndocker inspect -f 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}}' api\ndocker logs --tail 200 api`,
    answer: 'State/exit code first, then logs. 137 + OOMKilled = memory limit; 137 without OOM = SIGTERM ignored/forced kill; 1 = app/config error.',
  },
  {
    id: 'port',
    label: 'Host cannot reach service',
    commands: `docker port web\ndocker inspect -f '{{json .NetworkSettings.Ports}}' web\nsudo iptables -t nat -S DOCKER\ndocker run --rm --network container:web nicolaka/netshoot curl -v http://localhost:8080/health`,
    answer: 'Check whether a host port is published (EXPOSE is not enough), then test the container port from inside its network namespace.',
  },
  {
    id: 'dns',
    label: 'Service name does not resolve',
    commands: `docker network inspect app-net\ndocker exec api getent hosts db\ndocker inspect -f '{{json .NetworkSettings.Networks}}' api`,
    answer: 'Confirm both containers are on the same user-defined network. Embedded DNS 127.0.0.11 only resolves names/aliases on that network.',
  },
  {
    id: 'data',
    label: 'Data disappeared after recreate',
    commands: `docker inspect -f '{{json .Mounts}}' db\ndocker volume ls\ndocker diff db`,
    answer: 'If Mounts is empty, data was stored in the container writable layer (upperdir) and deleted with the container. Use a named volume.',
  },
];

function DebugWorkflowWidget() {
  const [caseId, setCaseId] = useState(DEBUG_CASES[0].id);
  const current = DEBUG_CASES.find((item) => item.id === caseId) ?? DEBUG_CASES[0];

  return (
    <section className="dc-widget" aria-label="Container debugging workflow">
      <WidgetHead
        icon={<Terminal className="h-4 w-4" aria-hidden="true" />}
        title="Evidence-first debug workflow"
        sub="Pick a symptom to get the first commands and the evidence that separates app, network, mount, and resource failures."
      />
      <div className="dc-filter-row" role="group" aria-label="Debug symptom">
        {DEBUG_CASES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="dc-pill"
            aria-pressed={caseId === item.id}
            onClick={() => setCaseId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="dc-widget-grid">
        <pre className="dc-evidence dc-evidence-dark" style={{ margin: 0 }}>{current.commands}</pre>
        <div className="dc-widget-panel">
          <strong>Read the evidence</strong>
          <p>{current.answer}</p>
        </div>
      </div>
    </section>
  );
}

export function DockerWidget({ widget }: { widget: DockerWidgetId }) {
  switch (widget) {
    case 'namespaces':
      return <div className="dc-legacy-viz"><LinuxNamespacesVisualizer /></div>;
    case 'cgroups':
      return <div className="dc-legacy-viz"><CgroupsV2Visualizer /></div>;
    case 'overlayfs':
      return <div className="dc-legacy-viz"><OverlayFsLayersVisualizer /></div>;
    case 'build-cache':
      return <div className="dc-legacy-viz"><MultiStageCacheVisualizer /></div>;
    case 'runtime-stack':
      return <RuntimeStackWidget />;
    case 'volume-mounts':
      return <VolumeMountWidget />;
    case 'bridge-nat':
      return <BridgeNatWidget />;
    case 'container-dns':
      return <ContainerDnsWidget />;
    case 'security-posture':
      return <SecurityPostureWidget />;
    case 'signals-exit':
      return <SignalExitWidget />;
    case 'compose-stack':
      return <ComposeStackWidget />;
    case 'debug-workflow':
      return <DebugWorkflowWidget />;
    default:
      return null;
  }
}

export default DockerWidget;
