'use client';

import { useEffect, useRef } from 'react';

const NODES = [
  { label: 'Core CS', left: '50%', top: '7%', delay: '0s' },
  { label: 'AI', left: '83%', top: '21%', delay: '0.6s' },
  { label: 'Web3', left: '89%', top: '52%', delay: '1.2s' },
  { label: 'Security', left: '79%', top: '81%', delay: '1.8s' },
  { label: 'Systems', left: '50%', top: '92%', delay: '2.4s' },
  { label: 'DevOps', left: '18%', top: '81%', delay: '3s' },
  { label: 'Full Stack', left: '11%', top: '52%', delay: '3.6s' },
  { label: 'DSA', left: '18%', top: '21%', delay: '4.2s' },
] as const;

const DOTS = [
  { left: '63%', top: '17%', delay: '0.2s' },
  { left: '76%', top: '37%', delay: '1.1s' },
  { left: '29%', top: '31%', delay: '2s' },
  { left: '68%', top: '72%', delay: '2.3s' },
  { left: '37%', top: '69%', delay: '3.1s' },
  { left: '24%', top: '57%', delay: '1.6s' },
] as const;

export function CosmosOrbit() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');
    if (media.matches || !finePointer.matches) return;

    let frame = 0;
    const handleMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = root.getBoundingClientRect();
        const x = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
        const y = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
        root.style.setProperty('--orbit-x', `${Math.max(-1, Math.min(1, x)) * -14}px`);
        root.style.setProperty('--orbit-y', `${Math.max(-1, Math.min(1, y)) * -14}px`);
      });
    };
    const handleLeave = () => {
      root.style.setProperty('--orbit-x', '0px');
      root.style.setProperty('--orbit-y', '0px');
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    root.addEventListener('pointerleave', handleLeave);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handleMove);
      root.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[620px]"
    >
      {/* soft halo */}
      <div className="pointer-events-none absolute inset-[10%] rounded-full bg-[radial-gradient(circle,var(--csc-glow),transparent_64%)] blur-3xl" />
      <div className="pointer-events-none absolute inset-[30%] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--csc-accent-2)_18%,transparent),transparent_70%)] blur-2xl" />

      <div
        className="relative transition-transform duration-500 ease-out will-change-transform"
        style={{ transform: 'translate3d(var(--orbit-x, 0px), var(--orbit-y, 0px), 0)' }}
      >
        <div className="csc-orbit-root">
          <div className="csc-dot-grid absolute inset-[6%] rounded-full opacity-50" />
          <div className="csc-orbit-ring csc-orbit-ring--outer" />
          <div className="csc-orbit-ring csc-orbit-ring--mid" />
          <div className="csc-orbit-ring csc-orbit-ring--inner" />
          <div className="csc-orbit-sweep" />

          {/* faint constellation chords */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M50 7 L84 19 L93 52 L82 83 L48 93 L16 81 L7 51 L17 20 Z"
              stroke="var(--csc-line-strong)"
              strokeWidth="0.18"
              strokeDasharray="1 1.8"
            />
            <path
              d="M50 7 L50 37 M84 19 L63 43 M93 52 L63 50 M82 83 L63 62 M48 93 L50 63 M16 81 L37 62 M7 51 L37 50 M17 20 L37 43"
              stroke="var(--csc-line)"
              strokeWidth="0.15"
            />
            <circle cx="50" cy="50" r="27" stroke="var(--csc-line)" strokeWidth="0.14" />
          </svg>

          <div className="csc-orbit-core">
            <span className="font-mono text-[clamp(0.9rem,2.2vw,1.45rem)] font-semibold tracking-[-0.08em]">
              &lt;/&gt;
            </span>
          </div>

          {NODES.map((node) => (
            <span
              key={node.label}
              className="csc-orbit-node"
              style={{
                left: node.left,
                top: node.top,
                animationDelay: node.delay,
              }}
            >
              {node.label}
            </span>
          ))}

          {DOTS.map((dot, index) => (
            <span
              key={index}
              className="csc-orbit-dot"
              style={{ left: dot.left, top: dot.top, animationDelay: dot.delay }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
