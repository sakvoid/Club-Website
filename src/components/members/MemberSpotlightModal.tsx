import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Github,
  Linkedin,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getRelatedEventsForMember,
  getRelatedProjectsForMember,
} from '../../lib/data';
import { computeSpotlightStats, cycleSpotlightIndex } from '../../lib/memberSpotlight';
import type { Member } from '../../lib/types';
import { AsciiPortrait, type AsciiGlyphMode } from './AsciiPortrait';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useRouter } from '../layout/RouterContext';

interface MemberSpotlightModalProps {
  open: boolean;
  contributors: readonly Member[];
  activeId: string | null;
  onSelectId: (id: string) => void;
  onClose: () => void;
  onFilterBySkill: (skill: string) => void;
  onOpenDossier: (memberId: string) => void;
}

const AUTO_CYCLE_MS = 6500;

/**
 * Interactive Member Spotlight Modal highlighting core contributors.
 * Supports keyboard stepping, swipe gestures, auto-cycle playback, live ASCII
 * glyph modes, clickable skill tag cross-filtering, and deep links to repos/events.
 */
export const MemberSpotlightModal: React.FC<MemberSpotlightModalProps> = ({
  open,
  contributors,
  activeId,
  onSelectId,
  onClose,
  onFilterBySkill,
  onOpenDossier,
}) => {
  const { navigate } = useRouter();
  const [glyphMode, setGlyphMode] = useState<AsciiGlyphMode>('classic');
  const [autoPlay, setAutoPlay] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [isHovering, setIsHovering] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [tickProgress, setTickProgress] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(open, panelRef, closeBtnRef);

  const activeIdx = useMemo(() => {
    if (!activeId || contributors.length === 0) return 0;
    const found = contributors.findIndex((m) => m.id === activeId);
    return found >= 0 ? found : 0;
  }, [activeId, contributors]);

  const member = contributors[activeIdx] ?? null;

  const relatedProjects = useMemo(
    () => (member ? getRelatedProjectsForMember(member) : []),
    [member],
  );
  const relatedEvents = useMemo(
    () => (member ? getRelatedEventsForMember(member) : []),
    [member],
  );
  const stats = useMemo(
    () => (member ? computeSpotlightStats(member, relatedProjects.length, relatedEvents.length) : []),
    [member, relatedProjects.length, relatedEvents.length],
  );

  const step = (delta: number) => {
    const nextIdx = cycleSpotlightIndex(activeIdx, delta, contributors.length);
    if (nextIdx >= 0 && contributors[nextIdx]) {
      setTickProgress(0);
      onSelectId(contributors[nextIdx].id);
    }
  };

  // Lock body scroll and wire keyboard navigation while open
  useEffect(() => {
    if (!open || !member) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
        return;
      }
      if (e.key === ' ') {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') {
          e.preventDefault();
          setAutoPlay((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  });

  // Gentle auto-cycle timer paused on hover or reduced motion
  useEffect(() => {
    if (!open || !autoPlay || isHovering || contributors.length <= 1) {
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const startedAt = performance.now();
    setTickProgress(0);
    let rafId = 0;

    const frame = (now: number) => {
      const elapsed = now - startedAt;
      const ratio = Math.min(1, elapsed / AUTO_CYCLE_MS);
      setTickProgress(ratio);
      if (elapsed >= AUTO_CYCLE_MS) {
        step(1);
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [open, autoPlay, isHovering, activeIdx, contributors.length]);

  // Reset progress bar when paused
  useEffect(() => {
    if (!autoPlay) setTickProgress(0);
  }, [autoPlay]);

  if (!open || !member || typeof document === 'undefined') return null;

  const progressRatio = (activeIdx + 1) / Math.max(1, contributors.length);
  const seed = Number.parseInt(member.index, 10) || 1;

  const handleCopySpotlight = async () => {
    const url = `${window.location.origin}/members?spotlight=${member.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      setCopiedLink(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Core contributor spotlight: ${member.displayName}`}
      data-testid="member-spotlight-modal"
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/84 sx-backdrop-in"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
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
            onClose();
          } else if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy)) {
            step(dx < 0 ? 1 : -1);
          }
        }}
        className="relative w-full sm:max-w-4xl max-h-[92dvh] overflow-y-auto border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-5 sm:p-8 sx-modal-in"
      >
        {/* Top deck position progress bar */}
        <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[2px] bg-[var(--sx-border)]">
          <div
            className="h-full bg-[var(--sx-foss)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="sm:hidden w-12 h-1 bg-[var(--sx-border-strong)] rounded-full mx-auto mb-4"
        />

        {/* Header bar */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--sx-border)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] flex items-center gap-1.5 shrink-0">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Core Spotlight
            </span>
            <span className="text-[var(--sx-border-strong)]" aria-hidden="true">
              /
            </span>
            <span className="font-mono-tech text-[11px] text-[var(--sx-muted)] truncate">
              {String(activeIdx + 1).padStart(2, '0')} of {String(contributors.length).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="spotlight-autoplay-toggle"
              onClick={() => setAutoPlay((prev) => !prev)}
              aria-pressed={autoPlay}
              aria-label={autoPlay ? 'Pause spotlight auto-cycle' : 'Play spotlight auto-cycle'}
              className={`min-h-[38px] px-2.5 border font-mono-tech text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                autoPlay
                  ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
                  : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)]'
              }`}
            >
              {autoPlay ? (
                <>
                  <Pause className="w-3 h-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Auto</span>
                </>
              )}
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close spotlight dialog"
              className="w-10 h-10 sm:w-9 sm:h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Auto-cycle hairline progress indicator */}
        {autoPlay && contributors.length > 1 && (
          <div aria-hidden="true" className="h-[1px] w-full bg-[var(--sx-border)] overflow-hidden">
            <div
              className="h-full bg-[var(--sx-foss)] origin-left"
              style={{ transform: `scaleX(${isHovering ? 0 : tickProgress})` }}
            />
          </div>
        )}

        {/* Main Content Grid */}
        <div
          key={member.id}
          className="mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 sx-state-num-in"
        >
          {/* Mobile-only identity header so name & role sit cleanly above the fold */}
          <div className="md:hidden">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.16em]">
              <span className="px-2 py-0.5 border border-[var(--sx-foss)] text-[var(--sx-foss)]">
                Core Contributor
              </span>
              <span className="text-[var(--sx-muted)]">{member.domain}</span>
            </div>
            <h2
              className="mt-2 font-display text-[2rem] font-bold tracking-[-0.045em] leading-[0.95] text-[var(--sx-fg)]"
            >
              {member.displayName}
            </h2>
            <p className="mt-1.5 font-mono-tech text-xs text-[var(--sx-foss)]">
              {member.role}
            </p>
          </div>

          {/* Left Stage: Interactive ASCII Portrait + Snapshot Metrics */}
          <div className="md:col-span-5 space-y-3 sm:space-y-4">
            <div className="relative h-48 sm:h-auto sm:aspect-[4/3.8] border border-[var(--sx-border-strong)] bg-[var(--sx-surface)] overflow-hidden">
              <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between font-mono-tech text-[10px]">
                <span className="text-[var(--sx-foss)]">#{member.index}</span>
                <span className="text-[var(--sx-muted)] uppercase tracking-[0.14em]">
                  {member.group}
                </span>
              </div>
              <div className="absolute inset-0 top-6 bottom-2 px-2">
                <AsciiPortrait initials={member.initials} seed={seed} glyphMode={glyphMode} />
              </div>
            </div>

            {/* ASCII Glyph Switcher */}
            <div
              className="grid grid-cols-3 gap-1.5 font-mono-tech text-[10px]"
              role="group"
              aria-label="Spotlight portrait glyph style"
            >
              {(['classic', 'binary', 'blocks'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-testid={`spotlight-glyph-${mode}`}
                  onClick={() => setGlyphMode(mode)}
                  className={`py-1.5 uppercase tracking-[0.12em] border cursor-pointer transition-colors ${
                    glyphMode === mode
                      ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                      : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)]'
                  }`}
                >
                  {mode === 'classic' ? 'ASC' : mode === 'binary' ? '01' : 'BLK'}
                </button>
              ))}
            </div>

            {/* Grounded Impact Snapshot */}
            <div className="grid grid-cols-2 gap-px bg-[var(--sx-border)] border border-[var(--sx-border)]">
              {stats.map((stat) => (
                <div key={stat.label} className="bg-[var(--sx-bg)] p-3">
                  <p className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[var(--sx-muted)]">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-display text-xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Stage: Editorial Bio, Quote, Clickable Skills, Connected Work */}
          <div className="md:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <div className="hidden md:block">
                <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.16em]">
                  <span className="px-2 py-0.5 border border-[var(--sx-foss)] text-[var(--sx-foss)]">
                    Core Contributor
                  </span>
                  <span className="text-[var(--sx-muted)]">{member.domain}</span>
                </div>

                <h2
                  id="spotlight-modal-title"
                  className="mt-3 font-display text-[clamp(2.1rem,4.6vw,3.4rem)] font-bold tracking-[-0.045em] leading-[0.94] text-[var(--sx-fg)]"
                >
                  {member.displayName}
                </h2>
                <p className="mt-2 font-mono-tech text-xs text-[var(--sx-foss)]">
                  {member.role}
                </p>
              </div>

              {member.quote && (
                <blockquote className="md:mt-5 pl-4 border-l-2 border-[var(--sx-foss)] font-editorial-serif italic text-xl sm:text-2xl leading-[1.24] text-[var(--sx-fg)]">
                  &ldquo;{member.quote}&rdquo;
                </blockquote>
              )}

              <p className="mt-4 text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)]">
                {member.bio}
              </p>

              {/* Clickable Skill Tags that apply the MembersPage filter */}
              <div className="mt-5">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-2">
                  Skills (click to filter directory)
                </p>
                <div className="flex flex-wrap gap-2">
                  {member.focus.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      data-testid={`spotlight-skill-${skill}`}
                      onClick={() => onFilterBySkill(skill)}
                      className="px-2.5 py-1 border border-[var(--sx-border-strong)] font-mono-tech text-[11px] text-[var(--sx-fg)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] hover:bg-[var(--sx-foss)]/8 cursor-pointer transition-colors"
                    >
                      #{skill}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Connected Repos & Events */}
            {(relatedProjects.length > 0 || relatedEvents.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[var(--sx-border)]">
                {relatedProjects.length > 0 && (
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-2">
                      Linked Repositories
                    </p>
                    <div className="space-y-1.5">
                      {relatedProjects.map((proj) => (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/projects/${proj.slug}`);
                          }}
                          className="w-full py-1 text-left flex items-center justify-between gap-2 text-xs font-mono-tech text-[var(--sx-fg-secondary)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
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
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-2">
                      Connected Events
                    </p>
                    <div className="space-y-1.5">
                      {relatedEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/events?event=${ev.id}`);
                          }}
                          className="w-full py-1 text-left flex items-center justify-between gap-2 text-xs font-mono-tech text-[var(--sx-fg-secondary)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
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

            {/* Action Buttons */}
            <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center gap-2">
              {member.githubUrl && (
                <PixelLink
                  href={member.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="foss"
                  size="sm"
                  aria-label={`${member.displayName} on GitHub`}
                >
                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                  GitHub
                </PixelLink>
              )}
              {member.linkedinUrl && (
                <PixelLink
                  href={member.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  aria-label={`${member.displayName} on LinkedIn`}
                >
                  <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                  LinkedIn
                </PixelLink>
              )}
              <PixelButton
                variant="ghost"
                size="sm"
                onClick={() => onOpenDossier(member.id)}
              >
                Open Dossier
              </PixelButton>
              <button
                type="button"
                onClick={handleCopySpotlight}
                className="min-h-[38px] px-3 border border-[var(--sx-border)] font-mono-tech text-xs text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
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
          </div>
        </div>

        {/* Bottom Core Contributor Switcher Rail */}
        <div className="mt-7 pt-5 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Core contributors spotlight deck"
          >
            {contributors.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={item.displayName}
                  onClick={() => {
                    setTickProgress(0);
                    onSelectId(item.id);
                  }}
                  className={`min-w-[38px] h-9 px-2 border font-mono-tech text-[10px] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                      : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-border-strong)]'
                  }`}
                >
                  <span>{item.index}</span>
                  <span className="hidden lg:inline opacity-80">{item.initials}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous core contributor"
              className="w-10 h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next core contributor"
              className="w-10 h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="sm:hidden mt-3 text-center font-mono-tech text-[10px] text-[var(--sx-muted)]">
          Swipe left/right to cycle · swipe down to close
        </p>
      </div>
    </div>,
    document.body,
  );
};
