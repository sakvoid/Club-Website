import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Calendar,
  ExternalLink,
  Github,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Container } from '../ui/Container';
import { EditorialVisual } from '../ui/EditorialVisual';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { ProjectGraph } from './ProjectGraph';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import {
  getProjectCategories,
  getProjects,
  getRelatedEventsForProject,
} from '../../lib/data';
import { captureFlipSnapshot, playFlipAnimation, type FlipSnapshot } from '../../lib/flip';
import { getActiveMorphSlug, setActiveMorphSlug } from '../../lib/projectMorph';
import {
  ALL_YEARS_OPTION,
  filterProjectsByCriteria,
  getAvailableProjectYears,
  getProjectExternalLinks,
  getProjectYear,
} from '../../lib/projectsArchive';
import type { Project } from '../../lib/types';
import { useRouter } from '../layout/RouterContext';

type ProjectViewMode = 'gallery' | 'index' | 'graph';

/**
 * THE REPO (/projects) — Clean, minimal open-source archive:
 * - Single unified view switcher (Gallery / Index / Graph)
 * - Single tidy filter bar (Year filter defaulting to "All Years" + compact Search)
 * - GALLERY: Finished exhibition spotlight + balanced 2-column grid (cover, name, summary, year)
 * - INDEX: Preserved kinetic typographic ledger with floating preview & expandable details
 * - GRAPH: Minimal vertical Git branches & Matrix stack constellation
 */
export const ProjectsPage: React.FC = () => {
  const { navigate } = useRouter();
  const projects = useMemo(() => getProjects(), []);
  const categories = useMemo(() => getProjectCategories(), []);

  const availableYears = useMemo(() => getAvailableProjectYears(projects), [projects]);
  const availableYearsKey = availableYears.join('|');

  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    if (typeof window === 'undefined') return 'All';
    const c = new URLSearchParams(window.location.search).get('category');
    if (!c) return 'All';
    const matched = categories.find((cat) => cat.toLowerCase() === c.toLowerCase());
    return matched ?? 'All';
  });
  const [selectedYear, setSelectedYear] = useState<string>(() => {
    if (typeof window === 'undefined') return ALL_YEARS_OPTION;
    const y = new URLSearchParams(window.location.search).get('year');
    if (!y) return ALL_YEARS_OPTION;
    return availableYears.includes(y) ? y : ALL_YEARS_OPTION;
  });
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ProjectViewMode>(() => {
    if (typeof window === 'undefined') return 'gallery';
    const v = new URLSearchParams(window.location.search).get('view');
    if (v === 'index' || v === 'graph' || v === 'gallery') return v;
    return 'gallery';
  });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [failedPreview, setFailedPreview] = useState<Record<string, boolean>>({});
  const [filterTick, setFilterTick] = useState(0);

  // Gliding active-year pill geometry
  const yearRailRef = useRef<HTMLDivElement | null>(null);
  const yearBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [yearIndicator, setYearIndicator] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  // Track which card owns the active shared-element View Transition name
  const [morphSlug, setMorphSlug] = useState<string | null>(() => getActiveMorphSlug());

  // Desktop cursor-following floating preview state for Index mode
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0, tilt: 0 });
  const lastPointerXRef = useRef<number | null>(null);

  const progressRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pendingFlipRef = useRef<FlipSnapshot | null>(null);

  const filtered = useMemo(
    () =>
      filterProjectsByCriteria(projects, {
        category: selectedCategory,
        year: selectedYear,
        query,
      }),
    [projects, selectedCategory, selectedYear, query],
  );

  // Sync active filters cleanly to URL search params so filtered views are shareable
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    else params.delete('category');
    if (selectedYear !== ALL_YEARS_OPTION) params.set('year', selectedYear);
    else params.delete('year');
    if (viewMode !== 'gallery') params.set('view', viewMode);
    else params.delete('view');
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  }, [selectedCategory, selectedYear, viewMode]);

  // Measure gliding active indicator under the selected year button
  useEffect(() => {
    const measure = () => {
      const rail = yearRailRef.current;
      const btn = yearBtnRefs.current[selectedYear];
      if (!rail || !btn) return;
      const rRect = rail.getBoundingClientRect();
      const bRect = btn.getBoundingClientRect();
      if (bRect.width <= 0) return;
      const nextLeft = Math.round((bRect.left - rRect.left + rail.scrollLeft) * 10) / 10;
      const nextTop = Math.round((bRect.top - rRect.top + rail.scrollTop) * 10) / 10;
      const nextWidth = Math.round(bRect.width * 10) / 10;
      const nextHeight = Math.round(bRect.height * 10) / 10;
      setYearIndicator((prev) =>
        prev.ready &&
        prev.left === nextLeft &&
        prev.top === nextTop &&
        prev.width === nextWidth &&
        prev.height === nextHeight
          ? prev
          : {
              left: nextLeft,
              top: nextTop,
              width: nextWidth,
              height: nextHeight,
              ready: true,
            },
      );
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [selectedYear, availableYearsKey]);

  // Top scroll progress hairline
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const vh = window.innerHeight || 1;
      const max = Math.max(1, doc.scrollHeight - vh);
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
  }, [filtered.length, viewMode, filterTick]);

  // Clear stale morph ownership shortly after returning to /projects
  useEffect(() => {
    if (!morphSlug) return;
    const t = window.setTimeout(() => setMorphSlug(null), 700);
    return () => window.clearTimeout(t);
  }, [morphSlug]);

  // Run captured FLIP animation immediately after React commits mode or filter switch
  useLayoutEffect(() => {
    if (!pendingFlipRef.current) return;
    const snap = pendingFlipRef.current;
    pendingFlipRef.current = null;
    playFlipAnimation(stageRef.current, snap, { duration: 460, stagger: 18 });
  }, [viewMode, selectedYear, selectedCategory]);

  useEffect(() => {
    if (viewMode !== 'index') setHoveredProject(null);
  }, [viewMode]);

  const handleModeSwitch = (nextMode: ProjectViewMode) => {
    if (nextMode === viewMode) return;
    const isFlipPair =
      (viewMode === 'gallery' && nextMode === 'index') ||
      (viewMode === 'index' && nextMode === 'gallery');
    if (isFlipPair) {
      pendingFlipRef.current = captureFlipSnapshot(stageRef.current);
    }
    setHoveredProject(null);
    setExpandedId(null);
    setViewMode(nextMode);
  };

  const handleYearChange = (nextYear: string) => {
    if (nextYear === selectedYear) return;
    pendingFlipRef.current = captureFlipSnapshot(stageRef.current);
    setExpandedId(null);
    setHoveredProject(null);
    setSelectedYear(nextYear);
    setFilterTick((t) => t + 1);
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const openCaseStudy = (slug: string) => {
    setActiveMorphSlug(slug);
    setMorphSlug(slug);
    navigate(`/projects/${slug}`);
  };

  const handleSpotlightMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
    e.currentTarget.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
  };

  const updateFloatingPreview = (clientX: number, clientY: number) => {
    if (typeof window === 'undefined') return;
    const previewW = 320;
    const previewH = 200;
    const minLeft = Math.max(window.innerWidth * 0.58, window.innerWidth - previewW - 40);
    const maxLeft = Math.max(minLeft, window.innerWidth - previewW - 24);
    const clampedX = Math.min(maxLeft, Math.max(minLeft, clientX + 36));
    const clampedY = Math.min(
      window.innerHeight - previewH - 24,
      Math.max(96, clientY - previewH / 2),
    );
    const prevX = lastPointerXRef.current;
    const vx = prevX === null ? 0 : clientX - prevX;
    lastPointerXRef.current = clientX;
    const tilt = Math.max(-4, Math.min(4, vx * 0.14));
    setPreviewPos({ x: clampedX, y: clampedY, tilt });
  };

  const hoveredHasPhoto = Boolean(hoveredProject?.imageUrl && !failedPreview[hoveredProject.id]);

  return (
    <div className="relative z-10 pt-24 sm:pt-28 pb-24">
      <div
        ref={progressRef}
        aria-hidden="true"
        style={{ transform: 'scaleX(0)' }}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-[var(--sx-foss)] origin-left pointer-events-none"
      />

      <Container>
        {/* Clean Header: Title + Single View Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6">
          <div>
            <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-1.5">
              Open Source Archive
            </p>
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.4rem)] font-bold tracking-[-0.048em] leading-[0.88] text-[var(--sx-fg)]">
              The Repo
            </h1>
          </div>

          <div className="flex items-center gap-3 font-mono-tech text-xs">
            <span className="sr-only" role="status" aria-live="polite" data-testid="projects-count">
              Showing {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
              {selectedYear !== ALL_YEARS_OPTION ? ` from ${selectedYear}` : ''}
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
              {query.trim() ? ` matching ${query.trim()}` : ''}.
            </span>
            <div
              className="inline-flex border border-[var(--sx-border)] bg-[var(--sx-bg)]"
              role="group"
              aria-label="Project layout mode"
            >
              {(['gallery', 'index', 'graph'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeSwitch(mode)}
                  aria-pressed={viewMode === mode}
                  data-cursor="VIEW"
                  className={`min-h-[36px] px-3.5 uppercase tracking-[0.12em] text-[10px] cursor-pointer transition-colors ${
                    viewMode === mode
                      ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)] font-medium'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Single Neat Filter Bar: Year Tabs (All Years default) + Compact Search */}
        <div className="py-3 border-y border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div
              ref={yearRailRef}
              role="tablist"
              aria-label="Filter projects by year"
              data-testid="projects-year-filter"
              className="relative flex flex-wrap items-center gap-1"
            >
              <span
                aria-hidden="true"
                style={{
                  transform: `translate3d(${yearIndicator.left}px, ${yearIndicator.top}px, 0)`,
                  width: `${yearIndicator.width}px`,
                  height: `${yearIndicator.height}px`,
                  opacity: yearIndicator.ready ? 1 : 0,
                }}
                className="pointer-events-none absolute left-0 top-0 bg-[var(--sx-foss)] sx-spring-pill z-0"
              />
              {[ALL_YEARS_OPTION, ...availableYears].map((yearOpt) => {
                const active = selectedYear === yearOpt;
                return (
                  <button
                    key={yearOpt}
                    ref={(el) => {
                      yearBtnRefs.current[yearOpt] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`year-filter-${yearOpt.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => handleYearChange(yearOpt)}
                    className={`relative z-10 min-h-[34px] px-3 font-mono-tech text-[10.5px] uppercase tracking-[0.08em] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] ${
                      active
                        ? 'text-[var(--sx-on-foss)] font-semibold'
                        : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                    }`}
                  >
                    {yearOpt}
                  </button>
                );
              })}
            </div>

            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  pendingFlipRef.current = captureFlipSnapshot(stageRef.current);
                  setSelectedCategory('All');
                  setFilterTick((t) => t + 1);
                }}
                className="min-h-[30px] px-2.5 border border-[var(--sx-border)] text-[var(--sx-fg-secondary)] hover:border-[var(--sx-foss)] font-mono-tech text-[10px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {selectedCategory}
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Compact Search Toggle */}
          <div className="shrink-0">
            {searchOpen || query ? (
              <label className="relative flex items-center">
                <span className="sr-only">Search projects</span>
                <input
                  type="search"
                  value={query}
                  autoFocus
                  onChange={(e) => setQuery(e.target.value)}
                  onBlur={() => {
                    if (!query) setSearchOpen(false);
                  }}
                  placeholder="Search projects..."
                  className="w-40 sm:w-52 min-h-[34px] pl-3 pr-8 text-xs font-mono-tech bg-[var(--sx-bg)] border border-[var(--sx-border-strong)] text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:border-[var(--sx-foss)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-1.5 w-6 h-6 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </label>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search projects"
                className="h-[34px] px-3 inline-flex items-center gap-2 border border-[var(--sx-border)] bg-[var(--sx-bg)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-foss)] font-mono-tech text-[10.5px] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Search</span>
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="py-24 text-center border-b border-[var(--sx-border)]">
            <p className="font-display text-2xl text-[var(--sx-fg)]">No matching projects.</p>
            <PixelButton
              variant="secondary"
              size="md"
              className="mt-6"
              onClick={() => {
                pendingFlipRef.current = captureFlipSnapshot(stageRef.current);
                setSelectedCategory('All');
                setSelectedYear(ALL_YEARS_OPTION);
                setQuery('');
                setFilterTick((t) => t + 1);
              }}
            >
              Reset filters
            </PixelButton>
          </div>
        ) : (
          <div ref={stageRef}>
            {viewMode === 'gallery' && (() => {
              const spotlight = filtered[0];
              const gridItems = filtered.slice(1);
              const spotlightHasPhoto = Boolean(spotlight.imageUrl) && !failedPreview[spotlight.id];
              const spotlightYear = getProjectYear(spotlight);
              const spotlightLinks = getProjectExternalLinks(spotlight);
              const spotlightMorph = morphSlug === spotlight.slug;

              return (
                <div className="mt-8 sm:mt-10 space-y-6 lg:space-y-8">
                  {/* Spotlight Feature Card — Full-color framed cover, Name, Summary, Year */}
                  <article
                    key={`${spotlight.id}-${filterTick}`}
                    data-testid={`project-card-${spotlight.slug}`}
                    data-project-year={spotlightYear}
                    data-project-featured={spotlight.featured ? 'true' : 'false'}
                    onPointerMove={handleSpotlightMove}
                    onClick={() => openCaseStudy(spotlight.slug)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openCaseStudy(spotlight.slug);
                      }
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open ${spotlight.name}`}
                    data-cursor="OPEN"
                    className="group sx-spotlight-card sx-project-enter border border-[var(--sx-border)] bg-[var(--sx-surface)] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] transition-all duration-300"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch relative z-10">
                      <div
                        data-flip-id={`proj-media-${spotlight.id}`}
                        style={
                          spotlightMorph ? { viewTransitionName: 'sx-project-hero-media' } : undefined
                        }
                        className="relative aspect-[16/10] bg-[#070a0d] overflow-hidden border-b lg:border-b-0 lg:border-r border-[var(--sx-border)] lg:col-span-7 flex items-center justify-center"
                      >
                        {spotlightHasPhoto && spotlight.imageUrl ? (
                          <img
                            src={spotlight.imageUrl}
                            alt={`${spotlight.name} cover`}
                            loading="eager"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedPreview((prev) => ({ ...prev, [spotlight.id]: true }))
                            }
                            className="w-full h-full object-contain p-3 sm:p-5 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                          />
                        ) : (
                          <EditorialVisual
                            pattern={spotlight.visualPattern}
                            label={spotlight.repoName}
                            code={spotlightYear}
                            className="w-full h-full border-0"
                          />
                        )}
                      </div>

                      <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                        <div>
                          <div className="flex items-center justify-between gap-3 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                            <span className="tabular-nums">{spotlightYear}</span>
                            {spotlight.featured && (
                              <span className="text-[var(--sx-foss)] uppercase tracking-[0.14em] text-[10px] font-medium">
                                Featured
                              </span>
                            )}
                          </div>

                          <h2
                            data-flip-id={`proj-title-${spotlight.id}`}
                            style={
                              spotlightMorph
                                ? { viewTransitionName: 'sx-project-hero-title' }
                                : undefined
                            }
                            className="mt-4 font-display text-[clamp(1.75rem,3vw,2.45rem)] font-bold tracking-[-0.04em] leading-[1.04] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors duration-300"
                          >
                            {spotlight.name}
                          </h2>
                          <p className="mt-3.5 text-sm sm:text-[15px] leading-[1.65] text-[var(--sx-fg-secondary)] line-clamp-3">
                            {spotlight.tagline}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-[var(--sx-border)] flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors">
                            View project
                            <ArrowUpRight
                              className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </span>

                          {(spotlightLinks.githubUrl || spotlightLinks.liveDemoUrl) && (
                            <div className="flex items-center gap-1.5">
                              {spotlightLinks.githubUrl && (
                                <a
                                  href={spotlightLinks.githubUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`GitHub repository for ${spotlight.name}`}
                                  title="GitHub"
                                  className="w-8 h-8 inline-flex items-center justify-center border border-[var(--sx-border)] bg-[var(--sx-bg)] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] transition-colors"
                                >
                                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              )}
                              {spotlightLinks.liveDemoUrl && (
                                <a
                                  href={spotlightLinks.liveDemoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`Live demo for ${spotlight.name}`}
                                  title="Live Demo"
                                  className="w-8 h-8 inline-flex items-center justify-center border border-[var(--sx-border)] bg-[var(--sx-bg)] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] transition-colors"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>

                  {/* Balanced 2-Column Gallery Grid — Cover, Name, Summary, Year */}
                  {gridItems.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
                      {gridItems.map((project, gIdx) => {
                        const hasPhoto = Boolean(project.imageUrl) && !failedPreview[project.id];
                        const projectYear = getProjectYear(project);
                        const isMorphTarget = morphSlug === project.slug;

                        return (
                          <RevealOnScroll
                            key={`${project.id}-${filterTick}`}
                            variant="up"
                            delay={Math.min(gIdx * 50, 160)}
                          >
                            <article
                              data-testid={`project-card-${project.slug}`}
                              data-project-year={projectYear}
                              data-project-featured={project.featured ? 'true' : 'false'}
                              onPointerMove={handleSpotlightMove}
                              onClick={() => openCaseStudy(project.slug)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openCaseStudy(project.slug);
                                }
                              }}
                              tabIndex={0}
                              role="link"
                              aria-label={`Open ${project.name}`}
                              data-cursor="OPEN"
                              className="group sx-spotlight-card sx-project-enter flex flex-col h-full border border-[var(--sx-border)] bg-[var(--sx-surface)] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] transition-all duration-300"
                              style={{ animationDelay: `${Math.min(gIdx * 45, 180)}ms` }}
                            >
                              {/* Crisp full-color framed cover image (zero clipped text) */}
                              <div
                                data-flip-id={`proj-media-${project.id}`}
                                style={
                                  isMorphTarget
                                    ? { viewTransitionName: 'sx-project-hero-media' }
                                    : undefined
                                }
                                className="relative aspect-[16/10] bg-[#070a0d] overflow-hidden border-b border-[var(--sx-border)] flex items-center justify-center"
                              >
                                {hasPhoto && project.imageUrl ? (
                                  <img
                                    src={project.imageUrl}
                                    alt={`${project.name} cover`}
                                    loading="eager"
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setFailedPreview((prev) => ({
                                        ...prev,
                                        [project.id]: true,
                                      }))
                                    }
                                    className="w-full h-full object-contain p-2.5 sm:p-4 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
                                  />
                                ) : (
                                  <EditorialVisual
                                    pattern={project.visualPattern}
                                    label={project.repoName}
                                    code={projectYear}
                                    className="w-full h-full border-0"
                                  />
                                )}
                              </div>

                              {/* Clean Card Body: Name, Short Summary, Year */}
                              <div className="relative z-10 flex flex-col flex-1 p-5 sm:p-6">
                                <h2
                                  data-flip-id={`proj-title-${project.id}`}
                                  style={
                                    isMorphTarget
                                      ? { viewTransitionName: 'sx-project-hero-title' }
                                      : undefined
                                  }
                                  className="font-display text-xl sm:text-[1.4rem] font-semibold tracking-[-0.03em] leading-[1.15] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors flex items-start justify-between gap-3"
                                >
                                  <span>{project.name}</span>
                                  <ArrowUpRight
                                    className="w-4 h-4 mt-1.5 shrink-0 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
                                    aria-hidden="true"
                                  />
                                </h2>

                                <p className="mt-2 text-sm leading-[1.6] text-[var(--sx-fg-secondary)] line-clamp-2 flex-1">
                                  {project.tagline}
                                </p>

                                <div className="mt-5 pt-3.5 border-t border-[var(--sx-border)] flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                                  <span className="tabular-nums">{projectYear}</span>
                                  {project.featured && (
                                    <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--sx-foss)] font-medium">
                                      Featured
                                    </span>
                                  )}
                                </div>
                              </div>
                            </article>
                          </RevealOnScroll>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {viewMode === 'index' && (
              /* Kinetic Typographic Index Ledger (preserved intact) */
              <div
                onMouseLeave={() => {
                  setHoveredProject(null);
                  lastPointerXRef.current = null;
                }}
                className="mt-6 divide-y divide-[var(--sx-border)] border-b border-[var(--sx-border)]"
              >
                {filtered.map((project) => {
                  const isExpanded = expandedId === project.id;
                  const hasPhoto = Boolean(project.imageUrl) && !failedPreview[project.id];
                  const relatedEvents = getRelatedEventsForProject(project);
                  const displayYear = getProjectYear(project);

                  return (
                    <div key={project.id} className="overflow-hidden">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        data-cursor="VIEW"
                        onClick={() => toggleExpand(project.id)}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== 'mouse') return;
                          setHoveredProject(project);
                          updateFloatingPreview(e.clientX, e.clientY);
                        }}
                        onPointerMove={(e) => {
                          if (e.pointerType !== 'mouse') return;
                          updateFloatingPreview(e.clientX, e.clientY);
                        }}
                        className="group relative w-full text-left py-6 px-2 sm:px-4 flex items-center justify-between gap-4 overflow-hidden cursor-pointer min-h-[68px]"
                      >
                        <span
                          aria-hidden="true"
                          style={{ transform: isExpanded ? 'scaleX(1)' : 'scaleX(0)' }}
                          className="pointer-events-none absolute inset-0 bg-[var(--sx-surface)] origin-left transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        />
                        <div className="relative z-10 flex items-baseline gap-4 sm:gap-8 min-w-0">
                          <span
                            className={`font-mono-tech text-xs shrink-0 ${
                              isExpanded ? 'text-[var(--sx-foss)]' : 'text-[var(--sx-muted)]'
                            }`}
                          >
                            {project.index}
                          </span>
                          <span
                            data-flip-id={`proj-title-${project.id}`}
                            className="font-display text-xl sm:text-3xl font-bold tracking-[-0.035em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors truncate"
                          >
                            {project.name}
                          </span>
                        </div>
                        <div className="relative z-10 flex items-center gap-4 font-mono-tech text-xs text-[var(--sx-muted)] shrink-0">
                          <span className="hidden md:inline">{project.category}</span>
                          <span className="hidden sm:inline">{displayYear}</span>
                          <span
                            data-flip-id={`proj-media-${project.id}`}
                            className="w-9 h-9 border border-[var(--sx-border)] group-hover:border-[var(--sx-foss)] inline-flex items-center justify-center text-[var(--sx-fg)] transition-colors"
                          >
                            {isExpanded ? (
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                        </div>
                      </button>

                      {/* In-place row expansion */}
                      <div className="sx-accordion" data-open={isExpanded}>
                        <div>
                          <div className="px-2 sm:px-4 pb-8 pt-2 bg-[var(--sx-surface)]/45 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            <div className="md:col-span-5 aspect-[16/10] bg-[#06080c] border border-[var(--sx-border)] overflow-hidden">
                              {hasPhoto ? (
                                <img
                                  src={project.imageUrl}
                                  alt={project.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <EditorialVisual
                                  pattern={project.visualPattern}
                                  label={project.repoName}
                                  code={displayYear}
                                  className="w-full h-full border-0"
                                />
                              )}
                            </div>
                            <div className="md:col-span-7 flex flex-col gap-4">
                              <p className="text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)]">
                                {project.description}
                              </p>
                              <div className="flex flex-wrap gap-2 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                                {project.stack.map((tech) => (
                                  <span
                                    key={tech}
                                    className="px-2.5 py-1 border border-[var(--sx-border)] text-[var(--sx-fg)]"
                                  >
                                    {tech}
                                  </span>
                                ))}
                              </div>
                              {relatedEvents.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {relatedEvents.map((ev) => (
                                    <button
                                      key={ev.id}
                                      type="button"
                                      onClick={() => navigate(`/events?event=${ev.id}`)}
                                      className="min-h-[38px] px-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] font-mono-tech text-[10px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                    >
                                      <Calendar className="w-3 h-3" aria-hidden="true" />
                                      {ev.title}
                                    </button>
                                  ))}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-3 pt-2">
                                <PixelButton
                                  variant="primary"
                                  size="md"
                                  onClick={() => openCaseStudy(project.slug)}
                                >
                                  Case study
                                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </PixelButton>
                                {getProjectExternalLinks(project).githubUrl && (
                                  <PixelLink
                                    href={getProjectExternalLinks(project).githubUrl!}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    variant="secondary"
                                    size="md"
                                  >
                                    GitHub
                                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </PixelLink>
                                )}
                                {getProjectExternalLinks(project).liveDemoUrl && (
                                  <PixelLink
                                    href={getProjectExternalLinks(project).liveDemoUrl!}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    variant="ghost"
                                    size="md"
                                  >
                                    Live Demo
                                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </PixelLink>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode === 'graph' && (
              <ProjectGraph projects={filtered} onOpenProject={openCaseStudy} />
            )}
          </div>
        )}
      </Container>

      {/* Portaled Desktop Floating Preview (Index mode, right lane only, no title overlap) */}
      {typeof document !== 'undefined' &&
        viewMode === 'index' &&
        hoveredProject &&
        !expandedId &&
        createPortal(
          <div
            aria-hidden="true"
            style={{
              transform: `translate3d(${previewPos.x}px, ${previewPos.y}px, 0) rotate(${previewPos.tilt}deg)`,
            }}
            className="hidden lg:block fixed top-0 left-0 z-40 w-[320px] h-[200px] border border-[var(--sx-foss)] bg-[#06080c] shadow-2xl pointer-events-none transition-transform duration-150 ease-out overflow-hidden"
          >
            {hoveredHasPhoto && hoveredProject.imageUrl ? (
              <img
                src={hoveredProject.imageUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <EditorialVisual
                pattern={hoveredProject.visualPattern}
                label={hoveredProject.repoName}
                code={getProjectYear(hoveredProject)}
                className="w-full h-full border-0"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 px-3 py-1.5 bg-black/85 border-t border-white/15 flex items-center justify-between font-mono-tech text-[10px] text-white/80">
              <span className="truncate">{hoveredProject.repoName}</span>
              <span className="text-[#39d353] shrink-0">{getProjectYear(hoveredProject)}</span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
