import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ClubEvent } from '../../lib/types';
import { EditorialVisual } from '../ui/EditorialVisual';

interface EventCardProps {
  event: ClubEvent;
  variant?: 'default' | 'compact';
}

/**
 * Shared EventCard (#16), consumed by both /events and #18 FeaturedEvents.
 * Renders real event photography when available with grayscale-to-color hover reveal.
 */
export const EventCard: React.FC<EventCardProps> = ({ event, variant = 'default' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(event.imageUrl) && !imgFailed;
  const linkUrl = event.registrationUrl ?? event.relatedRepoUrl;
  const linkLabel = event.registrationUrl ? event.registrationLabel ?? 'Explore' : 'Source repo';

  return (
    <article className="group flex flex-col h-full border border-[var(--sx-border)] bg-[var(--sx-bg)]/90 hover:border-[var(--sx-foss)] transition-colors duration-500 sx-surface-transition overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden border-b border-[var(--sx-border)] bg-[var(--sx-surface)]">
        {showPhoto ? (
          <>
            <img
              src={event.imageUrl}
              alt={event.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover grayscale contrast-[1.06] scale-[1.01] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:grayscale-0 group-hover:scale-[1.07]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent opacity-80 group-hover:opacity-40 transition-opacity duration-500 pointer-events-none"
            />
            <div className="absolute inset-x-0 bottom-0 px-4 py-3 flex items-center justify-between font-mono-tech text-[11px] text-white/95 pointer-events-none">
              <span>{event.displayDate}</span>
              <span className={event.timing === 'Upcoming' ? 'text-[#39d353]' : 'text-white/75'}>
                {event.timing}
              </span>
            </div>
          </>
        ) : (
          <EditorialVisual
            pattern={event.visualPattern}
            label={event.displayDate}
            code={event.timing}
            className="w-full h-full border-0"
          />
        )}
      </div>

      <div className="flex flex-col flex-1 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-tech text-[11px] text-[var(--sx-muted)]">
          <span className="text-[var(--sx-foss)]">{event.index}</span>
          <span aria-hidden="true">·</span>
          <span>{event.category}</span>
          <span aria-hidden="true">·</span>
          <span className={event.timing === 'Upcoming' ? 'text-[var(--sx-foss)]' : ''}>
            {event.timing}
          </span>
        </div>

        <h3 className="mt-3 font-display text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors">
          {event.title}
        </h3>

        <p className="mt-2.5 text-sm leading-[1.6] text-[var(--sx-muted)] flex-1">
          {variant === 'compact' ? event.summary : event.description}
        </p>

        <div className="mt-5 pt-4 border-t border-[var(--sx-border)] flex items-end justify-between gap-4">
          <div className="text-xs font-mono-tech text-[var(--sx-fg-secondary)] min-w-0">
            <span className="block truncate">{event.timeLabel}</span>
            <span className="block truncate text-[var(--sx-muted)] mt-0.5">{event.venue}</span>
          </div>

          {linkUrl && (
            <a
              href={linkUrl}
              target="_blank"
              rel="noreferrer"
              className="sx-underline-link font-mono-tech text-xs text-[var(--sx-fg)] hover:text-[var(--sx-foss)] whitespace-nowrap shrink-0"
            >
              {linkLabel}
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
};
