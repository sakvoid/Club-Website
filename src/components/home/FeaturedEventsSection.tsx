import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarPlus, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Container } from '../ui/Container';
import { SectionHeading } from '../ui/SectionHeading';
import { Button } from '../ui/Button';
import { PixelButton } from '../ui/PixelButton';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { EditorialVisual } from '../ui/EditorialVisual';
import { getEvents } from '../../lib/data';
import { computeCountdownParts, getNextUpcomingEvent } from '../../lib/eventsTimeline';
import { useRouter } from '../layout/RouterContext';

const DIAL_NUMERALS = [
  { num: '12', angle: 0, shortLabel: 'Inauguration', degLabel: '000°' },
  { num: '02', angle: 60, shortLabel: 'Linux & Vim', degLabel: '060°' },
  { num: '04', angle: 120, shortLabel: 'JS Jumpstart', degLabel: '120°' },
  { num: '06', angle: 180, shortLabel: '30 Days Code', degLabel: '180°' },
  { num: '08', angle: 240, shortLabel: 'Black Mirror', degLabel: '240°' },
  { num: '10', angle: 300, shortLabel: 'HackToFuture', degLabel: '300°' },
];

const AUTO_INTERVAL_MS = 4800;

/**
 * Helper to compute SVG arc path for the live luminous radial sweep wedge.
 */
function describeSectorPath(cx: number, cy: number, r: number, endDeg: number): string {
  const clamped = Math.max(0.5, Math.min(359.9, endDeg));
  const startRad = -Math.PI / 2;
  const endRad = ((clamped - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = clamped > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

function describeArcPath(cx: number, cy: number, r: number, endDeg: number): string {
  const clamped = Math.max(1, Math.min(359.9, endDeg));
  const startRad = -Math.PI / 2;
  const endRad = ((clamped - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = clamped > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

/**
 * Featured Events Section (#18).
 * Innovative Horological Chronometer & Connected Time-Machine Stage:
 * - Dual-hand mechanical movement (hour hand + sweeping +360° escapement hand)
 * - Counter-rotating azimuth ring & live glowing sector arc
 * - Drag directly on the clock face with pointer/touch to turn through history
 * - Center aperture displaying live photo preview + active hour telemetry
 * - Physical wired hairline bridge connecting the chronometer straight into the
 *   shutter-revealed event stage + synchronized chapter rail below.
 */
export const FeaturedEventsSection: React.FC = () => {
  const { navigate } = useRouter();
  const dialRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const allEvents = getEvents();
  const orderedIds = [
    'inauguration',
    'intro-linux-vim',
    'js-jumpstart',
    '30-days-of-code',
    'black-mirror',
    'hacktofuture-2',
  ];
  const milestones = orderedIds
    .map((id) => allEvents.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const [activeIdx, setActiveIdx] = useState(5); // HackToFuture 2.0
  const [hourRotation, setHourRotation] = useState(300);
  const [minuteRotation, setMinuteRotation] = useState(0);
  const [ringRotation, setRingRotation] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [progressCycle, setProgressCycle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const selectIndex = (nextIdx: number, manual = true) => {
    const count = milestones.length;
    const normalized = ((nextIdx % count) + count) % count;
    if (normalized === activeIdx && manual) return;

    const targetAngle = DIAL_NUMERALS[normalized].angle;
    setHourRotation((prev) => {
      const currentMod = ((prev % 360) + 360) % 360;
      let delta = targetAngle - currentMod;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      return prev + delta;
    });
    // Wind the sweep escapement hand forward a full revolution on every milestone switch
    setMinuteRotation((prev) => prev + 360);
    setRingRotation((prev) => prev - 30);
    setActiveIdx(normalized);
    setProgressCycle((c) => c + 1);
  };

  useEffect(() => {
    if (!autoPlay || isDragging) return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        const next = (prev + 1) % milestones.length;
        setHourRotation((a) => a + 60);
        setMinuteRotation((m) => m + 360);
        setRingRotation((r) => r - 30);
        setProgressCycle((c) => c + 1);
        return next;
      });
    }, AUTO_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [autoPlay, isDragging, milestones.length]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = dialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let deg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
    deg = ((deg % 360) + 360) % 360;
    const snappedIdx = Math.round(deg / 60) % milestones.length;
    if (snappedIdx !== activeIdx) {
      selectIndex(snappedIdx, false);
    }
  };

  const activeEvent = milestones[activeIdx] ?? milestones[0];
  const activeSlot = DIAL_NUMERALS[activeIdx] ?? DIAL_NUMERALS[0];
  const hasPhoto = Boolean(activeEvent.imageUrl) && !imgFailed[activeEvent.id];
  const nextUpcoming = getNextUpcomingEvent(allEvents);
  const [countdownLabel, setCountdownLabel] = useState(() =>
    nextUpcoming ? computeCountdownParts(nextUpcoming.dateISO).compactLabel : '',
  );

  useEffect(() => {
    if (!nextUpcoming) return;
    const update = () => setCountdownLabel(computeCountdownParts(nextUpcoming.dateISO).compactLabel);
    update();
    const id = window.setInterval(update, 30_000);
    return () => window.clearInterval(id);
  }, [nextUpcoming]);

  return (
    <section
      id="featured-events"
      className="relative z-10 py-20 sm:py-28"
    >
      <Container>
        <RevealOnScroll variant="up">
          <SectionHeading
            index="04"
            eyebrow="Featured Events"
            title="Turn the dial through Sceptix history."
            description="Drag the chronometer face, click any hour numeral, or jump along the chapter rail — watch the dual hands lock onto every milestone."
            action={
              <Button variant="secondary" onClick={() => navigate('/events')}>
                View all events
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            }
          />
        </RevealOnScroll>

        {/* Unified Wired Chronometer Console */}
        <div className="mt-12 border border-[var(--sx-border-strong)] bg-[var(--sx-surface)]/35 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* LEFT: Interactive Dual-Hand Chronometer */}
            <div className="lg:col-span-5 relative p-6 sm:p-9 lg:p-10 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-[var(--sx-border)] bg-[var(--sx-bg)]/70">
              {/* Top bezel telemetry */}
              <div className="w-full flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-muted)] mb-5">
                <span className="inline-flex items-center gap-2 text-[var(--sx-foss)]">
                  <span className="relative flex w-2 h-2">
                    <span className="absolute inset-0 rounded-full bg-[var(--sx-foss)] sx-pulse-ring" />
                    <span className="relative w-2 h-2 rounded-full bg-[var(--sx-foss)]" />
                  </span>
                  <span>Chrono Lock · {activeSlot.degLabel}</span>
                </span>
                <span>{isDragging ? 'Scrubbing' : 'Drag Dial'}</span>
              </div>

              {/* Physical draggable dial face */}
              <div
                ref={dialRef}
                onPointerDown={(e) => {
                  isDraggingRef.current = true;
                  setIsDragging(true);
                  setAutoPlay(false);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateFromPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!isDraggingRef.current) return;
                  updateFromPointer(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                  isDraggingRef.current = false;
                  setIsDragging(false);
                }}
                onPointerCancel={() => {
                  isDraggingRef.current = false;
                  setIsDragging(false);
                }}
                className={`relative w-[290px] h-[290px] sm:w-[356px] sm:h-[356px] mx-auto select-none touch-none ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <svg viewBox="0 0 360 360" className="w-full h-full" aria-hidden="true">
                  <defs>
                    <radialGradient id="sx-dial-glow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="var(--sx-foss)" stopOpacity="0.16" />
                      <stop offset="68%" stopColor="var(--sx-foss)" stopOpacity="0.04" />
                      <stop offset="100%" stopColor="var(--sx-foss)" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Soft interior ambient wash */}
                  <circle cx="180" cy="180" r="166" fill="url(#sx-dial-glow)" />

                  {/* Active radial sector wedge pointing to current chapter */}
                  <g
                    style={{
                      transform: `rotate(${hourRotation - 30}deg)`,
                      transformOrigin: '180px 180px',
                      transition: 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <path
                      d={describeSectorPath(180, 180, 160, 60)}
                      fill="var(--sx-foss)"
                      fillOpacity="0.085"
                    />
                  </g>

                  {/* Outer machined bezel ring */}
                  <circle
                    cx="180"
                    cy="180"
                    r="170"
                    fill="none"
                    stroke="var(--sx-border-strong)"
                    strokeWidth="1"
                  />

                  {/* Live luminous radial progress arc */}
                  <path
                    d={describeArcPath(180, 180, 170, ((activeIdx + 1) / milestones.length) * 360)}
                    fill="none"
                    stroke="var(--sx-foss)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={{ transition: 'd 600ms ease, opacity 300ms ease' }}
                  />

                  {/* Counter-rotating azimuth gear ring */}
                  <g
                    style={{
                      transform: `rotate(${ringRotation}deg)`,
                      transformOrigin: '180px 180px',
                      transition: 'transform 980ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    <circle
                      cx="180"
                      cy="180"
                      r="116"
                      fill="none"
                      stroke="var(--sx-border)"
                      strokeWidth="1"
                      strokeDasharray="2 6"
                    />
                    <circle
                      cx="180"
                      cy="180"
                      r="96"
                      fill="none"
                      stroke="var(--sx-border-strong)"
                      strokeWidth="1"
                      strokeDasharray="12 18"
                      strokeOpacity="0.5"
                    />
                  </g>

                  {/* 60 precision chronometer ticks */}
                  {Array.from({ length: 60 }).map((_, i) => {
                    const deg = i * 6;
                    const isMajor = i % 10 === 0;
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const r1 = isMajor ? 148 : 160;
                    const r2 = 166;
                    return (
                      <line
                        key={i}
                        x1={180 + Math.cos(rad) * r1}
                        y1={180 + Math.sin(rad) * r1}
                        x2={180 + Math.cos(rad) * r2}
                        y2={180 + Math.sin(rad) * r2}
                        stroke={isMajor ? 'var(--sx-foss)' : 'var(--sx-border-strong)'}
                        strokeWidth={isMajor ? 2.4 : 1}
                        strokeOpacity={isMajor ? 1 : 0.65}
                      />
                    );
                  })}

                  {/* Fast-sweeping Escapement / Minute Hand (+360° spin on switch) */}
                  <g
                    style={{
                      transform: `rotate(${minuteRotation}deg)`,
                      transformOrigin: '180px 180px',
                      transition: 'transform 960ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <line
                      x1="180"
                      y1="204"
                      x2="180"
                      y2="54"
                      stroke="var(--sx-fg)"
                      strokeOpacity="0.28"
                      strokeWidth="1"
                    />
                    <circle cx="180" cy="54" r="2.2" fill="var(--sx-fg)" fillOpacity="0.6" />
                  </g>

                  {/* Main Tapered Precision Hour Hand */}
                  <g
                    style={{
                      transform: `rotate(${hourRotation}deg)`,
                      transformOrigin: '180px 180px',
                      transition: 'transform 780ms cubic-bezier(0.34, 1.24, 0.64, 1)',
                    }}
                  >
                    {/* Tail counterweight */}
                    <line
                      x1="180"
                      y1="216"
                      x2="180"
                      y2="180"
                      stroke="var(--sx-muted)"
                      strokeWidth="2.5"
                    />
                    <circle cx="180" cy="216" r="3" fill="var(--sx-muted)" />
                    {/* Primary FOSS needle */}
                    <polygon
                      points="177.2,180 182.8,180 180.8,66 179.2,66"
                      fill="var(--sx-foss)"
                    />
                    <circle cx="180" cy="66" r="6" fill="var(--sx-foss)" />
                    <circle cx="180" cy="66" r="2.2" fill="var(--sx-on-foss)" />
                  </g>
                </svg>

                {/* Live Center Memory Aperture (mini live photo + active hour code) */}
                <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92px] h-[92px] sm:w-[108px] sm:h-[108px] rounded-full border border-[var(--sx-foss)]/60 bg-[var(--sx-bg)] overflow-hidden flex flex-col items-center justify-center shadow-[0_0_24px_var(--sx-foss-glow)]">
                  {hasPhoto && (
                    <img
                      key={`aperture-${activeEvent.id}`}
                      src={activeEvent.imageUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-32 scale-110 sx-clock-curtain"
                    />
                  )}
                  <span className="relative z-10 font-mono-tech text-[10px] tracking-[0.18em] text-[var(--sx-foss)]">
                    HR
                  </span>
                  <span
                    key={`hr-${activeSlot.num}`}
                    className="relative z-10 font-display text-2xl sm:text-3xl font-bold tracking-[-0.04em] leading-none text-[var(--sx-fg)] sx-clock-text-in"
                  >
                    {activeSlot.num}
                  </span>
                </div>

                {/* Interactive Hour Numeral Nodes */}
                {DIAL_NUMERALS.map((slot, idx) => {
                  const rad = ((slot.angle - 90) * Math.PI) / 180;
                  const pctX = 50 + Math.cos(rad) * 35.5;
                  const pctY = 50 + Math.sin(rad) * 35.5;
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={slot.num}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setAutoPlay(false);
                        selectIndex(idx);
                      }}
                      aria-label={`Jump to ${milestones[idx]?.title}`}
                      style={{ left: `${pctX}%`, top: `${pctY}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center font-mono-tech text-xs font-medium cursor-pointer transition-all duration-300 border ${
                        active
                          ? 'bg-[var(--sx-foss)] text-[var(--sx-on-foss)] border-[var(--sx-foss)] scale-115 shadow-[0_0_18px_var(--sx-foss-ring)]'
                          : 'bg-[var(--sx-bg)]/95 text-[var(--sx-fg)] border-[var(--sx-border-strong)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)]'
                      }`}
                    >
                      {slot.num}
                    </button>
                  );
                })}
              </div>

              {/* Transport controls + live cycle progress hairline */}
              <div className="mt-7 w-full max-w-[300px] flex flex-col gap-3">
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      selectIndex(activeIdx - 1);
                    }}
                    aria-label="Previous event on dial"
                    className="sx-btn sx-btn-secondary w-10 h-10 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay((p) => !p);
                      setProgressCycle((c) => c + 1);
                    }}
                    aria-label={autoPlay ? 'Pause clock rotation' : 'Resume clock rotation'}
                    className="sx-btn sx-btn-secondary relative min-h-[40px] px-4 flex-1 inline-flex items-center justify-center gap-2 text-xs font-mono-tech cursor-pointer overflow-hidden"
                  >
                    {autoPlay ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Auto-advancing</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Resume clock</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      selectIndex(activeIdx + 1);
                    }}
                    aria-label="Next event on dial"
                    className="sx-btn sx-btn-secondary w-10 h-10 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Live hairline countdown bar */}
                <div className="h-[2px] w-full bg-[var(--sx-border)] overflow-hidden">
                  {autoPlay && !isDragging && (
                    <div
                      key={progressCycle}
                      className="h-full w-full bg-[var(--sx-foss)] sx-clock-sweep-fill"
                    />
                  )}
                </div>
              </div>

              {/* Physical signal bridge connector dot on desktop linking dial -> event stage */}
              <span
                aria-hidden="true"
                className="hidden lg:flex items-center absolute -right-[5px] top-1/2 -translate-y-1/2 z-20"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--sx-foss)] shadow-[0_0_10px_var(--sx-foss-ring)]" />
              </span>
            </div>

            {/* RIGHT: Connected Shutter-Transition Event Stage */}
            <div className="lg:col-span-7 flex flex-col justify-between bg-[var(--sx-surface)]/30">
              {/* Top signal header strip wired to the dial */}
              <div className="px-6 sm:px-8 py-4 border-b border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="text-[var(--sx-foss)] font-medium">
                    HOUR {activeSlot.num}
                  </span>
                  <span className="text-[var(--sx-border-strong)]" aria-hidden="true">
                    ──
                  </span>
                  <span className="text-[var(--sx-fg)]">{activeEvent.category}</span>
                </div>
                <span className="text-[var(--sx-muted)]">{activeEvent.displayDate}</span>
              </div>

              {/* Cinema shutter image stage */}
              <div className="relative aspect-[16/9] border-b border-[var(--sx-border)] bg-[var(--sx-bg)] overflow-hidden">
                {hasPhoto ? (
                  <img
                    key={`photo-${activeEvent.id}`}
                    src={activeEvent.imageUrl}
                    alt={activeEvent.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgFailed((prev) => ({ ...prev, [activeEvent.id]: true }))
                    }
                    className="w-full h-full object-cover sx-clock-curtain"
                  />
                ) : (
                  <div key={`art-${activeEvent.id}`} className="w-full h-full sx-clock-curtain">
                    <EditorialVisual
                      pattern={activeEvent.visualPattern}
                      label={activeEvent.displayDate}
                      code={activeEvent.category}
                      className="w-full h-full border-0"
                    />
                  </div>
                )}
              </div>

              {/* Event narrative synchronized with hand lock */}
              <div key={`copy-${activeEvent.id}`} className="p-6 sm:p-8 flex-1 flex flex-col justify-between sx-clock-text-in">
                <div>
                  <h3 className="font-display text-[clamp(1.9rem,3.4vw,2.85rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[var(--sx-fg)]">
                    {activeEvent.title}
                  </h3>
                  <p className="mt-3.5 text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)] max-w-[54ch]">
                    {activeEvent.description}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-4 font-mono-tech text-xs">
                  <span className="text-[var(--sx-muted)]">
                    {activeEvent.timeLabel} · {activeEvent.venue}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/events?event=${activeEvent.id}`)}
                    className="sx-underline-link text-[var(--sx-fg)] hover:text-[var(--sx-foss)] cursor-pointer"
                  >
                    Open milestone details
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized Bottom Chapter Rail connecting all 6 clock stops */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-[var(--sx-border)] divide-y sm:divide-y-0 divide-x divide-[var(--sx-border)] bg-[var(--sx-bg)]/85">
            {DIAL_NUMERALS.map((slot, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={slot.num}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    selectIndex(idx);
                  }}
                  className={`relative text-left px-4 py-3.5 transition-colors cursor-pointer overflow-hidden ${
                    active
                      ? 'bg-[var(--sx-surface)] text-[var(--sx-fg)]'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:bg-[var(--sx-surface)]/45'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ transform: active ? 'scaleX(1)' : 'scaleX(0)' }}
                    className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--sx-foss)] origin-left transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                  <span
                    className={`block font-mono-tech text-[10px] tracking-[0.14em] ${
                      active ? 'text-[var(--sx-foss)]' : ''
                    }`}
                  >
                    HR {slot.num}
                  </span>
                  <span className="mt-1 block font-display text-sm font-semibold tracking-[-0.02em] truncate">
                    {slot.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Live Next Edition Countdown Callout Strip */}
          {nextUpcoming && (
            <div className="border-t border-[var(--sx-border)] bg-[var(--sx-bg)]/92 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 font-mono-tech text-xs">
                <span className="inline-flex items-center gap-2 text-[var(--sx-foss)] font-medium uppercase tracking-[0.14em]">
                  <span className="w-2 h-2 rounded-full bg-[var(--sx-foss)] sx-spine-glow" />
                  Next: {nextUpcoming.title}
                </span>
                {countdownLabel && (
                  <span className="px-2 py-0.5 border border-[var(--sx-foss)]/50 text-[var(--sx-fg)] tabular-nums">
                    T− {countdownLabel}
                  </span>
                )}
              </div>
              <PixelButton
                variant="foss"
                size="sm"
                onClick={() => navigate(`/events?event=${nextUpcoming.id}`)}
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Reserve / Countdown
              </PixelButton>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
};
