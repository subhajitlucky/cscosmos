'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Check,
  ChevronRight,
  CircleDot,
  Cpu,
  HardDrive,
  Layers,
  Network,
  Terminal,
} from 'lucide-react';

interface CutawayPart {
  id: string;
  code: string;
  label: string;
  zone: string;
  icon: React.ComponentType<{ className?: string }>;
  headline: string;
  body: string;
  command: string;
  facts: [string, string][];
}

const PARTS: CutawayPart[] = [
  {
    id: 'cli',
    code: '01',
    label: 'docker CLI',
    zone: 'Operator',
    icon: Terminal,
    headline: 'You send one request over the socket',
    body:
      'The CLI parses flags and serialises an API request to /var/run/docker.sock. It does not create namespaces, pull layers, or start processes itself.',
    command: 'docker run -d --name web -p 127.0.0.1:8080:80 nginx:1.27-alpine',
    facts: [
      ['Wire', 'HTTP over Unix socket'],
      ['Daemon', 'dockerd /var/run/docker.sock'],
      ['Failure here', 'Cannot connect to the Docker daemon'],
    ],
  },
  {
    id: 'dockerd',
    code: '02',
    label: 'dockerd + containerd',
    zone: 'Engine',
    icon: Boxes,
    headline: 'The engine resolves, pulls, and assembles',
    body:
      'dockerd resolves the image, volume mounts, port publishing, and network attachment. containerd pulls OCI content, prepares a snapshot, and writes the OCI runtime bundle for runc.',
    command: 'ctr -n moby content ls && ctr -n moby snapshots ls',
    facts: [
      ['Content store', 'OCI layers pulled by digest'],
      ['Snapshotter', 'overlayfs lowerdir + upperdir'],
      ['Failure here', 'Image pull, network create, or snapshot errors'],
    ],
  },
  {
    id: 'runc',
    code: '03',
    label: 'runc',
    zone: 'OCI runtime',
    icon: Cpu,
    headline: 'The runtime asks the kernel for a new process view',
    body:
      'runc creates namespaces and cgroups, mounts the OverlayFS root, applies capabilities and seccomp, pivots root, and execs the container command as PID 1.',
    command: 'runc run web-bundle',
    facts: [
      ['Syscalls', 'clone / unshare / pivot_root / mount'],
      ['Cgroup', 'memory.max · cpu.max · pids.max'],
      ['Failure here', 'OCI runtime create failed'],
    ],
  },
  {
    id: 'overlay',
    code: '04',
    label: 'OverlayFS + volumes',
    zone: 'Image + writable layer',
    icon: Layers,
    headline: 'Read-only layers below, one writable layer on top',
    body:
      'Every Dockerfile instruction adds a read-only layer. A container write to an image file triggers copy-up into upperdir. Named volumes and bind mounts sit outside this lifecycle.',
    command: 'docker run -v pgdata:/var/lib/postgresql/data postgres:16-alpine',
    facts: [
      ['lowerdir', 'Immutable image layers'],
      ['upperdir', 'Container writable layer · deleted with container'],
      ['Persistence', 'Named volume or bind mount only'],
    ],
  },
  {
    id: 'kernel',
    code: '05',
    label: 'Linux kernel',
    zone: 'Isolation + enforcement',
    icon: Network,
    headline: 'One shared kernel enforces every boundary',
    body:
      'Namespaces isolate what the process can see. cgroups limit what it can consume. Bridge + veth + netfilter move packets; seccomp and capabilities narrow what syscalls it may issue.',
    command: 'unshare --user --map-root-user --fork --pid --mount-proc --net --uts --ipc /bin/bash',
    facts: [
      ['Isolation', 'PID · NET · MNT · UTS · IPC · USER namespaces'],
      ['Limits', 'cgroup v2 memory & CFS CPU'],
      ['Packets', 'veth pair → bridge → iptables DNAT'],
    ],
  },
];

export function DockerHero() {
  const [activeId, setActiveId] = useState('runc');
  const active = PARTS.find((part) => part.id === activeId) ?? PARTS[2];
  const ActiveIcon = active.icon;

  return (
    <div className="dd-figure" aria-label="Interactive container cutaway">
      <div className="dd-figure-head">
        <div>
          <span className="dd-fig-tag">FIG. 01</span>
          <strong>SECTION A–A · WHAT IS A CONTAINER?</strong>
        </div>
        <span className="dd-figure-stamp">KERNEL SHARED</span>
      </div>

      <div className="dd-cutaway">
        <div className="dd-cutaway-zones" aria-hidden="true">
          <span>OPERATOR</span>
          <span>ENGINE</span>
          <span>OCI RUNTIME</span>
          <span>IMAGE + WRITABLE</span>
          <span>LINUX KERNEL</span>
        </div>
        <div className="dd-cutaway-stack" role="group" aria-label="Exploded container layers">
          {PARTS.map((part, index) => {
            const Icon = part.icon;
            const isActive = part.id === active.id;
            return (
              <button
                key={part.id}
                type="button"
                className={`dd-slab dd-slab-${part.id}${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => setActiveId(part.id)}
                style={{ ['--slab-index' as string]: index }}
              >
                <span className="dd-slab-code">{part.code}</span>
                <span className="dd-slab-icon" aria-hidden="true"><Icon className="h-4 w-4" /></span>
                <span className="dd-slab-copy">
                  <strong>{part.label}</strong>
                  <small>{part.zone}</small>
                </span>
                <span className="dd-slab-arrow" aria-hidden="true">
                  {isActive ? <CircleDot className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="dd-figure-readout" aria-live="polite">
        <div className="dd-readout-title">
          <span className="dd-readout-icon" aria-hidden="true"><ActiveIcon className="h-4 w-4" /></span>
          <div>
            <span className="dd-micro">{active.code} / {active.zone}</span>
            <h2>{active.headline}</h2>
          </div>
        </div>
        <p>{active.body}</p>
        <div className="dd-readout-command">
          <span>$</span>
          <code>{active.command}</code>
        </div>
        <dl className="dd-readout-facts">
          {active.facts.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="dd-figure-foot">
        <span><Check className="h-3 w-3" /> Five parts · one process</span>
        <span><HardDrive className="h-3 w-3" /> OCI image + runtime bundle</span>
      </div>
    </div>
  );
}

export default DockerHero;
