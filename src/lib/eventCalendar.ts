import type { ClubEvent } from './types';

export type RsvpTrack = 'Builder' | 'Designer' | 'AI / ML' | 'Systems / FOSS' | 'Volunteer' | 'Attendee';
export type ReminderOption = 'none' | '1h' | '1d';

export interface EventRsvpRecord {
  eventId: string;
  name: string;
  email: string;
  affiliation: string;
  track: RsvpTrack;
  reminder: ReminderOption;
  notes: string;
  confirmationCode: string;
  submittedAtISO: string;
  mode: 'rsvp' | 'waitlist';
}

export interface EventDateWindow {
  start: Date;
  end: Date;
  durationLabel: string;
  startLabel: string;
  endLabel: string;
}

export interface RsvpValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    email?: string;
  };
}

export const RSVP_STORAGE_KEY = 'sceptix-event-rsvps-v1';

export const RSVP_TRACKS: RsvpTrack[] = [
  'Builder',
  'Designer',
  'AI / ML',
  'Systems / FOSS',
  'Volunteer',
  'Attendee',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Format a local Date into RFC 5545 floating timestamp YYYYMMDDTHHMMSS. */
export function formatIcsLocalDate(date: Date): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
  );
}

/** Format a UTC Date into RFC 5545 timestamp YYYYMMDDTHHMMSSZ. */
export function formatIcsUtcDate(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

/** Escape special characters per RFC 5545 TEXT rules. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatReadableDate(date: Date): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Infer realistic start/end window from a ClubEvent's dateISO and descriptive copy. */
export function parseEventDateWindow(event: ClubEvent): EventDateWindow {
  const [yStr, mStr, dStr] = event.dateISO.split('-');
  const year = Number(yStr) || 2027;
  const month = (Number(mStr) || 1) - 1;
  const day = Number(dStr) || 1;

  const start = new Date(year, month, day, 9, 0, 0);
  const haystack = `${event.displayDate} ${event.timeLabel} ${event.tags.join(' ')}`.toLowerCase();

  let hours = 3;
  let durationLabel = '3 hours';

  if (/36[\s-]*hour/.test(haystack) || (event.category === 'Hackathon' && event.timing === 'Upcoming')) {
    hours = 36;
    durationLabel = '36 hours';
  } else if (/2[\s-]*day/.test(haystack)) {
    hours = 33;
    durationLabel = '2 days';
  } else if (/30[\s-]*day/.test(haystack)) {
    hours = 30 * 24;
    durationLabel = '30 days';
  } else if (/week/.test(haystack)) {
    hours = 5 * 24;
    durationLabel = '5 days';
  }

  const end = new Date(start.getTime() + hours * 3_600_000);

  return {
    start,
    end,
    durationLabel,
    startLabel: formatReadableDate(start),
    endLabel: formatReadableDate(end),
  };
}

/** Generate a valid RFC 5545 .ics calendar payload for any SCEPTIX event. */
export function buildEventIcs(
  event: ClubEvent,
  options?: { reminder?: ReminderOption; attendeeName?: string; attendeeEmail?: string; confirmationCode?: string },
): string {
  const win = parseEventDateWindow(event);
  const nowUtc = formatIcsUtcDate(new Date());
  const uid = `${event.id}-${event.dateISO}@sceptix.in`;
  const url = event.registrationUrl ?? event.relatedRepoUrl ?? 'https://www.sceptix.in';

  const descParts = [event.summary, '', event.description];
  if (options?.confirmationCode) {
    descParts.push('', `RSVP Pass: ${options.confirmationCode}`);
  }
  if (url) {
    descParts.push('', `More info: ${url}`);
  }

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Sceptix Club//Events Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:The Sceptix Club Events',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${formatIcsLocalDate(win.start)}`,
    `DTEND:${formatIcsLocalDate(win.end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    `LOCATION:${escapeIcsText(event.venue)}`,
    `URL:${url}`,
    `CATEGORIES:${escapeIcsText(event.category)}`,
    'STATUS:CONFIRMED',
    'ORGANIZER;CN=The Sceptix Club:mailto:sceptix@sjec.ac.in',
  ];

  if (options?.attendeeName && options?.attendeeEmail) {
    lines.push(
      `ATTENDEE;CN=${escapeIcsText(options.attendeeName)}:mailto:${options.attendeeEmail}`,
    );
  }

  const reminder = options?.reminder ?? (event.timing === 'Upcoming' ? '1d' : 'none');
  if (reminder !== 'none') {
    const trigger = reminder === '1h' ? '-PT1H' : '-P1D';
    lines.push(
      'BEGIN:VALARM',
      `TRIGGER:${trigger}`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Reminder: ${event.title} at ${event.venue}`)}`,
      'END:VALARM',
    );
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

/** Build a direct Google Calendar "Add Event" URL. */
export function buildGoogleCalendarUrl(event: ClubEvent): string {
  const win = parseEventDateWindow(event);
  const dates = `${formatIcsLocalDate(win.start)}/${formatIcsLocalDate(win.end)}`;
  const url = event.registrationUrl ?? event.relatedRepoUrl ?? 'https://www.sceptix.in';
  const details = `${event.summary}\n\n${event.description}\n\nMore info: ${url}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
    details,
    location: event.venue,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Build a direct Outlook Live Calendar compose URL. */
export function buildOutlookCalendarUrl(event: ClubEvent): string {
  const win = parseEventDateWindow(event);
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: win.start.toISOString(),
    enddt: win.end.toISOString(),
    body: `${event.summary}\n\n${event.description}`,
    location: event.venue,
  });

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

/** Build a clean shareable plaintext event summary for clipboard copy. */
export function buildEventSummaryText(event: ClubEvent, rsvp?: EventRsvpRecord | null): string {
  const win = parseEventDateWindow(event);
  const lines = [
    `${event.title} — The Sceptix Club`,
    `When: ${win.startLabel} (${win.durationLabel})`,
    `Where: ${event.venue}`,
    `Category: ${event.category} · ${event.timing}`,
  ];
  if (rsvp) {
    lines.push(`Pass Code: ${rsvp.confirmationCode} (${rsvp.track})`);
  }
  lines.push(`Link: ${event.registrationUrl ?? event.relatedRepoUrl ?? 'https://www.sceptix.in'}`);
  return lines.join('\n');
}

/** Validate the RSVP form fields cleanly. */
export function validateRsvpForm(input: { name: string; email: string }): RsvpValidationResult {
  const errors: RsvpValidationResult['errors'] = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/** Deterministic, readable confirmation ticket code for a saved RSVP. */
export function generateConfirmationCode(eventId: string, email: string): string {
  const seed = `${eventId}:${email.trim().toLowerCase()}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const suffix = hash.toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
  const tag = eventId
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 3) || 'EVT';
  return `SX-${tag}-${suffix}`;
}

/** Load all saved RSVPs safely from localStorage. */
export function loadSavedRsvps(): Record<string, EventRsvpRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, EventRsvpRecord>;
  } catch {
    return {};
  }
}

/** Persist the RSVP map safely to localStorage. */
export function persistSavedRsvps(map: Record<string, EventRsvpRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota/access errors
  }
}
