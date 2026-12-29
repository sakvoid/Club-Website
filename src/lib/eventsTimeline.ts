import type { ClubEvent } from './types';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
  compactLabel: string;
}

export interface TimelineEraGroup {
  key: string;
  label: string;
  sublabel: string;
  items: ClubEvent[];
}

export interface TimelineNode {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  year: string;
  displayDate: string;
  category: ClubEvent['category'];
  timing: ClubEvent['timing'];
  /** Normalized 0..1 position across the chronological timeline track. */
  position: number;
}

/**
 * Computes live countdown digits until an event dateISO (09:00 local time).
 */
export function computeCountdownParts(dateISO: string, nowMs: number = Date.now()): CountdownParts {
  const target = new Date(`${dateISO}T09:00:00`).getTime();
  if (!Number.isFinite(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true, compactLabel: 'TBA' };
  }
  const diff = target - nowMs;
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: true,
      compactLabel: 'Live / Announcement soon',
    };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return {
    days,
    hours,
    minutes,
    seconds,
    isLive: false,
    compactLabel: `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`,
  };
}

/**
 * Groups events into "Next" (Upcoming) followed by descending calendar years.
 */
export function groupEventsByEra(events: readonly ClubEvent[]): TimelineEraGroup[] {
  const upcoming = events.filter((e) => e.timing === 'Upcoming');
  const past = events.filter((e) => e.timing !== 'Upcoming');

  const years = new Map<string, ClubEvent[]>();
  for (const ev of past) {
    const yr = ev.dateISO.slice(0, 4);
    if (!years.has(yr)) years.set(yr, []);
    years.get(yr)!.push(ev);
  }

  const groups: TimelineEraGroup[] = [];
  if (upcoming.length > 0) {
    groups.push({
      key: 'upcoming',
      label: 'Next',
      sublabel: upcoming.length === 1 ? 'Upcoming edition' : `${upcoming.length} upcoming editions`,
      items: upcoming,
    });
  }

  Array.from(years.keys())
    .sort((a, b) => Number(b) - Number(a))
    .forEach((yr) => {
      const list = years.get(yr)!;
      groups.push({
        key: yr,
        label: yr,
        sublabel: `${list.length} chapter${list.length === 1 ? '' : 's'}`,
        items: list,
      });
    });

  return groups;
}

/**
 * Builds evenly spaced chronological timeline nodes ordered from earliest club
 * milestone (left) to upcoming flagship edition (right).
 */
export function buildTimelineNodes(events: readonly ClubEvent[]): TimelineNode[] {
  if (events.length === 0) return [];
  const sorted = events.slice().sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  const denom = Math.max(1, sorted.length - 1);
  return sorted.map((ev, idx) => {
    const cleanShort =
      ev.title.length > 18 ? `${ev.title.slice(0, 16).trimEnd()}…` : ev.title;
    return {
      id: ev.id,
      index: String(idx + 1).padStart(2, '0'),
      title: ev.title,
      shortTitle: cleanShort,
      year: ev.timing === 'Upcoming' ? 'NEXT' : ev.dateISO.slice(0, 4),
      displayDate: ev.displayDate,
      category: ev.category,
      timing: ev.timing,
      position: sorted.length === 1 ? 0.5 : idx / denom,
    };
  });
}

/**
 * Returns the primary upcoming event (earliest future dateISO) for spotlighting.
 */
export function getNextUpcomingEvent(events: readonly ClubEvent[]): ClubEvent | null {
  const upcoming = events
    .filter((e) => e.timing === 'Upcoming')
    .slice()
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  return upcoming[0] ?? null;
}
