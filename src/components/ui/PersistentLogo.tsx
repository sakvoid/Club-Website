import React, { useEffect, useRef } from 'react';
import { SceptixLogo } from './SceptixLogo';
import { lerp, stepLogoRotation } from '../../lib/motion';

interface PersistentLogoProps {
  visible: boolean;
  routeName: string;
}

/**
 * Signature persistent interactive official SCEPTIX logo pinned along the right edge.
 * Approximately half stays outside the viewport as a living translucent mark.
 * Continuously rotates and accelerates smoothly with scroll direction/velocity + cursor inertia.
 */
export const PersistentLogo: React.FC<PersistentLogoProps> = ({ visible, routeName }) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const spin = spinRef.current;
    if (!outer || !spin) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced) {
      spin.style.transform = 'rotate(12deg)';
      return;
    }

    let angle = 0;
    let velocity = 6.5;
    let lastScrollY = window.scrollY;
    let pendingScrollDelta = 0;
    let targetOffsetX = 0;
    let targetOffsetY = 0;
    let currentOffsetX = 0;
    let currentOffsetY = 0;
    let lastFrame = performance.now();
    let rafId = 0;
    let paused = document.hidden;

    const onScroll = () => {
      const y = window.scrollY;
      pendingScrollDelta += y - lastScrollY;
      lastScrollY = y;
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetOffsetX = nx * 28;
      targetOffsetY = ny * 34;
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (paused) return;
      const dt = Math.min(0.06, Math.max(0.008, (now - lastFrame) / 1000));
      lastFrame = now;

      const delta = pendingScrollDelta;
      pendingScrollDelta *= 0.2;

      const next = stepLogoRotation(
        angle,
        velocity,
        (delta / Math.max(dt, 0.016)) * 0.22,
        dt,
        6.2,
      );
      angle = next.angle;
      velocity = next.velocity;

      currentOffsetX = lerp(currentOffsetX, targetOffsetX, 0.055);
      currentOffsetY = lerp(currentOffsetY, targetOffsetY, 0.055);

      spin.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      outer.style.transform = `translate3d(${currentOffsetX.toFixed(1)}px, calc(-50% + ${currentOffsetY.toFixed(1)}px), 0)`;

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const opacityClass = !visible
    ? 'opacity-0 scale-90'
    : routeName === 'home'
      ? 'opacity-[0.55] sm:opacity-[0.82] lg:opacity-[0.95] scale-100'
      : 'opacity-[0.3] sm:opacity-[0.55] lg:opacity-[0.72] scale-[0.94]';

  return (
    <div
      ref={outerRef}
      data-testid="persistent-logo"
      aria-hidden="true"
      style={{ transform: 'translate3d(0px, -50%, 0)' }}
      className={`fixed top-1/2 -right-[170px] sm:-right-[245px] lg:-right-[310px] z-[1] pointer-events-none select-none w-[340px] h-[340px] sm:w-[490px] sm:h-[490px] lg:w-[620px] lg:h-[620px] transition-[opacity,scale] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${opacityClass}`}
    >
      <div ref={spinRef} className="w-full h-full will-change-transform">
        <SceptixLogo variant="wireframe" title="" className="w-full h-full" />
      </div>
    </div>
  );
};
