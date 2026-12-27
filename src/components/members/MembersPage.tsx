import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Github,
  Linkedin,
  Search,
  X,
} from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { MemberCard } from './MemberCard';
import { AsciiPortrait } from './AsciiPortrait';
import {
  getMemberGroups,
  getMembers,
  getRelatedEventsForMember,
  getRelatedProjectsForMember,
} from '../../lib/data';
import { filterMembers } from '../../lib/motion';
import { captureFlipSnapshot, playFlipAnimation, type FlipSnapshot } from '../../lib/flip';
import { useRouter } from '../layout/RouterContext';
import type { Member, MemberGroup } from '../../lib/types';

const CHAPTERS: { group: MemberGroup; index: string; title: string; subtitle: string }[] = [
  { group: 'Council', index: '01', title: 'THE COUNCIL', subtitle: 'Student leads steering the club' },
  { group: 'Members', index: '02', title: 'THE MEMBERS', subtitle: 'Active builders & contributors' },
  { group: 'Alumni', index: '03', title: 'THE ALUMNI', subtitle: 'Founding cohorts & mentors' },
];

/**
 * Members Directory (/members) — "People emerging from code."
 * - Responsive 2-column mobile grid + staggered 3-column desktop poster wall
 * - Real Canvas ASCII initial portraits that assemble on entry & distort on hover/touch
 * - Genuine FLIP spatial transformation when switching Wall <-> Roster
 * - Oversized background word (COUNCIL / MEMBERS / ALUMNI / ALL) synced to active filter
 * - Full-screen / centered Member Dossier modal with swipe-left/right, swipe-down close,
 *   connected Projects & Events deep links, and scroll-position preservation
 */
export const MembersPage: React.FC = () => {
  const { navigate } = useRouter();
  const members = getMembers();
  const groups = getMemberGroups();

  const [activeGroup, setActiveGroup] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'wall' | 'roster'>('wall');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const p = new URLSearchParams(window.location.search).get('member');
    return p || null;
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const flipSnapshotRef = useRef<FlipSnapshot | null>(null);
  const savedScrollRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(
    () => filterMembers(members, activeGroup, query),
    [members, activeGroup, query],
  );

  const selectedIdx = selectedId ? filtered.findIndex((m) => m.id === selectedId) : -1;
  const selectedMember = selectedIdx >= 0 ? filtered[selectedIdx] : null;
  const fallbackMember =
    selectedId && !selectedMember ? members.find((m) => m.id === selectedId) ?? null : null;
  const activeModalMember: Member | null = selectedMember ?? fallbackMember;

  // Trigger genuine FLIP animation after viewMode changes
  const switchViewMode = (next: 'wall' | 'roster') => {
    if (next === viewMode) return;
    flipSnapshotRef.current = captureFlipSnapshot(stageRef.current);
    setViewMode(next);
  };

  useLayoutEffect(() => {
    const snap = flipSnapshotRef.current;
    if (!snap) return;
    flipSnapshotRef.current = null;
    playFlipAnimation(stageRef.current, snap, { duration: 600, stagger: 12 });
  }, [viewMode]);

  // Top scroll progress hairline
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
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
  }, [filtered.length, viewMode]);

  const openMember = (id: string) => {
    savedScrollRef.current = window.scrollY;
    setSelectedId(id);
  };

  const closeMember = () => {
    setSelectedId(null);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollRef.current, behavior: 'auto' });
    });
  };

  const stepMember = (delta: number) => {
    if (!activeModalMember || filtered.length === 0) return;
    const idx = selectedIdx >= 0 ? selectedIdx : 0;
    const next = filtered[(idx + delta + filtered.length) % filtered.length];
    setSelectedId(next.id);
  };

  useEffect(() => {
    if (!activeModalMember) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMember();
      if (e.key === 'ArrowRight') stepMember(1);
      if (e.key === 'ArrowLeft') stepMember(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  });

  const visibleChapters = CHAPTERS.filter((ch) =>
    filtered.some((m) => m.group === ch.group),
  );

  const bgWord = activeGroup === 'All' ? 'COLLECTIVE' : activeGroup.toUpperCase();
  const relatedProjects = activeModalMember ? getRelatedProjectsForMember(activeModalMember) : [];
  const relatedEvents = activeModalMember ? getRelatedEventsForMember(activeModalMember) : [];

  return (
    <div className="relative z-10 pt-28 sm:pt-32 pb-24 overflow-x-clip">
      {/* Live Scroll-Linked Depth Hairline */}
      <div
        ref={progressRef}
        aria-hidden="true"
        style={{ transform: 'scaleX(0)' }}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-[var(--sx-foss)] origin-left pointer-events-none"
      />

      {/* Oversized ambient background watermark word reacting to Council / Members / Alumni */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-[30vh] -z-0 hidden sm:flex justify-center overflow-hidden select-none opacity-[0.032]"
      >
        <span
          key={bgWord}
          className="font-display font-bold uppercase tracking-[-0.06em] leading-none text-[clamp(5.5rem,21vw,19rem)] text-[var(--sx-fg)] whitespace-nowrap sx-state-num-in"
        >
          {bgWord}
        </span>
      </div>

      <Container>
        {/* Monumental Typographic Header */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--sx-border)]">
          <div>
            <p className="font-mono-tech text-xs text-[var(--sx-foss)] mb-3">
              People emerging from code · SJEC Mangaluru
            </p>
            <h1 className="font-display text-[clamp(3rem,9vw,7.4rem)] font-bold tracking-[-0.052em] leading-[0.86] uppercase text-[var(--sx-fg)]">
              The Team
            </h1>
          </div>

          <div className="flex items-center gap-4 font-mono-tech text-xs">
            <span
              key={`cnt-${filtered.length}`}
              className="text-[var(--sx-muted)] inline-block sx-state-num-in"
            >
              {String(filtered.length).padStart(2, '0')} people
            </span>
            <span className="text-[var(--sx-border-strong)]" aria-hidden="true">
              /
            </span>
            <div
              className="inline-flex border border-[var(--sx-border)]"
              role="group"
              aria-label="Team view mode"
            >
              {(['wall', 'roster'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => switchViewMode(mode)}
                  className={`min-h-[44px] sm:min-h-[38px] px-4 uppercase tracking-[0.14em] text-[10px] cursor-pointer transition-colors ${
                    viewMode === mode
                      ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)]'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Container>

      {/* Kinetic Broadcast Discipline Marquee */}
      <div
        aria-hidden="true"
        className="relative z-10 w-full overflow-hidden border-b border-[var(--sx-border)] py-3 bg-[var(--sx-surface)]/35 select-none"
      >
        <div className="sx-marquee-track font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[var(--sx-muted)]">
          {Array.from({ length: 2 }).map((_, i) => (
            <span key={i} className="whitespace-nowrap pr-10">
              Council <span className="text-[var(--sx-foss)] mx-3">/</span> Builders{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span> Web Engineering{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span> Mobile Ops{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span> Applied AI{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span> Media &amp; Film{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span> Game Dev{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span> Alumni{' '}
              <span className="text-[var(--sx-foss)] mx-3">/</span>
            </span>
          ))}
        </div>
      </div>

      <Container>
        {/* Clean Non-Overlapping Filter Rail + Search */}
        <div className="relative z-10 py-5 border-b border-[var(--sx-border)] flex items-center justify-between gap-4">
          <div
            className="flex items-center gap-6 overflow-x-auto no-scrollbar py-1"
            role="tablist"
            aria-label="Member categories"
          >
            {groups.map((grp) => {
              const active = activeGroup === grp;
              return (
                <button
                  key={grp}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveGroup(grp)}
                  className={`relative min-h-[44px] sm:min-h-[36px] inline-flex items-center pb-1 text-xs font-mono-tech whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'text-[var(--sx-fg)] font-medium'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {grp}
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
              <span className="sr-only">Search members</span>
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
                aria-label="Clear search"
                className="absolute right-2.5 text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open member search"
              className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* FLIP Container */}
        <div ref={stageRef} className="relative z-10">
          {filtered.length === 0 ? (
            <div className="py-24 text-center border-b border-[var(--sx-border)]">
              <p className="font-display text-2xl text-[var(--sx-fg)]">No matching people.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveGroup('All');
                  setQuery('');
                }}
                className="sx-btn sx-btn-secondary mt-6 min-h-[44px] px-5 text-xs font-mono-tech cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : viewMode === 'wall' ? (
            /* Wall Mode: Mobile 2-col grid + Desktop staggered 3-col ASCII Portrait Wall */
            <div className="space-y-16 sm:space-y-24 mt-12">
              {visibleChapters.map((chapter) => {
                const groupMembers = filtered.filter((m) => m.group === chapter.group);
                return (
                  <section key={chapter.group} aria-labelledby={`wall-${chapter.group}`}>
                    <RevealOnScroll variant="mask">
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b-2 border-[var(--sx-fg)] mb-8 sm:mb-10">
                        <div>
                          <span className="font-mono-tech text-[11px] text-[var(--sx-foss)]">
                            {chapter.index} / {String(groupMembers.length).padStart(2, '0')}
                          </span>
                          <h2
                            id={`wall-${chapter.group}`}
                            className="mt-1 font-display text-[clamp(2rem,5.5vw,4.4rem)] font-bold tracking-[-0.048em] leading-[0.88] uppercase text-[var(--sx-fg)]"
                          >
                            {chapter.title}
                          </h2>
                        </div>
                        <span className="font-mono-tech text-xs text-[var(--sx-muted)]">
                          {chapter.subtitle}
                        </span>
                      </div>
                    </RevealOnScroll>

                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
                      {groupMembers.map((member, idx) => (
                        <RevealOnScroll
                          key={member.id}
                          variant="up"
                          delay={Math.min(idx * 40, 200)}
                          className={idx % 3 === 1 ? 'lg:mt-10' : ''}
                        >
                          <MemberCard
                            member={member}
                            onSelect={(m) => openMember(m.id)}
                            onHover={(m) => setHoveredId(m?.id ?? null)}
                            dimmed={Boolean(hoveredId && hoveredId !== member.id)}
                          />
                        </RevealOnScroll>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            /* Roster Mode: FLIP target list with compact ASCII thumbnails + instant profile open */
            <div className="space-y-16 sm:space-y-24 mt-12">
              {visibleChapters.map((chapter) => {
                const groupMembers = filtered.filter((m) => m.group === chapter.group);
                return (
                  <section key={chapter.group} aria-labelledby={`roster-${chapter.group}`}>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b-2 border-[var(--sx-fg)]">
                      <div>
                        <span className="font-mono-tech text-[11px] text-[var(--sx-foss)]">
                          {chapter.index} / {String(groupMembers.length).padStart(2, '0')}
                        </span>
                        <h2
                          id={`roster-${chapter.group}`}
                          className="mt-1 font-display text-[clamp(2rem,5.5vw,4.4rem)] font-bold tracking-[-0.048em] leading-[0.88] uppercase text-[var(--sx-fg)]"
                        >
                          {chapter.title}
                        </h2>
                      </div>
                      <span className="font-mono-tech text-xs text-[var(--sx-muted)]">
                        Tap any person for full dossier
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--sx-border)] border-b border-[var(--sx-border)]">
                      {groupMembers.map((member) => {
                        const seed = Number.parseInt(member.index, 10) || 1;
                        return (
                          <button
                            key={member.id}
                            type="button"
                            data-cursor="OPEN"
                            onClick={() => openMember(member.id)}
                            className="group relative w-full text-left py-4 px-2 sm:px-4 flex items-center justify-between gap-4 overflow-hidden cursor-pointer hover:bg-[var(--sx-surface)]/70 transition-colors"
                          >
                            <div className="flex items-center gap-3.5 sm:gap-6 min-w-0 flex-1">
                              <span className="font-mono-tech text-[11px] text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] shrink-0">
                                {member.index}
                              </span>

                              {/* Compact ASCII Thumbnail with FLIP anchor */}
                              <div
                                data-flip-id={`member-portrait-${member.id}`}
                                className="w-12 h-12 sm:w-14 sm:h-14 border border-[var(--sx-border)] bg-[var(--sx-surface)] shrink-0 overflow-hidden"
                              >
                                <AsciiPortrait initials={member.initials} seed={seed} compact />
                              </div>

                              <div className="min-w-0">
                                <h3
                                  data-flip-id={`member-name-${member.id}`}
                                  className="font-display text-lg sm:text-2xl font-bold tracking-[-0.03em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors truncate"
                                >
                                  {member.displayName}
                                </h3>
                                <p className="text-[11px] sm:text-xs font-mono-tech text-[var(--sx-muted)] truncate">
                                  {member.role}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 shrink-0">
                              <span className="hidden md:inline font-mono-tech text-xs text-[var(--sx-fg-secondary)]">
                                {member.domain}
                              </span>
                              <ArrowUpRight
                                className="w-4 h-4 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] transition-colors"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </Container>

      {/* Full-Screen / Centered Portaled Member Profile with Swipe Navigation & Ecosystem Links */}
      {activeModalMember &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-modal-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/88 sx-backdrop-in"
            onClick={closeMember}
          >
            <div
              key={activeModalMember.id}
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                const start = touchStartRef.current;
                const end = e.changedTouches[0];
                touchStartRef.current = null;
                if (!start || !end) return;
                const dx = end.clientX - start.x;
                const dy = end.clientY - start.y;
                if (dy > 90 && Math.abs(dy) > Math.abs(dx)) {
                  closeMember();
                } else if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy)) {
                  stepMember(dx < 0 ? 1 : -1);
                }
              }}
              className="relative w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto sx-monument-slash bg-[var(--sx-fg)] text-[var(--sx-bg)] p-6 sm:p-10 flex flex-col justify-between sx-modal-in"
            >
              {/* Mobile swipe-down grab handle */}
              <div
                aria-hidden="true"
                className="sm:hidden w-12 h-1 bg-[var(--sx-bg)]/25 rounded-full mx-auto mb-4"
              />

              {/* Header */}
              <div className="flex items-center justify-between gap-4 font-mono-tech text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--sx-foss)]">
                    {activeModalMember.group.toUpperCase()} · {activeModalMember.index}
                  </span>
                  <span className="text-[var(--sx-bg)]/40" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--sx-bg)]/75 truncate">
                    {activeModalMember.domain}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeMember}
                  aria-label="Close profile dialog"
                  className="w-11 h-11 sm:w-9 sm:h-9 border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] inline-flex items-center justify-center hover:bg-[var(--sx-foss)] hover:text-[#050505] hover:border-[var(--sx-foss)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Identity + ASCII Portrait */}
              <div className="mt-6 grid grid-cols-12 gap-5 items-center">
                <div className="col-span-4 sm:col-span-3 aspect-square border border-[var(--sx-bg)]/20 bg-[var(--sx-bg)]/10 overflow-hidden">
                  <AsciiPortrait
                    initials={activeModalMember.initials}
                    seed={Number.parseInt(activeModalMember.index, 10) || 1}
                    compact
                    invertTheme
                  />
                </div>
                <div className="col-span-8 sm:col-span-9">
                  <h2
                    id="team-modal-title"
                    className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-bold tracking-[-0.04em] leading-[0.98]"
                  >
                    {activeModalMember.displayName}
                  </h2>
                  <p className="mt-2 font-mono-tech text-xs text-[var(--sx-bg)]/70">
                    {activeModalMember.role}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5 font-mono-tech text-[10px]">
                    {activeModalMember.focus.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 border border-[var(--sx-bg)]/22 text-[var(--sx-bg)]/85"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quote & Bio */}
              <div className="my-7 pt-6 border-t border-[var(--sx-bg)]/16">
                {activeModalMember.quote && (
                  <blockquote className="font-editorial-serif italic text-2xl sm:text-3xl leading-[1.18]">
                    &ldquo;{activeModalMember.quote}&rdquo;
                  </blockquote>
                )}
                <p className="mt-4 text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-bg)]/80">
                  {activeModalMember.bio}
                </p>
              </div>

              {/* Ecosystem Connections: Projects & Events */}
              {(relatedProjects.length > 0 || relatedEvents.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-6 border-b border-[var(--sx-bg)]/16">
                  {relatedProjects.length > 0 && (
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-2.5">
                        Related Repos
                      </p>
                      <div className="space-y-2">
                        {relatedProjects.map((proj) => (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => {
                              closeMember();
                              navigate(`/projects/${proj.slug}`);
                            }}
                            className="w-full text-left flex items-center justify-between gap-2 text-xs font-medium text-[var(--sx-bg)]/90 hover:text-[var(--sx-foss)] transition-colors cursor-pointer"
                          >
                            <span className="truncate">{proj.name}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {relatedEvents.length > 0 && (
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-2.5">
                        Connected Events
                      </p>
                      <div className="space-y-2">
                        {relatedEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              closeMember();
                              navigate(`/events?event=${ev.id}`);
                            }}
                            className="w-full text-left flex items-center justify-between gap-2 text-xs font-medium text-[var(--sx-bg)]/90 hover:text-[var(--sx-foss)] transition-colors cursor-pointer"
                          >
                            <span className="truncate">{ev.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Footer Actions + Mobile Swipe Hint */}
              <div className="pt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {activeModalMember.githubUrl && (
                    <a
                      href={activeModalMember.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${activeModalMember.displayName} on GitHub`}
                      className="min-h-[44px] sm:min-h-[38px] px-3.5 inline-flex items-center gap-2 border border-[var(--sx-bg)]/25 text-xs font-mono-tech hover:bg-[var(--sx-foss)] hover:text-[#050505] hover:border-[var(--sx-foss)] transition-colors"
                    >
                      <Github className="w-4 h-4" aria-hidden="true" />
                      GitHub
                    </a>
                  )}
                  {activeModalMember.linkedinUrl && (
                    <a
                      href={activeModalMember.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${activeModalMember.displayName} on LinkedIn`}
                      className="min-h-[44px] sm:min-h-[38px] px-3.5 inline-flex items-center gap-2 border border-[var(--sx-bg)]/25 text-xs font-mono-tech hover:bg-[var(--sx-foss)] hover:text-[#050505] hover:border-[var(--sx-foss)] transition-colors"
                    >
                      <Linkedin className="w-4 h-4" aria-hidden="true" />
                      LinkedIn
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepMember(-1)}
                    aria-label="Previous member"
                    className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 hover:bg-[var(--sx-foss)] hover:text-[#050505] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMember(1)}
                    aria-label="Next member"
                    className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 hover:bg-[var(--sx-foss)] hover:text-[#050505] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="sm:hidden mt-3 text-center font-mono-tech text-[10px] text-[var(--sx-bg)]/45">
                Swipe left/right to browse · swipe down to close
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
