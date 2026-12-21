'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookMarked,
  BookOpen,
  Box,
  CircleCheck,
  Compass,
  Container,
  Cpu,
  FlaskConical,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Network,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
} from 'lucide-react';
import {
  DOCKER_PHASE_TOPICS,
  DOCKER_PHASES,
  DOCKER_TOPICS,
  type DockerPhaseId,
} from '../data/topics';
import { DOCKER_PROBLEMS } from '../data/problems';

const ENGINE_STAGES = [
  {
    name: 'docker CLI',
    command: 'docker run -d -p 127.0.0.1:8080:8080 payments-api:v1.8.0',
    icon: Terminal,
    role: 'Parses flags, builds the API request, and sends it to dockerd over /var/run/docker.sock.',
    evidence: 'Client request → Unix socket',
  },
  {
    name: 'dockerd',
    command: 'POST /containers/create + /start',
    icon: Box,
    role: 'Resolves image, networks, volumes, and container config; delegates runtime work to containerd.',
    evidence: 'Image · network · volume decisions',
  },
  {
    name: 'containerd',
    command: 'ctr -n moby tasks ls',
    icon: Layers,
    role: 'Pulls OCI content, prepares the snapshot/rootfs, writes the OCI runtime bundle, and starts a shim.',
    evidence: 'Content store · snapshot · task',
  },
  {
    name: 'runc',
    command: 'runc run <bundle-id>',
    icon: KeyRound,
    role: 'Creates namespaces and cgroups, mounts OverlayFS, applies seccomp/capabilities, and execs PID 1.',
    evidence: 'clone / unshare · cgroup files · mounts',
  },
  {
    name: 'Linux kernel',
    command: 'PID 1: node server.js listening on :8080',
    icon: Cpu,
    role: 'Isolates process/network/filesystem views, enforces limits, forwards packets through bridge/veth/NAT, and sends signals.',
    evidence: 'Namespaces · cgroups v2 · OverlayFS · iptables',
  },
];

const PHASE_ICONS: Record<DockerPhaseId, React.ComponentType<{ className?: string }>> = {
  engine: Cpu,
  layers: HardDrive,
  networks: Network,
  operations: Activity,
};

const SURFACES = [
  {
    href: '/dockercosmos/learn',
    icon: Compass,
    title: 'Engine path',
    copy: 'Four phases, 12 dossiers, a local review log, and a gate check before you move on.',
    cta: 'Follow the path',
  },
  {
    href: '/dockercosmos/concepts',
    icon: BookOpen,
    title: 'Concept dossiers',
    copy: 'Searchable container catalog from namespaces and cgroups to OverlayFS, OCI, networking, hardening, and Compose.',
    cta: 'Browse 12 dossiers',
  },
  {
    href: '/dockercosmos/labs',
    icon: FlaskConical,
    title: 'Container labs',
    copy: 'Hands-on labs for namespaces, OverlayFS copy-up, cgroups/OOM, BuildKit cache, and the Docker CLI sandbox.',
    cta: 'Open labs',
  },
  {
    href: '/dockercosmos/problems',
    icon: CircleCheck,
    title: 'Incident docket',
    copy: '12 production-style failures: exit 137, broken DNS, lost volumes, privileged containers, and Compose races.',
    cta: 'Diagnose incidents',
  },
  {
    href: '/dockercosmos/cheatsheet',
    icon: BookMarked,
    title: 'Ops recipes',
    copy: 'Copy-ready commands for limits, inspection, volumes, networks, hardening, logs, and safe cleanup.',
    cta: 'Open command deck',
  },
  {
    href: '/dockercosmos/k8s-lab',
    icon: Workflow,
    title: 'Kubernetes bridge',
    copy: 'The old K8s networking visualizers remain as a clearly labeled bridge into the separate K8sCosmos topic.',
    cta: 'Cross the bridge',
  },
];

const STUDY_LOOP = [
  {
    number: '01',
    title: 'Trace the engine',
    copy: 'Click through the five runtime stages on the live panel and see where a Docker command becomes a Linux process.',
  },
  {
    number: '02',
    title: 'Read the dossier',
    copy: 'Every dossier pairs a real artifact (Dockerfile, cgroups files, compose.yaml) with an interactive model and quick check.',
  },
  {
    number: '03',
    title: 'Break it in a lab',
    copy: 'Trigger copy-up, OOM, cache eviction, or a bad Compose dependency in labs built around the existing visualizers.',
  },
  {
    number: '04',
    title: 'Work the docket',
    copy: 'Diagnose 12 container incidents with evidence-first reasoning. Solved cases and lab progress stay in this browser.',
  },
];

export default function Home() {
  const [stageIndex, setStageIndex] = useState(1);
  const stage = ENGINE_STAGES[stageIndex];
  const StageIcon = stage.icon;

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.7rem' }}>
      <section className="dc-hero">
        <div className="dc-hero-copy">
          <div className="dc-row">
            <span className="dc-badge dc-badge-primary">
              <Container className="h-3.5 w-3.5" aria-hidden="true" />
              Docker &amp; Containers
            </span>
            <span className="dc-badge">Container Yard · OCI · Linux isolation</span>
          </div>

          <div className="dc-stack" style={{ gap: '0.75rem' }}>
            <p className="dc-kicker">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              DockerCosmos · engine room
            </p>
            <h1 className="dc-h1">
              Master the <span style={{ color: 'var(--dc-primary)' }}>container engine.</span>
            </h1>
            <p className="dc-lede">
              Follow one <code>docker run</code> from CLI to kernel: namespaces and cgroups isolate
              the process, OverlayFS and BuildKit assemble layers, bridge/DNS move packets, and
              signals, Compose, and evidence-first debugging keep it running.
            </p>
          </div>

          <div className="dc-actions">
            <Link href="/dockercosmos/learn" className="dc-btn dc-btn-primary">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Start engine path
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/dockercosmos/labs" className="dc-btn dc-btn-lime">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Open labs
            </Link>
            <Link href="/dockercosmos/concepts" className="dc-btn">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              {DOCKER_TOPICS.length} dossiers
            </Link>
            <Link href="/dockercosmos/problems" className="dc-btn dc-btn-ghost">
              <CircleCheck className="h-4 w-4" aria-hidden="true" />
              {DOCKER_PROBLEMS.length} incidents
            </Link>
          </div>
        </div>

        <aside className="dc-hero-aside" aria-label="Interactive docker run runtime path">
          <div className="dc-between">
            <div>
              <p className="dc-mono-label">Live runtime trace</p>
              <h2 className="dc-h3" style={{ marginTop: '0.2rem' }}>
                What happens on docker run?
              </h2>
            </div>
            <span className="dc-stamp">OCI / runc</span>
          </div>

          <div className="dc-engine-stages" role="group" aria-label="Runtime stages">
            {ENGINE_STAGES.map((item, index) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  type="button"
                  className="dc-engine-stage"
                  aria-pressed={stageIndex === index}
                  onClick={() => setStageIndex(index)}
                >
                  <span className="dc-engine-stage-index">0{index + 1}</span>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="dc-engine-stage-title">{item.name}</span>
                  <span className="dc-mono-label" style={{ marginLeft: 'auto' }}>
                    {item.evidence}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="dc-engine-detail" aria-live="polite">
            <div className="dc-between">
              <strong className="dc-row" style={{ gap: '0.35rem' }}>
                <StageIcon className="h-4 w-4" aria-hidden="true" />
                {stage.name}
              </strong>
              <span className="dc-badge dc-badge-primary">Step 0{stageIndex + 1} / 05</span>
            </div>
            <pre className="dc-evidence" style={{ margin: 0 }}>{stage.command}</pre>
            <p>{stage.role}</p>
          </div>
        </aside>
      </section>

      <section className="dc-stats" aria-label="DockerCosmos facts">
        <div className="dc-stat">
          <div className="dc-stat-value">{DOCKER_TOPICS.length}</div>
          <div className="dc-stat-label">Container dossiers</div>
          <p>Each with its own live model, artifact snippet, failure mode, and quick check.</p>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-value">{DOCKER_PHASES.length}</div>
          <div className="dc-stat-label">Engine phases</div>
          <p>Engine &amp; isolation → layers &amp; storage → networks &amp; hardening → operations.</p>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-value">5</div>
          <div className="dc-stat-label">Hands-on labs</div>
          <p>Namespaces, OverlayFS, cgroups/OOM, BuildKit cache, and Docker CLI sandbox.</p>
        </div>
        <div className="dc-stat">
          <div className="dc-stat-value">{DOCKER_PROBLEMS.length}</div>
          <div className="dc-stat-label">Incident scenarios</div>
          <p>Evidence-first container diagnoses with shared local solved progress.</p>
        </div>
      </section>

      <section className="dc-section">
        <div className="dc-section-head">
          <div>
            <p className="dc-kicker">The engine path</p>
            <h2 className="dc-h2">Four phases from kernel isolation to graceful shutdown</h2>
          </div>
          <Link href="/dockercosmos/learn" className="dc-btn dc-btn-sm">
            Open full path <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="dc-grid-4">
          {DOCKER_PHASE_TOPICS.map(({ phase, topics }) => {
            const Icon = PHASE_ICONS[phase.id];
            return (
              <article key={phase.id} className="dc-card dc-phase-link">
                <span className="dc-row">
                  <span className="dc-badge dc-badge-primary">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {phase.number}
                  </span>
                  <span className="dc-mono-label">{phase.kicker}</span>
                </span>
                <h3 className="dc-h3">
                  <Link href={`/dockercosmos/learn#phase-${phase.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {phase.name}
                  </Link>
                </h3>
                <p className="dc-small dc-muted" style={{ margin: 0 }}>{phase.summary}</p>
                <hr className="dc-divider" />
                <ul className="dc-stack" style={{ gap: '0.35rem', margin: 0, paddingLeft: '1rem' }}>
                  {topics.map((topic) => (
                    <li key={topic.id} className="dc-small">
                      <Link href={`/dockercosmos/concepts/${topic.id}`} className="dc-link">
                        {String(topic.number).padStart(2, '0')} · {topic.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/dockercosmos/learn#phase-${phase.id}`}
                  className="dc-badge dc-badge-teal"
                  style={{ marginTop: 'auto', alignSelf: 'flex-start', textDecoration: 'none' }}
                >
                  {topics.length} dossiers <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="dc-section">
        <div className="dc-section-head">
          <div>
            <p className="dc-kicker">Custody of a container</p>
            <h2 className="dc-h2">Four questions every Docker engineer should answer</h2>
          </div>
        </div>
        <div className="dc-grid-2">
          <div className="dc-layer-card">
            <div className="dc-row">
              <Cpu className="h-4 w-4" aria-hidden="true" />
              <h3 className="dc-h3">What can the process see and consume?</h3>
            </div>
            <p className="dc-small dc-muted" style={{ margin: '0.35rem 0' }}>
              Six namespaces shape visibility; cgroups v2 enforce CPU and memory ceilings. OOM
              killer kills over-limit containers with SIGKILL (exit 137).
            </p>
            <div className="dc-row">
              <Link href="/dockercosmos/concepts/linux-namespaces-isolation" className="dc-link dc-small">Namespaces</Link>
              <Link href="/dockercosmos/concepts/cgroups-v2-resource-limits" className="dc-link dc-small">cgroups v2</Link>
              <Link href="/dockercosmos/concepts/container-runtime-oci" className="dc-link dc-small">OCI runtime</Link>
            </div>
          </div>
          <div className="dc-layer-card layer-teal">
            <div className="dc-row">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <h3 className="dc-h3">What is inside the image and where does data live?</h3>
            </div>
            <p className="dc-small dc-muted" style={{ margin: '0.35rem 0' }}>
              OverlayFS stacks read-only layers under a per-container writable upperdir. Build order
              controls cache; named volumes keep data after removal.
            </p>
            <div className="dc-row">
              <Link href="/dockercosmos/concepts/overlayfs-union-layers" className="dc-link dc-small">OverlayFS</Link>
              <Link href="/dockercosmos/concepts/dockerfile-build-cache" className="dc-link dc-small">Build cache</Link>
              <Link href="/dockercosmos/concepts/container-volumes-storage" className="dc-link dc-small">Volumes</Link>
            </div>
          </div>
          <div className="dc-layer-card layer-lime">
            <div className="dc-row">
              <Network className="h-4 w-4" aria-hidden="true" />
              <h3 className="dc-h3">How do packets move and how locked down is the runtime?</h3>
            </div>
            <p className="dc-small dc-muted" style={{ margin: '0.35rem 0' }}>
              veth pairs attach to a bridge; published ports install iptables DNAT. User-defined
              networks add embedded DNS. Rootless, cap-drop, and seccomp shrink host blast radius.
            </p>
            <div className="dc-row">
              <Link href="/dockercosmos/concepts/docker-networking-bridge-iptables" className="dc-link dc-small">Bridge/NAT</Link>
              <Link href="/dockercosmos/concepts/container-networking-dns" className="dc-link dc-small">Embedded DNS</Link>
              <Link href="/dockercosmos/concepts/container-security-hardening" className="dc-link dc-small">Hardening</Link>
            </div>
          </div>
          <div className="dc-layer-card layer-alert">
            <div className="dc-row">
              <Activity className="h-4 w-4" aria-hidden="true" />
              <h3 className="dc-h3">What happens on stop, crash, or multi-container startup?</h3>
            </div>
            <p className="dc-small dc-muted" style={{ margin: '0.35rem 0' }}>
              PID 1 must forward SIGTERM; Compose needs healthchecks for readiness; debugging starts
              with state, exit code, logs, and inspect before guessing.
            </p>
            <div className="dc-row">
              <Link href="/dockercosmos/concepts/signals-exit-codes" className="dc-link dc-small">Signals</Link>
              <Link href="/dockercosmos/concepts/docker-compose-multicontainer" className="dc-link dc-small">Compose</Link>
              <Link href="/dockercosmos/concepts/container-debugging-observability" className="dc-link dc-small">Debugging</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="dc-section">
        <div className="dc-section-head">
          <div>
            <p className="dc-kicker">Inside the yard</p>
            <h2 className="dc-h2">Choose a working surface</h2>
          </div>
        </div>
        <div className="dc-grid-3">
          {SURFACES.map((surface) => {
            const Icon = surface.icon;
            return (
              <Link key={surface.href} href={surface.href} className="dc-card dc-phase-link">
                <span className="dc-badge dc-badge-primary" style={{ alignSelf: 'flex-start' }}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  Surface
                </span>
                <h3 className="dc-h3">{surface.title}</h3>
                <p className="dc-small dc-muted" style={{ margin: 0 }}>{surface.copy}</p>
                <span className="dc-link dc-small" style={{ marginTop: 'auto', textDecoration: 'none' }}>
                  {surface.cta} <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="dc-section">
        <div className="dc-section-head">
          <div>
            <p className="dc-kicker">How to use this engine</p>
            <h2 className="dc-h2">Read, break, verify, repeat</h2>
          </div>
          <div className="dc-actions">
            <Link href="/dockercosmos/flashcards" className="dc-btn dc-btn-sm">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Flashcard deck
            </Link>
            <Link href="/dockercosmos/cheatsheet" className="dc-btn dc-btn-sm">
              Recipes
            </Link>
          </div>
        </div>
        <ol className="dc-grid-4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {STUDY_LOOP.map((step) => (
            <li key={step.number} className="dc-layer-card">
              <span className="dc-phase-num">{step.number}</span>
              <h3 className="dc-h3" style={{ marginTop: '0.25rem' }}>{step.title}</h3>
              <p className="dc-small dc-muted" style={{ margin: '0.35rem 0 0' }}>{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
