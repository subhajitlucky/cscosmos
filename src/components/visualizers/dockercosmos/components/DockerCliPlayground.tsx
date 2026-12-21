'use client';

import React, { useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';

const DEFAULT_OUTPUT = [
  'CONTAINER ID   IMAGE          COMMAND                  CREATED        STATUS         PORTS                      NAMES',
  '7f9a82b4c12d   nginx:alpine   "/docker-entrypoint.…"   2 minutes ago  Up 2 minutes   127.0.0.1:8080->80/tcp     web',
  '1e4d9c8b7a0f   redis:7-alpine "docker-entrypoint.s…"   10 mins ago    Up 10 mins     6379/tcp                   cache',
  '4a9c2b1e8d7f   postgres:16    "docker-entrypoint.s…"   4 hours ago    Exited (137)   5432/tcp                   db',
];

const PRESETS = [
  'docker ps -a',
  'docker inspect db',
  'docker logs db --tail 5',
  'docker stats --no-stream',
  'docker network ls',
  'docker images',
];

function simulate(raw: string): string[] {
  const command = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!command) return ['Enter a Docker command or choose a preset.'];

  if (command === 'docker ps' || command === 'docker ps -a') {
    if (command === 'docker ps') {
      return [
        'CONTAINER ID   IMAGE          STATUS         PORTS                      NAMES',
        '7f9a82b4c12d   nginx:alpine   Up 2 minutes   127.0.0.1:8080->80/tcp     web',
        '1e4d9c8b7a0f   redis:7-alpine Up 10 mins    6379/tcp                   cache',
        '',
        'Note: db exited (137) and is hidden without -a. Use docker ps -a to keep crash evidence.',
      ];
    }
    return DEFAULT_OUTPUT;
  }

  if (command.startsWith('docker inspect')) {
    if (command.includes('db')) {
      return [
        'State.Status        = "exited"',
        'State.ExitCode      = 137',
        'State.OOMKilled     = true',
        'HostConfig.Memory   = 268435456 (256 MB)',
        'Mounts              = [{ Type: "volume", Name: "pgdata", Destination: "/var/lib/postgresql/data" }]',
        'RestartCount        = 2',
        '',
        'Evidence: container crossed its memory.max cgroup ceiling; OOM killer sent SIGKILL.',
      ];
    }
    return [
      'Image               = "nginx:alpine"',
      'State.Status        = "running"',
      'State.Health        = "healthy"',
      'Mounts              = []',
      'NetworkSettings     = bridge (172.17.0.2)',
    ];
  }

  if (command.startsWith('docker logs')) {
    return [
      '2026-12-21T10:00:01Z INFO  postgres starting (postgres:16-alpine)',
      '2026-12-21T10:00:02Z INFO  database system is ready to accept connections',
      '2026-12-21T10:12:44Z INFO  import job started: batch 7 (256 MB budget)',
      '2026-12-21T10:12:49Z WARN  heap allocation climbing rapidly',
      '(no shutdown log — process was killed with SIGKILL, it could not log exit 137)',
    ];
  }

  if (command.startsWith('docker stats')) {
    return [
      'CONTAINER ID   NAME    CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O',
      '7f9a82b4c12d   web     0.12%     18.4MiB / 512MiB       3.59%     1.2kB / 840B    0B / 0B',
      '1e4d9c8b7a0f   cache   0.08%     9.6MiB / 256MiB        3.75%     420B / 320B     0B / 0B',
      '4a9c2b1e8d7f   db      --        0B / 256MiB            0.00%     0B / 0B         0B / 0B',
    ];
  }

  if (command === 'docker network ls') {
    return [
      'NETWORK ID     NAME      DRIVER    SCOPE',
      'a1b2c3d4e5f6   bridge    bridge    local',
      'f6e5d4c3b2a1   host      host      local',
      '9a8b7c6d5e4f   none      null      local',
      '1c2d3e4f5a6b   app-net   bridge    local   # user-defined: embedded DNS at 127.0.0.11',
    ];
  }

  if (command === 'docker images') {
    return [
      'REPOSITORY     TAG       IMAGE ID       CREATED        SIZE',
      'payments-api   1.8.0     4f8e91bc2a11   2 hours ago    48MB   (multi-stage distroless)',
      'payments-api   legacy    91bc4f8e3a20   3 days ago     1.2GB (single-stage build tools)',
      'nginx          alpine    3a11f4c9b2e0   2 weeks ago    43MB',
      'postgres       16-alpine 7f8e9d0c1b2a   3 weeks ago    275MB',
    ];
  }

  if (command === 'docker volume ls') {
    return ['DRIVER    VOLUME NAME', 'local     pgdata', 'local     c3f1a9b2d4e5f67890abcdef1234567890abcdef1234567890abcdef12345678'];
  }

  if (command.startsWith('docker run')) {
    return [
      '4d8e9a2b1c3f8e7a6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2',
      'Container started in background (detached). Published ports create host DNAT rules; no command is executed in this simulator.',
    ];
  }

  if (command === 'docker system df') {
    return [
      'TYPE            TOTAL       ACTIVE      SIZE        RECLAIMABLE',
      'Images          4           3           1.56GB      1.2GB (75%)',
      'Containers      3           2           24MB        0B (0%)',
      'Local Volumes   2           1           128MB       0B (0%)',
      'Build Cache     18          0           640MB       640MB',
    ];
  }

  return [
    `No preset output recorded for: ${raw.trim()}`,
    'This terminal is a safe simulator — nothing runs on your host. Try a preset command such as docker ps -a, docker inspect db, docker stats --no-stream, or docker network ls.',
  ];
}

export function DockerCliPlayground() {
  const [command, setCommand] = useState('docker ps -a');
  const [output, setOutput] = useState<string[]>(DEFAULT_OUTPUT);

  function runCommand(nextCommand = command) {
    setOutput(simulate(nextCommand));
  }

  return (
    <div className="rounded-2xl border border-[var(--dc-primary-line)] bg-[var(--dc-primary-tint)] p-4 sm:p-6 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--dc-primary-line)] pb-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--dc-primary-soft)] text-white">
            <Terminal className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--dc-primary-ink)]">
              Docker CLI sandbox
            </div>
            <div className="text-sm font-bold text-[var(--dc-ink)]">Simulated daemon responses</div>
          </div>
        </div>
        <span className="rounded border border-[var(--dc-primary-line)] bg-[var(--dc-card)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--dc-primary-ink)]">
          no host command runs
        </span>
      </div>

      <div className="space-y-2">
        <label htmlFor="docker-cli-command" className="sr-only">
          Docker CLI command
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-[var(--dc-code-accent)]" aria-hidden="true">$</span>
            <input
              id="docker-cli-command"
              type="text"
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') runCommand();
              }}
              placeholder="docker ps -a"
              className="w-full rounded-lg border border-[var(--dc-line)] bg-[var(--dc-code-bg)] py-2.5 pl-7 pr-3 font-mono text-xs text-[var(--dc-code-ink)] placeholder:text-[var(--dc-code-muted)] focus:border-[var(--dc-code-accent)] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => runCommand()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[var(--dc-primary-soft)] px-4 text-xs font-bold text-white hover:bg-[var(--dc-primary-hover)]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Run
          </button>
          <button
            type="button"
            onClick={() => {
              setCommand('docker ps -a');
              setOutput(DEFAULT_OUTPUT);
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--dc-line-strong)] bg-[var(--dc-card)] px-3 text-xs font-bold text-[var(--dc-ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <span className="self-center font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--dc-muted)]">
            Presets:
          </span>
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCommand(preset);
                runCommand(preset);
              }}
              className="rounded-md border border-[var(--dc-line)] bg-[var(--dc-card)] px-2 py-1 font-mono text-[11px] text-[var(--dc-ink)] hover:border-[var(--dc-primary-line)]"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[var(--dc-code-bg)] p-4 font-mono text-xs shadow-inner" aria-live="polite">
        <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2 text-[10px] text-slate-400">
          <span className="font-bold text-[var(--dc-code-accent)]">Simulated terminal output</span>
          <span>docker CLI · safe sandbox</span>
        </div>
        <div
          className="space-y-1 overflow-x-auto whitespace-pre py-1"
          role="region"
          aria-label="Simulated terminal output buffer"
          tabIndex={0}
        >
          {output.map((line, index) => (
            <div key={index} className={index === 0 ? 'font-bold text-slate-400' : 'text-[var(--dc-code-accent)]'}>
              {line}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
