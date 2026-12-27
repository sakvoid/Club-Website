import React, { useEffect, useRef } from 'react';
import { pickAsciiGlyph } from '../../lib/motion';

interface AsciiBackgroundProps {
  /** Density multiplier by route or opening stage */
  density?: 'ambient' | 'manifesto' | 'archive' | 'subtle';
  /** Theme mode passed explicitly so canvas ink updates cleanly */
  theme: 'dark' | 'light';
  className?: string;
}

const RAMPS: Record<NonNullable<AsciiBackgroundProps['density']>, string> = {
  ambient: '  .:-+*=%#',
  manifesto: '  .,:;=+xX',
  archive: '  .·:+*#',
  subtle: '   .:-+',
};

/**
 * Single optimized Canvas ASCII background layer.
 * - Desktop: cursor proximity illuminates, disperses, and gently decays characters.
 * - Mobile: touch ripples + scroll-driven phase waves + soft ambient breathing.
 * - Respects prefers-reduced-motion and pauses when the document tab is hidden.
 */
export const AsciiBackground: React.FC<AsciiBackgroundProps> = ({
  density = 'ambient',
  theme,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const densityRef = useRef(density);
  const themeRef = useRef(theme);

  densityRef.current = density;
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let width = 0;
    let height = 0;
    let cellW = 28;
    let cellH = 28;
    let cols = 0;
    let rows = 0;
    let energies = new Float32Array(0);
    let rafId = 0;
    let paused = document.hidden;

    const pointer = {
      x: -1000,
      y: -1000,
      vx: 0,
      vy: 0,
      active: false,
      lastMove: 0,
    };
    let scrollImpulse = 0;
    let lastScrollY = window.scrollY;

    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const isLowSpec = cores <= 2;

    const ripples: { x: number; y: number; r: number; maxR: number; strength: number }[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, isLowSpec ? 1 : 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      cellW = isLowSpec ? 56 : isMobile ? 42 : 34;
      cellH = isLowSpec ? 56 : isMobile ? 42 : 34;
      cols = Math.ceil(width / cellW) + 1;
      rows = Math.ceil(height / cellH) + 1;
      energies = new Float32Array(cols * rows);
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === 'dark';
      const baseRgb = isDark ? '244, 244, 242' : '10, 10, 10';
      const ramp = RAMPS[densityRef.current];
      ctx.font = '400 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wave =
            0.5 +
            0.5 * Math.sin(c * 0.27 + r * 0.19) * Math.cos(r * 0.16 - c * 0.08);
          if (wave < 0.56) continue;
          const glyph = pickAsciiGlyph((wave - 0.52) * 1.4, ramp);
          if (glyph === ' ') continue;
          ctx.fillStyle = `rgba(${baseRgb}, ${isDark ? 0.07 : 0.06})`;
          ctx.fillText(glyph, c * cellW + cellW * 0.5, r * cellH + cellH * 0.5);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      pointer.vx = dx;
      pointer.vy = dy;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.lastMove = performance.now();
    };

    const onPointerDown = (e: PointerEvent) => {
      onPointerMove(e);
      if (ripples.length >= 4) ripples.shift();
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        r: 10,
        maxR: Math.min(260, Math.max(150, width * 0.36)),
        strength: 0.95,
      });
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onScroll = () => {
      const y = window.scrollY;
      const delta = Math.abs(y - lastScrollY);
      lastScrollY = y;
      scrollImpulse = Math.min(1, scrollImpulse + delta * 0.008);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !prefersReduced) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(render);
      }
    };

    resize();

    if (prefersReduced) {
      drawStatic();
      const onResizeReduced = () => {
        resize();
        drawStatic();
      };
      window.addEventListener('resize', onResizeReduced);
      return () => window.removeEventListener('resize', onResizeReduced);
    }

    let lastFrame = performance.now();
    const minFrameMs = isLowSpec ? 66 : 36; // Adaptive budget keeping 60fps UI responsiveness
    const render = (now: number) => {
      if (paused) return;
      rafId = requestAnimationFrame(render);
      const elapsed = now - lastFrame;
      if (elapsed < minFrameMs) return;
      const dt = Math.min(0.08, Math.max(0.016, elapsed / 1000));
      lastFrame = now;
      const t = now * 0.00055;

      const isDark = themeRef.current === 'dark';
      const baseRgb = isDark ? '244, 244, 242' : '10, 10, 10';
      const accentRgb = isDark ? '57, 211, 83' : '20, 122, 46';
      const ramp = RAMPS[densityRef.current];
      const baseMaxAlpha =
        densityRef.current === 'manifesto'
          ? isDark ? 0.25 : 0.17
          : densityRef.current === 'subtle'
            ? isDark ? 0.11 : 0.08
            : isDark ? 0.19 : 0.13;

      scrollImpulse *= Math.exp(-dt * 3.2);
      const decay = Math.exp(-dt * 2.1);
      const radius = densityRef.current === 'manifesto' ? 195 : 155;
      const radiusSq = radius * radius;
      const pointerFresh = pointer.active && now - pointer.lastMove < 1800;

      ctx.clearRect(0, 0, width, height);
      ctx.font = '400 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const scrollShift = (lastScrollY * 0.0022) % 100;

      for (let r = 0; r < rows; r++) {
        const cy = r * cellH + cellH * 0.5;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const cx = c * cellW + cellW * 0.5;

          // Ambient organic procedural field
          const field =
            0.5 +
            0.5 *
              Math.sin(c * 0.22 + t + scrollShift * 0.6) *
              Math.cos(r * 0.18 - t * 0.72 + scrollShift * 0.35);

          let e = energies[idx] * decay;

          if (pointerFresh) {
            const dx = cx - pointer.x;
            const dy = cy - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < radiusSq) {
              const influence = 1 - Math.sqrt(distSq) / radius;
              e = Math.max(e, influence * 1.0);
            }
          }

          // Expanding tap ripples (delightful mobile & desktop pulse feedback)
          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dist = Math.hypot(cx - rp.x, cy - rp.y);
            const band = Math.abs(dist - rp.r);
            if (band < 38) {
              const hit = (1 - band / 38) * rp.strength;
              e = Math.max(e, hit);
            }
          }

          energies[idx] = e;

          const combined = Math.min(1, Math.max(0, (field - 0.34) * 0.8 + e * 0.95 + scrollImpulse * field * 0.25));
          if (combined < 0.16 && e < 0.04) continue;

          const glyph = pickAsciiGlyph(combined, ramp);
          if (glyph === ' ') continue;

          // Subtle FOSS green illumination near peak pointer disturbance
          if (e > 0.52) {
            const alpha = Math.min(0.65, e * (isDark ? 0.58 : 0.45));
            ctx.fillStyle = `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
          } else {
            const alpha = Math.min(0.32, combined * baseMaxAlpha + e * 0.18);
            ctx.fillStyle = `rgba(${baseRgb}, ${alpha.toFixed(3)})`;
          }

          const ox = e > 0.05 ? Math.sin(t * 4 + c) * e * 3.5 : 0;
          const oy = e > 0.05 ? Math.cos(t * 3 + r) * e * 2.5 : 0;
          ctx.fillText(glyph, cx + ox, cy + oy);
        }
      }

      // Advance active tap ripples
      for (let k = ripples.length - 1; k >= 0; k--) {
        ripples[k].r += dt * 310;
        ripples[k].strength *= Math.exp(-dt * 2.1);
        if (ripples[k].r > ripples[k].maxR || ripples[k].strength < 0.05) {
          ripples.splice(k, 1);
        }
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="ascii-background-canvas"
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none select-none ${className || 'z-0'}`}
    />
  );
};
