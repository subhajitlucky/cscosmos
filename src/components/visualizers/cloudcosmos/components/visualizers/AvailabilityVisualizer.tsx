'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Database,
  Globe,
  Server,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Mode = 'ha' | 'multi-az' | 'fault-tolerance' | 'multi-region' | 'dr';

interface Props {
  mode: Mode;
}

const ZONE_CONFIG: Partial<
  Record<
    Mode,
    {
      zones: string[];
      title: string;
      healthyNote: string;
      failureNote: string;
      dbLabel: string;
    }
  >
> = {
  ha: {
    zones: ['us-east-1a', 'us-east-1b'],
    title: 'Active-passive across 2 AZs',
    healthyNote:
      'App nodes run in both AZs and the database keeps a standby in the second AZ.',
    failureNote:
      'Failover promotes the standby. Clients retry and service resumes after a brief interruption.',
    dbLabel: 'RDS standby',
  },
  'multi-az': {
    zones: ['us-east-1a', 'us-east-1b', 'us-east-1c'],
    title: 'Multi-AZ production layout',
    healthyNote:
      'ALB spans every AZ, the app fleet is evenly spread, and RDS has a synchronous standby.',
    failureNote:
      'Traffic drains to healthy AZs and RDS automatically fails over to its synchronous standby.',
    dbLabel: 'RDS Multi-AZ',
  },
  'fault-tolerance': {
    zones: ['us-east-1a', 'us-east-1b', 'us-east-1c'],
    title: 'Active-active fault tolerance',
    healthyNote:
      'Every zone serves live traffic with headroom, so losing a zone leaves capacity behind.',
    failureNote:
      'No interruption: the remaining active zones absorb traffic immediately with pre-provisioned headroom.',
    dbLabel: 'Replicated store',
  },
};

function shortZone(zone: string): string {
  const last = zone.split('-').pop() ?? zone;
  return `AZ ${last.toUpperCase()}`;
}

export function AvailabilityVisualizer({ mode }: Props) {
  if (mode === 'multi-region') return <MultiRegionModel />;
  if (mode === 'dr') return <DrModel />;
  return <ZoneModel mode={mode} />;
}

function ZoneModel({ mode }: { mode: 'ha' | 'multi-az' | 'fault-tolerance' }) {
  const config = ZONE_CONFIG[mode]!;
  const [failedZone, setFailedZone] = useState<string | null>(null);
  const healthyZones = config.zones.filter((zone) => zone !== failedZone);
  const primaryDbZone =
    failedZone === config.zones[0] ? config.zones[1] : config.zones[0];

  const toggle = (zone: string) => {
    setFailedZone((current) => (current === zone ? null : zone));
  };

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {config.title}
        </span>
        <span
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider',
            failedZone
              ? 'cc-border-warn cc-status-warn cc-bg-warn'
              : 'cc-border-ok cc-status-ok cc-bg-ok',
          )}
        >
          {failedZone ? (
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          )}
          {failedZone ? `${shortZone(failedZone)} offline` : 'All zones healthy'}
        </span>
      </div>

      <div className="grid gap-2 rounded-3xl border border-border bg-muted/20 p-3 sm:grid-cols-3">
        {config.zones.map((zone, index) => {
          const failed = zone === failedZone;
          const isPrimaryDb = zone === primaryDbZone;
          return (
            <div
              key={zone}
              className={cn(
                'rounded-2xl border-2 p-3 transition-all',
                failed
                  ? 'cc-border-danger cc-bg-danger'
                  : 'border-primary/25 bg-background/60',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-foreground">
                  {shortZone(zone)}
                </span>
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    failed
                      ? 'cc-dot-danger'
                      : 'cc-dot-ok',
                  )}
                />
              </div>

              <div className="mt-3 space-y-2">
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-2 py-1.5 text-[10px] font-bold',
                    failed
                      ? 'border-destructive/30 text-destructive'
                      : 'border-border text-foreground',
                  )}
                >
                  <Server className="h-3.5 w-3.5" aria-hidden="true" />
                  {failed ? 'instance unreachable' : 'app instances healthy'}
                </div>
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-2 py-1.5 text-[10px] font-bold',
                    failed && mode !== 'fault-tolerance'
                      ? 'border-destructive/30 text-destructive'
                      : isPrimaryDb && mode !== 'fault-tolerance'
                        ? 'border-primary/30 bg-primary/5 text-primary'
                        : 'border-border text-muted-foreground',
                  )}
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  {mode === 'fault-tolerance'
                    ? failed
                      ? 'replica unreachable'
                      : 'active replica'
                    : isPrimaryDb
                      ? 'primary writer'
                      : config.dbLabel}
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggle(zone)}
                className={cn(
                  'mt-3 w-full rounded-xl border px-2 py-1.5 text-[10px] font-bold transition-colors',
                  failed
                    ? 'cc-border-ok cc-status-ok hover:bg-primary/5'
                    : 'cc-border-danger cc-status-danger hover:bg-destructive/5',
                )}
              >
                {failed ? 'Restore zone' : 'Simulate AZ failure'}
              </button>
              <div className="mt-1.5 text-center text-[9px] text-muted-foreground">
                {failed
                  ? 'health checks failing'
                  : failedZone
                    ? 'absorbing rerouted traffic'
                    : index === 0
                      ? 'serving share of traffic'
                      : 'serving traffic'}
              </div>
            </div>
          );
        })}
      </div>

      <p
        className="flex items-start gap-2 rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        {failedZone
          ? `${config.failureNote} ${healthyZones.length} healthy zone${healthyZones.length === 1 ? '' : 's'} still serving.`
          : config.healthyNote}
      </p>
    </div>
  );
}

function MultiRegionModel() {
  const [failedRegion, setFailedRegion] = useState<string | null>(null);
  const regions = [
    { id: 'us-east-1', label: 'US-East', city: 'N. Virginia', latency: '18 ms' },
    { id: 'eu-west-1', label: 'EU-West', city: 'Ireland', latency: '120 ms' },
  ];

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Route 53 latency routing
        </span>
        <span
          className={cn(
            'rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider',
            failedRegion
              ? 'cc-border-warn cc-status-warn cc-bg-warn'
              : 'cc-border-ok cc-status-ok cc-bg-ok',
          )}
        >
          {failedRegion ? 'Regional failover' : 'Both Regions healthy'}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {regions.map((region) => {
          const failed = failedRegion === region.id;
          const serving = !failed;
          return (
            <div
              key={region.id}
              className={cn(
                'rounded-2xl border-2 p-3 transition-all',
                failed
                  ? 'cc-border-danger cc-bg-danger'
                  : 'border-primary/30 bg-primary/5',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-foreground">
                    {region.label}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {region.city}
                  </div>
                </div>
                <span
                  className={cn(
                    'h-2.5 w-2.5 rounded-full',
                    serving ? 'cc-dot-ok' : 'cc-dot-danger',
                  )}
                />
              </div>
              <div className="mt-3 space-y-1.5 font-mono text-[10px] text-muted-foreground">
                <div className="flex justify-between">
                  <span>local latency</span>
                  <span className="font-bold text-foreground">{region.latency}</span>
                </div>
                <div className="flex justify-between">
                  <span>traffic</span>
                  <span
                    className={cn(
                      'font-bold',
                      serving ? 'text-primary' : 'cc-status-danger',
                    )}
                  >
                    {failed ? '0% · offline' : failedRegion ? '100%' : '~50%'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>database</span>
                  <span className="font-bold text-foreground">
                    {failed ? 'unavailable' : failedRegion ? 'promoted' : 'active replica'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFailedRegion((current) =>
                    current === region.id ? null : region.id,
                  )
                }
                className={cn(
                  'mt-3 w-full rounded-xl border px-2 py-1.5 text-[10px] font-bold transition-colors',
                  failed
                    ? 'cc-border-ok cc-status-ok hover:bg-primary/5'
                    : 'cc-border-danger cc-status-danger hover:bg-destructive/5',
                )}
              >
                {failed ? 'Restore Region' : 'Simulate regional outage'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border px-3 py-2 text-[10px] text-muted-foreground">
        <ArrowLeftRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Asynchronous data replication · RPO measured in seconds
      </div>

      <p
        className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {failedRegion
          ? 'Route 53 health checks remove the failed Region and send 100% of traffic to the healthy one. Global users now pay cross-ocean latency, and writes must converge despite replication lag.'
          : 'Users route to the closest healthy Region. Each Region keeps a live copy of the app and replicated data — active-active is powerful, but consistency becomes a design problem.'}
      </p>
    </div>
  );
}

const DR_STRATEGIES = [
  {
    id: 'backup',
    name: 'Backup & Restore',
    rto: '4–8 hours',
    rpo: '12–24 hours',
    recovery: 20,
    cost: 20,
    note: 'Cross-Region snapshots and templates only. Cheapest option; slowest to rebuild.',
  },
  {
    id: 'pilot',
    name: 'Pilot Light',
    rto: '30–60 min',
    rpo: '5–15 min',
    recovery: 45,
    cost: 45,
    note: 'Core data is replicated and infrastructure is ready to launch from templates.',
  },
  {
    id: 'warm',
    name: 'Warm Standby',
    rto: '5–15 min',
    rpo: '1–5 min',
    recovery: 75,
    cost: 75,
    note: 'A scaled-down but fully live copy runs in a second Region and scales on failover.',
  },
  {
    id: 'multi',
    name: 'Multi-Site Active',
    rto: 'Near zero',
    rpo: 'Near zero',
    recovery: 100,
    cost: 100,
    note: 'Full active-active capacity in multiple Regions. Fastest recovery, highest run rate.',
  },
];

function DrModel() {
  const [selected, setSelected] = useState('warm');
  const strategy =
    DR_STRATEGIES.find((item) => item.id === selected) ?? DR_STRATEGIES[0];

  return (
    <div className="flex w-full flex-col gap-4">
      <div
        className="grid gap-2 sm:grid-cols-2"
        role="group"
        aria-label="Disaster recovery strategy"
      >
        {DR_STRATEGIES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            className={cn(
              'rounded-2xl border px-3 py-2 text-left text-[10px] font-bold transition-colors',
              selected === item.id
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground',
            )}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-border bg-muted/25 p-3">
          <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            <Timer className="h-3 w-3" aria-hidden="true" /> RTO
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-primary">
            {strategy.rto}
          </div>
          <div className="text-[9px] text-muted-foreground">time to recover</div>
        </div>
        <div className="rounded-2xl border border-border bg-muted/25 p-3">
          <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            <Database className="h-3 w-3" aria-hidden="true" /> RPO
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-primary">
            {strategy.rpo}
          </div>
          <div className="text-[9px] text-muted-foreground">max data loss</div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-muted/20 p-3">
        <Bar label="Recovery speed" value={strategy.recovery} />
        <Bar label="Run-rate cost" value={strategy.cost} />
      </div>

      <p
        className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {strategy.note}
      </p>
    </div>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[10px] font-bold text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono">{value}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
