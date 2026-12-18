"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Code2,
  Database,
  FlaskConical,
  Layers,
  Radar,
  Route,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
  Zap,
} from "lucide-react"

const ROUTE_SCENARIOS = [
  {
    id: "blog",
    path: "/blog/[slug]",
    file: "app/blog/[slug]/page.tsx",
    mode: "ISR · revalidate after 60s",
    boundary: "Server page → Client <ShareButton />",
    cache: "Full Route Cache + tagged Data Cache",
    trace: ["Request", "Cache HIT", "Stream HTML", "Hydrate island"],
    detail:
      "Shared content is pre-rendered and revalidated on a timer, while the share control is the only client island.",
  },
  {
    id: "checkout",
    path: "/checkout",
    file: "app/checkout/page.tsx",
    mode: "Dynamic SSR per request",
    boundary: "Server shell → Client <PaymentForm />",
    cache: "No-store for cart and pricing reads",
    trace: ["Request", "Read session", "Fetch cart", "Stream HTML"],
    detail:
      "Personal data must never enter a shared cache. The route renders per request and sends only serializable props across the boundary.",
  },
  {
    id: "search",
    path: "/search?q=router",
    file: "app/search/page.tsx",
    mode: "PPR + Suspense streaming",
    boundary: "Static header + async <Results />",
    cache: "Static shell + request-time query",
    trace: ["Instant shell", "Suspense fallback", "Query stream", "Swap results"],
    detail:
      "The shell is ready immediately; the async results component resolves inside its own Suspense boundary without blocking first paint.",
  },
]

const CAPABILITIES = [
  {
    title: "35 App Router concepts",
    href: "/nextjscosmos/concepts",
    icon: BookOpen,
    tag: "Mastery path",
    desc: "Five phases from file-based routing and server/client boundaries to caching, streaming, and Server Actions.",
  },
  {
    title: "12 incident traces",
    href: "/nextjscosmos/problems",
    icon: Radar,
    tag: "New practice console",
    desc: "Diagnose real failures with telemetry: unserializable action returns, cookie prerender errors, prefetch storms, and hydration drift.",
  },
  {
    title: "5 error simulations",
    href: "/nextjscosmos/errors",
    icon: AlertOctagon,
    tag: "Debugger",
    desc: "See hydration mismatches, missing directives, bailouts, and async params violations animate beside their fixes.",
  },
  {
    title: "Interactive playground",
    href: "/nextjscosmos/playground",
    icon: FlaskConical,
    tag: "Workbench",
    desc: "Experiment with routing, rendering, RSC boundaries, and caching visualizers in one workbench.",
  },
]

export default function HomePage() {
  const [scenarioId, setScenarioId] = useState(ROUTE_SCENARIOS[0].id)
  const scenario = ROUTE_SCENARIOS.find((item) => item.id === scenarioId) ?? ROUTE_SCENARIOS[0]

  return (
    <div className="pb-24">
      {/* Hero cockpit */}
      <section className="relative overflow-hidden border-b border-border bg-muted/20">
        <div className="edge-grid-field pointer-events-none absolute inset-y-0 right-0 w-2/3 opacity-50" aria-hidden />
        <div className="container-custom relative py-14 md:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-6">
              <div className="edge-chip inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em]">
                <Sparkles className="h-3.5 w-3.5" />
                Edge cockpit · Next.js App Router engine
              </div>
              <h1 className="text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl md:text-6xl">
                See the route tree
                <br />
                <span className="text-primary">execute in flight.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                Next.js is a routing compiler, a server/client boundary protocol, and a cache system
                working together. This lab turns each layer into an interactive flight instrument:
                route segments, rendering modes, streaming boundaries, and production incidents.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/nextjscosmos/concepts"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                >
                  Open the Mastery Path <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/nextjscosmos/problems"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-bold text-foreground transition-colors hover:border-primary"
                >
                  <Radar className="h-4 w-4 text-primary" />
                  Incident Console
                </Link>
                <Link
                  href="/nextjscosmos/playground"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-bold text-foreground transition-colors hover:border-primary"
                >
                  <Terminal className="h-4 w-4 text-primary" />
                  Playground
                </Link>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary edge-glow-dot" /> 35 concepts
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary edge-glow-dot" /> 12 incidents
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary edge-glow-dot" /> 5 error traces
                </span>
              </div>
            </div>

            {/* Interactive rendering cockpit */}
            <div className="edge-shell relative rounded-3xl p-5 shadow-xl sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  <Route className="h-3.5 w-3.5 text-primary" />
                  Route rendering cockpit
                </div>
                <span className="edge-chip rounded-full px-2.5 py-1 text-[10px] font-bold">
                  LIVE PREVIEW
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {ROUTE_SCENARIOS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={scenarioId === item.id}
                    onClick={() => setScenarioId(item.id)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      scenarioId === item.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground"
                    }`}
                  >
                    {item.path}
                  </button>
                ))}
              </div>

              <div className="edge-readout mt-4 rounded-2xl p-4 text-xs">
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">File</p>
                <p className="mt-1 break-all text-foreground">{scenario.file}</p>
              </div>

              <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-background p-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Rendering
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-foreground">{scenario.mode}</dd>
                </div>
                <div className="rounded-xl border border-border bg-background p-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Boundary
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-foreground">{scenario.boundary}</dd>
                </div>
                <div className="rounded-xl border border-border bg-background p-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Cache
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-foreground">{scenario.cache}</dd>
                </div>
              </dl>

              <div className="mt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Request flight path
                </p>
                <ol className="mt-2 flex flex-wrap items-center gap-2">
                  {scenario.trace.map((step, index) => (
                    <li key={step} className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground">
                        <span className="font-mono text-[10px] text-primary">0{index + 1}</span>
                        {step}
                      </span>
                      {index < scenario.trace.length - 1 && (
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      )}
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {scenario.detail}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four decks */}
      <section className="container-custom py-16 md:py-20">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-primary">
              Flight decks
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              Four ways to interrogate the engine.
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            Start with the ordered concept path, then prove your model against errors, incidents, and
            live visualizers.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className="edge-shell group flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-primary"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="edge-chip rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-foreground group-hover:text-primary">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                  Open deck <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Boundary flight plan */}
      <section className="border-y border-border bg-muted/20">
        <div className="container-custom grid gap-10 py-16 md:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="space-y-4">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-primary">
              Mental model
            </p>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              One route, four decisions.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Every App Router URL resolves through the same sequence of decisions. If you can name
              where each piece runs and what is cached, most Next.js bugs become obvious.
            </p>
            <Link
              href="/nextjscosmos/concepts/server-client-boundary"
              className="inline-flex items-center gap-2 text-sm font-bold text-primary underline-offset-4 hover:underline"
            >
              Study the server/client boundary <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ol className="grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: Route,
                title: "1 · Match the route tree",
                body: "Layouts, templates, route groups, dynamic segments, and intercepting routes decide which files participate.",
              },
              {
                icon: Server,
                title: "2 · Pick the runtime boundary",
                body: "Server Components fetch and render on the server; Client Components add state, effects, and browser APIs.",
              },
              {
                icon: Database,
                title: "3 · Choose cache semantics",
                body: "Static shell, ISR, per-request reads, and tagged revalidation each trade freshness against latency.",
              },
              {
                icon: Zap,
                title: "4 · Stream and reconcile",
                body: "Suspense flushes the shell first, streams async holes, then hydrates client islands with serializable props.",
              },
            ].map((step) => {
              const Icon = step.icon
              return (
                <li key={step.title} className="edge-shell rounded-2xl p-4">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-bold text-foreground">{step.title}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{step.body}</p>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* Practice CTA */}
      <section className="container-custom pt-16 md:pt-20">
        <div className="edge-shell relative overflow-hidden rounded-3xl p-6 sm:p-10">
          <div className="edge-grid-field pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-40" aria-hidden />
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="space-y-3">
              <span className="edge-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em]">
                <ShieldCheck className="h-3.5 w-3.5" /> Production incident console
              </span>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Ready to diagnose a failing route?
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                Work through twelve realistic Next.js incidents with telemetry, multiple-choice fixes,
                and a concrete playbook for each. Progress is stored locally in your browser.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/nextjscosmos/problems"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
                >
                  Enter Incident Console <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/nextjscosmos/errors"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-bold text-foreground hover:border-primary"
                >
                  <AlertOctagon className="h-4 w-4 text-primary" /> Error Debugger
                </Link>
              </div>
            </div>
            <ul className="grid gap-2 text-xs">
              {[
                "Server/client boundary leaks",
                "Cache & revalidation mistakes",
                "Async params and route handlers",
                "Hydration and streaming failures",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-foreground"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}
