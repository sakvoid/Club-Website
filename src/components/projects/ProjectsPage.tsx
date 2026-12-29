import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Calendar, Minus, Plus, Search, X } from 'lucide-react';
import { Container } from '../ui/Container';
import { EditorialVisual } from '../ui/EditorialVisual';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { CodeToProduct } from './CodeToProduct';
import { LiveCodeSandbox } from './LiveCodeSandbox';
import { ProjectGraph } from './ProjectGraph';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import {
  getProjectCategories,
  getProjects,
  getRelatedEventsForProject,
} from '../../lib/data';
import { captureFlipSnapshot, playFlipAnimation, type FlipSnapshot } from '../../lib/flip';
import { filterProjects } from '../../lib/motion';
import type { Project } from '../../lib/types';
import { useRouter } from '../layout/RouterContext';

type ProjectViewMode = 'gallery' | 'index' | 'graph';

/**
 * THE REPO (/projects) — "Code becoming reality."
 * Three complementary lenses over the same open-source archive:
 * - GALLERY: Asymmetric editorial exhibition with interactive Code <-> Product comparison
 * - INDEX: Kinetic typographic ledger with genuine FLIP travel, right-lane floating preview,
 *          and in-place accordion briefs for thumb-friendly mobile browsing
 * - GRAPH: Conceptual interactive Git branch map with zoom, pan, pinch, and Fit controls
 */
export const ProjectsPage: React.FC = () => {
  const { navigate } = useRouter();
  const projects = getProjects();
  const categories = getProjectCategories();

  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    if (typeof window === 'undefined') return 'All';
    const c = new URLSearchParams(window.location.search).get('category');
    if (!c) return 'All';
    const matched = categories.find((cat) => cat.toLowerCase() === c.toLowerCase());
    return matched ?? 'All';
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
  const [sandboxOpenId, setSandboxOpenId] = useState<string | null>(null);
  const [failedPreview, setFailedPreview] = useState<Record<string, boolean>>({});

  // Desktop cursor-following floating preview state for Index mode
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0, tilt: 0 });
  const lastPointerXRef = useRef<number | null>(null);

  const progressRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pendingFlipRef = useRef<FlipSnapshot | null>(null);

  const filtered = useMemo(
    () => filterProjects(projects, selectedCategory, query),
    [projects, selectedCategory, query],
  );

  // Scroll-linked top reading rail (GPU transform only)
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

  // Run captured FLIP animation immediately after React commits mode switch
  useLayoutEffect(() => {
    if (!pendingFlipRef.current) return;
    const snap = pendingFlipRef.current;
    pendingFlipRef.current = null;
    playFlipAnimation(stageRef.current, snap, { duration: 540, stagger: 16 });
  }, [viewMode]);

  // Clear floating preview when leaving Index mode or on scroll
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

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const openCaseStudy = (slug: string) => navigate(`/projects/${slug}`);

  const updateFloatingPreview = (clientX: number, clientY: number) => {
    if (typeof window === 'undefined') return;
    const previewW = 320;
    const previewH = 200;
    // Clamp strictly inside the right-hand lane so titles on the left are never covered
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
    <div className="relative z-10 pt-28 sm:pt-32 pb-24">
      {/* Live Scroll-Linked Depth Hairline */}
      <div
        ref={progressRef}
        aria-hidden="true"
        style={{ transform: 'scaleX(0)' }}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-[var(--sx-foss)] origin-left pointer-events-none"
      />

      <Container>
        {/* Monumental Typographic Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--sx-border)]">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-3">
              Open Source Archive · github.com/sceptix-club
            </p>
            <h1 className="font-display text-[clamp(3rem,9vw,7.4rem)] font-bold tracking-[-0.052em] leading-[0.86] text-[var(--sx-fg)]">
              The Repo
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono-tech text-xs">
            <span className="text-[var(--sx-muted)]">
              {String(filtered.length).padStart(2, '0')} shipped
            </span>
            <span className="sr-only" role="status" aria-live="polite">
              Showing {filtered.length} {filtered.length === 1 ? 'repository' : 'repositories'}
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
              {query.trim() ? ` matching ${query.trim()}` : ''}.
            </span>
            <span className="text-[var(--sx-border-strong)] hidden sm:inline" aria-hidden="true">
              /
            </span>
            <div
              className="inline-flex border border-[var(--sx-border)]"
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
                  className={`min-h-[44px] sm:min-h-[38px] px-3.5 sm:px-4 uppercase tracking-[0.14em] text-[10px] cursor-pointer transition-colors ${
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

        {/* Clean Non-Sticky Filter & Expandable Search Rail */}
        <div className="py-5 border-b border-[var(--sx-border)] flex items-center justify-between gap-4">
          <div
            className="flex items-center gap-5 overflow-x-auto no-scrollbar flex-1 py-1"
            role="group"
            aria-label="Filter projects by category"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setExpandedId(null);
                    setHoveredProject(null);
                  }}
                  aria-pressed={active}
                  className={`relative min-h-[44px] sm:min-h-[32px] inline-flex items-center pb-1 text-xs font-mono-tech whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'text-[var(--sx-fg)]'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {cat}
                  <span
                    aria-hidden="true"
                    style={{ transform: active ? 'scaleX(1)' : 'scaleX(0)' }}
                    className="absolute left-0 right-0 bottom-1.5 sm:bottom-0 h-[1.5px] bg-[var(--sx-foss)] origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {searchOpen || query ? (
              <label className="relative flex items-center">
                <span className="sr-only">Search repositories</span>
                <input
                  type="search"
                  value={query}
                  autoFocus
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
                  className="absolute right-2 min-w-[28px] min-h-[28px] inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </label>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open repository search"
                className="w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)] transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="py-24 text-center border-b border-[var(--sx-border)]">
            <p className="font-display text-2xl text-[var(--sx-fg)]">No matching repos.</p>
            <PixelButton
              variant="secondary"
              size="md"
              className="mt-6"
              onClick={() => {
                setSelectedCategory('All');
                setQuery('');
              }}
            >
              Reset filters
            </PixelButton>
          </div>
        ) : (
          <div ref={stageRef}>
            {viewMode === 'gallery' && (
              /* Asymmetric Alternating Editorial Exhibition Plates */
              <div className="mt-12 sm:mt-16 space-y-16 sm:space-y-24">
                {filtered.map((project, idx) => {
                  const hasPhoto = Boolean(project.imageUrl) && !failedPreview[project.id];
                  const isExpanded = expandedId === project.id;
                  const isReversed = idx % 2 === 1;
                  const isFlagship = idx === 0 && selectedCategory === 'All' && !query;
                  const relatedEvents = getRelatedEventsForProject(project);

                  return (
                    <RevealOnScroll key={project.id} variant="up" delay={Math.min(idx * 40, 120)}>
                      <article className="group border border-[var(--sx-border)] hover:border-[var(--sx-foss)] bg-[var(--sx-bg)]/88 transition-colors duration-500 overflow-hidden">
                        {/* Top hairline metadata band */}
                        <div className="px-5 sm:px-7 py-3.5 border-b border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3 font-mono-tech text-[11px] bg-[var(--sx-surface)]/35">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-[var(--sx-foss)] font-medium">
                              {project.index}
                            </span>
                            <span className="text-[var(--sx-muted)] truncate">
                              {project.repoName}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[var(--sx-muted)] shrink-0">
                            <span>{project.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{project.year}</span>
                            <span className="hidden sm:inline-flex items-center gap-1.5 text-[var(--sx-fg)]">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  project.status === 'Active'
                                    ? 'bg-[var(--sx-foss)]'
                                    : 'bg-[var(--sx-muted)]'
                                }`}
                              />
                              {project.status}
                            </span>
                          </div>
                        </div>

                        {/* Asymmetric Media + Editorial Column */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                          <div
                            data-flip-id={`proj-media-${project.id}`}
                            className={`relative aspect-[16/10] bg-[#06080c] overflow-hidden border-b lg:border-b-0 border-[var(--sx-border)] ${
                              isFlagship
                                ? 'lg:col-span-8 lg:border-r'
                                : isReversed
                                  ? 'lg:col-span-7 lg:order-2 lg:border-l'
                                  : 'lg:col-span-7 lg:border-r'
                            }`}
                          >
                            {hasPhoto && project.imageUrl ? (
                              <CodeToProduct
                                project={project}
                                imageUrl={project.imageUrl}
                                onImageError={() =>
                                  setFailedPreview((prev) => ({ ...prev, [project.id]: true }))
                                }
                                onOpenCaseStudy={() => openCaseStudy(project.slug)}
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => openCaseStudy(project.slug)}
                                aria-label={`Open case study for ${project.name}`}
                                data-cursor="OPEN"
                                className="w-full h-full block cursor-pointer"
                              >
                                <EditorialVisual
                                  pattern={project.visualPattern}
                                  label={project.repoName}
                                  code={project.year}
                                  className="w-full h-full border-0"
                                />
                              </button>
                            )}
                          </div>

                          <div
                            className={`p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-7 ${
                              isFlagship
                                ? 'lg:col-span-4'
                                : isReversed
                                  ? 'lg:col-span-5 lg:order-1'
                                  : 'lg:col-span-5'
                            }`}
                          >
                            <div>
                              <h2
                                data-flip-id={`proj-title-${project.id}`}
                                className="font-display text-[clamp(1.75rem,3vw,2.6rem)] font-bold tracking-[-0.038em] leading-[1.02] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors duration-300"
                              >
                                {project.name}
                              </h2>
                              <p className="mt-4 text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)]">
                                {project.tagline}
                              </p>

                              <div className="mt-6 flex flex-wrap gap-x-2.5 gap-y-1.5 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                                {project.stack.map((tech, i, arr) => (
                                  <React.Fragment key={tech}>
                                    <span className="text-[var(--sx-fg)]">{tech}</span>
                                    {i < arr.length - 1 && (
                                      <span className="text-[var(--sx-foss)]" aria-hidden="true">
                                        /
                                      </span>
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>

                            {/* Direct In-Place Actions */}
                            <div className="pt-5 border-t border-[var(--sx-border)] flex flex-wrap items-center gap-3">
                              <PixelButton
                                variant="primary"
                                size="md"
                                onClick={() => openCaseStudy(project.slug)}
                                data-cursor="OPEN"
                              >
                                Case study
                                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </PixelButton>

                              <PixelButton
                                variant="secondary"
                                size="md"
                                onClick={() => toggleExpand(project.id)}
                                aria-expanded={isExpanded}
                              >
                                {isExpanded ? 'Hide brief' : 'Quick brief'}
                                {isExpanded ? (
                                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                              </PixelButton>

                              <PixelButton
                                variant={sandboxOpenId === project.id ? 'foss' : 'ghost'}
                                size="md"
                                onClick={() => {
                                  const opening = sandboxOpenId !== project.id;
                                  setSandboxOpenId(opening ? project.id : null);
                                  if (opening && expandedId !== project.id) setExpandedId(project.id);
                                }}
                                aria-expanded={sandboxOpenId === project.id}
                                data-testid={`project-sandbox-toggle-${project.slug}`}
                              >
                                {sandboxOpenId === project.id ? 'Close sandbox' : 'Sandbox'}
                              </PixelButton>
                            </div>
                          </div>
                        </div>

                        {/* In-Place Expanding Technical Brief Drawer */}
                        <div className="sx-accordion" data-open={isExpanded}>
                          <div>
                            <div className="border-t border-[var(--sx-border)] bg-[var(--sx-surface)]/55 p-6 sm:p-8 lg:p-10 grid grid-cols-1 md:grid-cols-12 gap-8">
                              <div className="md:col-span-6 space-y-5">
                                <div>
                                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3">
                                    Overview
                                  </p>
                                  <p className="text-sm sm:text-[15px] leading-[1.7] text-[var(--sx-fg-secondary)]">
                                    {project.description}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                  <a
                                    href={project.repoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="sx-underline-link min-h-[40px] inline-flex items-center gap-1.5 font-mono-tech text-xs text-[var(--sx-fg)] hover:text-[var(--sx-foss)]"
                                  >
                                    GitHub repository
                                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </a>
                                  {project.demoUrl && (
                                    <a
                                      href={project.demoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="sx-underline-link min-h-[40px] inline-flex items-center gap-1.5 font-mono-tech text-xs text-[var(--sx-fg)] hover:text-[var(--sx-foss)]"
                                    >
                                      Live link
                                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>

                                {relatedEvents.length > 0 && (
                                  <div className="pt-4 border-t border-[var(--sx-border)]">
                                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-muted)] mb-2.5">
                                      Connected Events
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {relatedEvents.map((ev) => (
                                        <button
                                          key={ev.id}
                                          type="button"
                                          onClick={() => navigate(`/events?event=${ev.id}`)}
                                          className="min-h-[38px] px-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] font-mono-tech text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                        >
                                          <Calendar className="w-3 h-3" aria-hidden="true" />
                                          {ev.title}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="md:col-span-6 space-y-5">
                                <div>
                                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-2.5">
                                    Key Goals
                                  </p>
                                  <ul className="space-y-2 text-sm text-[var(--sx-fg-secondary)]">
                                    {project.objectives.map((obj) => (
                                      <li key={obj} className="flex items-start gap-2.5">
                                        <span
                                          className="text-[var(--sx-foss)] mt-1 shrink-0"
                                          aria-hidden="true"
                                        >
                                          —
                                        </span>
                                        <span>{obj}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                {project.contributors.length > 0 && (
                                  <div className="pt-4 border-t border-[var(--sx-border)] font-mono-tech text-xs text-[var(--sx-muted)]">
                                    Built by{' '}
                                    <span className="text-[var(--sx-fg)]">
                                      {project.contributors.map((c) => c.label).join(' · ')}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {sandboxOpenId === project.id && (
                                <div className="md:col-span-12 pt-4 border-t border-[var(--sx-border)]">
                                  <LiveCodeSandbox project={project} />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    </RevealOnScroll>
                  );
                })}
              </div>
            )}

            {viewMode === 'index' && (
              /* Kinetic Typographic Index Ledger with FLIP targets, Floating Preview & In-Place Accordion */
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
                          <span className="hidden sm:inline">{project.year}</span>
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
                                  code={project.year}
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
                                <PixelLink
                                  href={project.repoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  variant="secondary"
                                  size="md"
                                >
                                  GitHub
                                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </PixelLink>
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
              <ProjectGraph
                projects={filtered}
                onOpenProject={openCaseStudy}
                onOpenMember={(id) => navigate(`/members?member=${id}`)}
              />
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
                code={hoveredProject.year}
                className="w-full h-full border-0"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 px-3 py-1.5 bg-black/85 border-t border-white/15 flex items-center justify-between font-mono-tech text-[10px] text-white/80">
              <span className="truncate">{hoveredProject.repoName}</span>
              <span className="text-[#39d353] shrink-0">{hoveredProject.year}</span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
