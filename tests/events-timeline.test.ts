import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildTimelineNodes,
  computeCountdownParts,
  getNextUpcomingEvent,
  groupEventsByEra,
} from '../src/lib/eventsTimeline.ts';
import type { ClubEvent } from '../src/lib/types.ts';

const SAMPLE_EVENTS: ClubEvent[] = [
  {
    id: 'next-htf',
    index: '03',
    title: 'HackToFuture — Next Edition',
    summary: 'Flagship sprint.',
    description: 'Details soon.',
    dateISO: '2027-02-14',
    displayDate: 'Upcoming',
    timeLabel: 'TBA',
    venue: 'SJEC Mangaluru',
    category: 'Hackathon',
    timing: 'Upcoming',
    featured: true,
    visualPattern: 'prism',
    tags: ['Hackathon'],
  },
  {
    id: 'bm-2024',
    index: '01',
    title: 'Black Mirror',
    summary: 'Treasure hunt.',
    description: 'Two days.',
    dateISO: '2024-11-10',
    displayDate: '2-Day Adventure',
    timeLabel: 'Hunt',
    venue: 'SJEC',
    category: 'Competition',
    timing: 'Past',
    featured: true,
    visualPattern: 'matrix',
    tags: ['Puzzle'],
  },
  {
    id: 'init-2023',
    index: '10',
    title: 'Club Inauguration',
    summary: 'Launch.',
    description: 'Origin.',
    dateISO: '2023-03-18',
    displayDate: 'Origin',
    timeLabel: 'Launch',
    venue: 'SJEC',
    category: 'Community',
    timing: 'Past',
    featured: false,
    visualPattern: 'orbit',
    tags: ['Origin'],
  },
];

describe('eventsTimeline helpers', () => {
  it('computes accurate countdown digits and handles past dates cleanly', () => {
    const target = new Date('2027-02-14T09:00:00').getTime();
    const now = target - (2 * 86_400_000 + 3 * 3_600_000 + 4 * 60_000 + 5 * 1000);
    const parts = computeCountdownParts('2027-02-14', now);
    assert.equal(parts.isLive, false);
    assert.equal(parts.days, 2);
    assert.equal(parts.hours, 3);
    assert.equal(parts.minutes, 4);
    assert.equal(parts.seconds, 5);
    assert.equal(parts.compactLabel, '2d 03h 04m');

    const passed = computeCountdownParts('2023-03-18', target);
    assert.equal(passed.isLive, true);
    assert.equal(passed.compactLabel, 'Live / Announcement soon');
  });

  it('groups events into Next then descending years', () => {
    const groups = groupEventsByEra(SAMPLE_EVENTS);
    assert.deepEqual(
      groups.map((g) => g.label),
      ['Next', '2024', '2023'],
    );
    assert.equal(groups[0].items[0].id, 'next-htf');
  });

  it('builds chronological timeline nodes from earliest to upcoming', () => {
    const nodes = buildTimelineNodes(SAMPLE_EVENTS);
    assert.deepEqual(
      nodes.map((n) => n.id),
      ['init-2023', 'bm-2024', 'next-htf'],
    );
    assert.equal(nodes[0].position, 0);
    assert.equal(nodes[1].position, 0.5);
    assert.equal(nodes[2].position, 1);
    assert.equal(nodes[2].year, 'NEXT');
  });

  it('selects the earliest upcoming event', () => {
    const next = getNextUpcomingEvent(SAMPLE_EVENTS);
    assert.equal(next?.id, 'next-htf');
  });
});
