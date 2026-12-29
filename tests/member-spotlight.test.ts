import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeSpotlightStats,
  cycleSpotlightIndex,
  extractSkillTags,
  filterMembersByFacets,
  getCoreContributors,
} from '../src/lib/memberSpotlight.ts';
import type { Member } from '../src/lib/types.ts';

const SAMPLE_MEMBERS: Member[] = [
  {
    id: 'alpha',
    index: '02',
    displayName: 'Alpha Lead',
    role: 'Vice President',
    group: 'Council',
    domain: 'Operations',
    cohort: 'The Council',
    bio: 'Coordinates sprints.',
    focus: ['Operations', 'Events', 'FOSS'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'AL',
  },
  {
    id: 'beta',
    index: '01',
    displayName: 'Beta Lead',
    role: 'President',
    group: 'Council',
    domain: 'Leadership & FOSS',
    cohort: 'The Council',
    bio: 'Leads the collective.',
    focus: ['Leadership', 'FOSS', 'Community'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'BL',
  },
  {
    id: 'gamma',
    index: '03',
    displayName: 'Gamma Builder',
    role: 'Member',
    group: 'Members',
    domain: 'Web Development',
    cohort: 'The Members',
    bio: 'Ships UI.',
    focus: ['Web', 'Frontend', 'FOSS'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'GB',
  },
  {
    id: 'delta',
    index: '04',
    displayName: 'Delta Alumni',
    role: 'Alumni',
    group: 'Alumni',
    domain: 'Founding Cohort',
    cohort: 'The Alumni',
    bio: 'Mentors cohorts.',
    focus: ['Alumni', 'Community', 'Systems'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'DA',
  },
];

describe('memberSpotlight helpers', () => {
  it('returns core contributors sorted by index', () => {
    const core = getCoreContributors(SAMPLE_MEMBERS);
    assert.equal(core.length, 2);
    assert.deepEqual(core.map((m) => m.id), ['beta', 'alpha']);
  });

  it('extracts skill tags sorted by frequency then alphabetically', () => {
    const tags = extractSkillTags(SAMPLE_MEMBERS);
    assert.equal(tags[0].tag, 'FOSS');
    assert.equal(tags[0].count, 3);
    assert.equal(tags[1].tag, 'Community');
    assert.equal(tags[1].count, 2);
    const singletons = tags.filter((t) => t.count === 1).map((t) => t.tag);
    assert.deepEqual(singletons, [...singletons].sort((a, b) => a.localeCompare(b)));
  });

  it('filters members by group, domain, skill tags (OR), coreOnly, and query', () => {
    // Skill OR semantics
    const webOrOps = filterMembersByFacets(SAMPLE_MEMBERS, {
      group: 'All',
      domain: 'All',
      skills: ['Web', 'Operations'],
      query: '',
    });
    assert.deepEqual(webOrOps.map((m) => m.id), ['alpha', 'gamma']);

    // coreOnly + skill
    const coreOps = filterMembersByFacets(SAMPLE_MEMBERS, {
      group: 'All',
      domain: 'All',
      skills: ['FOSS'],
      coreOnly: true,
      query: '',
    });
    assert.deepEqual(coreOps.map((m) => m.id), ['alpha', 'beta']);

    // Search matches focus skills
    const searchFrontend = filterMembersByFacets(SAMPLE_MEMBERS, {
      group: 'All',
      domain: 'All',
      skills: [],
      query: 'frontend',
    });
    assert.deepEqual(searchFrontend.map((m) => m.id), ['gamma']);

    // Domain + Group combination
    const alumSys = filterMembersByFacets(SAMPLE_MEMBERS, {
      group: 'Alumni',
      domain: 'Founding Cohort',
      skills: ['Systems'],
      query: '',
    });
    assert.deepEqual(alumSys.map((m) => m.id), ['delta']);
  });

  it('wraps spotlight index cleanly in both directions', () => {
    assert.equal(cycleSpotlightIndex(0, -1, 6), 5);
    assert.equal(cycleSpotlightIndex(5, 1, 6), 0);
    assert.equal(cycleSpotlightIndex(2, 2, 6), 4);
    assert.equal(cycleSpotlightIndex(0, 1, 0), -1);
  });

  it('computes grounded spotlight stats', () => {
    const stats = computeSpotlightStats(SAMPLE_MEMBERS[1], 3, 2);
    assert.deepEqual(stats, [
      { label: 'Linked Repos', value: '03' },
      { label: 'Club Events', value: '02' },
      { label: 'Skill Tracks', value: '03' },
      { label: 'Roster ID', value: '#01' },
    ]);
  });
});
