import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MiniLessonDemo } from './MiniLessonDemo';

const HEAP_BLOCKS = [
  '#ffd166',
  '#ffd166',
  'rgba(255,253,247,0.18)',
  '#8fe3b8',
  'rgba(255,253,247,0.18)',
  '#ff9d7d',
  '#ffd166',
  'rgba(255,253,247,0.18)',
  'rgba(255,253,247,0.18)',
  '#8fe3b8',
  '#8fe3b8',
  'rgba(255,253,247,0.18)',
  '#ffd166',
  'rgba(255,253,247,0.18)',
  '#ff9d7d',
] as const;

function HeapMini() {
  return (
    <div className="mt-4" aria-hidden="true">
      <div className="grid grid-cols-5 gap-1.5">
        {HEAP_BLOCKS.map((color, index) => (
          <span
            key={index}
            className="h-6 rounded-md border border-[#18231c]/35"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.08em] text-white">
        <span>malloc(24)</span>
        <span>free(p)</span>
      </div>
    </div>
  );
}

function LoopMini() {
  return (
    <div className="mt-4 space-y-2" aria-hidden="true">
      <div className="rounded-xl border-2 border-[#18231c] bg-[#fffdf7] p-2.5">
        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#58645b]">
          Call stack
        </p>
        <div className="mt-1.5 space-y-1">
          {['render()', 'loadData()', 'main()'].map((label, index) => (
            <div
              key={label}
              className={`rounded-md border border-[#18231c]/30 px-2 py-1 font-mono text-[10px] font-bold ${
                index === 0 ? 'bg-[#ffd166]' : 'bg-[#fffdf7]'
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        {['microtask', 'timer', 'event'].map((label) => (
          <span
            key={label}
            className="rounded-full border border-[#18231c] bg-[#fffdf7] px-2 py-1 font-mono text-[9px] font-bold"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function HeroDeck() {
  return (
    <div className="relative mx-auto w-full max-w-[1080px]">
      <div className="relative hidden items-center justify-center lg:flex">
        <div className="z-10 w-[238px] shrink-0 -rotate-[4deg] translate-y-8 transition-transform duration-300 hover:-translate-y-0 hover:-rotate-[2deg]">
          <Link
            href="/corecs/memory-allocators"
            className="flex h-[318px] flex-col rounded-[24px] border-2 border-[#18231c] bg-[#3d5afe] p-5 text-[#fffdf7] shadow-[0_8px_0_#18231c]"
          >
            <span className="text-[10px] font-extrabold uppercase tracking-[0.11em] text-white">
              Core CS · Live lesson
            </span>
            <h2 className="display mt-2 text-[1.55rem] leading-[1.04] text-white">
              Memory Allocators
            </h2>
            <HeapMini />
            <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-extrabold">
              Explore the heap
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

        <div className="z-20 -mx-5 w-full max-w-[480px] shrink-0">
          <MiniLessonDemo />
        </div>

        <div className="z-10 w-[238px] shrink-0 rotate-[4deg] translate-y-8 transition-transform duration-300 hover:-translate-y-0 hover:rotate-[2deg]">
          <Link
            href="/fullstack/jsviz"
            className="flex h-[318px] flex-col rounded-[24px] border-2 border-[#18231c] bg-[#ff8a67] p-5 text-[#18231c] shadow-[0_8px_0_#18231c]"
          >
            <span className="text-[10px] font-extrabold uppercase tracking-[0.11em] text-[#18231c]">
              Full Stack · Live lesson
            </span>
            <h2 className="display mt-2 text-[1.55rem] leading-[1.04] text-[#18231c]">
              JavaScript Runtime
            </h2>
            <LoopMini />
            <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-extrabold">
              Trace the event loop
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[500px] lg:hidden">
        <MiniLessonDemo />
      </div>
      <div className="mx-auto mt-4 grid w-full max-w-[500px] grid-cols-2 gap-3 lg:hidden">
        <Link
          href="/corecs/memory-allocators"
          className="flex flex-col justify-between rounded-2xl border-2 border-[#18231c] bg-[#3d5afe] p-4 text-[#fffdf7] shadow-[0_5px_0_#18231c]"
        >
          <span className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-white">
            Core CS · Live
          </span>
          <span className="display mt-3 text-lg leading-tight text-white">Memory Allocators</span>
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold">
            Explore <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>
        <Link
          href="/fullstack/jsviz"
          className="flex flex-col justify-between rounded-2xl border-2 border-[#18231c] bg-[#ff8a67] p-4 text-[#18231c] shadow-[0_5px_0_#18231c]"
        >
          <span className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-[#18231c]">
            Full Stack · Live
          </span>
          <span className="display mt-3 text-lg leading-tight text-[#18231c]">JavaScript Runtime</span>
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold">
            Explore <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </div>
  );
}
