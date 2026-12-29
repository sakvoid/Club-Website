import React, { useEffect, useState } from 'react';
import { ArrowDown, CalendarPlus, Check, MapPin } from 'lucide-react';
import { computeCountdownParts } from '../../lib/eventsTimeline';
import type { EventRsvpRecord } from '../../lib/eventCalendar';
import type { ClubEvent } from '../../lib/types';
import { PixelButton } from '../ui/PixelButton';

interface UpcomingCountdownPanelProps {
  event: ClubEvent;
  savedRsvp: EventRsvpRecord | null;
  onOpenRsvp: (event: ClubEvent) => void;
  onJumpToArchive: () => void;
}

/**
 * Monumental Live Countdown Hero Panel for the flagship upcoming club event.
 * Renders ticking Days : Hours : Minutes : Seconds digits grounded directly in
 * event.dateISO with crisp light/dark WCAG AA contrast.
 */
export const UpcomingCountdownPanel: React.FC<UpcomingCountdownPanelProps> = ({
  event,
  savedRsvp,
  onOpenRsvp,
  onJumpToArchive,
}) => {
  const [parts, setParts] = useState(() => computeCountdownParts(event.dateISO));

  useEffect(() => {
    setParts(computeCountdownParts(event.dateISO));
    const id = window.setInterval(() => {
      setParts(computeCountdownParts(event.dateISO));
    }, 1000);
    return () => window.clearInterval(id);
  }, [event.dateISO]);

  const units = [
    { label: 'Days', value: String(parts.days).padStart(3, '0') },
    { label: 'Hours', value: String(parts.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(parts.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(parts.seconds).padStart(2, '0') },
  ];

  return (
    <section
      aria-label="Next flagship event countdown"
      data-testid="upcoming-countdown-panel"
      className="relative z-10 mt-8 border border-[var(--sx-foss)] bg-[var(--sx-surface)]/55 overflow-hidden"
    >
      {/* Top signal accent hairline */}
      <div aria-hidden="true" className="h-[2px] w-full bg-[var(--sx-foss)]" />

      <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left: Flagship Event Identity */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-[10.5px] uppercase tracking-[0.16em]">
            <span className="inline-flex items-center gap-1.5 text-[var(--sx-foss)] font-medium">
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-[var(--sx-foss)] sx-pulse-ring" />
                <span className="relative w-2 h-2 rounded-full bg-[var(--sx-foss)]" />
              </span>
              Next Flagship Edition
            </span>
            <span className="text-[var(--sx-border-strong)]" aria-hidden="true">
              /
            </span>
            <span className="text-[var(--sx-muted)]">{event.category}</span>
            {savedRsvp && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--sx-foss)] text-[var(--sx-foss)]">
                <Check className="w-3 h-3" aria-hidden="true" />
                {savedRsvp.mode === 'rsvp' ? "RSVP'd" : 'Notified'}
              </span>
            )}
          </div>

          <h2 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold tracking-[-0.04em] leading-[1.02] text-[var(--sx-fg)]">
            {event.title}
          </h2>

          <p className="text-sm sm:text-[15px] leading-[1.6] text-[var(--sx-fg-secondary)] max-w-[54ch]">
            {event.summary}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tech text-[11px] text-[var(--sx-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
              {event.venue}
            </span>
            <span aria-hidden="true">·</span>
            <span>Target: {event.dateISO}</span>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <PixelButton variant="foss" size="sm" onClick={() => onOpenRsvp(event)}>
              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
              {savedRsvp ? 'View Pass' : 'RSVP & Calendar'}
            </PixelButton>
            <PixelButton variant="ghost" size="sm" onClick={onJumpToArchive}>
              Jump to Archive
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </PixelButton>
          </div>
        </div>

        {/* Right: Monumental Digital Odometer */}
        <div className="lg:col-span-6">
          {parts.isLive ? (
            <div className="p-6 border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-center">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--sx-foss)]">
                Status
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--sx-fg)]">
                {parts.compactLabel}
              </p>
            </div>
          ) : (
            <div
              className="grid grid-cols-4 gap-2 sm:gap-3"
              aria-live="off"
              aria-label={`Countdown: ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds`}
            >
              {units.map((unit) => (
                <div
                  key={unit.label}
                  className="border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] px-2 sm:px-3.5 py-4 sm:py-5 text-center"
                >
                  <span className="block font-mono-tech font-bold tracking-[-0.04em] text-[clamp(1.45rem,3.4vw,2.65rem)] leading-none text-[var(--sx-fg)] tabular-nums">
                    {unit.value}
                  </span>
                  <span className="mt-2 block font-mono-tech text-[9.5px] sm:text-[10px] uppercase tracking-[0.16em] text-[var(--sx-foss)]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
