import React, { useEffect, useRef } from 'react';
import type { ThemeMode } from '../../lib/types';

export interface NavDotTarget {
  label: string;
  el: HTMLAnchorElement | null;
}

export type DotFormationDirection = 'expand' | 'collapse';

interface ApertureDotFormationProps {
  /** Incremented on every new expand/collapse run so rapid clicks always re-trigger cleanly. */
  runId: number;
  direction: DotFormationDirection;
  active: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  targets: NavDotTarget[];
  theme: ThemeMode;
  onHandoff: (direction: DotFormationDirection) => void;
  onComplete: (direction: DotFormationDirection) => void;
}

interface DotParticle {
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  ctrlX: number;
  ctrlY: number;
  delay: number;
  duration: number;
  radius: number;
  phase: number;
  swirl: number;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Bidirectional pixel-sampled dot engine for the Aperture header.
 * - `expand`: miniature luminous dots erupt from the centered SCEPTIX logo along
 *   spiral arcs and structure themselves into "Home", "Projects", "Events", "Members".
 * - `collapse`: the words dissolve into exact pixel-registered dots that spiral
 *   inward and get absorbed back into the SCEPTIX logo.
 */
export const ApertureDotFormation: React.FC<ApertureDotFormationProps> = ({
  runId,
  direction,
  active,
  containerRef,
  targets,
  theme,
  onHandoff,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handoffCalledRef = useRef(false);

  useEffect(() => {
    if (!active || runId === 0) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (prefersReduced || !container || !canvas) {
      onHandoff(direction);
      onComplete(direction);
      return;
    }

    const cRect = container.getBoundingClientRect();
    if (cRect.width <= 0 || cRect.height <= 0) {
      onHandoff(direction);
      onComplete(direction);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.ceil(cRect.width);
    const height = Math.ceil(cRect.height);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onHandoff(direction);
      onComplete(direction);
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Exact resting center of the SCEPTIX logo in the 1fr_auto_1fr CSS Grid header
    const logoCenterX = width / 2;
    const logoCenterY = height / 2;

    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) {
      onHandoff(direction);
      onComplete(direction);
      return;
    }

    const particles: DotParticle[] = [];
    const sampleStep = 2; // Crisp miniature typographic dot density
    const isExpand = direction === 'expand';

    targets.forEach(({ label, el }) => {
      if (!el) return;
      const eRect = el.getBoundingClientRect();
      if (eRect.width <= 0 || eRect.height <= 0) return;

      const cs = window.getComputedStyle(el);
      const fontSize = cs.fontSize || '15px';
      const fontWeight = cs.fontWeight || '500';
      const fontFamily = cs.fontFamily || "'DM Sans', system-ui, sans-serif";

      octx.clearRect(0, 0, width, height);
      octx.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      octx.fillStyle = '#ffffff';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      const cxWord = eRect.left - cRect.left + eRect.width / 2;
      const cyWord = eRect.top - cRect.top + eRect.height / 2;
      octx.fillText(label, cxWord, cyWord);

      const x0 = Math.max(0, Math.floor(eRect.left - cRect.left - 12));
      const y0 = Math.max(0, Math.floor(eRect.top - cRect.top - 8));
      const sw = Math.min(width - x0, Math.ceil(eRect.width + 24));
      const sh = Math.min(height - y0, Math.ceil(eRect.height + 16));
      if (sw <= 0 || sh <= 0) return;

      const img = octx.getImageData(x0, y0, sw, sh).data;
      const distFromLogo = Math.abs(cxWord - logoCenterX);
      const sideSign = cxWord < logoCenterX ? -1 : 1;
      const maxDist = Math.max(120, width * 0.42);
      const normDist = Math.min(1, distFromLogo / maxDist);

      // Expand: inner words launch first (Projects/Events -> Home/Members)
      // Collapse: outer words dissolve inward first (Home/Members -> Projects/Events)
      const wordDelay = isExpand ? normDist * 190 : (1 - normDist) * 140;

      for (let py = 0; py < sh; py += sampleStep) {
        for (let px = 0; px < sw; px += sampleStep) {
          const alpha = img[(py * sw + px) * 4 + 3];
          if (alpha < 95) continue;

          const glyphX = x0 + px;
          const glyphY = y0 + py;

          const seedAngle = ((px * 7 + py * 13) % 360) * (Math.PI / 180);
          const seedR = 3 + ((px + py) % 13);
          const seedX = logoCenterX + Math.cos(seedAngle) * seedR;
          const seedY = logoCenterY + Math.sin(seedAngle) * seedR;

          const midX = (seedX + glyphX) / 2;
          const arcLift =
            (Math.sin(seedAngle * 2) * 30 + sideSign * -14) * (0.65 + (py % 5) * 0.14);
          const ctrlX = midX + Math.cos(seedAngle) * 18;
          const ctrlY = logoCenterY + arcLift + (glyphY - logoCenterY) * 0.35;

          const jitter = ((px * 19 + py * 29) % 100) / 100;
          particles.push({
            originX: isExpand ? seedX : glyphX,
            originY: isExpand ? seedY : glyphY,
            targetX: isExpand ? glyphX : seedX,
            targetY: isExpand ? glyphY : seedY,
            ctrlX,
            ctrlY,
            delay: wordDelay + jitter * (isExpand ? 150 : 120),
            duration: isExpand ? 600 + jitter * 220 : 480 + jitter * 180,
            radius: 0.95 + (alpha / 255) * 0.65,
            phase: jitter * Math.PI * 2,
            swirl: (jitter > 0.5 ? 1 : -1) * (10 + jitter * 14),
          });
        }
      }
    });

    if (particles.length === 0) {
      onHandoff(direction);
      onComplete(direction);
      return;
    }

    const isDark = theme === 'dark';
    const fgRgb = isDark ? [245, 245, 245] : [8, 8, 8];
    const greenRgb = isDark ? [57, 211, 83] : [20, 128, 47];

    const totalMs = isExpand ? 1120 : 800;
    const handoffMs = isExpand ? 800 : 660;
    let startTime: number | null = null;
    let rafId = 0;
    let cancelled = false;
    handoffCalledRef.current = false;

    const frame = (now: number) => {
      if (cancelled) return;
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      if (!handoffCalledRef.current && elapsed >= handoffMs) {
        handoffCalledRef.current = true;
        onHandoff(direction);
      }

      const globalFade = isExpand
        ? elapsed < handoffMs
          ? 1
          : Math.max(0, 1 - (elapsed - handoffMs) / (totalMs - handoffMs))
        : elapsed < totalMs - 170
          ? 1
          : Math.max(0, 1 - (elapsed - (totalMs - 170)) / 170);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const rawT = (elapsed - p.delay) / p.duration;

        // During collapse, keep not-yet-launched dots stationary on their crisp glyph positions
        if (rawT <= 0) {
          if (!isExpand) {
            ctx.fillStyle = `rgba(${fgRgb[0]},${fgRgb[1]},${fgRgb[2]},${globalFade.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.originX, p.originY, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }
          continue;
        }

        const t = Math.min(1, rawT);
        const e = isExpand ? easeOutQuint(t) : easeInOutCubic(t);
        const inv = 1 - e;

        let x = inv * inv * p.originX + 2 * inv * e * p.ctrlX + e * e * p.targetX;
        let y = inv * inv * p.originY + 2 * inv * e * p.ctrlY + e * e * p.targetY;

        const swirlDecay = Math.sin(t * Math.PI) * (isExpand ? Math.pow(1 - t, 1.3) : 1);
        x += Math.cos(t * 7.5 + p.phase) * p.swirl * swirlDecay * 0.45;
        y += Math.sin(t * 7.5 + p.phase) * p.swirl * swirlDecay * 0.6;

        // Expand: luminous green in flight -> monochrome text
        // Collapse: monochrome text -> luminous green as absorbed into logo
        const colorMix = isExpand
          ? Math.min(1, Math.pow(e, 1.7))
          : Math.max(0, 1 - Math.pow(e, 0.85));

        const r = Math.round(greenRgb[0] + (fgRgb[0] - greenRgb[0]) * colorMix);
        const g = Math.round(greenRgb[1] + (fgRgb[1] - greenRgb[1]) * colorMix);
        const b = Math.round(greenRgb[2] + (fgRgb[2] - greenRgb[2]) * colorMix);

        const alpha = isExpand
          ? Math.min(1, t * 3.2) * globalFade
          : Math.max(0, 1 - Math.pow(t, 2.8)) * globalFade;

        const radius = isExpand
          ? p.radius * (1.35 - 0.35 * e)
          : p.radius * (1 + 0.3 * Math.sin(t * Math.PI)) * (1 - 0.35 * e);

        if (alpha <= 0.02) continue;
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.4, radius), 0, Math.PI * 2);
        ctx.fill();
      }

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
        onComplete(direction);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [runId, direction, active, containerRef, targets, theme, onHandoff, onComplete]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="aperture-dot-formation"
      data-direction={direction}
      className="pointer-events-none absolute inset-0 z-20"
    />
  );
};
