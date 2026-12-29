import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Github,
  Linkedin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import { MemberCard } from './MemberCard';
import { MemberSpotlightModal } from './MemberSpotlightModal';
import { AsciiPortrait, type AsciiGlyphMode } from './AsciiPortrait';
import {
  getMemberGroups,
  getMembers,
  getRelatedEventsForMember,
  getRelatedProjectsForMember,
} from '../../lib/data';
import {
  extractSkillTags,
  filterMembersByFacets,
  getCoreContributors,
} from '../../lib/memberSpotlight';
import { captureFlipSnapshot, playFlipAnimation, type FlipSnapshot } from '../../lib/flip';
import { useFocusTrap } from '../../hooks/useFocusTrap';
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
  const [activeDomain, setActiveDomain] = useState<string>('All');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const s = new URLSearchParams(window.location.search).get('skill');
    return s ? [s] : [];
  });
  const [skillsExpanded, setSkillsExpanded] = useState(false);
  const [coreOnly, setCoreOnly] = useState(false);
  const [spotlightId, setSpotlightId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const p = new URLSearchParams(window.location.search).get('spotlight');
    return p || null;
  });
  const [glyphMode, setGlyphMode] = useState<AsciiGlyphMode>('classic');
  const [copiedLink, setCopiedLink] = useState(false);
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
  const gridFlipSnapshotRef = useRef<FlipSnapshot | null>(null);
  const [filterCycle, setFilterCycle] = useState(0);
  const [enteringIds, setEnteringIds] = useState<Set<string>>(() => new Set());
  const savedScrollRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const dossierPanelRef = useRef<HTMLDivElement | null>(null);
  const dossierCloseRef = useRef<HTMLButtonElement | null>(null);

  const coreContributors = useMemo(() => getCoreContributors(members), [members]);
  const skillTags = useMemo(() => extractSkillTags(members), [members]);
  const visibleSkillTags = skillsExpanded ? skillTags : skillTags.slice(0, 8);
  const hiddenSkillCount = Math.max(0, skillTags.length - 8);

  const domains = useMemo(() => {
    const uniq = Array.from(new Set(members.map((m) => m.domain).filter(Boolean))).sort();
    return ['All', ...uniq];
  }, [members]);

  const filtered = useMemo(
    () =>
      filterMembersByFacets(members, {
        group: activeGroup,
        domain: activeDomain,
        skills: selectedSkills,
        coreOnly,
        query,
      }),
    [members, activeGroup, activeDomain, selectedSkills, coreOnly, query],
  );

  const applyFilterTransition = (
    updater: () => void,
    nextParams: {
      group?: string;
      domain?: string;
      skills?: string[];
      coreOnly?: boolean;
      query?: string;
    },
  ) => {
    gridFlipSnapshotRef.current = captureFlipSnapshot(stageRef.current, '[data-grid-flip-id]');
    const nextFiltered = filterMembersByFacets(members, {
      group: nextParams.group ?? activeGroup,
      domain: nextParams.domain ?? activeDomain,
      skills: nextParams.skills ?? selectedSkills,
      coreOnly: nextParams.coreOnly ?? coreOnly,
      query: nextParams.query ?? query,
    });
    const prevIds = new Set(filtered.map((m) => m.id));
    const newlyEntering = new Set<string>();
    for (const m of nextFiltered) {
      if (!prevIds.has(m.id)) newlyEntering.add(m.id);
    }
    setEnteringIds(newlyEntering);
    setFilterCycle((c) => c + 1);
    updater();
  };

  const toggleSkill = (tag: string) => {
    const nextSkills = selectedSkills.some((s) => s.toLowerCase() === tag.toLowerCase())
      ? selectedSkills.filter((s) => s.toLowerCase() !== tag.toLowerCase())
      : [...selectedSkills, tag];
    applyFilterTransition(() => setSelectedSkills(nextSkills), { skills: nextSkills });
  };

  const applySingleSkill = (tag: string) => {
    applyFilterTransition(
      () => {
        setActiveGroup('All');
        setActiveDomain('All');
        setCoreOnly(false);
        setSelectedSkills([tag]);
        setSpotlightId(null);
        setSelectedId(null);
      },
      { group: 'All', domain: 'All', coreOnly: false, skills: [tag] },
    );
  };

  const resetFilters = () => {
    applyFilterTransition(
      () => {
        setActiveGroup('All');
        setActiveDomain('All');
        setSelectedSkills([]);
        setCoreOnly(false);
        setQuery('');
      },
      { group: 'All', domain: 'All', skills: [], coreOnly: false, query: '' },
    );
  };

  const openSpotlight = (id?: string) => {
    const target = id ?? coreContributors[0]?.id ?? null;
    if (target) setSpotlightId(target);
  };

  const hasActiveFilters =
    activeGroup !== 'All' ||
    activeDomain !== 'All' ||
    selectedSkills.length > 0 ||
    coreOnly ||
    Boolean(query.trim());

  const selectedIdx = selectedId ? filtered.findIndex((m) => m.id === selectedId) : -1;
  const selectedMember = selectedIdx >= 0 ? filtered[selectedIdx] : null;
  const fallbackMember =
    selectedId && !selectedMember ? members.find((m) => m.id === selectedId) ?? null : null;
  const activeModalMember: Member | null = selectedMember ?? fallbackMember;

  useFocusTrap(Boolean(activeModalMember), dossierPanelRef, dossierCloseRef);

  // Trigger genuine FLIP animation after viewMode changes
  const switchViewMode = (next: 'wall' | 'roster') => {
    if (next === viewMode) return;
    gridFlipSnapshotRef.current = null;
    setEnteringIds(new Set());
    flipSnapshotRef.current = captureFlipSnapshot(stageRef.current);
    setViewMode(next);
  };

  useLayoutEffect(() => {
    const snap = flipSnapshotRef.current;
    if (!snap) return;
    flipSnapshotRef.current = null;
    playFlipAnimation(stageRef.current, snap, { duration: 600, stagger: 12, fill: 'backwards' });
  }, [viewMode]);

  // Smooth FLIP glide for persisting grid items & chapters during facet/skill tag filtering
  useLayoutEffect(() => {
    const snap = gridFlipSnapshotRef.current;
    if (!snap) return;
    gridFlipSnapshotRef.current = null;
    playFlipAnimation(stageRef.current, snap, {
      selector: '[data-grid-flip-id]',
      duration: 540,
      stagger: 16,
      maxDelay: 220,
      fill: 'backwards',
    });
  }, [activeGroup, activeDomain, selectedSkills, coreOnly, query]);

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
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-3">
              People emerging from code · SJEC Mangaluru
            </p>
            <h1 className="font-display text-[clamp(3rem,9vw,7.4rem)] font-bold tracking-[-0.052em] leading-[0.86] text-[var(--sx-fg)]">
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
            <span className="sr-only" role="status" aria-live="polite">
              Showing {filtered.length} {filtered.length === 1 ? 'person' : 'people'}
              {activeGroup !== 'All' ? ` in ${activeGroup}` : ''}
              {activeDomain !== 'All' ? ` under ${activeDomain}` : ''}
              {coreOnly ? ', core contributors only' : ''}
              {selectedSkills.length > 0 ? ` with skills ${selectedSkills.join(', ')}` : ''}.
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
        {/* Core Contributors Interactive Spotlight Rail */}
        {coreContributors.length > 0 && (
          <section
            aria-label="Core contributors spotlight"
            className="relative z-10 mt-8 p-4 sm:p-6 border border-[var(--sx-border-strong)] bg-[var(--sx-surface)]/40"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.18em] text-[var(--sx-foss)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Core Contributors · {String(coreContributors.length).padStart(2, '0')} Featured
                </p>
                <p className="mt-1 text-sm text-[var(--sx-fg-secondary)]">
                  Explore council leads steering open-source repos, hackathons, and mentorship.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <PixelButton
                  variant="foss"
                  size="sm"
                  data-testid="launch-spotlight-btn"
                  onClick={() => openSpotlight()}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Launch Spotlight
                </PixelButton>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--sx-border)] flex items-center gap-2 overflow-x-auto no-scrollbar">
              {coreContributors.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  data-testid={`spotlight-chip-${lead.id}`}
                  onClick={() => openSpotlight(lead.id)}
                  className="group min-h-[44px] px-3 py-2 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] bg-[var(--sx-bg)]/75 text-left inline-flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors"
                >
                  <span className="w-7 h-7 border border-[var(--sx-border-strong)] group-hover:border-[var(--sx-foss)] font-mono-tech text-[10px] font-semibold inline-flex items-center justify-center text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] shrink-0 transition-colors">
                    {lead.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-xs font-bold tracking-[-0.02em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] whitespace-nowrap transition-colors">
                      {lead.displayName}
                    </span>
                    <span className="block font-mono-tech text-[10px] text-[var(--sx-muted)] whitespace-nowrap">
                      {lead.role}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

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
                  onClick={() =>
                    applyFilterTransition(() => setActiveGroup(grp), { group: grp })
                  }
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
                onChange={(e) => {
                  const val = e.target.value;
                  applyFilterTransition(() => setQuery(val), { query: val });
                }}
                onBlur={() => {
                  if (!query) setSearchOpen(false);
                }}
                placeholder="Search..."
                className="w-36 sm:w-52 min-h-[44px] sm:min-h-[36px] pl-3 pr-9 text-xs font-mono-tech bg-transparent border border-[var(--sx-border-strong)] text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:border-[var(--sx-foss)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  applyFilterTransition(
                    () => {
                      setQuery('');
                      setSearchOpen(false);
                    },
                    { query: '' },
                  );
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

        {/* Subtle Domain Cross-Filter Rail */}
        <div className="relative z-10 py-3 border-b border-[var(--sx-border)]/70 flex items-center gap-2 overflow-x-auto no-scrollbar font-mono-tech text-[10.5px]">
          <span className="text-[var(--sx-muted)] uppercase tracking-[0.14em] pr-1 shrink-0">
            Domain:
          </span>
          {domains.map((dom) => {
            const active = activeDomain === dom;
            return (
              <button
                key={dom}
                type="button"
                onClick={() =>
                  applyFilterTransition(() => setActiveDomain(dom), { domain: dom })
                }
                aria-pressed={active}
                className={`sx-skill-btn min-h-[30px] px-2.5 border shrink-0 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)]/12 text-[var(--sx-foss)] font-medium'
                    : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)]'
                }`}
              >
                {dom}
              </button>
            );
          })}
        </div>

        {/* Multi-Select Skill Tag Filter Rail + Core Only Toggle */}
        <div
          className="relative z-10 py-3 border-b border-[var(--sx-border)]/70 flex flex-wrap items-center gap-2 font-mono-tech text-[10.5px]"
          role="region"
          aria-label="Filter members by skill tag"
        >
          <span className="text-[var(--sx-muted)] uppercase tracking-[0.14em] pr-1 shrink-0">
            Skills:
          </span>

          <button
            type="button"
            data-testid="core-only-toggle"
            onClick={() => {
              const nextCore = !coreOnly;
              applyFilterTransition(() => setCoreOnly(nextCore), { coreOnly: nextCore });
            }}
            aria-pressed={coreOnly}
            className={`sx-skill-btn min-h-[30px] px-2.5 border shrink-0 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
              coreOnly
                ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                : 'border-[var(--sx-border-strong)] text-[var(--sx-fg-secondary)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)]'
            }`}
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            Core Only
          </button>

          {visibleSkillTags.map(({ tag, count }, idx) => {
            const active = selectedSkills.some((s) => s.toLowerCase() === tag.toLowerCase());
            const isExtra = idx >= 8;
            return (
              <button
                key={tag}
                type="button"
                data-testid={`skill-tag-${tag}`}
                onClick={() => toggleSkill(tag)}
                aria-pressed={active}
                style={
                  isExtra
                    ? { animationDelay: `${Math.min((idx - 8) * 18, 220)}ms` }
                    : undefined
                }
                className={`sx-skill-btn min-h-[30px] px-2.5 border shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  isExtra ? 'sx-skill-chip-in' : ''
                } ${
                  active
                    ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)]/12 text-[var(--sx-foss)] font-medium shadow-[0_0_0_1px_var(--sx-foss-ring)]'
                    : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)]'
                }`}
              >
                <span>#{tag}</span>
                <span className="opacity-65 text-[9.5px]">{count}</span>
              </button>
            );
          })}

          {hiddenSkillCount > 0 && (
            <button
              type="button"
              data-testid="toggle-all-skills"
              onClick={() => setSkillsExpanded((prev) => !prev)}
              className="min-h-[30px] px-2 text-[var(--sx-muted)] hover:text-[var(--sx-foss)] underline underline-offset-4 cursor-pointer transition-colors shrink-0"
            >
              {skillsExpanded ? 'Show less' : `+${hiddenSkillCount} more`}
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              data-testid="clear-member-filters"
              onClick={resetFilters}
              className="sx-skill-chip-in min-h-[30px] px-2 ml-auto text-[var(--sx-foss)] hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        {/* FLIP Container */}
        <div ref={stageRef} className="relative z-10">
          {filtered.length === 0 ? (
            <div className="sx-empty-state-in py-24 text-center border-b border-[var(--sx-border)]">
              <p className="font-display text-2xl text-[var(--sx-fg)]">No matching people.</p>
              <PixelButton
                variant="secondary"
                size="md"
                className="mt-6"
                onClick={resetFilters}
              >
                Reset filters
              </PixelButton>
            </div>
          ) : viewMode === 'wall' ? (
            /* Wall Mode: Mobile 2-col grid + Desktop staggered 3-col ASCII Portrait Wall */
            <div className="space-y-16 sm:space-y-24 mt-12">
              {visibleChapters.map((chapter) => {
                const groupMembers = filtered.filter((m) => m.group === chapter.group);
                return (
                  <section
                    key={chapter.group}
                    aria-labelledby={`wall-${chapter.group}`}
                    data-grid-flip-id={`wall-chapter-${chapter.group}`}
                  >
                    <RevealOnScroll variant="mask" immediate={filterCycle > 0}>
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
                      {groupMembers.map((member, idx) => {
                        const col = idx % 3;
                        const row = Math.floor(idx / 3);
                        const waveDelay = Math.min((row % 3) * 55 + col * 75, 420);
                        const isEntering = filterCycle > 0 && enteringIds.has(member.id);
                        return (
                          <div
                            key={member.id}
                            data-grid-flip-id={`member-tile-${member.id}`}
                            data-member-id={member.id}
                            className={idx % 3 === 1 ? 'lg:mt-10' : ''}
                          >
                            <RevealOnScroll
                              variant="scale"
                              delay={filterCycle === 0 ? waveDelay : 0}
                              immediate={filterCycle > 0}
                              className="h-full"
                            >
                              <div
                                style={
                                  isEntering
                                    ? { animationDelay: `${Math.min(idx * 42, 320)}ms` }
                                    : undefined
                                }
                                className={`h-full ${isEntering ? 'sx-member-enter' : ''}`}
                              >
                                <MemberCard
                                  member={member}
                                  onSelect={(m) => openMember(m.id)}
                                  onSpotlight={(m) => openSpotlight(m.id)}
                                  onHover={(m) => setHoveredId(m?.id ?? null)}
                                  dimmed={Boolean(hoveredId && hoveredId !== member.id)}
                                />
                              </div>
                            </RevealOnScroll>
                          </div>
                        );
                      })}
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
                  <section
                    key={chapter.group}
                    aria-labelledby={`roster-${chapter.group}`}
                    data-grid-flip-id={`roster-chapter-${chapter.group}`}
                  >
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
                      {groupMembers.map((member, idx) => {
                        const seed = Number.parseInt(member.index, 10) || 1;
                        const animateRowIn = filterCycle === 0 || enteringIds.has(member.id);
                        return (
                          <button
                            key={member.id}
                            type="button"
                            data-grid-flip-id={`member-row-${member.id}`}
                            data-member-id={member.id}
                            data-cursor="OPEN"
                            onClick={() => openMember(member.id)}
                            className="group relative w-full text-left overflow-hidden cursor-pointer hover:bg-[var(--sx-surface)]/70 transition-colors"
                          >
                            <div
                              style={
                                animateRowIn
                                  ? { animationDelay: `${Math.min(idx * 28, 280)}ms` }
                                  : undefined
                              }
                              className={`w-full py-4 px-2 sm:px-4 flex items-center justify-between gap-4 ${
                                animateRowIn ? 'sx-roster-enter' : ''
                              }`}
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
              ref={dossierPanelRef}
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
                  ref={dossierCloseRef}
                  type="button"
                  onClick={closeMember}
                  aria-label="Close profile dialog"
                  className="w-11 h-11 sm:w-9 sm:h-9 border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] inline-flex items-center justify-center hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Identity + Interactive ASCII Portrait */}
              <div className="mt-6 grid grid-cols-12 gap-5 items-center">
                <div className="col-span-4 sm:col-span-3 space-y-2">
                  <div className="aspect-square border border-[var(--sx-bg)]/20 bg-[var(--sx-bg)]/10 overflow-hidden">
                    <AsciiPortrait
                      initials={activeModalMember.initials}
                      seed={Number.parseInt(activeModalMember.index, 10) || 1}
                      compact
                      invertTheme
                      glyphMode={glyphMode}
                    />
                  </div>
                  <div
                    className="grid grid-cols-3 gap-1 font-mono-tech text-[9px]"
                    role="group"
                    aria-label="ASCII portrait glyph style"
                  >
                    {(['classic', 'binary', 'blocks'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`ascii-mode-${mode}`}
                        onClick={() => setGlyphMode(mode)}
                        className={`py-1 uppercase border cursor-pointer transition-colors ${
                          glyphMode === mode
                            ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                            : 'border-[var(--sx-bg)]/25 text-[var(--sx-bg)]/70 hover:text-[var(--sx-bg)]'
                        }`}
                      >
                        {mode === 'classic' ? 'ASC' : mode === 'binary' ? '01' : 'BLK'}
                      </button>
                    ))}
                  </div>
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
                      <button
                        key={skill}
                        type="button"
                        onClick={() => applySingleSkill(skill)}
                        title={`Filter directory by #${skill}`}
                        className="px-2 py-0.5 border border-[var(--sx-bg)]/22 text-[var(--sx-bg)]/85 hover:border-[var(--sx-foss)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] cursor-pointer transition-colors"
                      >
                        #{skill}
                      </button>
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
                <div className="flex flex-wrap items-center gap-2">
                  {activeModalMember.githubUrl && (
                    <PixelLink
                      href={activeModalMember.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      variant="foss"
                      size="sm"
                      aria-label={`${activeModalMember.displayName} on GitHub`}
                    >
                      <Github className="w-3.5 h-3.5" aria-hidden="true" />
                      GitHub
                    </PixelLink>
                  )}
                  {activeModalMember.linkedinUrl && (
                    <PixelLink
                      href={activeModalMember.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      variant="secondary"
                      size="sm"
                      aria-label={`${activeModalMember.displayName} on LinkedIn`}
                    >
                      <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                      LinkedIn
                    </PixelLink>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const url = `${window.location.origin}/members?member=${activeModalMember.id}`;
                      try {
                        await navigator.clipboard.writeText(url);
                        setCopiedLink(true);
                        window.setTimeout(() => setCopiedLink(false), 1600);
                      } catch {
                        setCopiedLink(false);
                      }
                    }}
                    className="min-h-[38px] px-3 inline-flex items-center gap-1.5 border border-[var(--sx-bg)]/25 text-xs font-mono-tech hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Link
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepMember(-1)}
                    aria-label="Previous member"
                    className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMember(1)}
                    aria-label="Next member"
                    className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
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
      {/* Interactive Core Contributor Spotlight Modal */}
      <MemberSpotlightModal
        open={Boolean(spotlightId)}
        contributors={coreContributors}
        activeId={spotlightId}
        onSelectId={(id) => setSpotlightId(id)}
        onClose={() => setSpotlightId(null)}
        onFilterBySkill={(skill) => applySingleSkill(skill)}
        onOpenDossier={(memberId) => {
          setSpotlightId(null);
          openMember(memberId);
        }}
      />
    </div>
  );
};
