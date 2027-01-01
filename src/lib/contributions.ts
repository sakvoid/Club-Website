import type { ClubEvent, Member, Project } from './types';

export interface TimelineEntry {
  id: string;
  year: string;
  dateSort: string;
  kind: 'event' | 'project';
  title: string;
  subtitle: string;
  tag: string;
  href: string;
  repoUrl?: string;
}

export interface TimelineYearBucket {
  year: string;
  entries: TimelineEntry[];
  eventCount: number;
  projectCount: number;
}

/**
 * Pure builder producing chronological year buckets from verified club projects & events.
 */
export function buildContributionTimeline(
  projects: readonly Project[],
  events: readonly ClubEvent[],
  filterKind: 'all' | 'event' | 'project' = 'all',
): TimelineYearBucket[] {
  const entries: TimelineEntry[] = [];

  if (filterKind === 'all' || filterKind === 'event') {
    for (const ev of events) {
      const year = ev.dateISO.slice(0, 4);
      entries.push({
        id: `ev-${ev.id}`,
        year,
        dateSort: ev.dateISO,
        kind: 'event',
        title: ev.title,
        subtitle: ev.summary,
        tag: ev.category,
        href: `/events?event=${ev.id}`,
        repoUrl: ev.relatedRepoUrl,
      });
    }
  }

  if (filterKind === 'all' || filterKind === 'project') {
    for (const p of projects) {
      entries.push({
        id: `proj-${p.id}`,
        year: p.year,
        dateSort: `${p.year}-06-15`,
        kind: 'project',
        title: p.name,
        subtitle: p.tagline,
        tag: p.category,
        href: `/projects/${p.slug}`,
        repoUrl: p.repoUrl,
      });
    }
  }

  const map = new Map<string, TimelineEntry[]>();
  for (const entry of entries) {
    const bucket = map.get(entry.year);
    if (bucket) bucket.push(entry);
    else map.set(entry.year, [entry]);
  }

  return Array.from(map.entries())
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([year, items]) => {
      const sorted = items.slice().sort((a, b) => a.dateSort.localeCompare(b.dateSort));
      return {
        year,
        entries: sorted,
        eventCount: sorted.filter((i) => i.kind === 'event').length,
        projectCount: sorted.filter((i) => i.kind === 'project').length,
      };
    });
}

/**
 * Selects real spotlight members prioritizing Council leads and builders with GitHub links.
 */
export function pickSpotlightMembers(members: readonly Member[], limit = 6): Member[] {
  const featured = members.filter((m) => m.isCommitteeFeatured && !m.isPlaceholderSlot);
  const rest = members.filter(
    (m) => !m.isCommitteeFeatured && !m.isPlaceholderSlot && Boolean(m.githubUrl),
  );
  return [...featured, ...rest].slice(0, limit);
}
