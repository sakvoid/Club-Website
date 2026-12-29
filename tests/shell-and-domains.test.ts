import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  findEventLore,
  getDomainConnections,
  getDomainCounts,
} from '../src/lib/domainRelations.ts';
import {
  autocompleteShellInput,
  executeShellCommand,
  type ShellContext,
} from '../src/lib/sceptixShell.ts';
import type { ClubEvent, Member, Project, TechnicalDomain } from '../src/lib/types.ts';

const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'p1',
    index: '01',
    slug: 'sceptix-website',
    name: 'Sceptix Website',
    repoName: 'sceptix-club/website',
    tagline: 'Editorial club platform built in React and Tailwind.',
    description: 'Open source portal with motion choreography and interactive archive.',
    category: 'Web',
    year: '2025',
    status: 'Active',
    license: 'MIT',
    stack: ['React', 'TypeScript', 'Tailwind'],
    repoUrl: 'https://github.com/sceptix-club/website',
    objectives: ['Showcase shipped projects'],
    architectureNotes: ['Client-side React SPA with editorial motion primitives'],
    contributors: [{ label: 'Rachan Karkera', role: 'Maintainer' }],
    visualPattern: 'grid',
    featured: true,
  },
  {
    id: 'p2',
    index: '02',
    slug: 'linux-dotfiles',
    name: 'SJEC FOSS Kit',
    repoName: 'sceptix-club/foss-kit',
    tagline: 'Self-hosted Linux and Vim starter setup.',
    description: 'Community maintained open source tooling and configs.',
    category: 'Infrastructure',
    year: '2024',
    status: 'Active',
    license: 'MIT',
    stack: ['Linux', 'Shell', 'Vim'],
    repoUrl: 'https://github.com/sceptix-club/foss-kit',
    objectives: ['Lower barrier to Linux'],
    architectureNotes: ['Shell scripts and modular dotfiles repository'],
    contributors: [{ label: 'Muhammad Saheed', role: 'Maintainer' }],
    visualPattern: 'matrix',
    featured: false,
  },
];

const SAMPLE_EVENTS: ClubEvent[] = [
  {
    id: 'hacktofuture-next',
    index: '01',
    title: 'HackToFuture — Next Edition',
    summary: '36-hour national open-source hackathon.',
    description: 'Teams from 91+ colleges building in public.',
    dateISO: '2027-02-14',
    displayDate: 'Feb 2027',
    timeLabel: '36-hour sprint',
    venue: 'SJEC Mangaluru',
    category: 'Hackathon',
    timing: 'Upcoming',
    featured: true,
    visualPattern: 'prism',
    tags: ['Hackathon', 'FOSS'],
  },
];

const SAMPLE_MEMBERS: Member[] = [
  {
    id: 'rachan',
    index: '01',
    displayName: 'Rachan Karkera',
    initials: 'RK',
    role: 'Web Lead',
    group: 'Council',
    domain: 'Web Development',
    cohort: '2025',
    bio: 'Builds fast web interfaces.',
    quote: 'Ship first, polish relentlessly.',
    focus: ['Web', 'Frontend', 'React'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
  },
  {
    id: 'saheed',
    index: '02',
    displayName: 'Muhammad Saheed',
    initials: 'MS',
    role: 'FOSS Lead',
    group: 'Council',
    domain: 'Linux & FOSS',
    cohort: '2025',
    bio: 'Maintains Linux workshops and open tooling.',
    quote: 'I use arch btw.',
    focus: ['FOSS', 'Linux', 'Systems'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
  },
];

const SAMPLE_DOMAINS: TechnicalDomain[] = [
  {
    id: 'web',
    index: '01',
    title: 'Web Development',
    shortTitle: 'Web',
    summary: 'Modern React, Tailwind, and full-stack open web engineering.',
    focusAreas: ['React', 'TypeScript', 'Accessibility'],
    repoCountLabel: 'Web track',
  },
  {
    id: 'foss',
    index: '07',
    title: 'FOSS & Linux',
    shortTitle: 'FOSS',
    summary: 'Self-hosted infrastructure, Vim workflows, and open-source culture.',
    focusAreas: ['Linux', 'Git', 'Tooling'],
    repoCountLabel: 'FOSS track',
  },
];

const CTX: ShellContext = {
  projects: SAMPLE_PROJECTS,
  events: SAMPLE_EVENTS,
  members: SAMPLE_MEMBERS,
  domains: SAMPLE_DOMAINS,
  theme: 'dark',
  savedRsvpCount: 2,
  clubName: 'The Sceptix Club',
  philosophy: 'Liberate the mind.',
  institution: 'SJEC Mangaluru',
};

describe('domainRelations helpers', () => {
  it('connects a domain to matching repos, members, and filtered deep links', () => {
    const conn = getDomainConnections(SAMPLE_DOMAINS[0], SAMPLE_PROJECTS, SAMPLE_MEMBERS);
    assert.equal(conn.projects.length, 1);
    assert.equal(conn.projects[0].slug, 'sceptix-website');
    assert.equal(conn.members.length, 1);
    assert.equal(conn.members[0].id, 'rachan');
    assert.equal(conn.projectsHref, '/projects?category=Web');
    assert.equal(conn.membersHref, '/members?skill=Web');
  });

  it('computes accurate domain counts for tile badges', () => {
    const fossCounts = getDomainCounts(SAMPLE_DOMAINS[1], SAMPLE_PROJECTS, SAMPLE_MEMBERS);
    assert.equal(fossCounts.repoCount, 1);
    assert.equal(fossCounts.memberCount, 1);
  });

  it('finds event lore by id or partial title case-insensitively', () => {
    assert.equal(findEventLore(SAMPLE_EVENTS, 'hacktofuture-next')?.title, 'HackToFuture — Next Edition');
    assert.equal(findEventLore(SAMPLE_EVENTS, 'next edition')?.id, 'hacktofuture-next');
    assert.equal(findEventLore(SAMPLE_EVENTS, 'missing'), undefined);
    assert.equal(findEventLore(SAMPLE_EVENTS, '   '), undefined);
  });
});

describe('sceptixShell interpreter', () => {
  it('handles help, neofetch, rsvp, and fortune with grounded telemetry', () => {
    const help = executeShellCommand('help', CTX);
    assert.ok(help.lines.some((l) => l.text.includes('neofetch')));

    const neo = executeShellCommand('neofetch', CTX);
    assert.ok(neo.lines.some((l) => l.text.includes('The Sceptix Club')));
    assert.ok(neo.lines.some((l) => l.text.includes('2 stored in browser')));

    const rsvp = executeShellCommand('rsvp', CTX);
    assert.ok(rsvp.lines.some((l) => l.text.includes('2 event passes')));

    const fortune = executeShellCommand('fortune', CTX);
    assert.equal(fortune.lines.length, 1);
    assert.ok(fortune.lines[0].text.length > 10);
  });

  it('lists repos, core leads, events, members, and domains with deep links', () => {
    const repos = executeShellCommand('ls repos', CTX);
    assert.ok(repos.lines.some((l) => l.href === '/projects/sceptix-website'));

    const core = executeShellCommand('ls core', CTX);
    assert.ok(core.lines.some((l) => l.href === '/members?spotlight=saheed'));

    const events = executeShellCommand('ls events', CTX);
    assert.ok(events.lines.some((l) => l.href === '/events?event=hacktofuture-next'));

    const domains = executeShellCommand('ls domains', CTX);
    assert.ok(domains.lines.some((l) => l.text.includes('FOSS & Linux')));
  });

  it('supports cat, domain, and grep lookups across the static archive', () => {
    const catRepo = executeShellCommand('cat sceptix-website', CTX);
    assert.ok(catRepo.lines.some((l) => l.href === '/projects/sceptix-website'));

    const catMember = executeShellCommand('cat saheed', CTX);
    assert.ok(catMember.lines.some((l) => l.text.includes('I use arch btw.')));

    const dom = executeShellCommand('domain foss', CTX);
    assert.ok(dom.lines.some((l) => l.href === '/projects?category=Infrastructure'));
    assert.ok(dom.lines.some((l) => l.href === '/members?skill=FOSS'));

    const hits = executeShellCommand('grep linux', CTX);
    assert.ok(hits.lines.some((l) => l.text.includes('[repo]')));
    assert.ok(hits.lines.some((l) => l.text.includes('[member]')));
  });

  it('executes navigation, theme, sudo liberate, clear, exit, and unknown commands', () => {
    const open = executeShellCommand('open graph', CTX);
    assert.equal(open.navigate, '/projects?view=graph');
    assert.equal(open.close, true);

    const themeLight = executeShellCommand('theme light', CTX);
    assert.equal(themeLight.setTheme, 'light');

    const sudo = executeShellCommand('sudo liberate', CTX);
    assert.ok(sudo.lines.some((l) => l.text.includes('Mind liberated')));

    assert.equal(executeShellCommand('clear', CTX).clear, true);
    assert.equal(executeShellCommand('exit', CTX).close, true);

    const unknown = executeShellCommand('rm -rf /', CTX);
    assert.equal(unknown.lines[0].tone, 'warn');
    assert.ok(unknown.lines[0].text.includes('command not found'));
  });

  it('autocompletes commands and arguments via Tab helper', () => {
    assert.equal(autocompleteShellInput('neo', CTX), 'neofetch ');
    assert.equal(autocompleteShellInput('domain f', CTX), 'domain foss');
    assert.equal(autocompleteShellInput('ls c', CTX), 'ls core');
    assert.equal(autocompleteShellInput('open g', CTX), 'open graph');
    assert.equal(autocompleteShellInput('cat lin', CTX), 'cat linux-dotfiles');
  });
});
