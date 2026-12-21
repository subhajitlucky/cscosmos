'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookMarked,
  Box,
  Check,
  Cpu,
  FlaskConical,
  HardDrive,
  Layers,
  Terminal,
  Workflow,
} from 'lucide-react';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_lab_progress';

const BAYS = [
  { labId: 'namespaces', code: 'B.01', href: `${BASE}/namespaces-lab`, title: 'Namespaces Isolation Bay', copy: 'Compare host and container views across PID, NET, MNT, UTS, IPC, and USER namespaces.', icon: Box, spec: '6 namespace probes' },
  { labId: 'overlayfs', code: 'B.02', href: `${BASE}/overlayfs-lab`, title: 'OverlayFS Copy-on-Write Bay', copy: 'Edit a lowerdir file and watch the kernel copy the whole file into upperdir.', icon: Layers, spec: '3 lower layers + upperdir' },
  { labId: 'cgroups', code: 'B.03', href: `${BASE}/cgroups-lab`, title: 'cgroups v2 & OOM Bay', copy: 'Push past memory.max, trigger the kernel OOM killer, and simulate CFS throttling.', icon: Cpu, spec: '512MB ceiling · exit 137' },
  { labId: 'build-cache', code: 'B.04', href: `${BASE}/build-cache-lab`, title: 'BuildKit Cache Bay', copy: 'Compare single-stage vs multi-stage images and see which layer each edit invalidates.', icon: HardDrive, spec: '1.2GB → 48MB' },
  { labId: 'cli-sandbox', code: 'B.05', href: `${BASE}/playground`, title: 'Docker CLI Bench', copy: 'Run simulated daemon commands: ps, inspect, logs, stats, network, images, volume.', icon: Terminal, spec: 'No host daemon attached' },
];

const TOOLS = [
  { href: `${BASE}/flashcards`, title: 'Cargo tag cards', copy: '12 keyboard-flip recall cards across runtime, storage, networking, signals, and Compose.', icon: BookMarked, code: 'T.01' },
  { href: `${BASE}/cheatsheet`, title: 'Ops recipe wall', copy: '13 copy-ready Docker commands with field notes on limits, volumes, DNS, and cleanup.', icon: Terminal, code: 'T.02' },
  { href: `${BASE}/k8s-lab`, title: 'Kubernetes bridge', copy: 'Pod lifecycle, Service, Ingress and CNI visualizers handed off to K8sCosmos.', icon: Workflow, code: 'T.03' },
];

export default function Labs() {
  const { solved } = usePracticeProgress(STORAGE_KEY);
  const completed = BAYS.filter((bay) => Boolean(solved[bay.labId])).length;

  return (
    <div className="dd-container dd-page">
      <header className="dd-page-head">
        <div>
          <p className="dd-kicker">Test bay floor · 5 live benches</p>
          <h1 className="dd-h1 dd-h1-sm">Break the engine on purpose.</h1>
          <p className="dd-lede">
            Each bay hands you a real kernel or runtime model to push until it reveals its rules:
            namespace walls, copy-up, OOM kills, cache eviction, and the daemon API. Nothing runs on
            your host.
          </p>
        </div>
        <div className="dd-bay-counter">
          <span className="dd-micro">Bays signed off locally</span>
          <strong>{completed}<small> / {BAYS.length}</small></strong>
          <div className="dd-segment-bar" aria-hidden="true">
            {BAYS.map((bay) => <span key={bay.labId} className={solved[bay.labId] ? 'is-on' : ''} />)}
          </div>
        </div>
      </header>

      <section className="dd-bay-list" aria-label="Test bays">
        {BAYS.map((bay) => {
          const Icon = bay.icon;
          const done = Boolean(solved[bay.labId]);
          return (
            <Link key={bay.labId} href={bay.href} className={`dd-bay-row${done ? ' is-done' : ''}`}>
              <span className="dd-bay-code">{bay.code}</span>
              <span className="dd-bay-icon" aria-hidden="true"><Icon className="h-5 w-5" /></span>
              <span className="dd-bay-copy">
                <strong>{bay.title}</strong>
                <p>{bay.copy}</p>
              </span>
              <span className="dd-bay-spec">{bay.spec}</span>
              <span className={`dd-bay-status${done ? ' is-done' : ''}`}>
                {done ? <><Check className="h-3.5 w-3.5" aria-hidden="true" /> Signed off</> : <><FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Open bay</>}
              </span>
              <span className="dd-bay-arrow" aria-hidden="true"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          );
        })}
      </section>

      <section className="dd-tool-row">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link key={tool.href} href={tool.href} className="dd-tool-block">
              <div className="dd-tool-block-top">
                <span className="dd-tool-code">{tool.code}</span>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2>{tool.title}</h2>
              <p>{tool.copy}</p>
              <span className="dd-tool-open">Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
            </Link>
          );
        })}
      </section>

      <section className="dd-next-panel">
        <div>
          <p className="dd-kicker">Hard hat required</p>
          <h2 className="dd-h2">Then read the maintenance tickets.</h2>
          <p>Every lab failure maps to a real breakdown ticket with evidence and a repair.</p>
        </div>
        <div className="dd-actions">
          <Link href={`${BASE}/problems`} className="dd-btn dd-btn-orange">
            Open breakdown tickets <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href={`${BASE}/concepts`} className="dd-btn dd-btn-outline">
            Drawing register
          </Link>
        </div>
      </section>
    </div>
  );
}
