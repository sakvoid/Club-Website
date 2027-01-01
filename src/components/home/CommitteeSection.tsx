import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, Github, Linkedin, Sparkles, X } from 'lucide-react';
import { Container } from '../ui/Container';
import { SectionHeading } from '../ui/SectionHeading';
import { Button } from '../ui/Button';
import { PixelButton } from '../ui/PixelButton';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { getCommitteeMembers } from '../../lib/data';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useRouter } from '../layout/RouterContext';

/**
 * Expressive alternate font styles used when hovering over each Council member's name.
 * On hover-away, every row morphs cleanly back to the default bold display font.
 */
const HOVER_FONT_VARIANTS = [
  'font-editorial-serif italic tracking-[0.01em] font-normal text-[1.16em]',
  'font-experimental uppercase tracking-[0.04em] font-extrabold text-[0.94em]',
  'font-editorial-serif italic tracking-[0.02em] font-normal text-[1.16em]',
  'font-mono-tech uppercase tracking-[0.06em] font-medium text-[0.82em]',
  'font-editorial-serif italic tracking-[0.015em] font-normal text-[1.16em]',
  'font-experimental uppercase tracking-[0.03em] font-extrabold text-[0.94em]',
];

/**
 * Homepage Committee Section (#18).
 * Full-width typographic Creation Credits Wall:
 * - Hover: member name smoothly recreates itself in a different expressive typeface;
 *   returns to the base font when hovering away.
 * - Tap / Click: opens the Monument diagonal-slashed member briefing overlay modal.
 */
export const CommitteeSection: React.FC = () => {
  const { navigate } = useRouter();
  const committee = getCommitteeMembers();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const selectedIdx = selectedId
    ? committee.findIndex((m) => m.id === selectedId)
    : -1;
  const selected = selectedIdx >= 0 ? committee[selectedIdx] : null;

  useFocusTrap(Boolean(selected), modalPanelRef, closeBtnRef);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
      if (e.key === 'ArrowRight') {
        setSelectedId(committee[(selectedIdx + 1) % committee.length].id);
      }
      if (e.key === 'ArrowLeft') {
        setSelectedId(
          committee[(selectedIdx - 1 + committee.length) % committee.length].id
        );
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selected, selectedIdx, committee]);

  return (
    <section id="committee" className="relative z-10 py-20 sm:py-28">
      <Container>
        <RevealOnScroll variant="up">
          <SectionHeading
            index="06"
            eyebrow="The Creators"
            title="People steering Sceptix."
            description="Hover any name to watch the typography reform. Tap a lead to open their Monument briefing poster."
            action={
              <Button variant="secondary" onClick={() => navigate('/members')}>
                View all members
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            }
          />
        </RevealOnScroll>

        {/* Full-width Creation Credits Wall (no permanent briefing panel below) */}
        <div className="mt-12 divide-y divide-[var(--sx-border)] border-y border-[var(--sx-border)]">
          {committee.map((member, idx) => {
            const altFont = HOVER_FONT_VARIANTS[idx % HOVER_FONT_VARIANTS.length];
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => setSelectedId(member.id)}
                className="group relative w-full text-left py-6 sm:py-8 px-3 sm:px-6 flex items-center justify-between gap-6 overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
              >
                {/* Sweeping highlight curtain on hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[var(--sx-surface)] origin-left scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />

                {/* Left: index + dual-layer font-morph name */}
                <div className="relative z-10 flex items-center gap-5 sm:gap-9 min-w-0 flex-1">
                  <span className="font-mono-tech text-xs text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] transition-colors duration-300 shrink-0">
                    {member.index}
                  </span>

                  <span className="relative inline-block overflow-hidden py-1.5 sm:py-2 min-w-0">
                    {/* Default bold upright display font */}
                    <span className="sx-morph-base font-display text-[clamp(1.85rem,4.4vw,3.85rem)] font-bold tracking-[-0.04em] leading-[1.05] text-[var(--sx-fg)] whitespace-nowrap">
                      {member.displayName}
                    </span>

                    {/* Recreated alternate font sliding in smoothly on hover */}
                    <span
                      aria-hidden="true"
                      className={`sx-morph-alt text-[clamp(1.85rem,4.4vw,3.85rem)] leading-[1.05] text-[var(--sx-foss)] ${altFont}`}
                    >
                      {member.displayName}
                    </span>
                  </span>
                </div>

                {/* Right: role + subtle tap cue */}
                <div className="relative z-10 flex items-center gap-5 shrink-0">
                  <span className="hidden md:inline font-mono-tech text-xs text-[var(--sx-muted)] group-hover:text-[var(--sx-fg)] transition-colors duration-300">
                    {member.role}
                  </span>
                  <span className="w-10 h-10 border border-[var(--sx-border)] group-hover:border-[var(--sx-foss)] group-hover:bg-[var(--sx-foss)] group-hover:text-[var(--sx-on-foss)] inline-flex items-center justify-center transition-all duration-300">
                    <ArrowUpRight
                      className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </Container>

      {/* Tap Briefing Modal — Monument diagonal-slashed inverted poster (portaled) */}
      {selected &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-briefing-title"
            onClick={() => setSelectedId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/84 sx-backdrop-in"
          >
            <div
              ref={modalPanelRef}
              key={selected.id}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl min-h-[420px] sm:min-h-[480px] sx-monument-slash bg-[var(--sx-fg)] text-[var(--sx-bg)] p-7 sm:p-10 flex flex-col justify-between overflow-hidden sx-modal-in"
            >
              {/* Giant Monument watermark initials */}
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute -right-4 -bottom-10 font-display text-[12rem] sm:text-[15rem] font-bold tracking-[-0.07em] leading-none text-[var(--sx-bg)]/[0.11]"
              >
                {selected.initials}
              </span>

              {/* Top metadata + close */}
              <div className="relative z-10 flex items-center justify-between gap-4 font-mono-tech text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-[var(--sx-foss)]">LEAD · {selected.index}</span>
                  <span className="text-[var(--sx-bg)]/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--sx-bg)]/70">{selected.domain}</span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close member briefing"
                  className="w-9 h-9 border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] inline-flex items-center justify-center hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Quote / Bio */}
              <div className="relative z-10 my-auto py-8">
                {selected.quote ? (
                  <blockquote className="font-editorial-serif italic text-3xl sm:text-4xl leading-[1.16] text-[var(--sx-bg)]">
                    “{selected.quote}”
                  </blockquote>
                ) : (
                  <p className="text-lg leading-[1.58] text-[var(--sx-bg)]/90">
                    {selected.bio}
                  </p>
                )}
                {selected.quote && selected.bio && (
                  <p className="mt-5 text-sm leading-[1.6] text-[var(--sx-bg)]/70 max-w-[44ch]">
                    {selected.bio}
                  </p>
                )}
                {selected.focus.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-1.5 font-mono-tech text-[10px]">
                    {selected.focus.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => {
                          setSelectedId(null);
                          navigate(`/members?skill=${encodeURIComponent(skill)}`);
                        }}
                        className="px-2 py-0.5 border border-[var(--sx-bg)]/25 text-[var(--sx-bg)]/85 hover:border-[var(--sx-foss)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] transition-colors cursor-pointer"
                      >
                        #{skill}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer: identity + links + prev/next */}
              <div className="relative z-10 pt-5 border-t border-[var(--sx-bg)]/18 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h3
                    id="member-briefing-title"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] leading-none"
                  >
                    {selected.displayName}
                  </h3>
                  <p className="text-xs font-mono-tech text-[var(--sx-bg)]/70 mt-1.5">
                    {selected.role}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <PixelButton
                    variant="foss"
                    size="sm"
                    onClick={() => {
                      setSelectedId(null);
                      navigate(`/members?spotlight=${encodeURIComponent(selected.id)}`);
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Spotlight
                  </PixelButton>
                  {selected.githubUrl && (
                    <a
                      href={selected.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${selected.displayName} on GitHub`}
                      className="w-9 h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors"
                    >
                      <Github className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  {selected.linkedinUrl && (
                    <a
                      href={selected.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${selected.displayName} on LinkedIn`}
                      className="w-9 h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors"
                    >
                      <Linkedin className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedId(
                        committee[(selectedIdx - 1 + committee.length) % committee.length].id
                      )
                    }
                    aria-label="Previous member"
                    className="w-9 h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedId(committee[(selectedIdx + 1) % committee.length].id)
                    }
                    aria-label="Next member"
                    className="w-9 h-9 inline-flex items-center justify-center border border-[var(--sx-bg)]/25 text-[var(--sx-bg)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] hover:border-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
