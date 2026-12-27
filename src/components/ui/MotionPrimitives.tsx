import React, { useEffect, useRef, useState } from 'react';

/**
 * Thin FOSS-green scroll reading progress bar pinned cleanly at the top edge.
 */
export const ScrollProgressRail: React.FC = () => {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const update = () => {
      if (!barRef.current) return;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / max));
      barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[55] h-[2px] pointer-events-none bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-[var(--sx-foss)] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
};

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'up' | 'mask' | 'curtain' | 'scale';
  delay?: number;
  threshold?: number;
  immediate?: boolean;
}

/**
 * GPU-friendly scroll reveal supporting slide, mask wipe, horizontal curtain reveal,
 * and scale settle.
 *
 * IMPORTANT: IntersectionObserver observes the UNCLIPPED outer wrapper while the
 * clip-path / transform animation runs strictly on the inner wrapper — otherwise
 * Chromium reports clip-path: inset(100% ...) elements as 0x0 and never reveals them.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  variant = 'up',
  delay = 0,
  threshold = 0.01,
  immediate = false,
}) => {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced || immediate) {
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }

    const el = sentinelRef.current;
    if (!el) return;

    const revealIfInView = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.05 && rect.bottom > -40) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (revealIfInView()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            setVisible(true);
            observer.disconnect();
            return;
          }
        }
      },
      { threshold, rootMargin: '0px 0px 40px 0px' },
    );
    observer.observe(el);

    const onScroll = () => {
      if (revealIfInView()) {
        observer.disconnect();
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [threshold, immediate]);

  const variantClass =
    variant === 'mask'
      ? 'sx-reveal-mask'
      : variant === 'curtain'
        ? 'sx-reveal-curtain'
        : variant === 'scale'
          ? 'sx-reveal-scale'
          : 'sx-reveal-up';

  return (
    <div ref={sentinelRef} className={className}>
      <div
        style={{ transitionDelay: `${delay}ms` }}
        className={`sx-reveal h-full ${variantClass} ${visible ? 'is-visible' : ''}`}
      >
        {children}
      </div>
    </div>
  );
};

interface SplitTextProps {
  text: string;
  className?: string;
  interactive?: boolean;
}

/**
 * Interactive character-by-character wordmark inspired by sceptix.in's hero.
 */
export const SplitText: React.FC<SplitTextProps> = ({
  text,
  className = '',
  interactive = true,
}) => {
  return (
    <span className={className} aria-label={text}>
      {text.split('').map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          aria-hidden="true"
          className={interactive ? 'sx-split-char' : 'inline-block'}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </span>
  );
};

interface RollingTextProps {
  text: string;
  className?: string;
}

/**
 * Dual-layer vertical rolling-letter typography directly inspired by sceptix.in's
 * signature Explore More links — each character rolls sequentially into FOSS green.
 */
export const RollingText: React.FC<RollingTextProps> = ({ text, className = '' }) => {
  return (
    <span className={`sx-roll-link ${className}`} aria-label={text}>
      {text.split('').map((char, idx) => {
        const display = char === ' ' ? '\u00A0' : char;
        return (
          <span key={`${char}-${idx}`} aria-hidden="true" className="sx-roll-char">
            <span style={{ transitionDelay: `${idx * 24}ms` }}>{display}</span>
            <span style={{ transitionDelay: `${idx * 24}ms` }}>{display}</span>
          </span>
        );
      })}
    </span>
  );
};
