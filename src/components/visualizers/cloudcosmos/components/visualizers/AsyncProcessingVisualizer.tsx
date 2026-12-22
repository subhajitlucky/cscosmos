'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Clock, Image, Server, ShieldAlert, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Job {
  id: number;
  status: 'queued' | 'processing' | 'done';
}

export function AsyncProcessingVisualizer() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [workerOnline, setWorkerOnline] = useState(true);
  const [acceptedMessage, setAcceptedMessage] = useState(
    'No jobs yet. Submit an image resize and watch the response return immediately.',
  );
  const nextId = useRef(1);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!workerOnline) return;
      setJobs((current) => {
        const processingIndex = current.findIndex(
          (job) => job.status === 'processing',
        );
        if (processingIndex >= 0) {
          return current.map((job, index) =>
            index === processingIndex
              ? { ...job, status: 'done' as const }
              : job,
          );
        }
        const queuedIndex = current.findIndex((job) => job.status === 'queued');
        if (queuedIndex >= 0) {
          return current.map((job, index) =>
            index === queuedIndex
              ? { ...job, status: 'processing' as const }
              : job,
          );
        }
        return current;
      });
    }, 900);
    return () => clearInterval(interval);
  }, [workerOnline]);

  const submitJob = () => {
    const id = nextId.current;
    nextId.current += 1;
    setJobs((current) => [...current, { id, status: 'queued' as const }].slice(-6));
    setAcceptedMessage(
      `POST /resize → 202 Accepted in 14 ms · job #${id} queued. The browser is free while the worker processes it.`,
    );
  };

  const queued = jobs.filter((job) => job.status === 'queued');
  const processing = jobs.filter((job) => job.status === 'processing');
  const done = jobs.filter((job) => job.status === 'done');

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={submitJob}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-[11px] font-bold text-primary-foreground shadow-sm transition-transform active:scale-95"
        >
          <Image className="h-3.5 w-3.5" aria-hidden="true" /> Submit resize job
        </button>
        <button
          type="button"
          aria-pressed={!workerOnline}
          onClick={() => setWorkerOnline((value) => !value)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[10px] font-bold transition-colors',
            workerOnline
              ? 'border-border text-muted-foreground hover:text-foreground'
              : 'cc-border-warn cc-status-warn cc-bg-warn',
          )}
        >
          {workerOnline ? (
            <Server className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {workerOnline ? 'Worker online' : 'Worker offline'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <PipelineStage
          icon={Bell}
          step="Queue"
          count={queued.length}
          tone={queued.length >= 3 ? 'warn' : 'normal'}
        />
        <PipelineStage
          icon={Clock}
          step="Worker"
          count={processing.length}
          tone={!workerOnline ? 'danger' : 'normal'}
        />
        <PipelineStage
          icon={CheckCircle2}
          step="Done"
          count={done.length}
          tone="ok"
        />
      </div>

      <div className="flex min-h-[66px] items-center gap-2 overflow-x-auto rounded-2xl border border-border bg-muted/25 p-3">
        <Zap className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {jobs.length === 0 ? (
          <span className="text-[11px] text-muted-foreground">
            Queue is empty — submit a job to begin.
          </span>
        ) : (
          jobs.map((job) => (
            <span
              key={job.id}
              className={cn(
                'shrink-0 rounded-lg border px-2 py-1 font-mono text-[10px] font-bold',
                job.status === 'done'
                  ? 'cc-border-ok cc-status-ok cc-bg-ok'
                  : job.status === 'processing'
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground',
              )}
            >
              #{job.id} {job.status}
            </span>
          ))
        )}
      </div>

      <p
        className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {workerOnline
          ? acceptedMessage
          : 'Worker is offline. The API still returns 202 Accepted because the job is buffered in the queue — jobs finish once a worker returns.'}
      </p>
    </div>
  );
}

function PipelineStage({
  icon: Icon,
  step,
  count,
  tone,
}: {
  icon: typeof Bell;
  step: string;
  count: number;
  tone: 'normal' | 'ok' | 'warn' | 'danger';
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-3 text-center',
        tone === 'ok'
          ? 'cc-border-ok cc-bg-ok'
          : tone === 'warn'
            ? 'cc-border-warn cc-bg-warn'
            : tone === 'danger'
              ? 'cc-border-danger cc-bg-danger'
              : 'border-border bg-muted/25',
      )}
    >
      <Icon
        className={cn(
          'mx-auto h-4 w-4',
          tone === 'ok'
            ? 'cc-status-ok'
            : tone === 'warn'
              ? 'cc-status-warn'
              : tone === 'danger'
                ? 'cc-status-danger'
                : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div className="mt-1 font-mono text-lg font-extrabold text-foreground">
        {count}
      </div>
      <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
        {step}
      </div>
    </div>
  );
}
