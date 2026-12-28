import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ThemeMode } from '../../lib/types';
import { buildPixelCascade, easeOutCubic } from '../../lib/pixelTransition';

export interface ThemeRevealOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: (origin?: ThemeRevealOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'sceptix-theme';
const SVG_NS = 'http://www.w3.org/2000/svg';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

interface ActiveTransition {
  rafId: number;
  cancelled: boolean;
  skipViewTransition?: () => void;
  canvasCleanup?: () => void;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const clipPathRef = useRef<SVGClipPathElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef<ActiveTransition | null>(null);
  const seedRef = useRef(17);

  const applyTheme = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    if (next === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', next === 'dark' ? '#050505' : '#f5f5f2');
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme, applyTheme]);

  const clearActiveTransition = useCallback(() => {
    const prev = activeRef.current;
    if (!prev) return;
    prev.cancelled = true;
    cancelAnimationFrame(prev.rafId);
    try {
      prev.skipViewTransition?.();
    } catch {
      // Ignore already-finished transition
    }
    prev.canvasCleanup?.();
    activeRef.current = null;
    document.documentElement.classList.remove('sx-pixel-vt', 'sx-theme-switching');
    if (clipPathRef.current) {
      clipPathRef.current.replaceChildren();
    }
  }, []);

  useEffect(() => clearActiveTransition, [clearActiveTransition]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  /** Fallback canvas cascade for browsers without View Transitions API support. */
  const runCanvasFallback = useCallback(
    (next: ThemeMode, x: number, y: number) => {
      const canvas = fallbackCanvasRef.current;
      if (!canvas) {
        setThemeState(next);
        return;
      }

      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.style.display = 'block';
      canvas.style.opacity = '1';

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        canvas.style.display = 'none';
        setThemeState(next);
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      seedRef.current = (seedRef.current + 13) % 997;
      const plan = buildPixelCascade(width, height, x, y, undefined, seedRef.current);
      const targetBg = next === 'dark' ? '#050505' : '#f5f5f2';
      const glintColor = next === 'dark' ? 'rgba(57, 211, 83, 0.55)' : 'rgba(20, 128, 47, 0.45)';

      const job: ActiveTransition = {
        rafId: 0,
        cancelled: false,
        canvasCleanup: () => {
          ctx.clearRect(0, 0, width, height);
          canvas.style.display = 'none';
          canvas.style.opacity = '1';
        },
      };
      activeRef.current = job;

      let startTime: number | null = null;
      let swapped = false;

      const frame = (now: number) => {
        if (job.cancelled) return;
        if (startTime === null) startTime = now;
        const elapsed = now - startTime;

        ctx.clearRect(0, 0, width, height);

        if (!swapped && elapsed >= plan.totalDurationMs * 0.88) {
          swapped = true;
          applyTheme(next);
          setThemeState(next);
        }

        const fadeOut =
          elapsed > plan.totalDurationMs
            ? Math.max(0, 1 - (elapsed - plan.totalDurationMs) / 220)
            : 1;
        canvas.style.opacity = fadeOut.toFixed(3);

        for (let i = 0; i < plan.cells.length; i++) {
          const cell = plan.cells[i];
          const local = (elapsed - cell.flipAtMs) / cell.flipDurationMs;
          if (local <= 0) continue;

          const p = easeOutCubic(local);
          const s = (cell.size + 0.8) * p;
          const ox = cell.x + (cell.size - s) / 2;
          const oy = cell.y + (cell.size - s) / 2;

          ctx.fillStyle = targetBg;
          ctx.fillRect(ox, oy, s, s);

          if (local < 1) {
            ctx.strokeStyle = glintColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(ox + 0.5, oy + 0.5, Math.max(0, s - 1), Math.max(0, s - 1));
          }
        }

        if (elapsed < plan.totalDurationMs + 220) {
          job.rafId = requestAnimationFrame(frame);
        } else {
          job.canvasCleanup?.();
          if (activeRef.current === job) activeRef.current = null;
        }
      };

      job.rafId = requestAnimationFrame(frame);
    },
    [applyTheme],
  );

  const toggleTheme = useCallback(
    (origin?: ThemeRevealOrigin) => {
      const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      // Cleanly cancel any in-flight cascade so rapid dark<->light presses always reverse cleanly
      clearActiveTransition();

      if (prefersReduced) {
        setThemeState(next);
        return;
      }

      const x = origin?.x ?? window.innerWidth - 48;
      const y = origin?.y ?? 36;

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>;
          finished: Promise<void>;
          skipTransition: () => void;
        };
      };

      const clipPathEl = clipPathRef.current;
      if (typeof doc.startViewTransition !== 'function' || !clipPathEl) {
        runCanvasFallback(next, x, y);
        return;
      }

      const width = window.innerWidth;
      const height = window.innerHeight;
      seedRef.current = (seedRef.current + 13) % 997;
      const plan = buildPixelCascade(width, height, x, y, undefined, seedRef.current);

      // Populate SVG clipPath rects once (hidden at 0x0) before the transition starts
      const frag = document.createDocumentFragment();
      const rects: SVGRectElement[] = new Array(plan.cells.length);
      for (let i = 0; i < plan.cells.length; i++) {
        const cell = plan.cells[i];
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', (cell.x + cell.size / 2).toFixed(1));
        rect.setAttribute('y', (cell.y + cell.size / 2).toFixed(1));
        rect.setAttribute('width', '0');
        rect.setAttribute('height', '0');
        rect.setAttribute('rx', '0');
        frag.appendChild(rect);
        rects[i] = rect;
      }
      clipPathEl.replaceChildren(frag);

      // Freeze slow CSS transitions so both old & new snapshots are 100% razor-sharp
      const root = document.documentElement;
      root.classList.add('sx-theme-switching', 'sx-pixel-vt');
      root.dataset.pixelThemeTransition = 'running';

      try {
        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            applyTheme(next);
            setThemeState(next);
          });
        });

        const job: ActiveTransition = {
          rafId: 0,
          cancelled: false,
          skipViewTransition: () => transition.skipTransition(),
        };
        activeRef.current = job;

        let settledCount = 0;
        const settled = new Uint8Array(plan.cells.length);

        const cleanup = () => {
          if (activeRef.current === job) activeRef.current = null;
          root.classList.remove('sx-pixel-vt', 'sx-theme-switching');
          delete root.dataset.pixelThemeTransition;
          clipPathEl.replaceChildren();
        };

        transition.ready
          .then(() => {
            if (job.cancelled) return;
            let startTime: number | null = null;

            const step = (now: number) => {
              if (job.cancelled) return;
              if (startTime === null) startTime = now;
              const elapsed = now - startTime;

              for (let i = 0; i < plan.cells.length; i++) {
                if (settled[i]) continue;
                const cell = plan.cells[i];
                const raw = (elapsed - cell.flipAtMs) / cell.flipDurationMs;
                if (raw <= 0) continue;

                const rect = rects[i];
                if (raw >= 1) {
                  rect.setAttribute('x', String(cell.x));
                  rect.setAttribute('y', String(cell.y));
                  rect.setAttribute('width', String(cell.size));
                  rect.setAttribute('height', String(cell.size));
                  settled[i] = 1;
                  settledCount++;
                } else {
                  const p = easeOutCubic(raw);
                  const w = Math.max(1, Math.round(cell.size * p));
                  const off = Math.round((cell.size - w) / 2);
                  rect.setAttribute('x', String(cell.x + off));
                  rect.setAttribute('y', String(cell.y + off));
                  rect.setAttribute('width', String(w));
                  rect.setAttribute('height', String(w));
                }
              }

              if (settledCount < plan.cells.length && elapsed < plan.totalDurationMs + 120) {
                job.rafId = requestAnimationFrame(step);
              } else {
                // Ensure every single pixel is filled before releasing the View Transition
                for (let i = 0; i < plan.cells.length; i++) {
                  if (!settled[i]) {
                    const cell = plan.cells[i];
                    rects[i].setAttribute('x', String(cell.x));
                    rects[i].setAttribute('y', String(cell.y));
                    rects[i].setAttribute('width', String(cell.size));
                    rects[i].setAttribute('height', String(cell.size));
                  }
                }
                cleanup();
                try {
                  transition.skipTransition();
                } catch {
                  // Already done
                }
              }
            };

            job.rafId = requestAnimationFrame(step);
          })
          .catch(() => {
            if (!job.cancelled) cleanup();
          });

        transition.finished
          .finally(() => {
            if (!job.cancelled) cleanup();
          })
          .catch(() => {
            // Ignore aborted transition rejections
          });
      } catch {
        root.classList.remove('sx-pixel-vt', 'sx-theme-switching');
        delete root.dataset.pixelThemeTransition;
        clipPathEl.replaceChildren();
        runCanvasFallback(next, x, y);
      }
    },
    [theme, applyTheme, clearActiveTransition, runCanvasFallback],
  );

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
      {/* Zero-layout SVG clipPath defining the live 1 -> 4 -> 10 -> many pixel cascade mask */}
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        shapeRendering="crispEdges"
        className="pointer-events-none fixed left-0 top-0 h-0 w-0 overflow-hidden"
      >
        <defs>
          <clipPath
            id="sx-pixel-theme-clip"
            ref={clipPathRef}
            clipPathUnits="userSpaceOnUse"
            clipRule="nonzero"
          />
        </defs>
      </svg>
      {/* Fallback canvas used only when View Transitions API is unavailable */}
      <canvas
        ref={fallbackCanvasRef}
        aria-hidden="true"
        style={{ display: 'none' }}
        className="pointer-events-none fixed inset-0 z-[10000]"
      />
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
