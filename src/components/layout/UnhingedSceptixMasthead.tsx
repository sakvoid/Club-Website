import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from './ThemeContext';

interface MastheadParticle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  glyph: string;
  energy: number;
  seed: number;
  /** Offset delay before magnetic spring pulls back after detonation (seconds). */
  reassembleDelay: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

const ASCII_SHARDS = ['0', '1', '#', '/', '>', '{', '}', '*', '+', 'S', 'X', '%'];

interface UnhingedSceptixMastheadProps {
  onChaosChange?: (level: number) => void;
}

/**
 * Unhinged interactive footer masthead rendering "SCEPTIX" as a live pixel-physics
 * demolition chamber:
 * - Hover / drag tears pixels apart into flying FOSS-green ASCII shrapnel with wall bounces.
 * - Click / tap detonates a shockwave + gravity collapse where every pixel piles up on the
 *   floor before magnetically levitating and snapping back into place.
 */
export const UnhingedSceptixMasthead: React.FC<UnhingedSceptixMastheadProps> = ({
  onChaosChange,
}) => {
  const { theme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<MastheadParticle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const dimsRef = useRef({ w: 0, h: 0, dpr: 1 });
  const pointerRef = useRef({
    active: false,
    x: -9999,
    y: -9999,
    prevX: -9999,
    prevY: -9999,
    vx: 0,
    vy: 0,
  });
  const detonateTimerRef = useRef(0);
  const visibleRef = useRef(false);
  const reducedRef = useRef(false);
  const lastChaosEmitRef = useRef(0);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    reducedRef.current =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const sampleWordmark = () => {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.ceil(rect.width);
      const h = Math.ceil(rect.height);
      dimsRef.current = { w, h, dpr };

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      // Dynamically fit monumental "SCEPTIX" across the available footer width
      const fontSize = Math.min(Math.round(h * 0.82), Math.round(w * 0.215));
      octx.clearRect(0, 0, w, h);
      octx.font = `800 ${fontSize}px 'Bricolage Grotesque', system-ui, sans-serif`;
      octx.fillStyle = '#ffffff';
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      octx.fillText('SCEPTIX', 4, h * 0.52);

      const data = octx.getImageData(0, 0, w, h).data;
      const step = w < 520 ? 5 : w < 900 ? 6 : 7;
      const next: MastheadParticle[] = [];

      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const alpha = data[(py * w + px) * 4 + 3];
          if (alpha < 110) continue;
          const seed = ((px * 31 + py * 17) % 1000) / 1000;
          next.push({
            homeX: px,
            homeY: py,
            x: px,
            y: py,
            vx: 0,
            vy: 0,
            size: step - 1.2,
            glyph: ASCII_SHARDS[(px + py) % ASCII_SHARDS.length],
            energy: 0,
            seed,
            reassembleDelay: 0,
          });
        }
      }
      particlesRef.current = next;
    };

    const readyFont = document.fonts?.ready ?? Promise.resolve();
    let mounted = true;
    readyFont.then(() => {
      if (mounted) sampleWordmark();
    });
    sampleWordmark();

    const ro = new ResizeObserver(() => sampleWordmark());
    ro.observe(wrapper);

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 },
    );
    io.observe(wrapper);

    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!visibleRef.current) {
        lastNow = now;
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dt = Math.min(0.035, Math.max(0.008, (now - lastNow) / 1000));
      lastNow = now;

      const { w, h, dpr } = dimsRef.current;
      if (w <= 0 || h <= 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const isDark = themeRef.current === 'dark';
      const fgRgb = isDark ? [245, 245, 245] : [8, 8, 8];
      const fossRgb = isDark ? [57, 211, 83] : [20, 128, 47];
      const mintRgb = isDark ? [150, 255, 168] : [45, 178, 76];

      const particles = particlesRef.current;
      const ptr = pointerRef.current;
      ptr.vx = (ptr.x - ptr.prevX) / dt;
      ptr.vy = (ptr.y - ptr.prevY) / dt;
      ptr.prevX = ptr.x;
      ptr.prevY = ptr.y;

      const inGravityMode = detonateTimerRef.current > 0;
      if (inGravityMode) {
        detonateTimerRef.current = Math.max(0, detonateTimerRef.current - dt);
      }

      const ptrSpeed = Math.hypot(ptr.vx, ptr.vy);
      let totalEnergy = 0;

      // Ambient subtle baseline hairline floor during gravity chaos
      if (inGravityMode) {
        ctx.strokeStyle = `rgba(${fossRgb[0]},${fossRgb[1]},${fossRgb[2]},0.32)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h - 1);
        ctx.lineTo(w, h - 1);
        ctx.stroke();
      }

      // Draw expanding shockwaves
      const waves = shockwavesRef.current;
      for (let i = waves.length - 1; i >= 0; i--) {
        const sw = waves[i];
        sw.radius += dt * Math.max(w * 1.15, 760);
        sw.alpha -= dt * 1.65;
        if (sw.alpha <= 0.01) {
          waves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${fossRgb[0]},${fossRgb[1]},${fossRgb[2]},${sw.alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(8, Math.round((w < 520 ? 8 : 10)))}px 'IBM Plex Mono', monospace`;

      const bladeRadius = w < 520 ? 78 : 118;
      const idleTime = now * 0.0014;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedRef.current) {
          // 1. Cursor blade repulsor shreds SCEPTIX wildly on hover/drag
          if (ptr.active) {
            const dx = p.x - ptr.x;
            const dy = p.y - ptr.y;
            const dist = Math.hypot(dx, dy);
            if (dist < bladeRadius) {
              const force = Math.pow(1 - dist / bladeRadius, 1.45);
              const nx = dist > 0.01 ? dx / dist : Math.cos(p.seed * Math.PI * 2);
              const ny = dist > 0.01 ? dy / dist : Math.sin(p.seed * Math.PI * 2);
              const blast = 1400 * force;
              p.vx += (nx * blast + ptr.vx * 0.28 * force) * dt;
              p.vy += (ny * blast + ptr.vy * 0.28 * force) * dt;
              p.energy = Math.min(1, p.energy + force * 0.95);
            }
          }

          // 2. Gravity collapse vs elastic magnetic reassembly
          if (p.reassembleDelay > 0) {
            p.reassembleDelay = Math.max(0, p.reassembleDelay - dt);
            p.vy += 1550 * dt; // Heavy arcade rubble gravity!
            p.vx *= 0.992;
            p.energy = Math.max(p.energy, 0.55);
          } else {
            const spring = 14.5 + p.seed * 6;
            const damp = 0.84;
            p.vx += (p.homeX - p.x) * spring * dt * 4.2;
            p.vy += (p.homeY - p.y) * spring * dt * 4.2;
            p.vx *= Math.pow(damp, dt * 60);
            p.vy *= Math.pow(damp, dt * 60);
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // 3. Bouncy chamber walls so shattered pixels ricochet wildly inside the footer
          const pad = p.size / 2;
          if (p.y > h - pad) {
            p.y = h - pad;
            p.vy *= -(0.42 + p.seed * 0.25);
            p.vx *= 0.86;
          } else if (p.y < pad) {
            p.y = pad;
            p.vy *= -0.58;
          }
          if (p.x < pad) {
            p.x = pad;
            p.vx *= -0.62;
          } else if (p.x > w - pad) {
            p.x = w - pad;
            p.vx *= -0.62;
          }

          const speed = Math.hypot(p.vx, p.vy);
          const homeDist = Math.hypot(p.x - p.homeX, p.y - p.homeY);
          const targetEnergy = Math.min(1, speed / 260 + homeDist / 130);
          p.energy = p.energy * 0.9 + Math.max(targetEnergy, p.energy * 0.85) * 0.1;
          if (p.energy < 0.015 && ptrSpeed < 10 && p.reassembleDelay <= 0) {
            p.energy = 0;
          }
        }

        totalEnergy += p.energy;

        // Subtle resting phosphor sparkle on a tiny fraction of pixels
        const idlePulse = Math.sin(idleTime * 2.1 + p.seed * 90);
        const sparkle = idlePulse > 0.992 ? 0.85 : 0;

        const mix = Math.min(1, Math.max(p.energy, sparkle));
        const rgb = mix > 0.72 ? mintRgb : mix > 0.18 ? fossRgb : fgRgb;
        const colorMix = mix > 0.18 ? 1 : mix / 0.18;
        const r = Math.round(fgRgb[0] + (rgb[0] - fgRgb[0]) * colorMix);
        const g = Math.round(fgRgb[1] + (rgb[1] - fgRgb[1]) * colorMix);
        const b = Math.round(fgRgb[2] + (rgb[2] - fgRgb[2]) * colorMix);

        // Motion ghost trail for super-fast flying pixels
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 210 && p.energy > 0.25) {
          ctx.fillStyle = `rgba(${fossRgb[0]},${fossRgb[1]},${fossRgb[2]},0.28)`;
          const tx = p.x - p.vx * 0.025;
          const ty = p.y - p.vy * 0.025;
          ctx.fillRect(tx - p.size * 0.35, ty - p.size * 0.35, p.size * 0.7, p.size * 0.7);
        }

        // High-energy flying pixels briefly mutate into screaming raw ASCII/code shards!
        if (p.energy > 0.48 && p.seed > 0.35) {
          ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, 0.75 + p.energy * 0.25).toFixed(3)})`;
          ctx.fillText(p.glyph, p.x, p.y);
        } else {
          const drawSize = p.size * (1 + p.energy * 0.28);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(
            Math.round(p.x - drawSize / 2),
            Math.round(p.y - drawSize / 2),
            Math.ceil(drawSize),
            Math.ceil(drawSize),
          );
        }
      }

      if (onChaosChange && now - lastChaosEmitRef.current > 70) {
        lastChaosEmitRef.current = now;
        const avg = particles.length > 0 ? Math.min(1, (totalEnergy / particles.length) * 2.4) : 0;
        onChaosChange(avg);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [onChaosChange]);

  const triggerDetonate = (clientX: number, clientY: number) => {
    if (reducedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ox = clientX - rect.left;
    const oy = clientY - rect.top;

    shockwavesRef.current.push({ x: ox, y: oy, radius: 14, alpha: 0.95 });
    detonateTimerRef.current = 1.6;
    setEngaged(true);

    const particles = particlesRef.current;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dx = p.x - ox;
      const dy = p.y - oy;
      const dist = Math.max(18, Math.hypot(dx, dy));
      const force = Math.min(1050, 260 + (320 / dist) * 420);
      const angle = Math.atan2(dy, dx) + (p.seed - 0.5) * 0.7;
      p.vx = Math.cos(angle) * force * (0.75 + p.seed * 0.55);
      p.vy = Math.sin(angle) * force - (240 + p.seed * 260); // Dramatic upward pop before crash!
      p.energy = 1;
      // Left-to-right staggered magnetic levitation back into SCEPTIX
      p.reassembleDelay = 1.05 + (p.homeX / Math.max(1, rect.width)) * 0.55 + p.seed * 0.18;
    }
  };

  return (
    <div
      ref={wrapperRef}
      data-testid="footer-sceptix-masthead"
      role="button"
      tabIndex={0}
      aria-label="SCEPTIX — drag to shatter pixels or press to detonate"
      onPointerEnter={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.active = true;
        pointerRef.current.x = e.clientX - rect.left;
        pointerRef.current.y = e.clientY - rect.top;
        pointerRef.current.prevX = pointerRef.current.x;
        pointerRef.current.prevY = pointerRef.current.y;
        setEngaged(true);
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.active = true;
        pointerRef.current.x = e.clientX - rect.left;
        pointerRef.current.y = e.clientY - rect.top;
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
        pointerRef.current.x = -9999;
        pointerRef.current.y = -9999;
      }}
      onPointerDown={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.active = true;
        pointerRef.current.x = e.clientX - rect.left;
        pointerRef.current.y = e.clientY - rect.top;
        pointerRef.current.prevX = pointerRef.current.x;
        pointerRef.current.prevY = pointerRef.current.y;
        triggerDetonate(e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          triggerDetonate(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      }}
      className="relative flex-1 min-w-0 h-[clamp(108px,22vw,230px)] cursor-crosshair select-none touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
    >
      <span className="sr-only">SCEPTIX</span>
      <canvas ref={canvasRef} aria-hidden="true" className="block w-full h-full" />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 -bottom-1 font-mono-tech text-[9.5px] uppercase tracking-[0.2em] text-[var(--sx-muted)] transition-opacity duration-500 ${
          engaged ? 'opacity-25' : 'opacity-65'
        }`}
      >
        Drag to shatter · click to detonate
      </span>
    </div>
  );
};
