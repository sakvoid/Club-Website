import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Download,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import { EditorialVisual } from '../ui/EditorialVisual';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import { EventFilmstrip } from './EventFilmstrip';
import {
  RSVP_TRACKS,
  buildEventIcs,
  buildEventSummaryText,
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  generateConfirmationCode,
  parseEventDateWindow,
  validateRsvpForm,
} from '../../lib/eventCalendar';
import type { EventRsvpRecord, ReminderOption, RsvpTrack } from '../../lib/eventCalendar';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { ClubEvent, Member, Project } from '../../lib/types';

type ModalTab = 'overview' | 'rsvp';

interface EventRsvpModalProps {
  event: ClubEvent;
  gallery: string[];
  relatedProjects: Project[];
  relatedPeople: Member[];
  shatterActive: boolean;
  savedRsvp: EventRsvpRecord | null;
  onSaveRsvp: (record: EventRsvpRecord) => void;
  onRemoveRsvp: (eventId: string) => void;
  onClose: () => void;
  onNavigateProject: (slug: string) => void;
  onNavigateMember: (memberId: string) => void;
}

const REMINDER_OPTIONS: Array<{ value: ReminderOption; label: string }> = [
  { value: '1d', label: '1 day before' },
  { value: '1h', label: '1 hour before' },
  { value: 'none', label: 'No reminder' },
];

/** Trigger a client-side RFC 5545 .ics file download without popup windows. */
function downloadIcsFile(event: ClubEvent, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Interactive Event Details, RSVP & Calendar Export Modal.
 * Supports upcoming RSVPs, past-edition interest waitlists, digital confirmation
 * pass codes, RFC 5545 .ics file downloads, Google Calendar, Outlook links,
 * and mobile swipe-down dismissal.
 */
export const EventRsvpModal: React.FC<EventRsvpModalProps> = ({
  event,
  gallery,
  relatedProjects,
  relatedPeople,
  shatterActive,
  savedRsvp,
  onSaveRsvp,
  onRemoveRsvp,
  onClose,
  onNavigateProject,
  onNavigateMember,
}) => {
  const isUpcoming = event.timing === 'Upcoming';
  const [activeTab, setActiveTab] = useState<ModalTab>(isUpcoming ? 'rsvp' : 'overview');
  const [editing, setEditing] = useState(!savedRsvp);

  // Form state
  const [name, setName] = useState(savedRsvp?.name ?? '');
  const [email, setEmail] = useState(savedRsvp?.email ?? '');
  const [affiliation, setAffiliation] = useState(savedRsvp?.affiliation ?? 'SJEC Mangaluru');
  const [track, setTrack] = useState<RsvpTrack>(savedRsvp?.track ?? 'Builder');
  const [reminder, setReminder] = useState<ReminderOption>(
    savedRsvp?.reminder ?? (isUpcoming ? '1d' : 'none'),
  );
  const [notes, setNotes] = useState(savedRsvp?.notes ?? '');
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  // Transient action feedback
  const [icsStatus, setIcsStatus] = useState<'idle' | 'done'>('idle');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'summary' | 'code'>('idle');

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(true, panelRef, closeBtnRef);

  // Sync form state if switching events
  useEffect(() => {
    setActiveTab(event.timing === 'Upcoming' ? 'rsvp' : 'overview');
    setEditing(!savedRsvp);
    setName(savedRsvp?.name ?? '');
    setEmail(savedRsvp?.email ?? '');
    setAffiliation(savedRsvp?.affiliation ?? 'SJEC Mangaluru');
    setTrack(savedRsvp?.track ?? 'Builder');
    setReminder(savedRsvp?.reminder ?? (event.timing === 'Upcoming' ? '1d' : 'none'));
    setNotes(savedRsvp?.notes ?? '');
    setErrors({});
    setIcsStatus('idle');
    setCopyStatus('idle');
  }, [event.id, event.timing, savedRsvp]);

  // Body scroll lock + Escape key handling + initial focus
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    window.setTimeout(() => closeBtnRef.current?.focus({ preventScroll: true }), 40);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const dateWindow = useMemo(() => parseEventDateWindow(event), [event]);
  const googleUrl = useMemo(() => buildGoogleCalendarUrl(event), [event]);
  const outlookUrl = useMemo(() => buildOutlookCalendarUrl(event), [event]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateRsvpForm({ name, email });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const record: EventRsvpRecord = {
      eventId: event.id,
      name: name.trim(),
      email: email.trim(),
      affiliation: affiliation.trim() || 'Independent',
      track,
      reminder,
      notes: notes.trim(),
      confirmationCode: generateConfirmationCode(event.id, email),
      submittedAtISO: new Date().toISOString(),
      mode: isUpcoming ? 'rsvp' : 'waitlist',
    };
    onSaveRsvp(record);
    setEditing(false);
  };

  const handleDownloadIcs = () => {
    const activeReminder = savedRsvp?.reminder ?? reminder;
    const content = buildEventIcs(event, {
      reminder: activeReminder,
      attendeeName: savedRsvp?.name ?? (name.trim() || undefined),
      attendeeEmail: savedRsvp?.email ?? (email.trim() || undefined),
      confirmationCode: savedRsvp?.confirmationCode,
    });
    downloadIcsFile(event, content);
    setIcsStatus('done');
    window.setTimeout(() => setIcsStatus('idle'), 2400);
  };

  const handleCopy = async (kind: 'summary' | 'code') => {
    const text =
      kind === 'code' && savedRsvp
        ? savedRsvp.confirmationCode
        : buildEventSummaryText(event, savedRsvp);
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(kind);
      window.setTimeout(() => setCopyStatus('idle'), 2200);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      data-testid="event-rsvp-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/90 sx-backdrop-in"
    >
      <div
        ref={panelRef}
        key={event.id}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const s = touchStartRef.current;
          const t = e.changedTouches[0];
          touchStartRef.current = null;
          if (!s || !t) return;
          const el = e.currentTarget;
          if (
            el.scrollTop <= 0 &&
            t.clientY - s.y > 90 &&
            Math.abs(t.clientY - s.y) > Math.abs(t.clientX - s.x)
          ) {
            onClose();
          }
        }}
        className="relative w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-5 sm:p-8 lg:p-9 sx-modal-in"
      >
        {/* Poster-to-Reality fragment reveal */}
        {shatterActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 grid grid-cols-4 grid-rows-3"
          >
            {Array.from({ length: 12 }).map((_, idx) => {
              const col = (idx % 4) - 1.5;
              const row = Math.floor(idx / 4) - 1;
              return (
                <div
                  key={idx}
                  className="bg-[var(--sx-fg)] border border-[var(--sx-foss)]/35 sx-tile-resolve"
                  style={{
                    animationDelay: `${idx * 24}ms`,
                    ['--tx' as string]: `${col * 28}px`,
                    ['--ty' as string]: `${row * 22}px`,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="sm:hidden w-12 h-1 bg-[var(--sx-border-strong)] rounded-full mx-auto mb-4"
        />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--sx-border)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] mb-2">
              <span className={isUpcoming ? 'text-[var(--sx-foss)] font-medium' : 'text-[var(--sx-muted)]'}>
                {event.timing.toUpperCase()}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--sx-muted)]">{event.category}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--sx-muted)]">{event.displayDate}</span>
              {savedRsvp && (
                <span
                  data-testid="modal-rsvp-badge"
                  className="inline-flex items-center gap-1 text-[var(--sx-foss)] border border-[var(--sx-foss)]/60 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em]"
                >
                  <Check className="w-3 h-3" aria-hidden="true" />
                  {savedRsvp.mode === 'rsvp' ? "RSVP'd" : 'Notified'}
                </span>
              )}
            </div>
            <h2
              id="event-modal-title"
              className="font-display text-[clamp(1.7rem,4vw,2.75rem)] font-bold tracking-[-0.04em] leading-[0.98]"
            >
              {event.title}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close event dialog"
            data-testid="event-modal-close"
            className="w-11 h-11 sm:w-9 sm:h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean Underline Tab Switcher */}
        <div
          role="tablist"
          aria-label="Event modal sections"
          className="flex items-center gap-4 sm:gap-6 border-b border-[var(--sx-border)] overflow-x-auto"
        >
          {[
            { id: 'rsvp' as const, label: isUpcoming ? 'RSVP & Calendar' : 'Interest & Calendar' },
            { id: 'overview' as const, label: 'Overview & Media' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`modal-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[46px] shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 sm:gap-2 font-mono-tech text-[10.5px] sm:text-xs uppercase tracking-[0.07em] sm:tracking-[0.14em] cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--sx-fg)] font-medium'
                    : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                }`}
              >
                {tab.id === 'rsvp' && (
                  <CalendarPlus className="w-3.5 h-3.5 shrink-0 text-[var(--sx-foss)]" aria-hidden="true" />
                )}
                <span>{tab.label}</span>
                <span
                  aria-hidden="true"
                  style={{ transform: active ? 'scaleX(1)' : 'scaleX(0)' }}
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--sx-foss)] origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </button>
            );
          })}
        </div>

        {/* ================= TAB 1: RSVP & CALENDAR EXPORT ================= */}
        {activeTab === 'rsvp' && (
          <div className="mt-6 space-y-6">
            {/* Compact Event Schedule Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--sx-border)] border border-[var(--sx-border)]">
              <div className="bg-[var(--sx-surface)]/55 p-3.5">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-[var(--sx-foss)]" aria-hidden="true" />
                  Starts
                </p>
                <p className="mt-1.5 text-xs font-mono-tech text-[var(--sx-fg)]">
                  {dateWindow.startLabel}
                </p>
              </div>
              <div className="bg-[var(--sx-surface)]/55 p-3.5">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-[var(--sx-foss)]" aria-hidden="true" />
                  Duration
                </p>
                <p className="mt-1.5 text-xs font-mono-tech text-[var(--sx-fg)]">
                  {dateWindow.durationLabel}
                </p>
              </div>
              <div className="bg-[var(--sx-surface)]/55 p-3.5">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-[var(--sx-foss)]" aria-hidden="true" />
                  Venue
                </p>
                <p className="mt-1.5 text-xs font-mono-tech text-[var(--sx-fg)] truncate">
                  {event.venue}
                </p>
              </div>
            </div>

            {/* Interactive RSVP Pass (when confirmed) OR Form */}
            {savedRsvp && !editing ? (
              <div
                data-testid="rsvp-confirmation-pass"
                className="border border-[var(--sx-foss)] bg-[var(--sx-foss-soft)]/50 p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {savedRsvp.mode === 'rsvp' ? 'Spot reserved locally' : 'Edition alert saved locally'}
                    </p>
                    <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                      {savedRsvp.name}
                    </h3>
                    <p className="mt-1 text-xs font-mono-tech text-[var(--sx-muted)]">
                      {savedRsvp.email} · {savedRsvp.affiliation}
                    </p>
                  </div>

                  <div className="border border-[var(--sx-foss)]/60 bg-[var(--sx-bg)] px-3.5 py-2 text-right">
                    <p className="font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[var(--sx-muted)]">
                      Pass Code
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy('code')}
                      data-testid="copy-pass-code"
                      className="mt-0.5 inline-flex items-center gap-1.5 font-mono-tech text-sm font-semibold text-[var(--sx-foss)] cursor-pointer hover:underline"
                    >
                      <span>{savedRsvp.confirmationCode}</span>
                      {copyStatus === 'code' ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tech">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--sx-fg-secondary)]">
                    <span>Track: <strong className="text-[var(--sx-fg)]">{savedRsvp.track}</strong></span>
                    <span>
                      Reminder:{' '}
                      <strong className="text-[var(--sx-fg)]">
                        {REMINDER_OPTIONS.find((r) => r.value === savedRsvp.reminder)?.label}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="text-[var(--sx-fg)] hover:text-[var(--sx-foss)] underline underline-offset-4 cursor-pointer"
                    >
                      Edit details
                    </button>
                    <button
                      type="button"
                      data-testid="cancel-rsvp-btn"
                      onClick={() => {
                        onRemoveRsvp(event.id);
                        setEditing(true);
                      }}
                      className="inline-flex items-center gap-1 text-[var(--sx-muted)] hover:text-red-500 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em]">
                    {isUpcoming
                      ? 'Reserve your spot'
                      : 'Archive edition — register interest for the next run'}
                  </h3>
                  {!isUpcoming && (
                    <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--sx-muted)] shrink-0">
                      Waitlist
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-1.5">
                      Full name *
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Asha Rao"
                      data-testid="rsvp-name-input"
                      className="w-full min-h-[44px] px-3.5 bg-transparent border border-[var(--sx-border-strong)] text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)]/70 focus:border-[var(--sx-foss)] focus:outline-none"
                    />
                    {errors.name && (
                      <span className="mt-1 block text-xs text-red-500 font-mono-tech">
                        {errors.name}
                      </span>
                    )}
                  </label>

                  <label className="block">
                    <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-1.5">
                      Email *
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="asha@sjec.ac.in"
                      data-testid="rsvp-email-input"
                      className="w-full min-h-[44px] px-3.5 bg-transparent border border-[var(--sx-border-strong)] text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)]/70 focus:border-[var(--sx-foss)] focus:outline-none"
                    />
                    {errors.email && (
                      <span className="mt-1 block text-xs text-red-500 font-mono-tech">
                        {errors.email}
                      </span>
                    )}
                  </label>
                </div>

                <label className="block">
                  <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-1.5">
                    College / Organization
                  </span>
                  <input
                    type="text"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    placeholder="SJEC Mangaluru"
                    className="w-full min-h-[44px] px-3.5 bg-transparent border border-[var(--sx-border-strong)] text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)]/70 focus:border-[var(--sx-foss)] focus:outline-none"
                  />
                </label>

                <div>
                  <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-2">
                    Preferred track / role
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {RSVP_TRACKS.map((option) => {
                      const selected = track === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setTrack(option)}
                          aria-pressed={selected}
                          className={`min-h-[38px] px-3 text-xs font-mono-tech border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)] border-[var(--sx-fg)]'
                              : 'border-[var(--sx-border)] text-[var(--sx-fg-secondary)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)]'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-1.5">
                    Notes / team idea (optional)
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Bringing a teammate, accessibility need, or track idea..."
                    className="w-full p-3.5 bg-transparent border border-[var(--sx-border-strong)] text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)]/70 focus:border-[var(--sx-foss)] focus:outline-none resize-none"
                  />
                </label>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono-tech text-[10px] text-[var(--sx-muted)] max-w-[36ch]">
                    Saved locally in your browser so you can grab your pass and calendar file anytime.
                  </p>
                  <div className="flex items-center gap-2.5">
                    {savedRsvp && (
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="min-h-[44px] px-3.5 text-xs font-mono-tech text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
                      >
                        Cancel edit
                      </button>
                    )}
                    <PixelButton
                      type="submit"
                      variant="primary"
                      size="md"
                      data-testid="rsvp-submit-btn"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      {isUpcoming ? 'Confirm RSVP' : 'Save interest'}
                    </PixelButton>
                  </div>
                </div>
              </form>
            )}

            {/* Calendar Export Console */}
            <div className="pt-6 border-t border-[var(--sx-border)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                  Export to calendar
                </p>

                <div className="flex items-center gap-1.5" role="group" aria-label="Calendar reminder offset">
                  {REMINDER_OPTIONS.map((opt) => {
                    const active = reminder === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setReminder(opt.value)}
                        className={`min-h-[32px] px-2.5 text-[10px] font-mono-tech border transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss-soft)]'
                            : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <PixelButton
                  variant="secondary"
                  size="sm"
                  onClick={handleDownloadIcs}
                  data-testid="download-ics-btn"
                  className="font-mono-tech"
                >
                  {icsStatus === 'done' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
                      Downloaded .ics
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download .ics
                    </>
                  )}
                </PixelButton>

                <PixelLink
                  href={googleUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  data-testid="google-cal-link"
                  className="font-mono-tech"
                >
                  Google Calendar
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </PixelLink>

                <PixelLink
                  href={outlookUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  data-testid="outlook-cal-link"
                  className="font-mono-tech"
                >
                  Outlook
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </PixelLink>

                <button
                  type="button"
                  onClick={() => handleCopy('summary')}
                  data-testid="copy-summary-btn"
                  className="min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs font-mono-tech text-[var(--sx-muted)] hover:text-[var(--sx-foss)] transition-colors cursor-pointer"
                >
                  {copyStatus === 'summary' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy summary
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: OVERVIEW & MEDIA ================= */}
        {activeTab === 'overview' && (
          <div className="mt-6 space-y-6">
            {gallery.length > 0 ? (
              <EventFilmstrip images={gallery} title={event.title} />
            ) : (
              <div className="aspect-[16/9] border border-[var(--sx-border)] overflow-hidden">
                <EditorialVisual
                  pattern={event.visualPattern}
                  label={event.displayDate}
                  code={event.category}
                  className="w-full h-full border-0"
                />
              </div>
            )}

            <p className="text-sm sm:text-[15px] leading-[1.7] text-[var(--sx-fg-secondary)]">
              {event.description}
            </p>

            <div className="flex flex-wrap gap-2 font-mono-tech text-[10px]">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 border border-[var(--sx-border)] text-[var(--sx-fg)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {(relatedProjects.length > 0 || relatedPeople.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[var(--sx-border)]">
                {relatedProjects.length > 0 && (
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3">
                      Built for this event
                    </p>
                    <div className="space-y-2">
                      {relatedProjects.map((proj) => (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => onNavigateProject(proj.slug)}
                          className="w-full text-left flex items-center justify-between gap-2 py-1.5 text-sm font-medium text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors cursor-pointer"
                        >
                          <span className="truncate">{proj.name}</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {relatedPeople.length > 0 && (
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3">
                      Council &amp; Leads
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {relatedPeople.map((person) => (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => onNavigateMember(person.id)}
                          className="min-h-[38px] px-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] text-xs font-mono-tech transition-colors cursor-pointer"
                        >
                          {person.displayName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center gap-3">
              <PixelButton
                variant="primary"
                size="sm"
                onClick={() => setActiveTab('rsvp')}
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                {savedRsvp ? 'View pass & export' : isUpcoming ? 'RSVP & export .ics' : 'Export .ics / alert'}
              </PixelButton>

              <PixelButton
                variant="secondary"
                size="sm"
                onClick={handleDownloadIcs}
                className="font-mono-tech"
              >
                {icsStatus === 'done' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
                    Downloaded
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    .ics
                  </>
                )}
              </PixelButton>

              {(event.registrationUrl ?? event.relatedRepoUrl) && (
                <PixelLink
                  href={event.registrationUrl ?? event.relatedRepoUrl ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="sm"
                  className="font-mono-tech"
                >
                  {event.registrationUrl
                    ? event.registrationLabel ?? 'Explore event'
                    : 'Source repository'}
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </PixelLink>
              )}
            </div>
          </div>
        )}

        <p className="sm:hidden mt-6 text-center font-mono-tech text-[10px] text-[var(--sx-muted)]">
          Swipe down to return to timeline
        </p>
      </div>
    </div>,
    document.body,
  );
};
