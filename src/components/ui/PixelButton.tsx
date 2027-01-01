import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../layout/ThemeContext';

export type PixelButtonVariant = 'primary' | 'secondary' | 'ghost' | 'foss';
export type PixelButtonSize = 'sm' | 'md' | 'lg';

interface SharedPixelProps {
  variant?: PixelButtonVariant;
  size?: PixelButtonSize;
  className?: string;
  children: React.ReactNode;
}

type PixelButtonProps = SharedPixelProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    as?: 'button';
  };

type PixelLinkProps = SharedPixelProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

const SIZE_CLASSES: Record<PixelButtonSize, string> = {
  sm: 'min-h-[38px] px-4 py-1.5 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[50px] px-7 py-3 text-sm',
};

const BASE_CLASSES: Record<PixelButtonVariant, string> = {
  primary: 'bg-[var(--sx-fg)] text-[var(--sx-bg)] border-[var(--sx-fg)]',
  secondary: 'bg-[var(--sx-bg)]/80 text-[var(--sx-fg)] border-[var(--sx-border-strong)]',
  ghost: 'bg-transparent text-[var(--sx-fg-secondary)] border-[var(--sx-border)]',
  foss: 'bg-[var(--sx-foss)] text-[var(--sx-on-foss)] border-[var(--sx-foss)]',
};

const HOVER_TEXT_CLASSES: Record<PixelButtonVariant, string> = {
  primary: 'text-[var(--sx-on-foss)]',
  secondary: 'text-[var(--sx-bg)]',
  ghost: 'text-[var(--sx-fg)]',
  foss: 'text-[var(--sx-bg)]',
};

interface CellState {
  x: number;
  y: number;
  size: number;
  dist: number;
  jitter: number;
  delay: number;
  /** Current 0..1 reveal level (smoothly fills on hover, dissolves on leave). */
  level: number;
  /** Transient sparkle energy (0..1) triggered on pointer sweep. */
  spark: number;
}

interface PixelMatrixController {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  hovered: boolean;
  onPointerEnter: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  onFocus: (e: React.FocusEvent<HTMLElement>) => void;
  onBlur: () => void;
}

/** Deterministic fast hash so every button has a lively, unique pixel breakup. */
function cellHash(i: number, j: number): number {
  let n = Math.imul(i + 3, 374761393) ^ Math.imul(j + 11, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  return (Math.imul(n, 1274126177) >>> 0) / 4294967295;
}

function usePixelMatrix(variant: PixelButtonVariant): PixelMatrixController {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellsRef = useRef<CellState[]>([]);
  const dimsRef = useRef({ w: 0, h: 0, dpr: 1, cellSize: 8 });
  const hoveredRef = useRef(false);
  const modeRef = useRef<'fill' | 'drain' | 'idle'>('idle');
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const reducedMotionRef = useRef(false);
  const isMotionReduced = useCallback(
    () =>
      reducedMotionRef.current ||
      (typeof document !== 'undefined' &&
        document.documentElement.dataset.motion === 'reduced'),
    [],
  );

  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);

  const ensureGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.ceil(rect.width);
    const h = Math.ceil(rect.height);
    const cellSize = w > 180 ? 9 : 8;

    if (dimsRef.current.w !== w || dimsRef.current.h !== h || dimsRef.current.dpr !== dpr) {
      dimsRef.current = { w, h, dpr, cellSize };
      canvas.width = w * dpr;
      canvas.height = h * dpr;

      const cols = Math.ceil(w / cellSize);
      const rows = Math.ceil(h / cellSize);
      const next: CellState[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          next.push({
            x: c * cellSize,
            y: r * cellSize,
            size: cellSize,
            dist: 0,
            jitter: cellHash(c, r),
            delay: 0,
            level: hoveredRef.current ? 1 : 0,
            spark: 0,
          });
        }
      }
      cellsRef.current = next;
    }
    return true;
  }, []);

  const seedOrigin = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ox = Math.min(rect.width, Math.max(0, clientX - rect.left));
    const oy = Math.min(rect.height, Math.max(0, clientY - rect.top));
    const maxD = Math.max(
      12,
      Math.hypot(Math.max(ox, rect.width - ox), Math.max(oy, rect.height - oy)),
    );

    const cells = cellsRef.current;
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const cx = cell.x + cell.size / 2;
      const cy = cell.y + cell.size / 2;
      const d = Math.hypot(cx - ox, cy - oy) / maxD;
      cell.dist = d;
      // Exponential-feeling scatter delay: seed pixels erupt immediately, far edge trails organically
      cell.delay = Math.pow(d, 0.85) * 0.24 + cell.jitter * 0.14;
    }
  }, []);

  const getPalette = useCallback(() => {
    const isDark = theme === 'dark';
    const foss = isDark ? [57, 211, 83] : [20, 128, 47];
    const bright = isDark ? [146, 255, 165] : [64, 185, 88];
    const fg = isDark ? [245, 245, 245] : [8, 8, 8];
    const soft = isDark ? [26, 46, 31] : [214, 236, 218];

    if (variant === 'primary') {
      return { fill: foss, edge: bright };
    }
    if (variant === 'secondary') {
      return { fill: fg, edge: foss };
    }
    if (variant === 'foss') {
      return { fill: fg, edge: bright };
    }
    return { fill: soft, edge: foss };
  }, [theme, variant]);

  const drawFrame = useCallback(
    (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = 0;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.008, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;

      const { w, h, dpr } = dimsRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const { fill, edge } = getPalette();
      const cells = cellsRef.current;
      const mode = modeRef.current;
      let stillActive = false;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];

        if (mode === 'fill') {
          if (cell.delay > 0) {
            cell.delay = Math.max(0, cell.delay - dt);
            stillActive = true;
          } else if (cell.level < 1) {
            cell.level = Math.min(1, cell.level + dt * (5.2 + cell.jitter * 2.4));
            stillActive = true;
          }
        } else if (mode === 'drain') {
          if (cell.delay > 0) {
            cell.delay = Math.max(0, cell.delay - dt * 1.35);
            stillActive = true;
          } else if (cell.level > 0) {
            cell.level = Math.max(0, cell.level - dt * (4.6 + cell.jitter * 2.8));
            stillActive = true;
          }
        }

        if (cell.spark > 0) {
          cell.spark = Math.max(0, cell.spark - dt * 3.8);
          stillActive = true;
        }

        if (cell.level <= 0.01 && cell.spark <= 0.02) continue;

        // Crisp square mosaic pop from center of cell
        const s = cell.size * Math.min(1, Math.max(0.28, cell.level * 1.04));
        const ox = cell.x + (cell.size - s) / 2;
        const oy = cell.y + (cell.size - s) / 2;

        // Frontier pixels flash luminous FOSS green / bright mint right before locking in
        const isEdge = cell.level > 0.04 && cell.level < 0.88;
        const useEdge = isEdge || cell.spark > 0.25;
        const rgb = useEdge ? edge : fill;
        const alpha = Math.min(1, cell.level * (isEdge ? 1.1 : 1) + cell.spark * 0.45);

        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
        ctx.fillRect(
          Math.floor(ox),
          Math.floor(oy),
          Math.ceil(s + (cell.level >= 0.96 ? 0.6 : 0)),
          Math.ceil(s + (cell.level >= 0.96 ? 0.6 : 0)),
        );
      }

      if (stillActive) {
        rafRef.current = requestAnimationFrame(drawFrame);
      } else {
        rafRef.current = 0;
        if (modeRef.current === 'drain') {
          modeRef.current = 'idle';
          ctx.clearRect(0, 0, w, h);
        }
      }
    },
    [getPalette],
  );

  const kickLoop = useCallback(() => {
    if (rafRef.current) return;
    lastTsRef.current = performance.now();
    rafRef.current = requestAnimationFrame(drawFrame);
  }, [drawFrame]);

  const startFill = useCallback(
    (clientX: number, clientY: number) => {
      hoveredRef.current = true;
      setHovered(true);
      if (isMotionReduced()) return;
      if (!ensureGrid()) return;
      seedOrigin(clientX, clientY);
      modeRef.current = 'fill';
      kickLoop();
    },
    [ensureGrid, seedOrigin, kickLoop, isMotionReduced],
  );

  const startDrain = useCallback(() => {
    hoveredRef.current = false;
    setHovered(false);
    if (isMotionReduced()) return;
    const cells = cellsRef.current;
    for (let i = 0; i < cells.length; i++) {
      // Dissolve outward from randomized clusters so exit feels like pixels scattering away
      cells[i].delay = cells[i].jitter * 0.16 + (1 - cells[i].dist) * 0.08;
    }
    modeRef.current = 'drain';
    kickLoop();
  }, [kickLoop, isMotionReduced]);

  const disturbNear = useCallback(
    (clientX: number, clientY: number) => {
      if (!hoveredRef.current || isMotionReduced()) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const cells = cellsRef.current;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const d = Math.hypot(c.x + c.size / 2 - px, c.y + c.size / 2 - py);
        if (d < 26) {
          c.spark = Math.max(c.spark, (1 - d / 26) * 0.95);
        }
      }
      kickLoop();
    },
    [kickLoop, isMotionReduced],
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    canvasRef,
    hovered,
    onPointerEnter: (e) => {
      if (e.pointerType === 'mouse') startFill(e.clientX, e.clientY);
    },
    onPointerMove: (e) => {
      if (e.pointerType === 'mouse') disturbNear(e.clientX, e.clientY);
    },
    onPointerLeave: startDrain,
    onPointerDown: (e) => {
      startFill(e.clientX, e.clientY);
      if (e.pointerType !== 'mouse') {
        window.setTimeout(() => {
          startDrain();
        }, 360);
      }
    },
    onFocus: (e) => {
      if (!e.currentTarget.matches(':focus-visible')) return;
      const r = e.currentTarget.getBoundingClientRect();
      startFill(r.left + r.width / 2, r.top + r.height / 2);
    },
    onBlur: startDrain,
  };
}

/** Shared internal chrome: pixel-chamfer frame, live flood canvas, and 4 detaching corner pixel pips. */
const PixelButtonChrome: React.FC<{
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  variant: PixelButtonVariant;
  hovered: boolean;
  children: React.ReactNode;
}> = ({ canvasRef, variant, hovered, children }) => {
  const hoverText = HOVER_TEXT_CLASSES[variant];

  return (
    <>
      {/* Live pointer-seeded pixel flood matrix */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      />
      {/* Corner pixel micro-pips rendered cleanly inside overflow-visible wrapper */}
      <span
        aria-hidden="true"
        className={`sx-px-corner sx-px-tl ${hovered ? 'is-hovered' : ''}`}
      />
      <span
        aria-hidden="true"
        className={`sx-px-corner sx-px-tr ${hovered ? 'is-hovered' : ''}`}
      />
      <span
        aria-hidden="true"
        className={`sx-px-corner sx-px-bl ${hovered ? 'is-hovered' : ''}`}
      />
      <span
        aria-hidden="true"
        className={`sx-px-corner sx-px-br ${hovered ? 'is-hovered' : ''}`}
      />
      {/* Crisp content layer switching cleanly into high-contrast hover ink */}
      <span
        className={`relative z-10 inline-flex items-center justify-center gap-2 transition-colors duration-180 ${
          hovered ? `${hoverText} delay-75` : 'delay-0'
        }`}
      >
        {children}
      </span>
    </>
  );
};

/**
 * Stepped pixel-chamfer button featuring a live pointer-seeded pixel flood fill,
 * cursor-sparkle pixel wake, and popping corner pixel pips.
 */
export const PixelButton: React.FC<PixelButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}) => {
  const px = usePixelMatrix(variant);

  return (
    <button
      type={type}
      data-pixel-button={variant}
      data-hovered={px.hovered ? 'true' : 'false'}
      onPointerEnter={(e) => {
        px.onPointerEnter(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        px.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        px.onPointerLeave();
        onPointerLeave?.(e);
      }}
      onPointerDown={(e) => {
        px.onPointerDown(e);
        onPointerDown?.(e);
      }}
      onFocus={(e) => {
        px.onFocus(e);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        px.onBlur();
        onBlur?.(e);
      }}
      className={`sx-px-btn group relative inline-flex items-center justify-center border font-medium tracking-[-0.01em] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.96] transition-[border-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sx-bg)] ${
        BASE_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${px.hovered ? 'border-[var(--sx-foss)]' : ''} ${className}`}
      {...props}
    >
      <PixelButtonChrome canvasRef={px.canvasRef} variant={variant} hovered={px.hovered}>
        {children}
      </PixelButtonChrome>
    </button>
  );
};

/** Anchor counterpart to PixelButton for external links like "View on GitHub". */
export const PixelLink: React.FC<PixelLinkProps> = ({
  variant = 'ghost',
  size = 'sm',
  className = '',
  children,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}) => {
  const px = usePixelMatrix(variant);

  return (
    <a
      data-pixel-link={variant}
      data-hovered={px.hovered ? 'true' : 'false'}
      onPointerEnter={(e) => {
        px.onPointerEnter(e);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        px.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        px.onPointerLeave();
        onPointerLeave?.(e);
      }}
      onPointerDown={(e) => {
        px.onPointerDown(e);
        onPointerDown?.(e);
      }}
      onFocus={(e) => {
        px.onFocus(e);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        px.onBlur();
        onBlur?.(e);
      }}
      className={`sx-px-btn group relative inline-flex items-center justify-center border font-medium tracking-[-0.01em] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.96] transition-[border-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sx-bg)] ${
        BASE_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${px.hovered ? 'border-[var(--sx-foss)]' : ''} ${className}`}
      {...props}
    >
      <PixelButtonChrome canvasRef={px.canvasRef} variant={variant} hovered={px.hovered}>
        {children}
      </PixelButtonChrome>
    </a>
  );
};
