'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  CheckCircle2,
  Circle,
  Copy,
  Cpu,
  Database,
  Layers,
  Plus,
  RefreshCcw,
  Server,
  Settings2,
  ShieldAlert,
  Terminal,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { Card, CardContent } from '@/components/visualizers/cloudcosmos/components/ui/card';
import { Slider } from '@/components/visualizers/cloudcosmos/components/ui/slider';
import { Switch } from '@/components/visualizers/cloudcosmos/components/ui/switch';
import { Button } from '@/components/visualizers/cloudcosmos/components/ui/button';
import { ScrollArea } from '@/components/visualizers/cloudcosmos/components/ui/scroll-area';
import { useSimulationStore, type Instance } from '@/components/visualizers/cloudcosmos/store/useSimulationStore';
import { useInterval } from '@/components/visualizers/cloudcosmos/hooks/useInterval';
import {
  AZS,
  LAB_MISSIONS,
  SCENARIOS,
  getScenario,
  shortAz,
  type Az,
  type SimHistoryPoint,
} from '@/components/visualizers/cloudcosmos/lib/cloudSimulation';
import {
  readLabMissions,
  writeLabMissions,
} from '@/components/visualizers/cloudcosmos/lib/progress';
import { cn } from '@/lib/utils';

const TRAFFIC_PRESETS = [10, 40, 75];

export function CloudLabPage() {
  const {
    instances,
    trafficRate,
    autoScalingEnabled,
    cacheEnabled,
    readReplicaEnabled,
    targetCpu,
    maxInstances,
    activeAZs,
    metrics,
    logs,
    history,
    scenario,
    autoScaleEvents,
    tick,
    setTrafficRate,
    toggleAutoScaling,
    toggleCache,
    toggleReadReplica,
    setTargetCpu,
    addInstance,
    removeInstance,
    simulateFailure,
    toggleAZ,
    applyScenario,
    clearLogs,
    reset,
    addLog,
  } = useSimulationStore();

  useInterval(() => {
    tick();
  }, 1000);

  const [completedMissions, setCompletedMissions] = useState<string[]>([]);
  const missionsLoaded = useRef(false);

  useEffect(() => {
    setCompletedMissions(readLabMissions());
    missionsLoaded.current = true;
  }, []);

  const eligibleMissionIds = useMemo(
    () =>
      LAB_MISSIONS.filter((mission) =>
        mission.check({
          instances,
          trafficRate,
          activeAZs,
          autoScalingEnabled,
          cacheEnabled,
          readReplicaEnabled,
          metrics,
          autoScaleEvents,
        }),
      ).map((mission) => mission.id),
    [
      instances,
      trafficRate,
      activeAZs,
      autoScalingEnabled,
      cacheEnabled,
      readReplicaEnabled,
      metrics,
      autoScaleEvents,
    ],
  );

  useEffect(() => {
    if (!missionsLoaded.current) return;
    const fresh = eligibleMissionIds.filter(
      (id) => !completedMissions.includes(id),
    );
    if (fresh.length === 0) return;
    const merged = [...completedMissions, ...fresh];
    setCompletedMissions(merged);
    writeLabMissions(merged);
    for (const id of fresh) {
      const mission = LAB_MISSIONS.find((item) => item.id === id);
      if (mission) {
        addLog(`Mission complete: ${mission.title}`, 'success');
      }
    }
  }, [eligibleMissionIds, completedMissions, addLog]);

  const healthyInstances = instances.filter(
    (instance) => instance.status === 'healthy',
  );
  const scenarioName = scenario ? getScenario(scenario).name : 'Custom run';
  const scenarioDescription = scenario
    ? getScenario(scenario).description
    : 'You changed the controls manually. Pick a scenario to reset to a known state.';
  const activeErrors = metrics.errorRate > 2;

  return (
    <div className="flex w-full flex-col px-4 pb-10 md:px-8 lg:px-12 xl:px-16">
      {/* The lab is a full-height control dashboard with no title bar, so it
          keeps its original layout and exposes the page name to assistive tech. */}
      <h1 className="sr-only">Cloud Lab</h1>

      <div className="flex flex-1 flex-col gap-5 lg:flex-row lg:gap-7">
        {/* Left Control Panel */}
        <aside className="order-2 w-full shrink-0 lg:order-1 lg:w-60 xl:w-64">
          <div className="glass space-y-6 rounded-[2rem] border p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="text-[11px] font-bold uppercase tracking-widest text-foreground">
                  Simulation
                </h2>
              </div>
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[9px] font-bold text-primary">
                {instances.length}/{maxInstances} fleet
              </span>
            </div>

            {/* Scenarios */}
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Scenario
              </div>
              <div
                className="grid grid-cols-2 gap-1.5"
                role="group"
                aria-label="Simulation scenarios"
              >
                {SCENARIOS.map((preset) => {
                  const active = scenario === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyScenario(preset.id)}
                      className={cn(
                        'rounded-xl border px-2 py-2 text-[10px] font-bold transition-colors',
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-muted/20 text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                {scenarioDescription}
              </p>
            </div>

            {/* Traffic */}
            <div className="space-y-3">
              <div className="flex items-end justify-between gap-2">
                <label
                  htmlFor="lab-traffic-load"
                  className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                >
                  Traffic Load
                </label>
                <span className="font-mono text-base font-bold text-primary">
                  {trafficRate} req/s
                </span>
              </div>
              <Slider
                id="lab-traffic-load"
                aria-label="Traffic load in requests per second"
                value={[trafficRate]}
                min={0}
                max={100}
                step={1}
                onValueChange={(val) => setTrafficRate(val[0])}
              />
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono text-[9px] text-muted-foreground">
                  IDLE
                </span>
                <div className="flex gap-1">
                  {TRAFFIC_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      aria-label={`Set traffic to ${preset} requests per second`}
                      onClick={() => setTrafficRate(preset)}
                      className={cn(
                        'rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold transition-colors',
                        trafficRate === preset
                          ? 'border-primary/50 bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[9px] text-muted-foreground">
                  MAX
                </span>
              </div>
            </div>

            {/* Auto Scaling */}
            <div className="space-y-3 rounded-2xl border border-border bg-muted/20 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground">
                    Auto Scaling
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Self-healing + elasticity
                  </p>
                </div>
                <Switch
                  checked={autoScalingEnabled}
                  onCheckedChange={toggleAutoScaling}
                  aria-label="Auto Scaling"
                />
              </div>
              {autoScalingEnabled && (
                <div className="space-y-2 border-t border-dashed border-border pt-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                    <label htmlFor="lab-target-cpu">Target CPU</label>
                    <span className="font-mono text-primary">{targetCpu}%</span>
                  </div>
                  <Slider
                    id="lab-target-cpu"
                    aria-label="Auto Scaling target CPU percent"
                    value={[targetCpu]}
                    min={40}
                    max={85}
                    step={5}
                    onValueChange={(val) => setTargetCpu(val[0])}
                  />
                  <div className="font-mono text-[9px] text-muted-foreground">
                    scale-out events: {autoScaleEvents}
                  </div>
                </div>
              )}
            </div>

            {/* Data tier */}
            <div className="space-y-2 border-t border-dashed border-border pt-4">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Data tier
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/20 px-3 py-2">
                <div>
                  <div className="text-[11px] font-bold text-foreground">
                    Cache (Redis)
                  </div>
                  <div className="text-[9px] text-muted-foreground">
                    lowers latency + DB load
                  </div>
                </div>
                <Switch
                  checked={cacheEnabled}
                  onCheckedChange={toggleCache}
                  aria-label="Enable cache layer"
                />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/20 px-3 py-2">
                <div>
                  <div className="text-[11px] font-bold text-foreground">
                    Read Replica
                  </div>
                  <div className="text-[9px] text-muted-foreground">
                    offloads read traffic
                  </div>
                </div>
                <Switch
                  checked={readReplicaEnabled}
                  onCheckedChange={toggleReadReplica}
                  aria-label="Enable read replica"
                />
              </div>
            </div>

            {/* Infrastructure */}
            <div className="space-y-2.5 border-t border-dashed border-border pt-4">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Infrastructure
              </div>
              <Button
                type="button"
                onClick={() => addInstance()}
                className="h-10 w-full justify-start rounded-xl border border-primary/20 text-xs font-bold"
                variant="outline"
                disabled={instances.length >= maxInstances}
              >
                <Plus className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
                Deploy New Instance
              </Button>

              <div className="grid grid-cols-1 gap-1.5">
                {AZS.map((az) => {
                  const online = activeAZs.includes(az);
                  return (
                    <button
                      key={az}
                      type="button"
                      onClick={() => toggleAZ(az)}
                      aria-pressed={online}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3 py-2 text-[10px] font-bold transition-colors',
                        online
                          ? 'border-primary/20 bg-primary/5 text-primary hover:border-primary/40'
                          : 'cc-border-danger cc-bg-danger cc-status-danger hover:brightness-105',
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            online ? 'cc-dot-ok' : 'cc-dot-danger',
                          )}
                          aria-hidden="true"
                        />
                        {az.toUpperCase()}
                      </span>
                      <span>{online ? 'ONLINE' : 'FAILURE'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              type="button"
              onClick={reset}
              variant="ghost"
              className="h-10 w-full rounded-xl text-xs text-muted-foreground transition-colors hover:bg-destructive/5 hover:text-destructive"
            >
              <RefreshCcw className="mr-2 h-3 w-3" aria-hidden="true" />
              Factory System Reset
            </Button>
          </div>
        </aside>

        {/* Main Viewport */}
        <section
          aria-label="Cloud architecture lab"
          className="glass relative order-1 flex min-h-[540px] flex-1 flex-col overflow-hidden rounded-[2.5rem] border shadow-2xl lg:order-2 lg:min-h-0"
        >
          {/* Blueprint Grid Decor */}
          <div
            className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(hsl(var(--foreground)_/_0.16)_1px,transparent_1px)] [background-size:32px_32px]"
            aria-hidden="true"
          />

          <div className="relative z-30 flex flex-wrap items-center justify-center gap-2 px-4 pt-5">
            <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-3.5 py-1.5 backdrop-blur">
              <span className="h-2 w-2 shrink-0 rounded-full cc-dot-ok" aria-hidden="true" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-foreground">
                Control Plane: Connected
              </span>
            </div>
            <div className="rounded-full border border-border bg-background/70 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground backdrop-blur">
              {scenarioName}
            </div>
            <div
              className={cn(
                'rounded-full border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur',
                activeErrors
                  ? 'cc-border-danger cc-bg-danger cc-status-danger'
                  : 'cc-border-ok cc-bg-ok cc-status-ok',
              )}
            >
              {healthyInstances.length} healthy
            </div>
          </div>

          <div className="relative z-20 flex flex-1 flex-col items-center justify-center p-5 sm:p-8 lg:p-10">
            {/* Load Balancer */}
            <motion.div
              layout
              className="relative z-20 flex flex-col items-center gap-2 rounded-3xl border-2 border-primary/40 bg-background/70 p-5 text-center shadow-2xl backdrop-blur sm:p-6"
            >
              <Activity className="h-8 w-8 text-primary sm:h-9 sm:w-9" aria-hidden="true" />
              <div>
                <div className="text-base font-bold uppercase tracking-tight text-foreground sm:text-lg">
                  Edge Balancer
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                  ELB_V2_PROD
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                  {healthyInstances.length}/{instances.length || 0} targets in rotation
                </div>
              </div>
            </motion.div>

            {/* Traffic Visualization */}
            <div className="pointer-events-none absolute inset-0 z-10">
              <TrafficLines count={healthyInstances.length > 0 ? trafficRate : 0} />
            </div>

            {/* Instance Space */}
            <div className="relative z-20 mt-6 w-full max-w-4xl">
              {instances.length > 0 ? (
                <div className="mx-auto flex max-h-[280px] flex-wrap justify-center gap-3 overflow-y-auto px-1 py-1 sm:max-h-[320px]">
                  <AnimatePresence mode="popLayout">
                    {instances.map((instance) => (
                      <motion.div
                        key={instance.id}
                        layout
                        initial={{ scale: 0.85 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        className="w-full sm:w-[148px]"
                      >
                        <InstanceCard
                          instance={instance}
                          onKill={() => removeInstance(instance.id)}
                          onFail={() => simulateFailure(instance.id)}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="mx-auto max-w-sm rounded-2xl border border-dashed border-border bg-background/60 p-5 text-center">
                  <Server className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-xs font-bold text-foreground">
                    No instances running
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Deploy an instance or restore an Availability Zone to start serving traffic.
                  </p>
                </div>
              )}
            </div>

            {/* Data Tier Strip */}
            <div className="relative z-20 mt-5 flex w-full max-w-3xl flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-2 rounded-2xl border border-primary/25 bg-background/70 px-3 py-2 backdrop-blur">
                <Database className="h-4 w-4 text-primary" aria-hidden="true" />
                <div className="text-left">
                  <div className="text-[10px] font-bold text-foreground">
                    RDS primary
                  </div>
                  <div className="font-mono text-[9px] text-muted-foreground">
                    DB load {metrics.dbLoad}%
                  </div>
                </div>
              </div>
              <div
                className={cn(
                  'flex items-center gap-2 rounded-2xl border px-3 py-2 backdrop-blur',
                  cacheEnabled
                    ? 'cc-border-ok cc-bg-ok'
                    : 'border-dashed border-border bg-background/50',
                )}
              >
                <Zap
                  className={cn(
                    'h-4 w-4',
                    cacheEnabled ? 'cc-status-ok' : 'text-muted-foreground',
                  )}
                  aria-hidden="true"
                />
                <div className="text-left">
                  <div className="text-[10px] font-bold text-foreground">
                    Redis cache
                  </div>
                  <div className="font-mono text-[9px] text-muted-foreground">
                    {cacheEnabled ? 'ON · offloading' : 'OFF'}
                  </div>
                </div>
              </div>
              <div
                className={cn(
                  'flex items-center gap-2 rounded-2xl border px-3 py-2 backdrop-blur',
                  readReplicaEnabled
                    ? 'cc-border-ok cc-bg-ok'
                    : 'border-dashed border-border bg-background/50',
                )}
              >
                <Copy
                  className={cn(
                    'h-4 w-4',
                    readReplicaEnabled ? 'cc-status-ok' : 'text-muted-foreground',
                  )}
                  aria-hidden="true"
                />
                <div className="text-left">
                  <div className="text-[10px] font-bold text-foreground">
                    Read replica
                  </div>
                  <div className="font-mono text-[9px] text-muted-foreground">
                    {readReplicaEnabled ? 'ON · async' : 'OFF'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Status Panel */}
        <aside className="order-3 flex w-full shrink-0 flex-col gap-5 lg:w-60 xl:w-64">
          <div className="glass flex-none space-y-4 rounded-[2rem] border p-4">
            <h2 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
              Telemetry
            </h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-3">
              <MetricItem
                label="Cluster Load"
                value={`${metrics.cpuUtilization}%`}
                status={
                  metrics.cpuUtilization > 85
                    ? 'error'
                    : metrics.cpuUtilization > 65
                      ? 'warning'
                      : 'healthy'
                }
                icon={<Cpu className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricItem
                label="Response Time"
                value={`${metrics.latency}ms`}
                status={
                  metrics.latency > 120
                    ? 'error'
                    : metrics.latency > 50
                      ? 'warning'
                      : 'healthy'
                }
                icon={<Terminal className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricItem
                label="Error Rate"
                value={`${metrics.errorRate.toFixed(1)}%`}
                status={
                  metrics.errorRate > 10
                    ? 'error'
                    : metrics.errorRate > 2
                      ? 'warning'
                      : 'healthy'
                }
                icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
              />
              <MetricItem
                label="Active Sessions"
                value={metrics.activeSessions}
                status="healthy"
                icon={<Users className="h-4 w-4" aria-hidden="true" />}
              />
            </div>

            <div className="border-t border-dashed border-border pt-3">
              <div className="mb-1.5 flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                <span>Cluster load trend</span>
                <span className="font-mono">{history.length} ticks</span>
              </div>
              <TelemetryTrend history={history} />
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-dashed border-border pt-3">
              <div className="rounded-xl border border-border bg-muted/20 p-2 text-center">
                <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  DB load
                </div>
                <div className="font-mono text-sm font-extrabold text-foreground">
                  {metrics.dbLoad}%
                </div>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 p-2 text-center">
                <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  Est. cost
                </div>
                <div className="font-mono text-sm font-extrabold text-primary">
                  ${metrics.costPerHour.toFixed(2)}/h
                </div>
              </div>
            </div>

            {metrics.errorRate > 10 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2 rounded-xl border px-3 py-2 cc-border-danger cc-bg-danger"
              >
                <ShieldAlert className="h-4 w-4 shrink-0 cc-status-danger" aria-hidden="true" />
                <span className="text-[10px] font-bold uppercase cc-status-danger">
                  Error rate {metrics.errorRate.toFixed(1)}%
                </span>
              </motion.div>
            )}
          </div>

          <div className="glass flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-[2rem] border p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
                Control Logs
              </h2>
              <button
                type="button"
                onClick={clearLogs}
                className="rounded-md border border-border px-2 py-0.5 text-[9px] font-bold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                Clear
              </button>
            </div>
            <ScrollArea className="h-[220px] flex-1 pr-2">
              <div className="space-y-1.5">
                {logs.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-3 text-[10px] text-muted-foreground">
                    Log is empty. Change a control to see events.
                  </p>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className={cn(
                        'cc-log-row flex gap-2 rounded-lg px-2 py-1.5 font-mono text-[10px] leading-relaxed',
                        log.type === 'error' && 'cc-log-error',
                        log.type === 'warning' && 'cc-log-warning',
                        log.type === 'success' && 'cc-log-success',
                      )}
                    >
                      <LogTime timestamp={log.timestamp} />
                      <span className="min-w-0 break-words">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </aside>
      </div>

      {/* Guided missions */}
      <section
        aria-labelledby="lab-missions-title"
        className="glass mt-6 rounded-[2rem] border p-5 shadow-sm sm:p-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              Guided missions · saved locally
            </div>
            <h2
              id="lab-missions-title"
              className="mt-1.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Break it on purpose. Prove you can heal it.
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Each mission completes live from the simulation state and stays
              checked on this device.
            </p>
          </div>
          <div className="rounded-full border border-primary/25 bg-primary/5 px-3 py-1.5 font-mono text-[10px] font-bold text-primary">
            {completedMissions.length}/{LAB_MISSIONS.length} complete
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {LAB_MISSIONS.map((mission) => {
            const complete = completedMissions.includes(mission.id);
            return (
              <div
                key={mission.id}
                className={cn(
                  'rounded-2xl border p-4 transition-colors',
                  complete
                    ? 'cc-border-ok cc-bg-ok'
                    : 'border-border bg-background/40',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  {complete ? (
                    <CheckCircle2 className="h-5 w-5 cc-status-ok" aria-hidden="true" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  )}
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider',
                      complete
                        ? 'cc-border-ok cc-status-ok'
                        : 'border-border text-muted-foreground',
                    )}
                  >
                    {complete ? 'Complete' : 'In progress'}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-foreground">
                  {mission.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {mission.description}
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                  <span className="font-bold text-primary">Hint: </span>
                  {mission.hint}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function LogTime({ timestamp }: { timestamp: number }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <span className="shrink-0 text-muted-foreground">
      {mounted
        ? new Date(timestamp).toLocaleTimeString([], {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        : null}
    </span>
  );
}

function InstanceCard({
  instance,
  onKill,
  onFail,
}: {
  instance: Instance;
  onKill: () => void;
  onFail: () => void;
}) {
  const isHealthy = instance.status === 'healthy';
  const isUnhealthy = instance.status === 'unhealthy';
  const isBooting = instance.status === 'initializing';

  return (
    <Card
      className={cn(
        'group relative overflow-hidden rounded-2xl border shadow-lg transition-all',
        isHealthy
          ? 'glass border-primary/20 hover:border-primary/40'
          : isUnhealthy
            ? 'cc-border-danger cc-bg-danger'
            : 'cc-border-warn cc-bg-warn',
      )}
    >
      <CardContent className="space-y-3 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="font-mono text-[9px] font-bold uppercase text-muted-foreground">
              {instance.id}
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  isHealthy
                    ? 'cc-dot-ok'
                    : isUnhealthy
                      ? 'cc-dot-danger'
                      : 'cc-dot-warn animate-pulse',
                )}
                aria-hidden="true"
              />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-foreground">
                {shortAz(instance.az)}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 gap-1 opacity-80 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={onFail}
              disabled={!isHealthy}
              aria-label={`Inject fault into ${instance.id}`}
              title="Inject fault"
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground disabled:opacity-30"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onKill}
              aria-label={`Terminate ${instance.id}`}
              title="Terminate"
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-wider">
          <span
            className={cn(
              isHealthy
                ? 'cc-status-ok'
                : isUnhealthy
                  ? 'cc-status-danger'
                  : 'cc-status-warn',
            )}
          >
            {isHealthy ? 'healthy' : isUnhealthy ? 'unhealthy' : 'booting'}
          </span>
          <span className="font-mono text-muted-foreground">
            {isBooting ? 'warming' : isUnhealthy ? 'drained' : `${instance.az}`}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[9px] font-bold uppercase text-muted-foreground">
            <span>CPU load</span>
            <span className={cn(instance.load > 80 ? 'cc-status-danger' : 'text-primary')}>
              {Math.round(instance.load)}%
            </span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-muted">
            <motion.div
              className={cn(
                'h-full rounded-full',
                isUnhealthy || instance.load > 80
                  ? 'bg-destructive'
                  : 'bg-primary',
              )}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, instance.load)}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MetricItem({
  label,
  value,
  status,
  icon,
}: {
  label: string;
  value: string | number;
  status: 'healthy' | 'warning' | 'error';
  icon: React.ReactNode;
}) {
  const colorClass =
    status === 'error'
      ? 'cc-status-danger'
      : status === 'warning'
        ? 'cc-status-warn'
        : 'text-primary';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {icon} {label}
      </div>
      <div className={cn('font-mono text-2xl font-extrabold tracking-tight', colorClass)}>
        {value}
      </div>
    </div>
  );
}

function TelemetryTrend({ history }: { history: SimHistoryPoint[] }) {
  const source = history.length >= 2 ? history : [...history, ...history];
  const points = source
    .map((point, index) => {
      const x = source.length <= 1 ? 0 : (index / (source.length - 1)) * 100;
      const y = 30 - (Math.min(100, point.cpu) / 100) * 26;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className="h-10 w-full"
      aria-hidden="true"
    >
      <line
        x1="0"
        y1="30"
        x2="100"
        y2="30"
        stroke="hsl(var(--border))"
        strokeWidth="1"
      />
      <polyline
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

function TrafficLines({ count }: { count: number }) {
  if (count <= 0) return null;
  const lines = Math.min(12, Math.max(2, Math.ceil(count / 7)));

  return (
    <svg
      className="h-full w-full opacity-60"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: lines }).map((_, index) => (
        <motion.circle
          key={`in-${index}`}
          r="1.1"
          fill="hsl(var(--primary))"
          initial={{ cy: 12, cx: 30 + index * 3, opacity: 0 }}
          animate={{ cy: 40, cx: 50, opacity: [0, 0.85, 0.55, 0] }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            delay: index * 0.2,
            ease: 'linear',
          }}
        />
      ))}
      {Array.from({ length: lines }).map((_, index) => (
        <motion.circle
          key={`out-${index}`}
          r="1.1"
          fill="hsl(var(--primary))"
          initial={{ cy: 44, cx: 50, opacity: 0 }}
          animate={{
            cy: 68,
            cx: 18 + index * (64 / Math.max(1, lines - 1)),
            opacity: [0, 0.85, 0.55, 0],
          }}
          transition={{
            duration: 2.1,
            repeat: Infinity,
            delay: index * 0.16,
            ease: 'linear',
          }}
        />
      ))}
    </svg>
  );
}

export default CloudLabPage;
