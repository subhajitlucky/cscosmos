'use client';

import { useEffect, useRef } from 'react';

const COLORS = ['#8b5cf6', '#22d3ee', '#c7ff5a', '#ff7e9d', '#fbbf24'] as const;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  phase: number;
}

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function CosmicField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let frame = 0;
    let disposed = false;
    let visible = true;
    let particles: Particle[] = [];
    const pointer = { x: 0.5, y: 0.5 };

    const init = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const random = seeded(20270);
      const count = Math.min(66, Math.max(24, Math.floor((width * height) / 24000)));
      particles = Array.from({ length: count }, (_, index) => ({
        x: random() * width,
        y: random() * height,
        vx: (random() - 0.5) * 0.24,
        vy: (random() - 0.5) * 0.24,
        radius: 1.1 + random() * 2.1,
        color: COLORS[index % COLORS.length],
        phase: random() * Math.PI * 2,
      }));
    };

    const draw = (time: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const shiftX = (pointer.x - 0.5) * 18;
      const shiftY = (pointer.y - 0.5) * 18;

      if (!reducedMotion.matches) {
        for (const particle of particles) {
          particle.x += particle.vx;
          particle.y += particle.vy;
          if (particle.x < -12) particle.x = width + 12;
          if (particle.x > width + 12) particle.x = -12;
          if (particle.y < -12) particle.y = height + 12;
          if (particle.y > height + 12) particle.y = -12;
        }
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        const ax = a.x + shiftX;
        const ay = a.y + shiftY;
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const bx = b.x + shiftX;
          const by = b.y + shiftY;
          const dx = ax - bx;
          const dy = ay - by;
          const distanceSq = dx * dx + dy * dy;
          if (distanceSq < 15000) {
            const alpha = (1 - distanceSq / 15000) * 0.16;
            ctx.strokeStyle = `rgba(170, 190, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      for (const particle of particles) {
        const px = particle.x + shiftX;
        const py = particle.y + shiftY;
        const pulse = reducedMotion.matches
          ? 1
          : 0.72 + 0.28 * Math.sin(time / 1400 + particle.phase);
        ctx.globalAlpha = 0.75 * pulse;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(px, py, particle.radius * (1 + pulse * 0.25), 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.16 * pulse;
        ctx.beginPath();
        ctx.arc(px, py, particle.radius * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion.matches && !document.hidden && visible) {
        frame = window.requestAnimationFrame(draw);
      }
    };

    const updatePointer = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      pointer.y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      if (reducedMotion.matches) {
        draw(0);
      } else if (!document.hidden && visible) {
        frame = window.requestAnimationFrame(draw);
      }
    };

    const handleVisibility = () => {
      window.cancelAnimationFrame(frame);
      if (!document.hidden) start();
    };

    const handleMotionChange = () => start();

    init();
    start();
    const observer = new ResizeObserver(() => {
      init();
      if (reducedMotion.matches) draw(0);
    });
    observer.observe(host);
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (!visible) {
          window.cancelAnimationFrame(frame);
        } else {
          start();
        }
      },
      { rootMargin: '120px' }
    );
    intersectionObserver.observe(host);
    window.addEventListener('pointermove', updatePointer, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    reducedMotion.addEventListener('change', handleMotionChange);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('pointermove', updatePointer);
      document.removeEventListener('visibilitychange', handleVisibility);
      reducedMotion.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
