'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookMarked,
  Box,
  CircleCheck,
  Container,
  Cpu,
  FlaskConical,
  HardDrive,
  Layers,
  Network,
  Terminal,
  Workflow,
} from 'lucide-react';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'dockercosmos_lab_progress';

const DOCKER_LABS = [
  {
    labId: 'namespaces',
    href: '/dockercosmos/namespaces-lab',
    title: 'Linux Namespaces Isolation Lab',
    copy: 'Inspect PID, NET, MNT, UTS, IPC, and USER namespace boundaries side-by-side with the host kernel view.',
    icon: Box,
    badge: 'Engine',
  },
  {
    labId: 'overlayfs',
    href: '/dockercosmos/overlayfs-lab',
    title: 'OverlayFS Layer & Copy-on-Write Lab',
    copy: 'Edit a file from a read-only image layer and watch it copy up into the container upperdir.',
    icon: Layers,
    badge: 'Layers',
  },
  {
    labId: 'cgroups',
    href: '/dockercosmos/cgroups-lab',
    title: 'cgroups v2 & OOM Killer Lab',
    copy: 'Push a container past memory.max, trigger the OOM killer, and simulate CFS CPU throttling.',
    icon: Cpu,
    badge: 'Limits',
  },
  {
    labId: 'build-cache',
    href: '/dockercosmos/build-cache-lab',
    title: 'BuildKit Multi-Stage Cache Lab',
    copy: 'Compare single-stage vs multi-stage images and see which Dockerfile layer gets busted by each edit.',
    icon: HardDrive,
    badge: 'Build',
  },
  {
    labId: 'cli-sandbox',
    href: '/dockercosmos/playground',
    title: 'Docker CLI Sandbox',
    copy: 'Simulate docker ps, inspect, logs, stats, network and volume commands without running a real daemon.',
    icon: Terminal,
    badge: 'CLI',
  },
];

export default function Labs() {
  const { solved } = usePracticeProgress(STORAGE_KEY);
  const completed = DOCKER_LABS.filter((lab) => Boolean(solved[lab.labId])).length;

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.3rem' }}>
      <section className="dc-stack" style={{ gap: '0.6rem' }}>
        <div className="dc-row">
          <span className="dc-badge dc-badge-primary">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Container labs
          </span>
          <span className="dc-badge">{completed}/{DOCKER_LABS.length} labs completed locally</span>
        </div>
        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.95rem)' }}>
          Break the engine safely.
        </h1>
        <p className="dc-lede">
          Each lab has an objective, a short sequence to try, and local completion tracking. The
          visualizers are the raw models — push the controls until the kernel reveals its rules.
        </p>
      </section>

      <div className="dc-card-grid">
        {DOCKER_LABS.map((lab) => {
          const Icon = lab.icon;
          const done = Boolean(solved[lab.labId]);
          return (
            <Link key={lab.labId} href={lab.href} className="dc-concept-card">
              <div className="dc-concept-card-top">
                <span className="dc-badge dc-badge-primary">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {lab.badge}
                </span>
                {done ? (
                  <span className="dc-badge dc-badge-teal">
                    <CircleCheck className="h-3 w-3" aria-hidden="true" />
                    Completed
                  </span>
                ) : (
                  <span className="dc-badge">Lab</span>
                )}
              </div>
              <h2>{lab.title}</h2>
              <p>{lab.copy}</p>
              <div className="dc-concept-foot">
                <span>Objective · sequence · reset controls</span>
                <span className="dc-row" style={{ gap: '0.25rem', color: 'var(--dc-primary)' }}>
                  Open lab <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <section className="dc-section">
        <div className="dc-section-head">
          <div>
            <p className="dc-kicker">Tools &amp; bridges</p>
            <h2 className="dc-h2">Recall, recipes, and the Kubernetes handoff</h2>
          </div>
        </div>
        <div className="dc-grid-3">
          <Link href="/dockercosmos/flashcards" className="dc-card dc-phase-link">
            <span className="dc-badge dc-badge-primary" style={{ alignSelf: 'flex-start' }}>
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              Recall
            </span>
            <h3 className="dc-h3">Container interview flashcards</h3>
            <p className="dc-small dc-muted" style={{ margin: 0 }}>
              12 keyboard-friendly cards on namespaces, cgroups, runtime layers, DNS, hardening, signals, and Compose.
            </p>
            <span className="dc-link dc-small" style={{ marginTop: 'auto' }}>Open deck →</span>
          </Link>

          <Link href="/dockercosmos/cheatsheet" className="dc-card dc-phase-link">
            <span className="dc-badge dc-badge-primary" style={{ alignSelf: 'flex-start' }}>
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              Recipes
            </span>
            <h3 className="dc-h3">Docker production recipes</h3>
            <p className="dc-small dc-muted" style={{ margin: 0 }}>
              Copy-ready commands for limits, inspect, volumes, user-defined networks, hardening, and graceful stops.
            </p>
            <span className="dc-link dc-small" style={{ marginTop: 'auto' }}>Open command deck →</span>
          </Link>

          <Link href="/dockercosmos/k8s-lab" className="dc-card dc-phase-link">
            <span className="dc-badge dc-badge-lime" style={{ alignSelf: 'flex-start' }}>
              <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
              Bridge
            </span>
            <h3 className="dc-h3">Kubernetes networking bridge</h3>
            <p className="dc-small dc-muted" style={{ margin: 0 }}>
              Pod lifecycle, Service routing, Ingress, and CNI visualizers preserved as a bridge into the separate K8sCosmos topic.
            </p>
            <span className="dc-link dc-small" style={{ marginTop: 'auto' }}>Cross the bridge →</span>
          </Link>
        </div>
      </section>

      <section className="dc-layer-card layer-teal dc-between">
        <div>
          <p className="dc-mono-label">Kubernetes is its own topic</p>
          <p className="dc-small dc-muted" style={{ margin: '0.3rem 0 0' }}>
            Orchestration, scheduling, probes, and cluster architecture live in K8sCosmos. DockerCosmos stays focused on containers.
          </p>
        </div>
        <Link href="/devops/k8scosmos" className="dc-btn dc-btn-sm">
          <Container className="h-3.5 w-3.5" aria-hidden="true" />
          Open K8sCosmos
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
