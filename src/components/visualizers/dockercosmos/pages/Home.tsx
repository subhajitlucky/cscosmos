'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CircleCheck,
  Compass,
  Container,
  FlaskConical,
  Layers,
  Terminal,
  Workflow,
} from 'lucide-react';
import {
  DOCKER_PHASE_TOPICS,
  DOCKER_PHASES,
  DOCKER_TOPICS,
} from '../data/topics';
import { DOCKER_PROBLEMS } from '../data/problems';
import { DOCKER_FLASHCARDS } from '../data/flashcards';
import { DOCKER_CHEATSHEET_COUNT } from '../data/cheatsheet';
import { DockerHero } from '../components/DockerHero';
import { DockerCliPlayground } from '../components/DockerCliPlayground';

const BASE = '/devops/dockercosmos';

const APPENDIX = [
  { href: `${BASE}/learn`, code: 'A.01', title: 'Guided manual', copy: 'Four chapters, twelve plates, local review log and QA sign-offs.', icon: Compass },
  { href: `${BASE}/concepts`, code: 'A.02', title: 'Parts index', copy: 'Every dossier as a numbered spec plate with live models.', icon: BookOpen },
  { href: `${BASE}/labs`, code: 'A.03', title: 'Test bays', copy: 'Five safe benches: namespaces, OverlayFS, cgroups, BuildKit, CLI.', icon: FlaskConical },
  { href: `${BASE}/problems`, code: 'A.04', title: 'Breakdown tickets', copy: 'Twelve production failures with evidence-first diagnoses.', icon: CircleCheck },
  { href: `${BASE}/flashcards`, code: 'A.05', title: 'Cargo tag cards', copy: 'Twelve recall cards; flip with Enter or Space.', icon: BookMarked },
  { href: `${BASE}/cheatsheet`, code: 'A.06', title: 'Ops recipes', copy: `${DOCKER_CHEATSHEET_COUNT} copy-ready Docker commands with field notes.`, icon: Terminal },
  { href: `${BASE}/playground`, code: 'A.07', title: 'Docker CLI bench', copy: 'Simulated daemon responses in a real terminal layout.', icon: Terminal },
  { href: `${BASE}/k8s-lab`, code: 'A.08', title: 'Kubernetes bridge', copy: 'Pod, Service, Ingress and CNI visualizers in the K8sCosmos bridge.', icon: Workflow },
];

export default function Home() {
  return (
    <div className="dd-home">
      <section className="dd-hero">
        <div className="dd-blueprint-bg" aria-hidden="true" />
        <div className="dd-container dd-hero-grid">
          <div className="dd-hero-copy">
            <div className="dd-hero-meta">
              <span>DRY DOCK · FIELD MANUAL</span>
              <span>EDITION 2026.12</span>
              <span>{DOCKER_TOPICS.length} PLATES</span>
            </div>
            <p className="dd-kicker">Docker &amp; Linux containers · engine teardown</p>
            <h1 className="dd-h1">
              A container is a{' '}
              <span>promise the kernel</span>{' '}
              keeps.
            </h1>
            <p className="dd-lede">
              Walk one <code>docker run</code> from CLI to kernel. See what namespaces hide, what
              cgroups enforce, where OverlayFS writes, how bridge packets move, and why exit 137 is
              the start of a diagnosis — not the end.
            </p>
            <div className="dd-actions">
              <Link href={`${BASE}/learn`} className="dd-btn dd-btn-orange dd-btn-lg">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Open the manual
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={`${BASE}/labs`} className="dd-btn dd-btn-ghost dd-btn-lg">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Enter the test bays
              </Link>
            </div>
            <dl className="dd-hero-specs">
              <div><dt>Teardown plates</dt><dd>{DOCKER_TOPICS.length}</dd></div>
              <div><dt>Systems</dt><dd>{DOCKER_PHASES.length}</dd></div>
              <div><dt>Breakdown tickets</dt><dd>{DOCKER_PROBLEMS.length}</dd></div>
              <div><dt>Recall cards</dt><dd>{DOCKER_FLASHCARDS.length}</dd></div>
            </dl>
          </div>
          <div className="dd-hero-figure">
            <DockerHero />
          </div>
        </div>
      </section>

      <section className="dd-container dd-chapters">
        <div className="dd-section-head">
          <div>
            <p className="dd-kicker">Contents · four systems</p>
            <h2 className="dd-h2">Read the engine like a schematic.</h2>
          </div>
          <p className="dd-section-note">
            Twelve plates in reading order. Every plate pairs a mechanism, a real artifact, a live
            model, a failure signature, and an acceptance check.
          </p>
        </div>

        <div className="dd-chapter-list">
          {DOCKER_PHASE_TOPICS.map(({ phase, topics }, index) => (
            <article key={phase.id} className="dd-chapter">
              <div className="dd-chapter-index">
                <span>CH</span>
                <strong>{phase.number}</strong>
              </div>
              <div className="dd-chapter-main">
                <div className="dd-chapter-title-row">
                  <div>
                    <span className="dd-micro">{phase.kicker}</span>
                    <h3>{phase.name}</h3>
                  </div>
                  <span className="dd-chapter-meta">{topics.length} plates · {topics.reduce((sum, item) => sum + item.minutes, 0)} min</span>
                </div>
                <p>{phase.summary}</p>
                <div className="dd-chapter-plates">
                  {topics.map((topic) => (
                    <Link key={topic.id} href={`${BASE}/concepts/${topic.id}`}>
                      <span>{String(topic.number).padStart(2, '0')}</span>
                      {topic.title}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="dd-chapter-link">
                <Link href={`${BASE}/learn#chapter-${phase.id}`} className="dd-btn dd-btn-outline">
                  Chapter {phase.number} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="dd-dark-band">
        <div className="dd-container dd-bench">
          <div className="dd-bench-copy">
            <p className="dd-kicker">FIG. 02 · ENGINE BENCH</p>
            <h2 className="dd-h2">Evidence before action.</h2>
            <p>
              This is the same terminal used in the Docker CLI test bay. Presets cover{' '}
              <code>docker ps -a</code>, <code>docker inspect db</code>, <code>docker logs</code>,{' '}
              <code>docker stats</code>, networks, images, volumes, and cleanup — safe to run, no
              daemon attached.
            </p>
            <ul className="dd-check-list">
              <li>Read container state, exit codes, mounts, and OOM status.</li>
              <li>Compare declared memory limits with live usage.</li>
              <li>Separate image bloat from layer-cache mistakes.</li>
              <li>Inspect network and volume layout without changing anything.</li>
            </ul>
            <div className="dd-actions">
              <Link href={`${BASE}/playground`} className="dd-btn dd-btn-orange">
                <Terminal className="h-4 w-4" aria-hidden="true" /> Open CLI bench
              </Link>
              <Link href={`${BASE}/problems`} className="dd-btn dd-btn-ghost">
                Breakdown tickets <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="dd-bench-frame">
            <DockerCliPlayground />
          </div>
        </div>
      </section>

      <section className="dd-container dd-tickets-section">
        <div className="dd-section-head">
          <div>
            <p className="dd-kicker">Breakdown tickets · sample</p>
            <h2 className="dd-h2">Containers fail loudly. Read the evidence.</h2>
          </div>
          <Link href={`${BASE}/problems`} className="dd-btn dd-btn-outline">
            All {DOCKER_PROBLEMS.length} tickets <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="dd-ticket-list">
          {DOCKER_PROBLEMS.slice(0, 4).map((problem) => (
            <Link key={problem.id} href={`${BASE}/problems/${problem.id}`} className="dd-ticket-row">
              <span className="dd-ticket-id">#{String(problem.number).padStart(2, '0')}</span>
              <div className="dd-ticket-copy">
                <div className="dd-ticket-meta">
                  <span>{problem.category}</span>
                  <span>{problem.difficulty}</span>
                  <span>{problem.minutes} min</span>
                </div>
                <strong>{problem.title}</strong>
                <p>{problem.situation}</p>
              </div>
              <span className="dd-ticket-arrow"><ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dd-container dd-appendix">
        <div className="dd-section-head">
          <div>
            <p className="dd-kicker">Appendix · every surface</p>
            <h2 className="dd-h2">The rest of the manual.</h2>
          </div>
        </div>
        <div className="dd-appendix-grid">
          {APPENDIX.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="dd-appendix-row">
                <span className="dd-appendix-code">{item.code}</span>
                <Icon className="h-4 w-4" aria-hidden="true" />
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.copy}</p>
                </div>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="dd-closing">
        <div className="dd-container dd-closing-inner">
          <div>
            <span className="dd-micro"><Container className="h-3.5 w-3.5" /> End of front matter</span>
            <h2 className="dd-h2">Start with plate 01: the isolation illusion.</h2>
          </div>
          <div className="dd-actions">
            <Link href={`${BASE}/concepts/linux-namespaces-isolation`} className="dd-btn dd-btn-orange dd-btn-lg">
              <Layers className="h-4 w-4" aria-hidden="true" /> Open plate 01
            </Link>
            <Link href={`${BASE}/learn`} className="dd-btn dd-btn-ghost dd-btn-lg">
              Guided manual
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
