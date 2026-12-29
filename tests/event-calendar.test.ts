import assert from 'node:assert/strict';
import test from 'node:test';
import type { ClubEvent } from '../src/lib/types';
import {
  buildEventIcs,
  buildEventSummaryText,
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  escapeIcsText,
  generateConfirmationCode,
  parseEventDateWindow,
  validateRsvpForm,
} from '../src/lib/eventCalendar';

const SAMPLE_UPCOMING: ClubEvent = {
  id: 'hacktofuture-next',
  index: '03',
  title: 'HackToFuture — Next Edition',
  summary: '36-hour open-source sprint, with mentors; prizes & demos.',
  description: 'Build open-source tools across tracks.\nBring your laptop!',
  dateISO: '2027-02-14',
  displayDate: 'Upcoming',
  timeLabel: '36-hour hackathon',
  venue: 'SJEC, Mangaluru',
  category: 'Hackathon',
  timing: 'Upcoming',
  featured: true,
  registrationUrl: 'https://www.sceptix.in',
  visualPattern: 'prism',
  tags: ['Hackathon', '36 Hours'],
};

const SAMPLE_WORKSHOP: ClubEvent = {
  ...SAMPLE_UPCOMING,
  id: 'js-jumpstart',
  title: 'JS Jumpstart',
  dateISO: '2023-09-12',
  displayDate: 'Week Bootcamp',
  timeLabel: 'Hands-on series',
  category: 'Workshop',
  timing: 'Past',
  tags: ['JavaScript', 'Bootcamp'],
};

test('escapes RFC 5545 special characters cleanly', () => {
  assert.equal(escapeIcsText('a, b; c\\d\ne'), 'a\\, b\\; c\\\\d\\ne');
});

test('infers 36-hour window for hackathons and 5-day window for week bootcamps', () => {
  const htf = parseEventDateWindow(SAMPLE_UPCOMING);
  assert.equal(htf.durationLabel, '36 hours');
  assert.equal((htf.end.getTime() - htf.start.getTime()) / 3_600_000, 36);

  const ws = parseEventDateWindow(SAMPLE_WORKSHOP);
  assert.equal(ws.durationLabel, '5 days');
  assert.equal((ws.end.getTime() - ws.start.getTime()) / 86_400_000, 5);
});

test('generates valid RFC 5545 ICS file with reminder and escaped fields', () => {
  const ics = buildEventIcs(SAMPLE_UPCOMING, {
    reminder: '1d',
    attendeeName: 'Asha Rao',
    attendeeEmail: 'asha@sjec.ac.in',
    confirmationCode: 'SX-HAC-1234',
  });

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR'));
  assert.ok(ics.includes('UID:hacktofuture-next-2027-02-14@sceptix.in'));
  assert.ok(ics.includes('LOCATION:SJEC\\, Mangaluru'));
  assert.ok(ics.includes('RSVP Pass: SX-HAC-1234'));
  assert.ok(ics.includes('ATTENDEE;CN=Asha Rao:mailto:asha@sjec.ac.in'));
  assert.ok(ics.includes('BEGIN:VALARM'));
  assert.ok(ics.includes('TRIGGER:-P1D'));
});

test('omits VALARM when reminder is none', () => {
  const ics = buildEventIcs(SAMPLE_WORKSHOP, { reminder: 'none' });
  assert.ok(!ics.includes('BEGIN:VALARM'));
});

test('builds valid Google and Outlook calendar URLs', () => {
  const gUrl = new URL(buildGoogleCalendarUrl(SAMPLE_UPCOMING));
  assert.equal(gUrl.hostname, 'calendar.google.com');
  assert.equal(gUrl.searchParams.get('action'), 'TEMPLATE');
  assert.equal(gUrl.searchParams.get('text'), SAMPLE_UPCOMING.title);
  assert.equal(gUrl.searchParams.get('location'), SAMPLE_UPCOMING.venue);

  const oUrl = new URL(buildOutlookCalendarUrl(SAMPLE_UPCOMING));
  assert.equal(oUrl.hostname, 'outlook.live.com');
  assert.equal(oUrl.searchParams.get('subject'), SAMPLE_UPCOMING.title);
  assert.equal(oUrl.searchParams.get('location'), SAMPLE_UPCOMING.venue);
});

test('validates RSVP inputs and generates deterministic pass codes', () => {
  assert.equal(validateRsvpForm({ name: 'A', email: 'bad' }).valid, false);
  assert.equal(validateRsvpForm({ name: 'Asha Rao', email: 'asha@sjec.ac.in' }).valid, true);

  const c1 = generateConfirmationCode('hacktofuture-next', 'Asha@SJEC.ac.in');
  const c2 = generateConfirmationCode('hacktofuture-next', 'asha@sjec.ac.in');
  assert.equal(c1, c2);
  assert.match(c1, /^SX-HAC-[A-Z0-9]{4}$/);

  const summary = buildEventSummaryText(SAMPLE_UPCOMING, null);
  assert.ok(summary.includes('HackToFuture — Next Edition'));
  assert.ok(summary.includes('SJEC, Mangaluru'));
});
