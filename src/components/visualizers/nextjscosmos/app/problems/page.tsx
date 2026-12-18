"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Radar,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react"
import {
  EDGE_INCIDENT_CATEGORIES,
  EDGE_INCIDENTS,
  type EdgeIncidentCategory,
} from "@/components/visualizers/nextjscosmos/lib/problems-data"
import { usePracticeProgress } from "@/components/visualizers/shared/usePracticeProgress"

const STORAGE_KEY = "nextjscosmos_incident_progress"

export default function ProblemsPage() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY)
  const [category, setCategory] = useState<"All" | EdgeIncidentCategory>("All")
  const [activeId, setActiveId] = useState(EDGE_INCIDENTS[0].id)
  const [selected, setSelected] = useState<number | null>(null)
  const [verdict, setVerdict] = useState<"idle" | "passed" | "failed">("idle")

  const filtered = useMemo(
    () =>
      EDGE_INCIDENTS.filter(
        (incident) => category === "All" || incident.category === category,
      ),
    [category],
  )

  const active =
    EDGE_INCIDENTS.find((incident) => incident.id === activeId) ?? EDGE_INCIDENTS[0]
  const isSolved = Boolean(solved[active.id])
  const percent = Math.round((solvedCount / EDGE_INCIDENTS.length) * 100)

  const choose = (id: string) => {
    setActiveId(id)
    setSelected(null)
    setVerdict("idle")
  }

  const submit = () => {
    if (selected === null) return
    if (selected === active.answer) {
      setVerdict("passed")
      markSolved(active.id)
    } else {
      setVerdict("failed")
    }
  }

  const nextIncident = () => {
    const index = filtered.findIndex((incident) => incident.id === active.id)
    const next =
      filtered.slice(index + 1).find((incident) => !solved[incident.id]) ??
      filtered.find((incident) => !solved[incident.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)]
    if (next) choose(next.id)
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <section className="relative overflow-hidden border-b border-border bg-muted/30">
        <div className="edge-grid-field pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-40" aria-hidden />
        <div className="container-custom relative py-14 md:py-20">
          <div className="max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="edge-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em]">
                <Radar className="h-3.5 w-3.5" /> Edge incident console
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {EDGE_INCIDENTS.length} production traces
              </span>
            </div>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
              Debug the route tree before deploy.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Twelve App Router incidents covering server/client boundaries, caching, streaming,
              route handlers, Server Actions, and hydration. Read the telemetry, select the fix that
              matches Next.js semantics, and capture the playbook.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/nextjscosmos/concepts"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
              >
                Back to Mastery Path
              </Link>
              <Link
                href="/nextjscosmos/playground"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
              >
                <Terminal className="h-4 w-4 text-primary" />
                Open Playground
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-custom pt-8">
        <div className="grid gap-6 lg:grid-cols-[330px_1fr]">
          <aside className="space-y-4">
            <div className="edge-shell rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Incident queue</span>
                <span className="font-mono text-foreground">
                  {hydrated ? `${solvedCount}/${EDGE_INCIDENTS.length}` : "—"}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${hydrated ? percent : 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Status saved locally</span>
                {solvedCount > 0 && (
                  <button
                    type="button"
                    onClick={resetProgress}
                    className="inline-flex items-center gap-1 font-semibold hover:text-foreground"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["All", ...EDGE_INCIDENT_CATEGORIES] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => {
                    setCategory(item)
                    const first = EDGE_INCIDENTS.find(
                      (incident) => item === "All" || incident.category === item,
                    )
                    if (first) choose(first.id)
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    category === item
                      ? "border-primary bg-muted text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {filtered.map((incident) => {
                const activeItem = incident.id === active.id
                const done = Boolean(solved[incident.id])
                return (
                  <button
                    key={incident.id}
                    type="button"
                    onClick={() => choose(incident.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                      activeItem
                        ? "border-primary bg-muted"
                        : "border-border bg-card hover:border-primary"
                    }`}
                  >
                    <span
                      className={`mt-0.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        incident.severity === "P0"
                          ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          : incident.severity === "P1"
                            ? "border-amber-600/60 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                            : "border-border text-muted-foreground"
                      }`}
                    >
                      {incident.severity}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold leading-snug text-foreground">
                        {incident.title}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                        {incident.category}
                      </span>
                    </span>
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                )
              })}
            </div>
          </aside>

          <article className="edge-shell min-w-0 rounded-3xl p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="edge-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
                <AlertTriangle className="h-3.5 w-3.5" /> {active.severity} · {active.category}
              </span>
              {isSolved && (
                <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Mitigated
                </span>
              )}
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{active.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{active.symptom}</p>

            <div className="edge-console-code mt-5 overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-border px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <span>Telemetry</span>
                <span className="font-mono text-[10px] text-primary">runtime_trace</span>
              </div>
              <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-foreground">
                <code>{active.telemetry}</code>
              </pre>
            </div>

            <fieldset className="mt-6 space-y-3">
              <legend className="text-sm font-semibold text-foreground">{active.prompt}</legend>
              {active.options.map((option, index) => {
                const selectedOption = selected === index
                const passed = verdict === "passed" && selectedOption
                const failed = verdict === "failed" && selectedOption
                return (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                      passed
                        ? "border-emerald-500 bg-emerald-500/10"
                        : failed
                          ? "border-rose-500 bg-rose-500/10"
                          : selectedOption
                            ? "border-primary bg-muted"
                            : "border-border bg-background hover:border-primary"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`edge-${active.id}`}
                      value={index}
                      checked={selectedOption}
                      onChange={() => {
                        setSelected(index)
                        setVerdict("idle")
                      }}
                      className="mt-1 h-4 w-4 accent-[var(--edge-accent)]"
                    />
                    <span className="text-xs leading-relaxed text-foreground sm:text-sm">
                      {option}
                    </span>
                  </label>
                )
              })}
            </fieldset>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={submit}
                disabled={selected === null}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" /> Apply fix
              </button>
              {verdict === "passed" && (
                <button
                  type="button"
                  onClick={nextIncident}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary"
                >
                  Next incident <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {verdict === "failed" && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-foreground"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>
                  That fix would not resolve the telemetry. Check which runtime boundary or cache
                  signal is actually involved, then try again.
                </span>
              </div>
            )}

            {verdict === "passed" && (
              <div
                role="status"
                className="mt-5 space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4"
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Fix verified
                </p>
                <p className="text-sm leading-relaxed text-foreground">{active.explanation}</p>
                <div className="flex items-start gap-2 rounded-xl border border-border bg-background/70 p-3 text-xs leading-relaxed text-muted-foreground">
                  <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>
                    <strong className="text-foreground">Playbook:</strong> {active.playbook}
                  </span>
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  )
}
