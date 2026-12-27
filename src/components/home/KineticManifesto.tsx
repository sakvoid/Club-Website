import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../layout/ThemeContext';

interface Dot {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  energy: number;
  phase: number;
  spinDir: number;
}

/**
 * Avant-garde interactive manifesto phrase set in Unbounded.
 * Crisp, sharp typography at rest; gliding a cursor or finger (or tapping on mobile)
 * dissolves the local letters into physics-driven dots spiraling in a logarithmic
 * vortex with subtle FOSS-green constellation filaments before magnetically reassembling.
 */
export const KineticManifesto: React.FC = () => {
  const { theme } = useTheme();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dotsRef = useRef<Dot[]>([]);
  const dimsRef = useRef({ w: 0, h: 0, font: '', lineHeight: 0 });
  const pointerRef = useRef<{ x: number; y: number; active: boolean; radius: number }>({
    x: -9999,
    y: -9999,
    active: false,
    radius: 86,
  });
  const rafRef = useRef<number>(0);
  const autoSweepRef = useRef<{ active: boolean; start: number; duration: number }>({
    active: false,
    start: 0,
    duration: 1550,
  });
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const [engaged, setEngaged] = useState(false);

  const sampleTextDots = useCallback(() => {
    const wrap = wrapRef.current;
    const textEl = textRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !textEl || !canvas) return false;

    const wRect = wrap.getBoundingClientRect();
    const w = Math.ceil(wRect.width);
    const h = Math.ceil(wRect.height);
    if (w < 20 || h < 12) return false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const cs = window.getComputedStyle(textEl);
    const fontSize = parseFloat(cs.fontSize) || 44;
    const fontWeight = cs.fontWeight || '400';
    const fontFamily = cs.fontFamily || "'Unbounded', system-ui, sans-serif";
    const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.12;
    const fontStr = `${fontWeight} ${fontSize}px ${fontFamily}`;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return false;

    octx.clearRect(0, 0, w, h);
    octx.font = fontStr;
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'left';
    octx.textBaseline = 'middle';

    // Match exact line positions using Range over each word / DOM wrapping
    const walker = document.createTreeWalker(textEl, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node: Node | null = walker.nextNode();
    while (node) {
      const content = node.textContent ?? '';
      for (let i = 0; i < content.length; i++) {
        const ch = content[i];
        if (!ch.trim()) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const cr = range.getBoundingClientRect();
        if (cr.width <= 0 || cr.height <= 0) continue;
        const cx = cr.left - wRect.left;
        const cy = cr.top - wRect.top + cr.height * 0.52;
        octx.fillText(ch, cx, cy);
      }
      node = walker.nextNode();
    }

    // Crisp dot density tuned to viewport width
    const step = w < 520 ? 3 : 3.5;
    const img = octx.getImageData(0, 0, w, h).data;
    const dots: Dot[] = [];

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const px = Math.min(w - 1, Math.floor(x));
        const py = Math.min(h - 1, Math.floor(y));
        const a = img[(py * w + px) * 4 + 3];
        if (a < 105) continue;

        const seed = ((px * 31 + py * 17) % 100) / 100;
        dots.push({
          hx: x,
          hy: y,
          x,
          y,
          vx: 0,
          vy: 0,
          r: w < 520 ? 1.15 : 1.25 + (a / 255) * 0.35,
          energy: 0,
          phase: seed * Math.PI * 2,
          spinDir: seed > 0.3 ? 1 : -1,
        });
      }
    }

    dotsRef.current = dots;
    dimsRef.current = { w, h, font: fontStr, lineHeight };
    return dots.length > 0;
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current) return;

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      const textEl = textRef.current;
      const { w, h } = dimsRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || w <= 0 || h <= 0) {
        rafRef.current = 0;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Update mobile tap auto-sweep vortex if running
      const sweep = autoSweepRef.current;
      if (sweep.active) {
        const p = (now - sweep.start) / sweep.duration;
        if (p >= 1) {
          sweep.active = false;
          pointerRef.current.active = false;
        } else {
          // Graceful S-curve sweep across the entire phrase
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          pointerRef.current.x = -20 + (w + 40) * eased;
          pointerRef.current.y = h * 0.5 + Math.sin(p * Math.PI * 2) * (h * 0.14);
          pointerRef.current.active = true;
        }
      }

      const ptr = pointerRef.current;
      const isDark = themeRef.current === 'dark';
      const baseRgb = isDark ? [245, 245, 245] : [8, 8, 8];
      const greenRgb = isDark ? [57, 211, 83] : [20, 128, 47];

      // Carve a soft radial aperture out of the underlying crisp DOM text so only dots appear in the vortex pocket
      if (textEl) {
        if (ptr.active) {
          const inner = Math.round(ptr.radius * 0.7);
          const outer = Math.round(ptr.radius * 1.48);
          const mask = `radial-gradient(circle ${outer}px at ${ptr.x.toFixed(1)}px ${ptr.y.toFixed(1)}px, rgba(0,0,0,0) 0px, rgba(0,0,0,0.08) ${inner}px, rgba(0,0,0,1) ${outer}px)`;
          textEl.style.maskImage = mask;
          textEl.style.webkitMaskImage = mask;
        } else {
          textEl.style.maskImage = '';
          textEl.style.webkitMaskImage = '';
        }
      }

      const dots = dotsRef.current;
      let totalEnergy = 0;
      const energized: Dot[] = [];
      const radiusSq = ptr.radius * ptr.radius * 1.85;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];

        if (ptr.active) {
          const dx = d.x - ptr.x;
          const dy = d.y - ptr.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < radiusSq) {
            const dist = Math.sqrt(distSq) + 0.001;
            const norm = 1 - dist / (ptr.radius * 1.36);
            if (norm > 0) {
              // Logarithmic spiral vortex: tangential orbit + subtle radial bloom
              const tx = -dy / dist;
              const ty = dx / dist;
              const nx = dx / dist;
              const ny = dy / dist;

              const swirlStrength = norm * norm * 3.1 * d.spinDir;
              const bloomStrength = norm * 1.15;

              d.vx += tx * swirlStrength + nx * bloomStrength;
              d.vy += ty * swirlStrength + ny * bloomStrength;
              d.energy = Math.min(1, d.energy + norm * 0.24);
            }
          }
        }

        // Smooth spring force pulling every dot back home to its exact Unbounded letter pixel
        const hdx = d.hx - d.x;
        const hdy = d.hy - d.y;
        d.vx = (d.vx + hdx * 0.075) * 0.84;
        d.vy = (d.vy + hdy * 0.075) * 0.84;
        d.x += d.vx;
        d.y += d.vy;

        const disp = Math.abs(hdx) + Math.abs(hdy);
        if (!ptr.active) {
          d.energy *= 0.92;
        } else if (disp < 0.8) {
          d.energy *= 0.88;
        }

        totalEnergy += disp + d.energy * 2;

        // Only draw dots that are actively energized or displaced (or inside the soft pocket)
        const pocketBoost = ptr.active
          ? Math.max(0, 1 - Math.hypot(d.hx - ptr.x, d.hy - ptr.y) / (ptr.radius * 1.45))
          : 0;
        const vis = Math.max(d.energy, pocketBoost);
        if (vis < 0.04) continue;

        if (d.energy > 0.32 && energized.length < 48) {
          energized.push(d);
        }

        const cMix = Math.min(1, d.energy * 1.15);
        const r = Math.round(baseRgb[0] + (greenRgb[0] - baseRgb[0]) * cMix);
        const g = Math.round(baseRgb[1] + (greenRgb[1] - baseRgb[1]) * cMix);
        const b = Math.round(baseRgb[2] + (greenRgb[2] - baseRgb[2]) * cMix);
        const alpha = Math.min(1, vis * 1.2);
        const radius = d.r * (1 + d.energy * 0.32);

        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ultra-subtle curved constellation arcs connecting neighboring spiral dots
      if (energized.length > 2) {
        ctx.lineWidth = 0.65;
        for (let i = 0; i < energized.length; i++) {
          const a = energized[i];
          for (let j = i + 1; j < Math.min(energized.length, i + 4); j++) {
            const b = energized[j];
            const dd = Math.hypot(a.x - b.x, a.y - b.y);
            if (dd > 6 && dd < 44) {
              const lineAlpha = (1 - dd / 44) * Math.min(a.energy, b.energy) * 0.32;
              ctx.strokeStyle = `rgba(${greenRgb[0]},${greenRgb[1]},${greenRgb[2]},${lineAlpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              const mx = (a.x + b.x) / 2 + (a.y - b.y) * 0.14;
              const my = (a.y + b.y) / 2 - (a.x - b.x) * 0.14;
              ctx.quadraticCurveTo(mx, my, b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      // Faint hairline drafting-compass orbital ring around the active cursor vortex
      if (ptr.active) {
        ctx.strokeStyle = `rgba(${greenRgb[0]},${greenRgb[1]},${greenRgb[2]},${isDark ? '0.18' : '0.22'})`;
        ctx.lineWidth = 0.8;
        ctx.setLineDash([3, 6]);
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, ptr.radius * 0.72, now * 0.0022, now * 0.0022 + Math.PI * 1.4);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (ptr.active || sweep.active || totalEnergy > 1.2) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        if (textEl) {
          textEl.style.maskImage = '';
          textEl.style.webkitMaskImage = '';
        }
        rafRef.current = 0;
        setEngaged(false);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // Re-sample cleanly on resize / font ready
  useEffect(() => {
    const fonts = document.fonts;
    if (fonts?.ready) {
      fonts.ready.then(() => sampleTextDots()).catch(() => {});
    }
    const onResize = () => {
      if (dotsRef.current.length > 0) sampleTextDots();
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [sampleTextDots]);

  const updatePointerCoords = (clientX: number, clientY: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    pointerRef.current.x = clientX - rect.left;
    pointerRef.current.y = clientY - rect.top;
    pointerRef.current.radius = rect.width < 520 ? 58 : 88;
    pointerRef.current.active = true;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (e.pointerType !== 'mouse') return;
    autoSweepRef.current.active = false;
    if (dotsRef.current.length === 0) sampleTextDots();
    updatePointerCoords(e.clientX, e.clientY);
    setEngaged(true);
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (e.pointerType !== 'mouse') return;
    if (dotsRef.current.length === 0) sampleTextDots();
    updatePointerCoords(e.clientX, e.clientY);
    if (!engaged) setEngaged(true);
    ensureLoop();
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    ensureLoop();
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = e.touches[0];
    if (!t) return;
    autoSweepRef.current.active = false;
    if (dotsRef.current.length === 0) sampleTextDots();
    updatePointerCoords(t.clientX, t.clientY);
    setEngaged(true);
    ensureLoop();
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    updatePointerCoords(t.clientX, t.clientY);
    ensureLoop();
  };

  const handleTouchEnd = () => {
    pointerRef.current.active = false;
    ensureLoop();
  };

  const handleTapSweep = () => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (dotsRef.current.length === 0) sampleTextDots();
    autoSweepRef.current = {
      active: true,
      start: performance.now(),
      duration: 1550,
    };
    setEngaged(true);
    ensureLoop();
  };

  return (
    <div
      ref={wrapRef}
      data-testid="kinetic-manifesto"
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={handleTapSweep}
      style={{ touchAction: 'pan-y' }}
      className="relative inline-block py-2 pr-3 -ml-1 pl-1 cursor-crosshair select-none group"
    >
      {/* Crisp accessible DOM phrase set in Unbounded; local radial pocket clears softly inside the live dot vortex */}
      <span
        ref={textRef}
        className="font-manifesto font-light block text-[clamp(1.5rem,4.05vw,3.55rem)] tracking-[-0.035em] leading-[1.15] text-[var(--sx-fg)] transition-colors duration-300"
      >
        Liberate the{' '}
        <span className="font-medium relative inline-block pb-1">
          mind
          <span
            aria-hidden="true"
            className="block absolute left-0 right-0 bottom-0 h-[1.5px] sm:h-[2px] bg-[var(--sx-foss)]/85 sx-hero-rule"
          />
        </span>
        <span className="text-[var(--sx-foss)] font-medium">.</span>
      </span>

      {/* High-DPI logarithmic spiral dot-vortex canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
      />

      {/* Quiet typographic micro-hint visible briefly on hover or mobile touch discoverability */}
      <span
        aria-hidden="true"
        className={`pointer-events-none block mt-2 font-mono-tech text-[10px] tracking-[0.22em] uppercase transition-opacity duration-400 ${
          engaged ? 'opacity-0' : 'opacity-45 group-hover:opacity-0'
        } text-[var(--sx-muted)]`}
      >
        <span className="hidden sm:inline">Hover to spiral</span>
        <span className="sm:hidden">Tap or drag to spiral</span>
      </span>
    </div>
  );
};
