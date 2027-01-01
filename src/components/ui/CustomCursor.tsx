import React, { useEffect, useRef, useState } from 'react';

/**
 * Minimal contextual desktop-only custom cursor.
 * Automatically disabled on touch devices, narrow screens, and prefers-reduced-motion.
 * Displays crisp monospace labels (VIEW, OPEN, DRAG, EXPLORE, SCROLL, DISCOVER)
 * based on the nearest ancestor with `data-cursor="..."`.
 */
export const CustomCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [active, setActive] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<string | null>(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const posRef = useRef({ x: -100, y: -100 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(pointer: fine) and (hover: hover)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;
    setEnabled(true);

    let rafId = 0;

    const tick = () => {
      posRef.current.x += (targetRef.current.x - posRef.current.x) * 0.22;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * 0.22;
      const el = dotRef.current;
      if (el) {
        const off = labelRef.current ? 'translate(18px, 18px)' : 'translate(-50%, -50%)';
        el.style.transform = `translate3d(${posRef.current.x.toFixed(1)}px, ${posRef.current.y.toFixed(1)}px, 0) ${off}`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetRef.current = { x: e.clientX, y: e.clientY };
      setActive(true);
      const target = e.target as HTMLElement | null;
      const tagged = target?.closest?.('[data-cursor]') as HTMLElement | null;
      const nextLabel = tagged?.dataset.cursor || null;
      labelRef.current = nextLabel;
      setLabel(nextLabel);
    };

    const onLeave = () => {
      setActive(false);
      labelRef.current = null;
      setLabel(null);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-[90] transition-[opacity,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hidden lg:flex items-center justify-center rounded-full border ${
        !active
          ? 'opacity-0 w-2 h-2 border-transparent'
          : label
            ? 'opacity-95 h-6 px-2.5 w-auto bg-[var(--sx-foss)] border-[var(--sx-foss)] text-[var(--sx-on-foss)] shadow-md'
            : 'opacity-70 w-3 h-3 bg-transparent border-[var(--sx-foss)]'
      }`}
    >
      {label && (
        <span className="font-mono-tech text-[9px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap">
          {label}
        </span>
      )}
    </div>
  );
};
