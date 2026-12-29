import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractGitHubRepoPath,
  formatGitHubStatsLines,
  parseCommitActivityResponse,
  parseContributorsResponse,
  renderSparkline,
  resolveProjectGitHubPath,
} from '../src/lib/githubStats.ts';
import {
  autocompleteShellInput,
  executeShellCommand,
  type ShellContext,
} from '../src/lib/sceptixShell.ts';
import type { Project } from '../src/lib/types.ts';

const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'htf',
    index: '01',
    slug: 'hacktofuture',
    name: 'HackToFuture 2.0 Website',
    repoName: 'hacktofuture',
    tagline: 'Flagship hackathon portal.',
    description: 'Open source portal.',
    category: 'Events',
    year: '2025',
    status: 'Active',
    license: 'MIT',
    stack: ['Next.js', 'TypeScript'],
    repoUrl: 'https://github.com/sceptix-club/hacktofuture',
    objectives: ['Run hackathon'],
    architectureNotes: ['Static Next.js app'],
    contributors: [{ label: 'Core', role: 'Maintainers' }],
    visualPattern: 'grid',
    featured: true,
  },
  {
    id: 'jury',
    index: '02',
    slug: 'htf-jury-webapp',
    name: 'HTF Jury WebApp',
    repoName: 'htf-jury-webapp',
    tagline: 'Judging dashboard.',
    description: 'Scoring tool.',
    category: 'Web',
    year: '2025',
    status: 'Maintained',
    license: 'MIT',
    stack: ['React'],
    repoUrl: 'https://github.com/sceptix-club',
    objectives: ['Score teams'],
    architectureNotes: ['React SPA'],
    contributors: [{ label: 'Core', role: 'Maintainers' }],
    visualPattern: 'matrix',
    featured: false,
  },
];

const BASE_CTX: ShellContext = {
  projects: SAMPLE_PROJECTS,
  events: [],
  members: [],
  domains: [],
  theme: 'dark',
  savedRsvpCount: 0,
  liveGitHubEnabled: false,
  clubName: 'SCEPTIX',
  philosophy: 'Liberate the mind.',
  institution: 'SJEC Mangaluru',
};

describe('githubStats helpers', () => {
  it('extracts valid owner/repo paths and rejects org roots or non-GitHub URLs', () => {
    assert.equal(
      extractGitHubRepoPath('https://github.com/sceptix-club/hacktofuture'),
      'sceptix-club/hacktofuture',
    );
    assert.equal(
      extractGitHubRepoPath('https://www.github.com/sceptix-club/Hisho.git'),
      'sceptix-club/Hisho',
    );
    assert.equal(extractGitHubRepoPath('https://github.com/sceptix-club'), null);
    assert.equal(extractGitHubRepoPath('https://example.com/foo/bar'), null);
    assert.equal(extractGitHubRepoPath('not a url'), null);
  });

  it('resolves project slugs, repo names, and flags org-only URLs safely', () => {
    assert.equal(resolveProjectGitHubPath(SAMPLE_PROJECTS, '')?.repoPath, 'sceptix-club/hacktofuture');
    assert.equal(
      resolveProjectGitHubPath(SAMPLE_PROJECTS, 'hacktofuture')?.repoPath,
      'sceptix-club/hacktofuture',
    );
    assert.equal(resolveProjectGitHubPath(SAMPLE_PROJECTS, 'htf-jury-webapp'), null);
    assert.equal(
      resolveProjectGitHubPath(SAMPLE_PROJECTS, 'sceptix-club/SceptixUrl')?.repoPath,
      'sceptix-club/SceptixUrl',
    );
    assert.equal(resolveProjectGitHubPath(SAMPLE_PROJECTS, 'evil/repo'), null);
  });

  it('renders crisp Unicode sparklines across edge cases', () => {
    assert.equal(renderSparkline([]), '—');
    assert.equal(renderSparkline([0, 0, 0]), '▁▁▁');
    const ramp = renderSparkline([0, 2, 4, 8]);
    assert.equal(ramp.length, 4);
    assert.equal(ramp[0], '▁');
    assert.equal(ramp[3], '█');
  });

  it('parses contributors and commit activity payloads safely', () => {
    const contributors = parseContributorsResponse([
      { login: 'alice', contributions: 12, html_url: 'https://github.com/alice' },
      { login: 'bob', contributions: 30, html_url: 'https://evil.example/bob' },
      { bad: true },
    ]);
    assert.equal(contributors.length, 2);
    assert.equal(contributors[0].login, 'bob');
    assert.equal(contributors[0].profileUrl, 'https://github.com/bob');

    const buckets = Array.from({ length: 14 }, (_, i) => ({ total: i }));
    const activity = parseCommitActivityResponse(buckets);
    assert.ok(activity);
    assert.equal(activity.recentWeeks.length, 12);
    assert.equal(activity.totalCommits52w, 91);
    assert.equal(activity.peakWeek, 13);

    assert.equal(parseCommitActivityResponse({}), null);
    assert.equal(parseCommitActivityResponse([]), null);
  });

  it('formats live snapshot lines with clickable contributor and repo links', () => {
    const lines = formatGitHubStatsLines({
      repoPath: 'sceptix-club/hacktofuture',
      repoUrl: 'https://github.com/sceptix-club/hacktofuture',
      description: 'Portal',
      stars: 42,
      forks: 10,
      openIssues: 3,
      defaultBranch: 'main',
      language: 'TypeScript',
      pushedAt: '2026-12-20T12:00:00Z',
      contributors: [
        { login: 'alice', contributions: 25, profileUrl: 'https://github.com/alice' },
      ],
      activity: {
        totalCommits52w: 120,
        recentWeeks: [0, 2, 5, 8],
        recentTotal12w: 15,
        peakWeek: 8,
        sparkline: '▁▃▅█',
      },
      activityPending: false,
      fetchedAtMs: Date.now(),
    });
    assert.ok(lines.some((l) => l.text.includes('42 stars')));
    assert.ok(lines.some((l) => l.href === 'https://github.com/alice'));
    assert.ok(lines.some((l) => l.text.includes('▁▃▅█')));
    assert.ok(lines.some((l) => l.href === 'https://github.com/sceptix-club/hacktofuture'));
  });
});

describe('sceptixShell live GitHub integration', () => {
  it('gates stats behind the live toggle and handles live on/off/status', () => {
    const gated = executeShellCommand('stats hacktofuture', BASE_CTX);
    assert.equal(gated.lines[0].tone, 'warn');
    assert.equal(gated.fetchGitHubStats, undefined);

    const turnOn = executeShellCommand('live on', BASE_CTX);
    assert.equal(turnOn.setLiveGitHub, true);

    const liveStatus = executeShellCommand('live status', {
      ...BASE_CTX,
      liveGitHubEnabled: true,
    });
    assert.ok(liveStatus.lines[0].text.includes('ON'));

    const allowed = executeShellCommand('stats hacktofuture', {
      ...BASE_CTX,
      liveGitHubEnabled: true,
    });
    assert.equal(allowed.fetchGitHubStats, 'sceptix-club/hacktofuture');

    const turnOff = executeShellCommand('live off', {
      ...BASE_CTX,
      liveGitHubEnabled: true,
    });
    assert.equal(turnOff.setLiveGitHub, false);
  });

  it('autocompletes live options and stats repository names', () => {
    assert.equal(autocompleteShellInput('li', BASE_CTX), 'live ');
    assert.equal(autocompleteShellInput('live o', BASE_CTX), 'live on');
    assert.equal(autocompleteShellInput('stats h', BASE_CTX), 'stats hacktofuture');
  });
});
