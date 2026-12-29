import React, { useEffect, useRef } from 'react';
import { useTheme } from '../layout/ThemeContext';

export type AsciiGlyphMode = 'classic' | 'binary' | 'blocks';

interface AsciiPortraitProps {
  initials: string;
  seed?: number;
  className?: string;
  compact?: boolean;
  invertTheme?: boolean;
  glyphMode?: AsciiGlyphMode;
}

const ASCII_RAMPS: Record<AsciiGlyphMode, string> = {
  classic: ' .:-=+*#%@',
  binary: ' 010101101',
  blocks: ' ·░▒▓█▓▒░█',
};

/**
 * Canvas ASCII Portrait ("People emerging from code").
 * - Samples the member's monumental initials into a luminance-based ASCII matrix
 * - On mount, scattered monochrome characters smoothly converge into the silhouette
 * - Hovering (desktop) or dragging (mobile) runs a live ASCII distortion lens with
 *   occasional FOSS-green glyphs, then reconstructs cleanly as the pointer leaves
 */
export const AsciiPortrait: React.FC<AsciiPortraitProps> = ({
  initials,
  seed = 1,
  className = '',
  compact = false,
  invertTheme = false,
  glyphMode = 'classic',
}) => {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, active: false });
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isLowSpec =
      typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 4) <= 2;

    const cols = compact ? 14 : isLowSpec ? 18 : 26;
    const rows = compact ? 14 : isLowSpec ? 14 : 20;

    // Sample initials onto offscreen canvas for genuine luminance-driven ASCII mapping
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    const sctx = sampleCanvas.getContext('2d');
    if (!sctx) return;

    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, cols, rows);
    sctx.fillStyle = '#fff';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.font = `700 ${Math.floor(rows * 0.72)}px "Bricolage Grotesque", system-ui, sans-serif`;
    sctx.fillText(initials.slice(0, 2).toUpperCase(), cols / 2, rows / 2 + 1);
    const pixels = sctx.getImageData(0, 0, cols, rows).data;

    interface Cell {
      gx: number;
      gy: number;
      lum: number;
      sx: number;
      sy: number;
      green: boolean;
      jitter: number;
    }

    const cells: Cell[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = (r * cols + c) * 4;
        const lum = pixels[idx] / 255;
        // Include subtle sparse background matrix so portrait feels organic
        const hash = Math.sin((c + seed * 7) * 12.9898 + (r + seed * 3) * 78.233) * 43758.5453;
        const rand = hash - Math.floor(hash);
        if (lum < 0.14 && rand < 0.86) continue;
        cells.push({
          gx: (c + 0.5) / cols,
          gy: (r + 0.5) / rows,
          lum: Math.max(lum, rand * 0.22),
          sx: rand,
          sy: (Math.sin(hash) * 0.5 + 0.5),
          green: rand > 0.82 && lum > 0.45,
          jitter: rand * Math.PI * 2,
        });
      }
    }

    let rafId = 0;
    const startTime = performance.now();
    const assembleDuration = prefersReduced ? 1 : 950;
    let inView = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isLowSpec ? 1 : 1.75);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) {
        if (inView) rafId = requestAnimationFrame(draw);
        return;
      }

      const t = Math.min(1, (now - startTime) / assembleDuration);
      const ease = 1 - Math.pow(1 - t, 3);
      const isDark = invertTheme ? themeRef.current !== 'dark' : themeRef.current === 'dark';
      const fgRgb = isDark ? '245,245,245' : '8,8,8';
      const greenRgb = isDark ? '57,211,83' : '20,128,47';
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const pActive = pointerRef.current.active && !prefersReduced;

      ctx.clearRect(0, 0, w, h);
      const fontSize = Math.max(8, Math.min(compact ? 11 : 14, Math.floor(Math.min(w / cols, h / rows) * 1.15)));
      ctx.font = `600 ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        let x = (cell.sx + (cell.gx - cell.sx) * ease) * w;
        let y = (cell.sy + (cell.gy - cell.sy) * ease) * h;

        let boost = 0;
        if (pActive) {
          const dx = x - px;
          const dy = y - py;
          const dist = Math.hypot(dx, dy);
          const lensR = Math.min(w, h) * 0.42;
          if (dist < lensR && dist > 0.1) {
            const k = 1 - dist / lensR;
            boost = k;
            const push = k * 7;
            x += (dx / dist) * push + Math.sin(now * 0.012 + cell.jitter) * k * 2.5;
            y += (dy / dist) * push + Math.cos(now * 0.012 + cell.jitter) * k * 2.5;
          }
        }

        const ramp = ASCII_RAMPS[glyphMode] ?? ASCII_RAMPS.classic;
        const charIdx = Math.min(
          ramp.length - 1,
          Math.max(1, Math.floor((cell.lum + boost * 0.35) * (ramp.length - 1))),
        );
        const glyph =
          boost > 0.45
            ? ramp[(charIdx + Math.floor(now * 0.015 + i)) % ramp.length]
            : ramp[charIdx];

        if (boost > 0.28 || (cell.green && ease > 0.7)) {
          ctx.fillStyle = `rgba(${greenRgb}, ${Math.min(1, 0.45 + cell.lum * 0.5 + boost * 0.45).toFixed(2)})`;
        } else {
          const alpha = cell.lum > 0.25 ? 0.22 + cell.lum * 0.72 : 0.16;
          ctx.fillStyle = `rgba(${fgRgb}, ${alpha.toFixed(2)})`;
        }
        ctx.fillText(glyph, x, y);
      }

      if (t < 1 || pActive) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId && inView) rafId = requestAnimationFrame(draw);
    };

    resize();
    kick();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { resize(); kick(); }) : null;
    ro?.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            if (inView) kick();
          })
        : null;
    io?.observe(canvas);

    const onEnter = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      kick();
    };
    const onLeave = () => {
      pointerRef.current.active = false;
      kick();
    };

    canvas.addEventListener('pointermove', onEnter, { passive: true });
    canvas.addEventListener('pointerdown', onEnter, { passive: true });
    canvas.addEventListener('pointerleave', onLeave, { passive: true });
    canvas.addEventListener('pointercancel', onLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      io?.disconnect();
      canvas.removeEventListener('pointermove', onEnter);
      canvas.removeEventListener('pointerdown', onEnter);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    };
  }, [initials, seed, compact, theme, invertTheme, glyphMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block w-full h-full ${className}`}
    />
  );
};
