import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Calendar, ChevronLeft, ChevronRight, User } from 'lucide-react';
import { Container } from '../ui/Container';
import { EditorialVisual } from '../ui/EditorialVisual';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import { ShareLinkButton } from '../ui/ShareLinkButton';
import { CodeToProduct } from './CodeToProduct';
import { LiveCodeSandbox } from './LiveCodeSandbox';
import {
  getProjectBySlug,
  getProjects,
  getRelatedEventsForProject,
  getRelatedMembersForProject,
} from '../../lib/data';
import {
  formatProjectCreatedDate,
  getProjectExternalLinks,
  getProjectYear,
} from '../../lib/projectsArchive';
import { useRouter } from '../layout/RouterContext';

interface ProjectDetailPageProps {
  slug: string;
}

/**
 * Project Detail Case Study View with uncropped screenshot gallery (swipeable on mobile),
 * objectives, architecture notes, and bidirectional links to connected Events & People.
 */
export const ProjectDetailPage: React.FC<ProjectDetailPageProps> = ({ slug }) => {
  const { navigate } = useRouter();
  const project = getProjectBySlug(slug);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [mediaMode, setMediaMode] = useState<'gallery' | 'compare'>('gallery');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const swipeRef = useRef<{ x: number; y: number; mode: 'undecided' | 'h' | 'v' } | null>(null);

  useEffect(() => {
    setActiveImgIdx(0);
    setMediaMode('gallery');
  }, [slug]);

  if (!project) {
    return (
      <div className="relative z-10 pt-36 pb-24">
        <Container size="narrow">
          <p className="font-mono-tech text-xs text-[var(--sx-muted)] mb-4">Repository not found</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.035em] text-[var(--sx-fg)]">
            This project slug does not exist.
          </h1>
          <p className="mt-4 text-[15px] text-[var(--sx-muted)] max-w-[48ch]">
            The entry “{slug}” could not be matched in The Repo archive. Return to the directory to
            browse active Sceptix repositories.
          </p>
          <div className="mt-8">
            <PixelButton variant="primary" size="md" onClick={() => navigate('/projects')}>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to The Repo
            </PixelButton>
          </div>
        </Container>
      </div>
    );
  }

  const gallery =
    project.gallery && project.gallery.length > 0
      ? project.gallery
      : project.imageUrl
        ? [project.imageUrl]
        : [];
  const activeUrl = gallery[activeImgIdx];
  const showPhoto = Boolean(activeUrl) && !imgFailed[activeUrl];

  const relatedProjects = getProjects()
    .filter((p) => p.slug !== project.slug)
    .slice(0, 2);
  const relatedEvents = getRelatedEventsForProject(project);
  const relatedMembers = getRelatedMembersForProject(project);

  const externalLinks = getProjectExternalLinks(project);
  const createdLabel = formatProjectCreatedDate(project.createdDate, project.year);
  const projectYear = getProjectYear(project);

  const stepGallery = (dir: 1 | -1) => {
    if (gallery.length < 2) return;
    setActiveImgIdx((prev) => (prev + dir + gallery.length) % gallery.length);
  };

  return (
    <div className="relative z-10 pt-28 sm:pt-36 pb-16">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <a
            href="/projects"
            onClick={(e) => {
              e.preventDefault();
              navigate('/projects');
            }}
            data-testid="detail-back-link"
            className="inline-flex items-center gap-2 min-h-[44px] font-mono-tech text-xs text-[var(--sx-muted)] hover:text-[var(--sx-fg)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to The Repo
          </a>
          <ShareLinkButton path={`/projects/${project.slug}`} label="Share project" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start border-b border-[var(--sx-border)] pb-14">
          <div className="lg:col-span-6">
            <RevealOnScroll variant="up">
              <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-xs text-[var(--sx-muted)] mb-4">
                <span className="text-[var(--sx-foss)]">{project.index}</span>
                <span aria-hidden="true">·</span>
                <span>{project.category}</span>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="detail-project-status"
                  className="inline-flex items-center gap-1.5 text-[var(--sx-fg)]"
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      project.status === 'Active' ? 'bg-[var(--sx-foss)]' : 'bg-[var(--sx-muted)]'
                    }`}
                  />
                  {project.status}
                </span>
                <span aria-hidden="true">·</span>
                <span data-testid="detail-created-date">{createdLabel}</span>
                {project.featured && (
                  <span className="px-1.5 py-0.5 border border-[var(--sx-foss)] bg-[var(--sx-foss-soft)] text-[var(--sx-foss)] text-[10px] uppercase tracking-[0.12em] font-semibold">
                    Featured
                  </span>
                )}
              </div>

              <h1
                style={{ viewTransitionName: 'sx-project-hero-title' }}
                className="font-display sx-text-balance text-[clamp(2.5rem,5.8vw,4.8rem)] font-bold tracking-[-0.045em] leading-[0.95] text-[var(--sx-fg)]"
              >
                {project.name}
              </h1>

              <p className="mt-6 text-lg leading-[1.6] text-[var(--sx-fg-secondary)] max-w-[54ch]">
                {project.description}
              </p>

              {(externalLinks.githubUrl || externalLinks.liveDemoUrl) && (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {externalLinks.githubUrl && (
                    <PixelLink
                      href={externalLinks.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="primary"
                      size="lg"
                      data-testid="detail-github-link"
                    >
                      GitHub Repository
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </PixelLink>
                  )}
                  {externalLinks.liveDemoUrl && (
                    <PixelLink
                      href={externalLinks.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="lg"
                      data-testid="detail-live-demo-link"
                    >
                      Live Demo
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </PixelLink>
                  )}
                </div>
              )}
            </RevealOnScroll>
          </div>

          <div className="lg:col-span-6">
            <RevealOnScroll variant="curtain">
              <div
                style={{ touchAction: 'pan-y', viewTransitionName: 'sx-project-hero-media' }}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (!t || gallery.length < 2 || mediaMode === 'compare') return;
                  swipeRef.current = { x: t.clientX, y: t.clientY, mode: 'undecided' };
                }}
                onTouchMove={(e) => {
                  const t = e.touches[0];
                  const st = swipeRef.current;
                  if (!t || !st) return;
                  const dx = Math.abs(t.clientX - st.x);
                  const dy = Math.abs(t.clientY - st.y);
                  if (st.mode === 'undecided' && (dx > 10 || dy > 10)) {
                    st.mode = dx > dy ? 'h' : 'v';
                  }
                }}
                onTouchEnd={(e) => {
                  const st = swipeRef.current;
                  swipeRef.current = null;
                  if (!st || st.mode !== 'h') return;
                  const t = e.changedTouches[0];
                  if (!t) return;
                  const delta = t.clientX - st.x;
                  if (Math.abs(delta) > 45) {
                    stepGallery(delta < 0 ? 1 : -1);
                  }
                }}
                className="relative aspect-[16/10] border border-[var(--sx-border)] bg-[#06080c] overflow-hidden select-none"
              >
                {showPhoto && mediaMode === 'compare' && activeUrl ? (
                  <CodeToProduct
                    project={project}
                    imageUrl={activeUrl}
                    onImageError={() => setImgFailed((prev) => ({ ...prev, [activeUrl]: true }))}
                    onOpenCaseStudy={() => setMediaMode('gallery')}
                  />
                ) : showPhoto ? (
                  <img
                    key={activeUrl}
                    src={activeUrl}
                    alt={`${project.name} view ${activeImgIdx + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((prev) => ({ ...prev, [activeUrl]: true }))}
                    className="w-full h-full object-contain bg-[#06080c] sx-page-enter"
                  />
                ) : (
                  <EditorialVisual
                    pattern={project.visualPattern}
                    label={project.repoName}
                    code={project.license}
                    className="w-full h-full border-0"
                  />
                )}

                {mediaMode === 'gallery' && gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepGallery(-1)}
                      aria-label="Previous screenshot"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/75 border border-white/20 text-white inline-flex items-center justify-center hover:border-[#39d353] cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepGallery(1)}
                      aria-label="Next screenshot"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/75 border border-white/20 text-white inline-flex items-center justify-center hover:border-[#39d353] cursor-pointer transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {showPhoto && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="group"
                    aria-label="Media preview mode"
                    className="inline-flex border border-[var(--sx-border)] font-mono-tech text-[10px] uppercase tracking-[0.12em]"
                  >
                    <button
                      type="button"
                      onClick={() => setMediaMode('gallery')}
                      aria-pressed={mediaMode === 'gallery'}
                      data-testid="detail-media-gallery"
                      className={`min-h-[34px] px-3 cursor-pointer transition-colors ${
                        mediaMode === 'gallery'
                          ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)]'
                          : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                      }`}
                    >
                      Screenshots
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaMode('compare')}
                      aria-pressed={mediaMode === 'compare'}
                      data-testid="detail-media-compare"
                      className={`min-h-[34px] px-3 cursor-pointer transition-colors ${
                        mediaMode === 'compare'
                          ? 'bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                          : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                      }`}
                    >
                      Code / Product
                    </button>
                  </div>

                  {gallery.length > 1 && (
                    <span className="font-mono-tech text-[11px] text-[var(--sx-muted)]">
                      {activeImgIdx + 1} / {gallery.length}
                    </span>
                  )}
                </div>
              )}

              {gallery.length > 1 && mediaMode === 'gallery' && (
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 flex-1">
                    {gallery.map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setActiveImgIdx(idx)}
                        aria-label={`View screenshot ${idx + 1}`}
                        className={`aspect-[16/10] bg-[#06080c] overflow-hidden border transition-all cursor-pointer ${
                          activeImgIdx === idx
                            ? 'border-[var(--sx-foss)] opacity-100'
                            : 'border-[var(--sx-border)] opacity-55 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={url}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                  <span className="font-mono-tech text-[11px] text-[var(--sx-muted)] shrink-0 sm:hidden">
                    {activeImgIdx + 1}/{gallery.length}
                  </span>
                </div>
              )}
            </RevealOnScroll>
          </div>
        </div>

        {/* Specification Grid */}
        <div className="py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 border-b border-[var(--sx-border)]">
          <div className="lg:col-span-4 space-y-6">
            <div>
              <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-2">Project Status</h2>
              <p className="font-mono-tech text-sm text-[var(--sx-fg)] inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    project.status === 'Active' ? 'bg-[var(--sx-foss)]' : 'bg-[var(--sx-muted)]'
                  }`}
                />
                {project.status}
              </p>
            </div>
            <div className="pt-4 border-t border-[var(--sx-border)]">
              <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-2">Created Date</h2>
              <p className="font-mono-tech text-sm text-[var(--sx-fg)]">
                {createdLabel}
                {projectYear ? <span className="text-[var(--sx-muted)]"> · {projectYear}</span> : null}
              </p>
            </div>
            <div className="pt-4 border-t border-[var(--sx-border)]">
              <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-2">Repository</h2>
              <p className="font-mono-tech text-sm text-[var(--sx-fg)]">{project.repoName}</p>
            </div>
            <div className="pt-4 border-t border-[var(--sx-border)]">
              <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-2">License</h2>
              <p className="font-mono-tech text-sm text-[var(--sx-fg)]">{project.license}</p>
            </div>
            <div className="pt-4 border-t border-[var(--sx-border)]">
              <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-2">Tech Stack</h2>
              <p className="font-mono-tech text-sm text-[var(--sx-fg-secondary)] leading-relaxed">
                {project.stack.join(' / ')}
              </p>
            </div>
            <div className="pt-4 border-t border-[var(--sx-border)]">
              <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-3">Contributors</h2>
              <ul className="space-y-2.5 text-sm">
                {project.contributors.map((c) => (
                  <li key={c.label}>
                    <span className="text-[var(--sx-fg)] font-medium block">{c.label}</span>
                    <span className="text-xs text-[var(--sx-muted)]">{c.role}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-12">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--sx-fg)] mb-5">
                Objectives
              </h2>
              <ul className="divide-y divide-[var(--sx-border)] border-t border-b border-[var(--sx-border)]">
                {project.objectives.map((obj, idx) => (
                  <li
                    key={obj}
                    className="py-4 flex gap-4 text-[15px] leading-[1.65] text-[var(--sx-fg-secondary)]"
                  >
                    <span className="font-mono-tech text-xs text-[var(--sx-foss)] pt-1 shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--sx-fg)] mb-5">
                Architecture Notes
              </h2>
              <div className="space-y-4">
                {project.architectureNotes.map((note) => (
                  <p key={note} className="text-[15px] leading-[1.7] text-[var(--sx-muted)]">
                    {note}
                  </p>
                ))}
              </div>
            </div>

            {/* Connected Events & People */}
            {(relatedEvents.length > 0 || relatedMembers.length > 0) && (
              <div className="pt-8 border-t border-[var(--sx-border)] grid grid-cols-1 sm:grid-cols-2 gap-8">
                {relatedEvents.length > 0 && (
                  <div>
                    <h2 className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[var(--sx-foss)] mb-4">
                      Connected Events
                    </h2>
                    <div className="space-y-2.5">
                      {relatedEvents.map((ev) => (
                        <a
                          key={ev.id}
                          href={`/events?event=${ev.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/events?event=${ev.id}`);
                          }}
                          className="group min-h-[48px] px-4 py-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] flex items-center justify-between gap-3 transition-colors"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Calendar
                              className="w-3.5 h-3.5 text-[var(--sx-foss)] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-sm font-medium text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] truncate transition-colors">
                              {ev.title}
                            </span>
                          </span>
                          <span className="font-mono-tech text-[10px] text-[var(--sx-muted)] shrink-0">
                            {ev.displayDate}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {relatedMembers.length > 0 && (
                  <div>
                    <h2 className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[var(--sx-foss)] mb-4">
                      Tracks &amp; Council Leads
                    </h2>
                    <div className="space-y-2.5">
                      {relatedMembers.map((member) => (
                        <a
                          key={member.id}
                          href={`/members?member=${member.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/members?member=${member.id}`);
                          }}
                          className="group min-h-[48px] px-4 py-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] flex items-center justify-between gap-3 transition-colors"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <User
                              className="w-3.5 h-3.5 text-[var(--sx-foss)] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-sm font-medium text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] truncate transition-colors">
                              {member.displayName}
                            </span>
                          </span>
                          <span className="font-mono-tech text-[10px] text-[var(--sx-muted)] shrink-0 truncate max-w-[140px]">
                            {member.role}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Live Code Sandbox */}
        <div className="py-14 border-b border-[var(--sx-border)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-2">
                Interactive Config Sandbox
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                Edit &amp; Simulate Architecture
              </h2>
            </div>
            <span className="font-mono-tech text-xs text-[var(--sx-muted)]">
              Zero-eval local JSON simulation · tweak gridDensity or accentMode
            </span>
          </div>
          <LiveCodeSandbox project={project} />
        </div>

        {/* Next repositories */}
        <div className="pt-14">
          <h2 className="font-mono-tech text-xs text-[var(--sx-muted)] mb-6">
            More from The Repo
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {relatedProjects.map((item) => (
              <a
                key={item.id}
                href={`/projects/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/projects/${item.slug}`);
                }}
                className="group p-6 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <span className="font-mono-tech text-[11px] text-[var(--sx-muted)]">
                    {item.index} · {item.category}
                  </span>
                  <h3 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors">
                    {item.name}
                  </h3>
                </div>
                <ArrowUpRight
                  className="w-5 h-5 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] shrink-0"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
};
