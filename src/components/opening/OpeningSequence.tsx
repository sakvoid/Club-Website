import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Moon, Sun } from 'lucide-react';
import { SceptixLogo } from '../ui/SceptixLogo';
import { SplitText } from '../ui/MotionPrimitives';
import { Button } from '../ui/Button';
import { applyManifestoBrush, clamp, lerp, manifestoCoverage } from '../../lib/motion';
import type { OpeningStage, ThemeMode } from '../../lib/types';

interface OpeningSequenceProps {
  stage: OpeningStage;
  onStageChange: (stage: OpeningStage) => void;
  onComplete: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const SEGMENT_COUNT = 56;
const ASCII_RING_OUTER = '.:-+*=%#@.:-+*=%#@.:-+*=%#@.:-+*';
const ASCII_RING_INNER = '01/\\<>[]{}01/\\<>[]{}01';

// Total Stage 1 choreography duration: ~8.4 seconds (unhurried, cinematic, buttery)
const SPLASH_DURATION_MS = 8400;

function buildMaskGradient(values: readonly number[]): string {
  const stops: string[] = [];
  for (let i = 0; i < values.length; i++) {
    const pct = ((i + 0.5) / values.length) * 100;
    const alpha = clamp(values[i], 0, 1).toFixed(3);
    stops.push(`rgba(0,0,0,${alpha}) ${pct.toFixed(2)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

/**
 * Continuous three-stage SCEPTIX opening sequence:
 * Stage 1 (8.4s): Buttery official SCEPTIX logo emergence -> opposing ASCII orbital rings
 *                 -> kinetic "The sceptix club" wordmark -> seamless morph to manifesto.
 * Stage 2: Interactive direction-sensitive "Liberate the mind." manifesto.
 * Stage 3 (1.1s): Smooth docking handoff — phrase shrinks & glides down into the hero while
 *                 the monumental logo glides rightward to lock into PersistentLogo.
 */
export const OpeningSequence: React.FC<OpeningSequenceProps> = ({
  stage,
  onStageChange,
  onComplete,
  theme,
  onToggleTheme,
}) => {
  // 0: awaken logo | 1: spin & orbit metadata | 2: reveal "The sceptix club" | 3: dissolve into manifesto
  const [beat, setBeat] = useState<0 | 1 | 2 | 3>(0);
  const [progressPct, setProgressPct] = useState(0);
  const [coveragePct, setCoveragePct] = useState(0);

  const phraseRef = useRef<HTMLDivElement | null>(null);
  const greenOverlayRef = useRef<HTMLDivElement | null>(null);
  const targetSegmentsRef = useRef<number[]>(new Array(SEGMENT_COUNT).fill(0));
  const currentSegmentsRef = useRef<number[]>(new Array(SEGMENT_COUNT).fill(0));
  const lastRatioRef = useRef<number | null>(null);
  const lastTouchXRef = useRef<number | null>(null);
  const lastTouchYRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const userInteractedRef = useRef(false);
  const [brushRatio, setBrushRatio] = useState<number | null>(null);
  const [demoGlyphs, setDemoGlyphs] = useState('.:+=*#%');

  const triggerTransitionToHome = useCallback(() => {
    if (stage === 'transitioning' || stage === 'complete') return;
    onStageChange('transitioning');
    window.setTimeout(() => {
      onComplete();
    }, 1050);
  }, [stage, onStageChange, onComplete]);

  // Reset beats cleanly when replaying intro
  useEffect(() => {
    if (stage === 'splash') {
      setBeat(0);
      setProgressPct(0);
    }
  }, [stage]);

  // Stage 1: 8.4-second smooth choreographed timeline
  useEffect(() => {
    if (stage !== 'splash') return;
    const startTime = performance.now();
    let activeBeat: 0 | 1 | 2 | 3 = 0;

    let pRaf = 0;
    const tickProgress = (now: number) => {
      const elapsed = now - startTime;
      const pct = clamp((elapsed / SPLASH_DURATION_MS) * 100, 0, 100);
      setProgressPct(pct);

      const nextBeat: 0 | 1 | 2 | 3 =
        elapsed >= 7100 ? 3 : elapsed >= 4300 ? 2 : elapsed >= 1900 ? 1 : 0;
      if (nextBeat !== activeBeat) {
        activeBeat = nextBeat;
        setBeat(nextBeat);
      }

      if (elapsed >= SPLASH_DURATION_MS) {
        onStageChange('manifesto');
        return;
      }
      pRaf = requestAnimationFrame(tickProgress);
    };
    pRaf = requestAnimationFrame(tickProgress);

    return () => {
      cancelAnimationFrame(pRaf);
    };
  }, [stage, onStageChange]);

  // Smooth inertial interpolation loop for Stage 2 manifesto brush mask
  useEffect(() => {
    if (stage !== 'manifesto' && stage !== 'transitioning') return;

    let lastPct = -1;
    let firstPaint = true;
    const animate = () => {
      const target = targetSegmentsRef.current;
      const current = currentSegmentsRef.current;
      let dirty = false;

      for (let i = 0; i < SEGMENT_COUNT; i++) {
        const diff = Math.abs(target[i] - current[i]);
        if (diff > 0.004) {
          current[i] = lerp(current[i], target[i], 0.16);
          dirty = true;
        } else if (diff > 0) {
          current[i] = target[i];
          dirty = true;
        }
      }

      if (greenOverlayRef.current && (dirty || firstPaint)) {
        const mask = buildMaskGradient(current);
        greenOverlayRef.current.style.maskImage = mask;
        greenOverlayRef.current.style.webkitMaskImage = mask;
        firstPaint = false;

        const pct = Math.round(manifestoCoverage(current) * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          setCoveragePct(pct);
        }
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stage]);

  // Brief automatic sweep demonstration so mobile & desktop users see the interaction immediately
  useEffect(() => {
    if (stage !== 'manifesto') return;
    userInteractedRef.current = false;
    let demoRaf = 0;
    const startDelay = window.setTimeout(() => {
      if (userInteractedRef.current) return;
      const start = performance.now();
      const duration = 1750;
      const glyphs = '.:-+*=%#@01';
      let prev = 0;

      const step = (now: number) => {
        if (userInteractedRef.current) {
          setBrushRatio(null);
          return;
        }
        const t = clamp((now - start) / duration, 0, 1);
        const eased =
          t < 0.55
            ? (t / 0.55) * 0.82
            : 0.82 - ((t - 0.55) / 0.45) * 0.82;
        const from = prev;
        prev = eased;
        targetSegmentsRef.current = applyManifestoBrush(
          targetSegmentsRef.current,
          from,
          eased,
          0.05,
        );
        setBrushRatio(eased);
        setDemoGlyphs(
          `${glyphs[Math.floor(t * 21) % glyphs.length]}\n${glyphs[Math.floor(t * 13 + 3) % glyphs.length]}\n${glyphs[Math.floor(t * 17 + 7) % glyphs.length]}`,
        );
        if (t < 1) {
          demoRaf = requestAnimationFrame(step);
        } else {
          setBrushRatio(null);
        }
      };

      demoRaf = requestAnimationFrame(step);
    }, 650);

    return () => {
      window.clearTimeout(startDelay);
      cancelAnimationFrame(demoRaf);
    };
  }, [stage]);

  // Wheel / keyboard navigation during Stage 2
  useEffect(() => {
    if (stage !== 'manifesto') return;
    let wheelAccum = 0;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0) {
        wheelAccum += e.deltaY;
        if (wheelAccum > 120) {
          triggerTransitionToHome();
        }
      } else {
        wheelAccum = Math.max(0, wheelAccum + e.deltaY);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerTransitionToHome();
      } else if (e.key === 'ArrowRight') {
        const next = clamp((lastRatioRef.current ?? 0) + 0.18, 0, 1);
        targetSegmentsRef.current = applyManifestoBrush(
          targetSegmentsRef.current,
          lastRatioRef.current ?? 0,
          next,
        );
        lastRatioRef.current = next;
      } else if (e.key === 'ArrowLeft') {
        const next = clamp((lastRatioRef.current ?? 1) - 0.18, 0, 1);
        targetSegmentsRef.current = applyManifestoBrush(
          targetSegmentsRef.current,
          lastRatioRef.current ?? 1,
          next,
        );
        lastRatioRef.current = next;
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [stage, triggerTransitionToHome]);

  const computeHorizontalRatio = (clientX: number): number => {
    const el = phraseRef.current;
    if (!el) return clamp(clientX / Math.max(1, window.innerWidth), 0, 1);
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return clamp((clientX - rect.left) / rect.width, 0, 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'manifesto' || e.pointerType === 'touch') return;
    userInteractedRef.current = true;
    const ratio = computeHorizontalRatio(e.clientX);
    setBrushRatio(ratio);
    if (lastRatioRef.current !== null) {
      targetSegmentsRef.current = applyManifestoBrush(
        targetSegmentsRef.current,
        lastRatioRef.current,
        ratio,
        0.045,
      );
    }
    lastRatioRef.current = ratio;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    userInteractedRef.current = true;
    lastRatioRef.current = computeHorizontalRatio(e.clientX);
  };

  const handlePointerLeave = () => {
    lastRatioRef.current = null;
    setBrushRatio(null);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    userInteractedRef.current = true;
    lastTouchXRef.current = t.clientX;
    lastTouchYRef.current = t.clientY;
    lastRatioRef.current = computeHorizontalRatio(t.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t || lastTouchXRef.current === null || lastTouchYRef.current === null) return;
    const dx = Math.abs(t.clientX - lastTouchXRef.current);
    const dy = Math.abs(t.clientY - lastTouchYRef.current);
    if (dx > dy * 0.85) {
      const ratio = computeHorizontalRatio(t.clientX);
      setBrushRatio(ratio);
      if (lastRatioRef.current !== null) {
        targetSegmentsRef.current = applyManifestoBrush(
          targetSegmentsRef.current,
          lastRatioRef.current,
          ratio,
          0.055,
        );
      }
      lastRatioRef.current = ratio;
      lastTouchXRef.current = t.clientX;
      lastTouchYRef.current = t.clientY;
    }
  };

  const handlePaintAllToggle = () => {
    const current = manifestoCoverage(targetSegmentsRef.current);
    const nextVal = current < 0.5 ? 1 : 0;
    targetSegmentsRef.current = new Array(SEGMENT_COUNT).fill(nextVal);
    lastRatioRef.current = nextVal;
  };

  if (stage === 'complete') return null;

  const isTransitioning = stage === 'transitioning';

  // Decoupled logo rotation/scale around its own center (settles upright at 360deg on Beat 2, floats upward on Beat 3)
  const logoSpinScale =
    beat === 0
      ? 'translate3d(0, 0, 0) scale(1) rotate(0deg)'
      : beat === 1
        ? 'translate3d(0, 0, 0) scale(0.96) rotate(180deg)'
        : beat === 2
          ? 'translate3d(0, 0, 0) scale(1) rotate(360deg)'
          : 'translate3d(0, -28px, 0) scale(1.08) rotate(360deg)';

  return (
    <div
      data-testid="opening-sequence"
      data-stage={stage}
      style={{
        opacity: isTransitioning ? 0 : 1,
        transition: 'opacity 1000ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`fixed inset-0 z-[52] flex flex-col justify-between overflow-hidden bg-transparent ${
        isTransitioning ? 'pointer-events-none' : ''
      }`}
    >
      {/* Top minimal chrome */}
      <div className="relative z-[52] mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12 h-[68px] flex items-center justify-between sx-safe-top">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="inline-flex items-center gap-2 min-h-[40px] px-3 text-xs font-mono-tech text-[var(--sx-muted)] hover:text-[var(--sx-fg)] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <button
          type="button"
          onClick={triggerTransitionToHome}
          data-testid="skip-intro-button"
          className="sx-btn sx-btn-ghost inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-mono-tech cursor-pointer"
        >
          Skip intro
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Stage 1: 8.4-second Buttery Cinematic Logo -> Wordmark -> Manifesto Morph */}
      {stage === 'splash' && (
        <div className="relative z-[52] flex-1 flex flex-col items-center justify-center px-6 text-center">
          {/* Hairline Swiss registration crosshairs */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 flex items-center justify-center"
            style={{
              opacity: beat === 3 ? 0 : beat === 2 ? 0.05 : beat === 1 ? 0.14 : 0.08,
              transition: 'opacity 900ms ease',
            }}
          >
            <div className="w-full h-[1px] bg-[var(--sx-fg)]" />
            <div className="absolute h-full w-[1px] bg-[var(--sx-fg)]" />
          </div>

          {/* Outer opposing ASCII orbital ring (clears swiftly before wordmark unfolds) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-[290px] h-[290px] sm:w-[390px] sm:h-[390px] rounded-full sx-orbit-cw"
            style={{
              opacity: beat === 1 ? 0.85 : beat === 0 ? 0.45 : 0,
              transform: beat >= 2 ? 'scale(1.58)' : 'scale(1)',
              transition:
                beat >= 2
                  ? 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'opacity 1100ms cubic-bezier(0.22, 1, 0.36, 1), transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {ASCII_RING_OUTER.split('').map((glyph, i, arr) => {
              const angle = (i / arr.length) * Math.PI * 2;
              const x = 50 + Math.cos(angle) * 48.5;
              const y = 50 + Math.sin(angle) * 48.5;
              return (
                <span
                  key={i}
                  className={`absolute font-mono-tech text-[11px] -translate-x-1/2 -translate-y-1/2 ${
                    i % 8 === 0 ? 'text-[var(--sx-foss)]' : 'text-[var(--sx-muted)]'
                  }`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  {glyph}
                </span>
              );
            })}
          </div>

          {/* Inner counter-rotating ring (clears swiftly before wordmark unfolds) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-[210px] h-[210px] sm:w-[270px] sm:h-[270px] rounded-full sx-orbit-ccw"
            style={{
              opacity: beat === 1 ? 0.55 : beat === 0 ? 0.25 : 0,
              transform: beat >= 2 ? 'scale(1.42)' : 'scale(1)',
              transition:
                beat >= 2
                  ? 'opacity 300ms cubic-bezier(0.22, 1, 0.36, 1), transform 460ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'opacity 950ms ease, transform 950ms ease',
            }}
          >
            {ASCII_RING_INNER.split('').map((glyph, i, arr) => {
              const angle = (i / arr.length) * Math.PI * 2;
              const x = 50 + Math.cos(angle) * 48;
              const y = 50 + Math.sin(angle) * 48;
              return (
                <span
                  key={i}
                  className="absolute font-mono-tech text-[10px] text-[var(--sx-fg-secondary)] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  {glyph}
                </span>
              );
            })}
          </div>

          {/* Centered Flow Stack: logo ALWAYS stays cleanly centered above "THE" on every viewport */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            {/* Official SCEPTIX Logo morphing size in normal flow; stays compact on Beat 2 & 3 with generous clearance */}
            <div
              style={{
                opacity: beat === 3 ? 0 : 1,
                transition:
                  'width 860ms cubic-bezier(0.22, 1, 0.36, 1), height 860ms cubic-bezier(0.22, 1, 0.36, 1), margin 860ms cubic-bezier(0.22, 1, 0.36, 1), opacity 820ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className={`shrink-0 ${
                beat >= 2
                  ? 'w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] mb-8 sm:mb-10'
                  : 'w-[144px] h-[144px] sm:w-[192px] sm:h-[192px] mb-0'
              }`}
            >
              <div
                style={{
                  transform: logoSpinScale,
                  transition:
                    beat === 2
                      ? 'transform 920ms cubic-bezier(0.22, 1, 0.36, 1)'
                      : 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="w-full h-full will-change-transform"
              >
                <div className={beat === 0 ? 'w-full h-full sx-breathe-slow' : 'w-full h-full'}>
                  <SceptixLogo variant="solid" title="SCEPTIX official logo" className="w-full h-full" />
                </div>
              </div>
            </div>

            {/* Beat 2: "The sceptix club" unfolds after the emblem shrinks & clears above (zero overlap on any frame) */}
            <div
              style={{
                gridTemplateRows: beat >= 2 ? '1fr' : '0fr',
                opacity: beat === 2 ? 1 : 0,
                transform: beat === 3 ? 'translate3d(0, 18px, 0) scale(0.98)' : 'translate3d(0, 0, 0) scale(1)',
                transition:
                  'grid-template-rows 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 720ms cubic-bezier(0.22, 1, 0.36, 1), transform 820ms cubic-bezier(0.22, 1, 0.36, 1)',
                transitionDelay: beat === 2 ? '280ms' : '0ms',
              }}
              className="pointer-events-none grid text-center"
            >
              <div className="overflow-hidden pt-2 pb-1">
                <p className="font-mono-tech text-[11px] sm:text-xs text-[var(--sx-foss)] tracking-[0.28em] uppercase mb-3">
                  The
                </p>
                <p className="font-display flex flex-wrap items-baseline justify-center gap-x-2.5 sm:gap-x-4 leading-[0.88] tracking-[-0.06em] text-[var(--sx-fg)]">
                  <span className="text-[clamp(2.85rem,10vw,6.8rem)] font-extrabold">
                    <SplitText text="sceptix" interactive={false} />
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-block w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[var(--sx-foss)] mb-[0.14em] shrink-0"
                  />
                  <span className="sx-hero-outline text-[clamp(1.75rem,5.4vw,3.85rem)] font-bold tracking-[-0.04em]">
                    club
                  </span>
                </p>
                <div
                  className="mx-auto mt-6 h-[1px] bg-[var(--sx-foss)]"
                  style={{
                    width: beat === 2 ? '160px' : '0px',
                    transition: 'width 1050ms cubic-bezier(0.16, 1, 0.3, 1)',
                    transitionDelay: beat === 2 ? '420ms' : '0ms',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Beat 1 metadata whispers */}
          <div
            style={{
              opacity: beat === 1 ? 1 : 0,
              transform: beat === 1 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
              transition: 'opacity 1000ms ease, transform 1000ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="pointer-events-none absolute bottom-[22%] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--sx-muted)]"
          >
            <span>Est. 2023</span>
            <span className="text-[var(--sx-foss)]">·</span>
            <span>Free &amp; Open Source</span>
            <span className="text-[var(--sx-foss)]">·</span>
            <span>SJEC Mangaluru</span>
          </div>
        </div>
      )}

      {/* Stage 2 & 3: Interactive "Liberate the mind." Manifesto -> buttery dock to Home */}
      {(stage === 'manifesto' || stage === 'transitioning') && (
        <div
          className="relative z-[52] flex-1 flex flex-col items-center justify-center px-5 sm:px-8 select-none"
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          style={{ touchAction: 'pan-y' }}
        >
          {/* Floating emblem that seamlessly glides to the exact PersistentLogo right edge */}
          <div
            aria-hidden="true"
            style={{
              transform: isTransitioning
                ? 'translate3d(calc(50vw - 50%), -50%, 0) rotate(90deg) scale(1)'
                : 'translate3d(-50%, -50%, 0) rotate(0deg) scale(1)',
              opacity: isTransitioning ? 0.92 : 0.62,
              transition:
                'transform 1050ms cubic-bezier(0.22, 1, 0.36, 1), opacity 950ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="pointer-events-none fixed top-1/2 left-1/2 w-[340px] h-[340px] sm:w-[490px] sm:h-[490px] lg:w-[620px] lg:h-[620px] will-change-transform"
          >
            <SceptixLogo variant="wireframe" title="" className="w-full h-full" />
          </div>

          {/* Manifesto phrase gracefully shrinks & descends toward hero landing spot */}
          <div
            ref={phraseRef}
            data-testid="manifesto-interactive-zone"
            style={{
              transform: isTransitioning
                ? 'translate3d(-8vw, 10vh, 0) scale(0.46)'
                : 'translate3d(0, 0, 0) scale(1)',
              opacity: isTransitioning ? 0.08 : 1,
              transition:
                'transform 980ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative w-full max-w-[1160px] py-8 sm:py-12 text-center cursor-ew-resize will-change-transform"
          >
            <h1 className="font-display sx-text-balance text-[clamp(3rem,10.5vw,8.4rem)] font-bold tracking-[-0.045em] leading-[0.94] text-[var(--sx-fg)]">
              Liberate the mind.
            </h1>

            <div
              ref={greenOverlayRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 py-8 sm:py-12 flex items-center justify-center"
              style={{
                maskImage: buildMaskGradient(new Array(SEGMENT_COUNT).fill(0)),
                WebkitMaskImage: buildMaskGradient(new Array(SEGMENT_COUNT).fill(0)),
              }}
            >
              <span className="font-display sx-text-balance text-[clamp(3rem,10.5vw,8.4rem)] font-bold tracking-[-0.045em] leading-[0.94] text-[var(--sx-foss)]">
                Liberate the mind.
              </span>
            </div>

            {/* Narrow ASCII distortion boundary tracking pointer / finger / demo sweep */}
            {brushRatio !== null && !isTransitioning && (
              <div
                aria-hidden="true"
                style={{ left: `${brushRatio * 100}%` }}
                className="pointer-events-none absolute top-2 bottom-2 w-[2px] -translate-x-1/2 bg-[var(--sx-foss)]/80 flex flex-col items-center justify-between py-1"
              >
                <span className="font-mono-tech text-[10px] leading-tight text-[var(--sx-foss)] whitespace-pre select-none opacity-90">
                  {demoGlyphs}
                </span>
              </div>
            )}
          </div>

          {/* Interactive indicator & actions */}
          <div
            style={{
              opacity: isTransitioning ? 0 : 1,
              transform: isTransitioning ? 'translate3d(0, 24px, 0)' : 'translate3d(0, 0, 0)',
              transition: 'opacity 480ms ease, transform 580ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative z-20 mt-4 flex flex-col items-center gap-4 text-center max-w-xl"
          >
            <p className="font-mono-tech text-xs text-[var(--sx-muted)] leading-relaxed">
              <span className="hidden sm:inline">Sweep left to right for FOSS green · right to left to restore</span>
              <span className="sm:hidden">Drag finger across the phrase → green · ← restore</span>
            </p>

            <div className="w-56 flex items-center gap-3">
              <div className="flex-1 h-[1px] bg-[var(--sx-border-strong)] relative overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[var(--sx-foss)] transition-[width] duration-150"
                  style={{ width: `${coveragePct}%` }}
                />
              </div>
              <span
                data-testid="manifesto-coverage"
                className="font-mono-tech text-[11px] text-[var(--sx-muted)] w-9 text-right"
              >
                {coveragePct}%
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={triggerTransitionToHome}
                data-testid="manifesto-continue-button"
              >
                Enter Sceptix
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button variant="secondary" size="lg" onClick={handlePaintAllToggle}>
                {coveragePct < 50 ? 'Reveal green' : 'Reset phrase'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle footer caption & hairline progress rail during 8.4s splash */}
      <div className="relative z-20 mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12 pb-6 sx-safe-bottom flex flex-col gap-3">
        {stage === 'splash' && (
          <div className="w-full h-[1px] bg-[var(--sx-border)] overflow-hidden">
            <div
              className="h-full bg-[var(--sx-foss)] origin-left will-change-transform"
              style={{ transform: `scaleX(${(progressPct / 100).toFixed(4)})` }}
            />
          </div>
        )}
        <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--sx-muted)]">
          <span>The Sceptix Club · SJEC</span>
          <span>
            {stage === 'splash'
              ? `01 / Sequence · ${String(Math.round(progressPct)).padStart(2, '0')}%`
              : '02 / Manifesto'}
          </span>
        </div>
      </div>
    </div>
  );
};
