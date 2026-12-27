import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, MapPin, Minus, Plus, Search, Sparkles, X } from 'lucide-react';
import { Container } from '../ui/Container';
import { EditorialVisual } from '../ui/EditorialVisual';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { EventFilmstrip } from './EventFilmstrip';
import {
  getEventCategories,
  getEvents,
  getRelatedMembersForEvent,
  getRelatedProjectsForEvent,
} from '../../lib/data';
import { filterEvents } from '../../lib/motion';
import { useRouter } from '../layout/RouterContext';
import type { ClubEvent } from '../../lib/types';

const TIMING_OPTIONS = ['All', 'Upcoming', 'Past'] as const;

const HTF_GALLERY_FALLBACK = [
  '/assets/projects/htf1.avif',
  '/assets/projects/htf2.avif',
  '/assets/projects/htf3.avif',
  '/assets/projects/htf4.avif',
];

interface EraGroup {
  key: string;
  label: string;
  sublabel: string;
  items: ClubEvent[];
}

function groupByEra(events: ClubEvent[]): EraGroup[] {
  const upcoming = events.filter((e) => e.timing === 'Upcoming');
  const past = events.filter((e) => e.timing !== 'Upcoming');

  const years = new Map<string, ClubEvent[]>();
  past.forEach((ev) => {
    const yr = ev.dateISO.slice(0, 4);
    if (!years.has(yr)) years.set(yr, []);
    years.get(yr)!.push(ev);
  });

  const groups: EraGroup[] = [];
  if (upcoming.length > 0) {
    groups.push({ key: 'upcoming', label: 'Next', sublabel: 'Upcoming edition', items: upcoming });
  }

  Array.from(years.keys())
    .sort((a, b) => Number(b) - Number(a))
    .forEach((yr) => {
      groups.push({
        key: yr,
        label: yr,
        sublabel: `${years.get(yr)!.length} chapter${years.get(yr)!.length === 1 ? '' : 's'}`,
        items: years.get(yr)!,
      });
    });

  return groups;
}

function useCountdown(dateISO: string, active: boolean): string {
  const [label, setLabel] = useState('');
  useEffect(() => {
    if (!active) return;
    const target = new Date(`${dateISO}T09:00:00`).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setLabel('Live / Announcement soon');
        return;
      }
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      setLabel(`${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`);
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [dateISO, active]);
  return label;
}

const CountdownBadge: React.FC<{ dateISO: string }> = ({ dateISO }) => {
  const label = useCountdown(dateISO, true);
  if (!label) return null;
  return (
    <span className="font-mono-tech text-[11px] text-[var(--sx-foss)] border border-[var(--sx-foss)]/50 px-2.5 py-0.5 whitespace-nowrap">
      T− {label}
    </span>
  );
};

function getEventGallery(ev: ClubEvent): string[] {
  if (/hacktofuture/i.test(ev.title)) return HTF_GALLERY_FALLBACK;
  return ev.imageUrl ? [ev.imageUrl] : [];
}

/**
 * Events Archive (/events) — "Travelling through time."
 * - Continuous scroll-drawn FOSS-green timeline spine with glowing era junctions
 * - Oversized background year rolling watermark synced to scroll position
 * - Quick-jump year pills for effortless one-hand time navigation
 * - Upcoming events: live countdown + pulsing indicator; Past events: monochrome archival grain
 * - Poster-to-Reality fragment modal with interactive scrubbable/swipeable photography filmstrip
 *   and verified links to related Projects & Council/Organisers
 */
export const EventsPage: React.FC = () => {
  const { navigate } = useRouter();
  const events = getEvents();
  const categories = getEventCategories();

  const [timing, setTiming] = useState<string>('All');
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeYear, setActiveYear] = useState<string>('NEXT');
  const [visibleIds, setVisibleIds] = useState<Record<string, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [modalEventId, setModalEventId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('event') || null;
  });
  const [shatterActive, setShatterActive] = useState(false);

  const spineWrapperRef = useRef<HTMLDivElement | null>(null);
  const spineBeamRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const eraRefs = useRef<Record<string, HTMLElement | null>>({});
  const savedScrollRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const filtered = useMemo(
    () => filterEvents(events, timing, category, query),
    [events, timing, category, query],
  );
  const eraGroups = useMemo(() => groupByEra(filtered), [filtered]);
  const modalEvent = modalEventId ? events.find((e) => e.id === modalEventId) ?? null : null;

  // Scroll-drawn spine beam + active background year tracking
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const wrap = spineWrapperRef.current;
      const beam = spineBeamRef.current;
      if (wrap && beam) {
        const rect = wrap.getBoundingClientRect();
        const mid = window.innerHeight * 0.6;
        const progress = Math.min(1, Math.max(0, (mid - rect.top) / Math.max(1, rect.height)));
        beam.style.transform = `scaleY(${progress})`;
      }

      let currentLabel = eraGroups[0]?.label.toUpperCase() ?? '2024';
      for (const era of eraGroups) {
        const el = eraRefs.current[era.key];
        if (!el) continue;
        if (el.getBoundingClientRect().top <= window.innerHeight * 0.45) {
          currentLabel = era.label.toUpperCase();
        }
      }
      setActiveYear(currentLabel);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [eraGroups, expandedId]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setVisibleIds((prev) => {
          const next = { ...prev };
          let changed = false;
          entries.forEach((entry) => {
            const id = (entry.target as HTMLElement).dataset.eventId;
            if (id && entry.isIntersecting && !next[id]) {
              next[id] = true;
              changed = true;
            }
          });
          return changed ? next : prev;
        });
      },
      { rootMargin: '-10% 0px -18% 0px', threshold: 0.1 },
    );
    Object.values(itemRefs.current).forEach((el) => {
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [filtered]);

  const openPosterToReality = (ev: ClubEvent) => {
    savedScrollRef.current = window.scrollY;
    setModalEventId(ev.id);
    setShatterActive(true);
    window.setTimeout(() => setShatterActive(false), 820);
  };

  const closeModal = () => {
    setModalEventId(null);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollRef.current, behavior: 'auto' });
    });
  };

  useEffect(() => {
    if (!modalEvent) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  });

  const relatedProjects = modalEvent ? getRelatedProjectsForEvent(modalEvent) : [];
  const relatedPeople = modalEvent ? getRelatedMembersForEvent(modalEvent) : [];
  const modalGallery = modalEvent ? getEventGallery(modalEvent) : [];

  return (
    <div className="relative z-10 pt-28 sm:pt-32 pb-24 overflow-x-clip">
      {/* Oversized scrolling background year typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-[24vh] -z-0 flex justify-end pr-4 sm:pr-10 overflow-hidden select-none opacity-[0.04]"
      >
        <span
          key={activeYear}
          className="font-display font-bold tracking-[-0.06em] leading-none text-[clamp(6.5rem,24vw,22rem)] text-[var(--sx-fg)] sx-state-num-in"
        >
          {activeYear}
        </span>
      </div>

      <Container>
        {/* Monumental Header + Timing Toggle */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--sx-border)]">
          <div>
            <p className="font-mono-tech text-xs text-[var(--sx-foss)] mb-3">
              The Time Machine · Since 2023
            </p>
            <h1 className="font-display text-[clamp(3rem,9vw,7.4rem)] font-bold tracking-[-0.052em] leading-[0.86] text-[var(--sx-fg)]">
              Events
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick-jump era buttons */}
            <div className="flex items-center gap-1.5 font-mono-tech text-[11px]">
              {eraGroups.map((era) => (
                <button
                  key={era.key}
                  type="button"
                  onClick={() => {
                    const target = eraRefs.current[era.key];
                    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="min-h-[44px] sm:min-h-[36px] px-3 border border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                >
                  {era.label}
                </button>
              ))}
            </div>

            <div
              className="inline-flex border border-[var(--sx-border)]"
              role="group"
              aria-label="Filter by event timing"
            >
              {TIMING_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setTiming(option);
                    setExpandedId(null);
                  }}
                  className={`min-h-[44px] sm:min-h-[36px] px-3.5 text-[10px] font-mono-tech uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                    timing === option
                      ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)]'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Non-Overlapping Category Filter Rail + Search */}
        <div className="relative z-10 py-5 border-b border-[var(--sx-border)] flex items-center justify-between gap-4">
          <div
            className="flex items-center gap-5 overflow-x-auto no-scrollbar flex-1 py-1"
            role="group"
            aria-label="Filter by event category"
          >
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setExpandedId(null);
                  }}
                  className={`relative min-h-[44px] sm:min-h-[36px] inline-flex items-center pb-1 text-xs font-mono-tech whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'text-[var(--sx-fg)] font-medium'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {cat}
                  <span
                    aria-hidden="true"
                    style={{ transform: active ? 'scaleX(1)' : 'scaleX(0)' }}
                    className="absolute left-0 right-0 bottom-1 h-[1.5px] bg-[var(--sx-foss)] origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </button>
              );
            })}
          </div>

          {searchOpen || query ? (
            <label className="relative flex items-center shrink-0">
              <span className="sr-only">Search events</span>
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => {
                  if (!query) setSearchOpen(false);
                }}
                placeholder="Search..."
                className="w-36 sm:w-52 min-h-[44px] sm:min-h-[36px] pl-3 pr-9 text-xs font-mono-tech bg-transparent border border-[var(--sx-border-strong)] text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:border-[var(--sx-foss)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearchOpen(false);
                }}
                aria-label="Clear event search"
                className="absolute right-2.5 text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open event search"
              className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="py-24 text-center border-b border-[var(--sx-border)]">
            <p className="font-display text-2xl text-[var(--sx-fg)]">No matching events.</p>
            <button
              type="button"
              onClick={() => {
                setTiming('All');
                setCategory('All');
                setQuery('');
              }}
              className="sx-btn sx-btn-secondary mt-6 min-h-[44px] px-5 text-xs font-mono-tech cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          /* Live Scroll-Linked Vertical Chronology Spine */
          <div ref={spineWrapperRef} className="relative z-10 mt-12 sm:mt-16 pl-7 sm:pl-12 lg:pl-16">
            <div
              aria-hidden="true"
              className="absolute left-[7px] sm:left-[15px] lg:left-[23px] top-0 bottom-0 w-[1px] bg-[var(--sx-border)]"
            />
            <div
              ref={spineBeamRef}
              aria-hidden="true"
              style={{ transform: 'scaleY(0)' }}
              className="absolute left-[6.5px] sm:left-[14.5px] lg:left-[22.5px] top-0 bottom-0 w-[2px] bg-[var(--sx-foss)] origin-top will-change-transform"
            />

            <div className="space-y-16 sm:space-y-24">
              {eraGroups.map((era) => (
                <section
                  key={era.key}
                  ref={(el) => {
                    eraRefs.current[era.key] = el;
                  }}
                  aria-labelledby={`era-${era.key}`}
                  className="scroll-mt-24"
                >
                  <div className="relative mb-8 sm:mb-10 pb-4 border-b border-[var(--sx-border)] flex items-end justify-between gap-4">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[25px] sm:-left-[37px] lg:-left-[45px] bottom-[-6px] w-3 h-3 border border-[var(--sx-foss)] bg-[var(--sx-bg)] rotate-45"
                    />
                    <h2
                      id={`era-${era.key}`}
                      className={`font-display text-[clamp(2.4rem,6vw,4.8rem)] font-bold tracking-[-0.05em] leading-[0.86] uppercase ${
                        era.key === 'upcoming' ? 'text-[var(--sx-foss)]' : 'text-[var(--sx-fg)]'
                      }`}
                    >
                      {era.label}
                    </h2>
                    <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--sx-muted)] pb-1">
                      {era.sublabel}
                    </span>
                  </div>

                  <div className="space-y-10 sm:space-y-12">
                    {era.items.map((ev) => {
                      const hasPhoto = Boolean(ev.imageUrl) && !failedImages[ev.id];
                      const isUpcoming = ev.timing === 'Upcoming';
                      const isExpanded = expandedId === ev.id;
                      const isLit = isUpcoming || Boolean(visibleIds[ev.id]);
                      const evGallery = getEventGallery(ev);

                      return (
                        <RevealOnScroll key={ev.id} variant="up">
                          <div className="relative">
                            <span
                              aria-hidden="true"
                              className={`absolute -left-[25px] sm:-left-[37px] lg:-left-[45px] top-8 z-10 w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
                                isLit ? 'bg-[var(--sx-foss)]' : 'bg-[var(--sx-border-strong)]'
                              } ${isUpcoming ? 'sx-spine-glow' : ''}`}
                            />

                            <article
                              ref={(el) => {
                                itemRefs.current[ev.id] = el;
                              }}
                              data-event-id={ev.id}
                              className={`group relative border transition-colors duration-500 overflow-hidden bg-[var(--sx-bg)]/92 ${
                                isUpcoming
                                  ? 'border-[var(--sx-foss)]'
                                  : 'border-[var(--sx-border)] hover:border-[var(--sx-border-strong)]'
                              }`}
                            >
                              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                                {/* Poster / Photo Plate (click opens Poster-to-Reality modal) */}
                                <button
                                  type="button"
                                  data-cursor="OPEN"
                                  onClick={() => openPosterToReality(ev)}
                                  aria-label={`Open memories and details for ${ev.title}`}
                                  className="lg:col-span-5 relative sx-poster-sheen aspect-[16/10] bg-[#06080c] border-b lg:border-b-0 lg:border-r border-[var(--sx-border)] overflow-hidden cursor-pointer block w-full text-left"
                                >
                                  {hasPhoto ? (
                                    <>
                                      <img
                                        src={ev.imageUrl}
                                        alt={ev.title}
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setFailedImages((prev) => ({ ...prev, [ev.id]: true }))
                                        }
                                        className={`w-full h-full object-contain transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035] ${
                                          !isUpcoming ? 'grayscale-[85%] group-hover:grayscale-0' : ''
                                        }`}
                                      />
                                      {!isUpcoming && (
                                        <span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute inset-0 sx-film-grain opacity-40"
                                        />
                                      )}
                                    </>
                                  ) : (
                                    <EditorialVisual
                                      pattern={ev.visualPattern}
                                      label={ev.displayDate}
                                      code={ev.category}
                                      className="w-full h-full border-0"
                                    />
                                  )}
                                </button>

                                {/* Broadsheet Copy */}
                                <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between gap-5">
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                                      <div className="flex items-center gap-2.5 flex-wrap">
                                        <span
                                          className={`inline-flex items-center gap-1.5 ${
                                            isUpcoming
                                              ? 'text-[var(--sx-foss)] font-medium'
                                              : 'text-[var(--sx-muted)]'
                                          }`}
                                        >
                                          <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                              isUpcoming
                                                ? 'bg-[var(--sx-foss)]'
                                                : 'bg-[var(--sx-muted)]'
                                            }`}
                                          />
                                          {ev.timing.toUpperCase()}
                                        </span>
                                        <span className="text-[var(--sx-border-strong)]" aria-hidden="true">
                                          /
                                        </span>
                                        <span className="text-[var(--sx-fg-secondary)]">
                                          {ev.category}
                                        </span>
                                        {isUpcoming && <CountdownBadge dateISO={ev.dateISO} />}
                                      </div>
                                      <span className="text-[var(--sx-muted)]">{ev.displayDate}</span>
                                    </div>

                                    <h3 className="mt-4 font-display text-[clamp(1.55rem,2.8vw,2.45rem)] font-bold tracking-[-0.036em] leading-[1.04] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors duration-300">
                                      {ev.title}
                                    </h3>

                                    <p className="mt-3 text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)] max-w-[58ch]">
                                      {ev.summary}
                                    </p>
                                  </div>

                                  <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                                      <span className="inline-flex items-center gap-1.5">
                                        <MapPin className="w-3 h-3 text-[var(--sx-foss)]" aria-hidden="true" />
                                        {ev.venue}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{ev.timeLabel}</span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => openPosterToReality(ev)}
                                        className="sx-btn sx-btn-primary min-h-[44px] sm:min-h-[38px] px-4 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                      >
                                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                                        {evGallery.length > 1 ? 'Memories' : 'Open event'}
                                      </button>
                                      <button
                                        type="button"
                                        aria-expanded={isExpanded}
                                        onClick={() =>
                                          setExpandedId((prev) => (prev === ev.id ? null : ev.id))
                                        }
                                        className="sx-btn sx-btn-secondary min-h-[44px] sm:min-h-[38px] px-3.5 text-[11px] font-mono-tech inline-flex items-center gap-1.5 cursor-pointer"
                                      >
                                        {isExpanded ? 'Hide' : 'Brief'}
                                        {isExpanded ? (
                                          <Minus className="w-3 h-3" aria-hidden="true" />
                                        ) : (
                                          <Plus className="w-3 h-3" aria-hidden="true" />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* In-Place Highlights & Filmstrip Drawer */}
                              <div className="sx-accordion" data-open={isExpanded}>
                                <div>
                                  <div className="border-t border-[var(--sx-border)] bg-[var(--sx-surface)]/55 p-5 sm:p-8 space-y-6">
                                    <p className="text-sm sm:text-[15px] leading-[1.7] text-[var(--sx-fg-secondary)] max-w-[64ch]">
                                      {ev.description}
                                    </p>
                                    {evGallery.length > 0 && (
                                      <EventFilmstrip images={evGallery} title={ev.title} />
                                    )}
                                  </div>
                                </div>
                              </div>
                            </article>
                          </div>
                        </RevealOnScroll>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </Container>

      {/* Poster-to-Reality Transformation Modal with Connected Projects & Organisers */}
      {modalEvent &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
            onClick={closeModal}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/90 sx-backdrop-in"
          >
            <div
              key={modalEvent.id}
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                const s = touchStartRef.current;
                const t = e.changedTouches[0];
                touchStartRef.current = null;
                if (!s || !t) return;
                if (t.clientY - s.y > 90 && Math.abs(t.clientY - s.y) > Math.abs(t.clientX - s.x)) {
                  closeModal();
                }
              }}
              className="relative w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-5 sm:p-9 sx-modal-in"
            >
              {/* Animated rectangular Poster-to-Reality fragment grid on open */}
              {shatterActive && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 grid grid-cols-4 grid-rows-3"
                >
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const col = (idx % 4) - 1.5;
                    const row = Math.floor(idx / 4) - 1;
                    return (
                      <div
                        key={idx}
                        className="bg-[var(--sx-fg)] border border-[var(--sx-foss)]/35 sx-tile-resolve"
                        style={{
                          animationDelay: `${idx * 28}ms`,
                          ['--tx' as string]: `${col * 28}px`,
                          ['--ty' as string]: `${row * 22}px`,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Mobile grab handle */}
              <div
                aria-hidden="true"
                className="sm:hidden w-12 h-1 bg-[var(--sx-border-strong)] rounded-full mx-auto mb-4"
              />

              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--sx-border)]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] mb-2">
                    <span className="text-[var(--sx-foss)]">{modalEvent.timing.toUpperCase()}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--sx-muted)]">{modalEvent.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--sx-muted)]">{modalEvent.displayDate}</span>
                  </div>
                  <h2
                    id="event-modal-title"
                    className="font-display text-[clamp(1.75rem,4vw,2.9rem)] font-bold tracking-[-0.04em] leading-[0.98]"
                  >
                    {modalEvent.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close event dialog"
                  className="w-11 h-11 sm:w-9 sm:h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 space-y-6">
                {modalGallery.length > 0 ? (
                  <EventFilmstrip images={modalGallery} title={modalEvent.title} />
                ) : (
                  <div className="aspect-[16/9] border border-[var(--sx-border)] overflow-hidden">
                    <EditorialVisual
                      pattern={modalEvent.visualPattern}
                      label={modalEvent.displayDate}
                      code={modalEvent.category}
                      className="w-full h-full border-0"
                    />
                  </div>
                )}

                <p className="text-sm sm:text-[15px] leading-[1.7] text-[var(--sx-fg-secondary)]">
                  {modalEvent.description}
                </p>

                <div className="flex flex-wrap gap-2 font-mono-tech text-[10px]">
                  {modalEvent.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 border border-[var(--sx-border)] text-[var(--sx-fg)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Ecosystem links: Related Projects & Organisers */}
                {(relatedProjects.length > 0 || relatedPeople.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[var(--sx-border)]">
                    {relatedProjects.length > 0 && (
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3">
                          Built for this event
                        </p>
                        <div className="space-y-2">
                          {relatedProjects.map((proj) => (
                            <button
                              key={proj.id}
                              type="button"
                              onClick={() => {
                                closeModal();
                                navigate(`/projects/${proj.slug}`);
                              }}
                              className="w-full text-left flex items-center justify-between gap-2 py-1.5 text-sm font-medium text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors cursor-pointer"
                            >
                              <span className="truncate">{proj.name}</span>
                              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {relatedPeople.length > 0 && (
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3">
                          Council &amp; Leads
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {relatedPeople.map((person) => (
                            <button
                              key={person.id}
                              type="button"
                              onClick={() => {
                                closeModal();
                                navigate(`/members?member=${person.id}`);
                              }}
                              className="min-h-[38px] px-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] text-xs font-mono-tech transition-colors cursor-pointer"
                            >
                              {person.displayName}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {(modalEvent.registrationUrl ?? modalEvent.relatedRepoUrl) && (
                  <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap gap-3">
                    <a
                      href={modalEvent.registrationUrl ?? modalEvent.relatedRepoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="sx-btn sx-btn-primary min-h-[44px] px-5 text-xs font-medium inline-flex items-center gap-2"
                    >
                      {modalEvent.registrationUrl
                        ? modalEvent.registrationLabel ?? 'Explore event'
                        : 'Source repository'}
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
              <p className="sm:hidden mt-5 text-center font-mono-tech text-[10px] text-[var(--sx-muted)]">
                Swipe down to return to timeline
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
