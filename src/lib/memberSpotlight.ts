import type { Member } from './types';

export interface SkillTagCount {
  tag: string;
  count: number;
}

export interface MemberFilterOptions {
  group: string;
  domain: string;
  skills: readonly string[];
  coreOnly?: boolean;
  query: string;
}

export interface SpotlightStat {
  label: string;
  value: string;
}

/**
 * Returns core contributors (committee-featured leads) ordered by directory index.
 */
export function getCoreContributors(members: readonly Member[]): Member[] {
  return members
    .filter((m) => m.isCommitteeFeatured && !m.isPlaceholderSlot)
    .slice()
    .sort((a, b) => (Number.parseInt(a.index, 10) || 0) - (Number.parseInt(b.index, 10) || 0));
}

/**
 * Extracts unique skill tags from member.focus arrays, ordered by descending
 * frequency and then alphabetically for predictable filter rail layout.
 */
export function extractSkillTags(members: readonly Member[]): SkillTagCount[] {
  const counts = new Map<string, number>();
  for (const member of members) {
    const seen = new Set<string>();
    for (const raw of member.focus) {
      const tag = raw.trim();
      if (!tag) continue;
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.tag.localeCompare(b.tag);
    });
}

/**
 * Multi-facet filter for the Members directory.
 * Selected skill tags use OR semantics so combining tracks broadens discovery
 * rather than leaving dead empty intersections.
 */
export function filterMembersByFacets(
  members: readonly Member[],
  options: MemberFilterOptions,
): Member[] {
  const q = options.query.trim().toLowerCase();
  const activeSkills = new Set(options.skills.map((s) => s.trim().toLowerCase()).filter(Boolean));

  return members.filter((m) => {
    if (options.coreOnly && !m.isCommitteeFeatured) return false;
    if (options.group !== 'All' && m.group !== options.group) return false;
    if (options.domain !== 'All' && m.domain !== options.domain) return false;

    if (activeSkills.size > 0) {
      const hasSkill = m.focus.some((f) => activeSkills.has(f.trim().toLowerCase()));
      if (!hasSkill) return false;
    }

    if (q) {
      const haystack = [
        m.displayName,
        m.role,
        m.domain,
        m.group,
        ...m.focus,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Safely steps through the spotlight deck with wrap-around modulo arithmetic.
 */
export function cycleSpotlightIndex(currentIdx: number, delta: number, total: number): number {
  if (total <= 0) return -1;
  const base = currentIdx >= 0 && currentIdx < total ? currentIdx : 0;
  return (base + delta + total * Math.ceil(Math.abs(delta) / total + 1)) % total;
}

/**
 * Builds grounded impact statistics for a spotlighted member directly from
 * verified repository/event relationship counts and member metadata.
 */
export function computeSpotlightStats(
  member: Member,
  relatedProjectsCount: number,
  relatedEventsCount: number,
): SpotlightStat[] {
  return [
    { label: 'Linked Repos', value: String(relatedProjectsCount).padStart(2, '0') },
    { label: 'Club Events', value: String(relatedEventsCount).padStart(2, '0') },
    { label: 'Skill Tracks', value: String(member.focus.length).padStart(2, '0') },
    { label: 'Roster ID', value: `#${member.index}` },
  ];
}
