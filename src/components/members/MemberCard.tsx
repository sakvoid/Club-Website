import React, { useRef, useState } from 'react';
import { ArrowUpRight, Github, Linkedin, Sparkles } from 'lucide-react';
import type { Member } from '../../lib/types';
import { AsciiPortrait } from './AsciiPortrait';

interface MemberCardProps {
  member: Member;
  variant?: 'editorial' | 'compact';
  onSelect?: (member: Member) => void;
  onSpotlight?: (member: Member) => void;
  onHover?: (member: Member | null) => void;
  dimmed?: boolean;
}

/**
 * Kinetic Monument.tv/team Poster Card ("People emerging from code").
 * - Mobile-first 2-column friendly proportions with readable typography
 * - Real Canvas ASCII initial portrait reconstruction + hover/touch distortion lens
 * - `data-flip-id` hooks for genuine physical FLIP travel between Wall & Roster modes
 * - Subtle cursor-tracked 3D tilt, rising inversion curtain & font-morphing name
 */
export const MemberCard: React.FC<MemberCardProps> = ({
  member,
  variant = 'editorial',
  onSelect,
  onSpotlight,
  onHover,
  dimmed = false,
}) => {
  const cardRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const interactive = Boolean(onSelect);
  const seed = Number.parseInt(member.index, 10) || 1;

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType !== 'mouse') return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 6, ry: px * 6 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <article
      ref={cardRef}
      data-cursor="VIEW"
      onPointerMove={handleMove}
      onPointerLeave={() => {
        resetTilt();
        onHover?.(null);
      }}
      onMouseEnter={() => onHover?.(member)}
      onFocus={() => onHover?.(member)}
      onBlur={() => onHover?.(null)}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        opacity: dimmed ? 0.5 : 1,
        transition:
          tilt.rx === 0 && tilt.ry === 0
            ? 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), border-color 400ms ease, opacity 320ms ease'
            : 'transform 120ms ease-out, border-color 400ms ease, opacity 320ms ease',
      }}
      className="group relative flex flex-col h-full border border-[var(--sx-border)] bg-[var(--sx-bg)]/95 hover:border-[var(--sx-foss)] sx-monument-slash overflow-hidden will-change-transform"
    >
      {/* Top interactive ASCII Portrait Canvas */}
      <button
        type="button"
        onClick={() => onSelect?.(member)}
        disabled={!interactive}
        aria-label={`Open profile for ${member.displayName}, ${member.role}`}
        className={`relative w-full text-left overflow-hidden border-b border-[var(--sx-border)] bg-[var(--sx-surface)] flex flex-col justify-between p-3 sm:p-5 ${
          variant === 'compact' ? 'aspect-[4/4]' : 'aspect-[4/4] sm:aspect-[4/3.6]'
        } ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
      >
        {/* Top index + group */}
        <div className="relative z-10 w-full flex items-center justify-between font-mono-tech text-[10px] sm:text-[11px]">
          <span className="text-[var(--sx-foss)] font-medium">{member.index}</span>
          <span className="inline-flex items-center gap-1.5 text-[var(--sx-muted)]">
            {member.isCommitteeFeatured && (
              <span className="text-[9px] uppercase tracking-[0.14em] text-[var(--sx-foss)] border border-[var(--sx-foss)]/60 px-1 py-px leading-none">
                Core
              </span>
            )}
            <span>{member.group}</span>
          </span>
        </div>

        {/* Live Canvas ASCII Portrait with FLIP anchor */}
        <div
          data-flip-id={`member-portrait-${member.id}`}
          className="absolute inset-0 top-6 bottom-6 px-2"
        >
          <AsciiPortrait initials={member.initials} seed={seed} />
        </div>

        {/* Quote whisper on hover/desktop */}
        {member.quote && (
          <p className="relative z-10 hidden sm:block mt-auto pt-2 font-editorial-serif italic text-base leading-[1.2] text-[var(--sx-fg-secondary)] group-hover:text-[var(--sx-fg)] transition-colors duration-300 line-clamp-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0">
            &ldquo;{member.quote}&rdquo;
          </p>
        )}
      </button>

      {/* Footer identity with FLIP anchor & font-morphing name */}
      <div className="p-3.5 sm:p-5 flex flex-col flex-1 justify-between gap-2.5 sm:gap-3.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3
              data-flip-id={`member-name-${member.id}`}
              className="relative inline-block overflow-hidden py-0.5 min-w-0"
            >
              <span className="sx-morph-base font-display text-[15px] sm:text-xl font-bold tracking-[-0.03em] leading-[1.1] text-[var(--sx-fg)]">
                {member.displayName}
              </span>
              <span
                aria-hidden="true"
                className="sx-morph-alt font-editorial-serif italic font-normal text-[17px] sm:text-[1.45rem] leading-[1.1] text-[var(--sx-foss)]"
              >
                {member.displayName}
              </span>
            </h3>
            {interactive && (
              <ArrowUpRight
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 mt-1 shrink-0 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
                aria-hidden="true"
              />
            )}
          </div>
          <p className="mt-1 text-[11px] sm:text-xs font-mono-tech text-[var(--sx-muted)] leading-snug">
            {member.role}
          </p>
        </div>

        <div className="pt-2.5 border-t border-[var(--sx-border)] flex items-center justify-between gap-2">
          <span className="font-mono-tech text-[10px] sm:text-[11px] text-[var(--sx-fg-secondary)] truncate">
            {member.domain}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {member.isCommitteeFeatured && onSpotlight && (
              <button
                type="button"
                onClick={() => onSpotlight(member)}
                aria-label={`Spotlight ${member.displayName}`}
                title="Open spotlight"
                className="w-8 h-8 inline-flex items-center justify-center text-[var(--sx-foss)] hover:bg-[var(--sx-foss)]/12 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {member.githubUrl && (
              <a
                href={member.githubUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${member.displayName} on GitHub`}
                className="w-8 h-8 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-foss)] transition-colors"
              >
                <Github className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </a>
            )}
            {member.linkedinUrl && (
              <a
                href={member.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`${member.displayName} on LinkedIn`}
                className="w-8 h-8 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-foss)] transition-colors"
              >
                <Linkedin className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
