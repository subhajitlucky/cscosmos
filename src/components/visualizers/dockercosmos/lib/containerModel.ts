export interface HardeningControls {
  rootlessUserns: boolean;
  nonRootUser: boolean;
  capDropAll: boolean;
  noNewPrivileges: boolean;
  readOnlyRootfs: boolean;
  seccompAppArmor: boolean;
  pinnedMinimalImages: boolean;
}

export interface HardeningResult {
  score: number;
  maxScore: number;
  level: 'exposed' | 'baseline' | 'hardened';
  missing: string[];
  verdict: string;
}

export function evaluateHardening(controls: HardeningControls): HardeningResult {
  const rows: { key: keyof HardeningControls; label: string }[] = [
    { key: 'rootlessUserns', label: 'Rootless daemon or User Namespaces' },
    { key: 'nonRootUser', label: 'Non-root USER inside the image' },
    { key: 'capDropAll', label: 'Drop all Linux capabilities' },
    { key: 'noNewPrivileges', label: 'no-new-privileges enabled' },
    { key: 'readOnlyRootfs', label: 'Read-only root filesystem' },
    { key: 'seccompAppArmor', label: 'Seccomp / AppArmor active' },
    { key: 'pinnedMinimalImages', label: 'Pinned minimal image digests' },
  ];
  const missing = rows.filter((row) => !controls[row.key]).map((row) => row.label);
  const score = rows.length - missing.length;
  let level: HardeningResult['level'] = 'exposed';
  if (score >= 5) level = 'hardened';
  else if (score >= 3) level = 'baseline';

  const verdict =
    level === 'hardened'
      ? 'Strong layered posture. A kernel bug still matters, but container-root is no longer host-root.'
      : level === 'baseline'
        ? 'Some boundaries exist, but a compromised process still has too many host-level affordances.'
        : 'Container root and broad kernel access make any escape or privileged mount a host compromise.';

  return { score, maxScore: rows.length, level, missing, verdict };
}

export type ContainerNetworkMode = 'default-bridge' | 'user-defined' | 'host' | 'none';
export type ContainerDnsTarget = 'api' | 'db' | 'redis';

const NETWORK_IPS: Record<Exclude<ContainerDnsTarget, never>, string> = {
  api: '172.20.0.2',
  db: '172.20.0.3',
  redis: '172.20.0.4',
};

export interface DnsResolutionResult {
  resolved: boolean;
  address: string | null;
  reason: string;
}

export function resolveContainerDns(
  network: ContainerNetworkMode,
  target: ContainerDnsTarget,
): DnsResolutionResult {
  if (network === 'none') {
    return {
      resolved: false,
      address: null,
      reason: 'No network namespace interfaces besides loopback; 127.0.0.11 is unreachable.',
    };
  }
  if (network === 'host') {
    return {
      resolved: false,
      address: null,
      reason: 'Host network uses the host DNS resolver; Docker embedded service DNS is not attached.',
    };
  }
  if (network === 'default-bridge') {
    return {
      resolved: false,
      address: null,
      reason: 'Default bridge does not register container names in embedded DNS. Resolve by raw IP or move to a user-defined network.',
    };
  }
  return {
    resolved: true,
    address: NETWORK_IPS[target],
    reason: `Embedded DNS at 127.0.0.11 resolved ${target} to ${NETWORK_IPS[target]} on the user-defined network.`,
  };
}

export interface SignalScenario {
  pid1Forwards: boolean;
  handlesSigterm: boolean;
  oomKilled: boolean;
}

export interface SignalOutcome {
  exitCode: 0 | 137 | 143;
  graceful: boolean;
  label: string;
  evidence: string;
}

export function signalOutcome(scenario: SignalScenario): SignalOutcome {
  if (scenario.oomKilled) {
    return {
      exitCode: 137,
      graceful: false,
      label: 'Exit 137 · OOM killer (128 + SIGKILL 9)',
      evidence: 'cgroup memory.max breached; kernel sent SIGKILL. Check State.OOMKilled and memory limits.',
    };
  }
  if (!scenario.pid1Forwards) {
    return {
      exitCode: 137,
      graceful: false,
      label: 'Exit 137 · forced kill after timeout',
      evidence: 'SIGTERM never reached the app because PID 1 did not forward it; Docker waited then sent SIGKILL.',
    };
  }
  if (!scenario.handlesSigterm) {
    return {
      exitCode: 143,
      graceful: false,
      label: 'Exit 143 · terminated by SIGTERM (no drain)',
      evidence: 'The signal reached the process and killed it with default handling, but no graceful shutdown ran.',
    };
  }
  return {
    exitCode: 0,
    graceful: true,
    label: 'Exit 0 · graceful drain complete',
    evidence: 'SIGTERM reached the app, it closed listeners, drained work, and exited cleanly before timeout.',
  };
}

export interface ComposeConfig {
  dbHealthcheck: boolean;
  waitsForHealthy: boolean;
  apiRetries: boolean;
}

export interface ComposeOutcome {
  ready: boolean;
  status: string;
  detail: string;
}

export function evaluateComposeReadiness(config: ComposeConfig): ComposeOutcome {
  if (!config.dbHealthcheck) {
    return {
      ready: false,
      status: 'Health condition can never pass',
      detail: 'db has no healthcheck, so condition: service_healthy blocks or fails. Add pg_isready or another real probe.',
    };
  }
  if (!config.waitsForHealthy) {
    if (!config.apiRetries) {
      return {
        ready: false,
        status: 'Race: API starts before db is accepting connections',
        detail: 'short depends_on only waits for container start. The API crashes until db finishes init.',
      };
    }
    return {
      ready: true,
      status: 'Eventually ready by retry loop',
      detail: 'The API may crash/log errors first, then reconnect when the DB becomes ready. Better to wait on service_healthy.',
    };
  }
  return {
    ready: true,
    status: 'Ready in dependency order',
    detail: 'db healthcheck passes, then api starts with a reachable database and no startup race.',
  };
}
