'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Database, Globe, Server, ShieldAlert, Terminal, Users, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

type ScenarioId = 'steady' | 'flash-sale' | 'az-outage';

interface SceneAz {
  name: string;
  instances: number;
  offline?: boolean;
}

interface Scene {
  id: ScenarioId;
  tab: string;
  status: string;
  tone: 'ok' | 'warn' | 'danger';
  p95: string;
  errors: string;
  event: string;
  azs: SceneAz[];
  dots: number;
}

const SCENES: Scene[] = [
  {
    id: 'steady',
    tab: 'Steady state',
    status: 'Traffic stable',
    tone: 'ok',
    p95: '24 ms',
    errors: '0.0%',
    event: 'ASG holding at 3 instances · 0.0% errors',
    azs: [
      { name: 'AZ-1A', instances: 1 },
      { name: 'AZ-1B', instances: 1 },
      { name: 'AZ-1C', instances: 1 },
    ],
    dots: 4,
  },
  {
    id: 'flash-sale',
    tab: 'Flash sale',
    status: 'Traffic surge',
    tone: 'warn',
    p95: '58 ms',
    errors: '0.4%',
    event: 'ASG scale-out: +3 instances launching',
    azs: [
      { name: 'AZ-1A', instances: 2 },
      { name: 'AZ-1B', instances: 2 },
      { name: 'AZ-1C', instances: 2 },
    ],
    dots: 7,
  },
  {
    id: 'az-outage',
    tab: 'AZ outage',
    status: 'AZ-1C offline',
    tone: 'danger',
    p95: '31 ms',
    errors: '0.0%',
    event: 'AZ-1C offline → traffic rerouted to 2 healthy zones',
    azs: [
      { name: 'AZ-1A', instances: 2 },
      { name: 'AZ-1B', instances: 2 },
      { name: 'AZ-1C', instances: 0, offline: true },
    ],
    dots: 5,
  },
];

const NODE_PATHS = {
  az1: { x: 190, y: 280 },
  az2: { x: 400, y: 280 },
  az3: { x: 610, y: 280 },
  rds: { x: 400, y: 385 },
};

export function CloudHeroScene() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('steady');
  const scene = SCENES.find((item) => item.id === scenarioId) ?? SCENES[0];

  return (
    <div className="w-full max-w-5xl">
      <div className="glass relative w-full overflow-hidden rounded-3xl border-2 border-primary/20 shadow-2xl">
        <div className="pointer-events-none absolute inset-0 bg-primary/[0.035]" aria-hidden="true" />
        <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

        <div className="relative h-[360px] w-full sm:h-auto sm:aspect-[16/9]">
          {/* Status pills */}
          <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full border border-primary/25 bg-background/80 px-3 py-1.5 shadow-sm backdrop-blur sm:left-5 sm:top-5">
            <span
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                scene.tone === 'ok'
                  ? 'cc-dot-ok'
                  : scene.tone === 'warn'
                    ? 'cc-dot-warn animate-pulse'
                    : 'cc-dot-danger',
              )}
              aria-hidden="true"
            />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-foreground">
              {scene.status}
            </span>
          </div>

          <div className="absolute right-3 top-3 z-20 hidden items-center gap-3 rounded-full border border-border bg-background/80 px-3 py-1.5 font-mono text-[10px] font-bold text-muted-foreground shadow-sm backdrop-blur sm:flex">
            <span>
              p95 <span className="text-foreground">{scene.p95}</span>
            </span>
            <span className="h-3 w-px bg-border" aria-hidden="true" />
            <span>
              errors <span className="text-foreground">{scene.errors}</span>
            </span>
          </div>

          {/* Connector lines */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 800 450"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <g
              fill="none"
              stroke="hsl(var(--primary) / 0.3)"
              strokeWidth="1.6"
              strokeDasharray="6 7"
            >
              <path d="M 100 225 L 400 150" />
              <path d={`M 400 165 L ${NODE_PATHS.az1.x} 262`} />
              <path d={`M 400 165 L ${NODE_PATHS.az2.x} 262`} />
              <path
                d={`M 400 165 L ${NODE_PATHS.az3.x} 262`}
                stroke={scene.azs[2].offline ? 'hsl(var(--destructive) / 0.25)' : undefined}
              />
              <path
                d={`M ${NODE_PATHS.az1.x} 300 L 380 368`}
                stroke={scene.azs[0].offline ? 'hsl(var(--destructive) / 0.25)' : undefined}
              />
              <path
                d={`M ${NODE_PATHS.az2.x} 300 L 400 368`}
                stroke={scene.azs[1].offline ? 'hsl(var(--destructive) / 0.25)' : undefined}
              />
              <path
                d={`M ${NODE_PATHS.az3.x} 300 L 420 368`}
                stroke={scene.azs[2].offline ? 'hsl(var(--destructive) / 0.25)' : undefined}
              />
            </g>

            {Array.from({ length: scene.dots }).map((_, index) => {
              const target = [
                { x: 190, y: 278 },
                { x: 400, y: 278 },
                { x: scene.azs[2].offline ? 400 : 610, y: 278 },
              ][index % 3];
              return (
                <motion.circle
                  key={`${scene.id}-${index}`}
                  r="3.4"
                  fill="hsl(var(--primary))"
                  initial={{ cx: 100, cy: 225, opacity: 0 }}
                  animate={{
                    cx: [100, 400, target.x],
                    cy: [225, 155, target.y],
                    opacity: [0, 1, 0.85, 0],
                  }}
                  transition={{
                    duration: 2.6,
                    delay: index * 0.35,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              );
            })}
          </svg>

          {/* Client */}
          <div className="absolute left-[4%] top-[50%] z-10 flex -translate-y-1/2 items-center gap-2 rounded-2xl border border-border bg-background/80 p-2 shadow-sm backdrop-blur sm:left-[6%] sm:p-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-8 sm:w-8">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-left">
              <div className="text-[10px] font-bold text-foreground">Users</div>
              <div className="hidden text-[9px] text-muted-foreground sm:block">
                HTTPS requests
              </div>
            </div>
          </div>

          {/* Load balancer */}
          <div className="absolute left-1/2 top-[33%] z-10 w-[132px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-primary/40 bg-background/85 p-2.5 text-center shadow-lg backdrop-blur sm:w-[168px] sm:p-3">
            <div className="flex items-center justify-center gap-2">
              <Activity className="h-4 w-4 text-primary sm:h-5 sm:w-5" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-foreground sm:text-xs">
                Edge Balancer
              </span>
            </div>
            <div className="mt-1 font-mono text-[9px] text-muted-foreground">
              alb · {scene.azs.filter((az) => !az.offline).length} AZs in service
            </div>
          </div>

          {/* AZ nodes */}
          {scene.azs.map((az, index) => {
            const Icon = az.offline ? ShieldAlert : Server;
            return (
              <div
                key={az.name}
                className={cn(
                  'absolute top-[62%] z-10 w-[88px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 bg-background/85 p-2 text-center shadow-sm backdrop-blur transition-all sm:w-[124px] sm:p-2.5',
                  index === 0 && 'left-[23%]',
                  index === 1 && 'left-1/2',
                  index === 2 && 'left-[77%]',
                  az.offline
                    ? 'cc-border-danger cc-bg-danger'
                    : 'border-primary/30',
                )}
              >
                <Icon
                  className={cn(
                    'mx-auto h-4 w-4 sm:h-5 sm:w-5',
                    az.offline ? 'cc-status-danger' : 'text-primary',
                  )}
                  aria-hidden="true"
                />
                <div className="mt-1 font-mono text-[9px] font-bold text-foreground sm:text-[10px]">
                  {az.name}
                </div>
                <div
                  className={cn(
                    'text-[8px] font-semibold sm:text-[9px]',
                    az.offline ? 'cc-status-danger' : 'text-muted-foreground',
                  )}
                >
                  {az.offline ? 'OFFLINE' : `${az.instances} instance${az.instances === 1 ? '' : 's'}`}
                </div>
              </div>
            );
          })}

          {/* Data tier */}
          <div className="absolute left-1/2 top-[80%] z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-2xl border border-primary/25 bg-background/85 px-3 py-2 shadow-sm backdrop-blur">
            <Database className="h-4 w-4 text-primary" aria-hidden="true" />
            <div className="text-left">
              <div className="text-[10px] font-bold text-foreground">RDS primary</div>
              <div className="hidden font-mono text-[9px] text-muted-foreground sm:block">
                Multi-AZ standby ready
              </div>
            </div>
          </div>

          {/* Event readout */}
          <div className="absolute inset-x-3 bottom-2 z-20 sm:inset-x-auto sm:bottom-4 sm:right-4">
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl border bg-background/85 px-3 py-1.5 shadow-sm backdrop-blur sm:max-w-[320px]',
                scene.tone === 'danger'
                  ? 'cc-border-danger'
                  : 'border-primary/25',
              )}
            >
              {scene.tone === 'danger' ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 cc-status-danger" aria-hidden="true" />
              ) : scene.tone === 'warn' ? (
                <Terminal className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Zap className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              )}
              <span className="truncate font-mono text-[9px] font-bold uppercase tracking-wider text-foreground sm:text-[10px]">
                {scene.event}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="mr-1 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          <Globe className="h-3.5 w-3.5" aria-hidden="true" /> Preview
        </span>
        {SCENES.map((item) => {
          const active = item.id === scenarioId;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setScenarioId(item.id)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all',
                active
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                  : 'glass border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
              )}
            >
              {item.tab}
            </button>
          );
        })}
      </div>
    </div>
  );
}
