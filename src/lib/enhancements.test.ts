import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRoute, routeToPath } from './motion.ts';
import { buildContributionTimeline, pickSpotlightMembers } from './contributions.ts';
import { FIELD_NOTES, filterFieldNotes } from './fieldNotes.ts';
import { buildShareUrl } from './shareLinks.ts';
import { getShowcaseCatalog } from './showcase.ts';
import { getDomains, getEvents, getMembers, getProjects } from './data.ts';
import { buildGitWorkflowCommands, scoreTrackQuiz } from './joinGuide.ts';
import { renderAsciiBanner } from './asciiBanner.ts';
import { autocompleteShellInput, executeShellCommand } from './sceptixShell.ts';

test('parseRoute and routeToPath handle /notes, /showcase, and /join', () => {
  assert.deepEqual(parseRoute('/notes'), { name: 'notes' });
  assert.deepEqual(parseRoute('/notes/'), { name: 'notes' });
  assert.deepEqual(parseRoute('/showcase'), { name: 'showcase' });
  assert.deepEqual(parseRoute('/join'), { name: 'join' });
  assert.equal(routeToPath({ name: 'notes' }), '/notes');
  assert.equal(routeToPath({ name: 'showcase' }), '/showcase');
  assert.equal(routeToPath({ name: 'join' }), '/join');
});

test('buildContributionTimeline groups verified entries chronologically and filters cleanly', () => {
  const projects = getProjects();
  const events = getEvents();
  const allBuckets = buildContributionTimeline(projects, events, 'all');
  assert.ok(allBuckets.length >= 4);
  for (let i = 1; i < allBuckets.length; i++) {
    assert.ok(Number(allBuckets[i].year) >= Number(allBuckets[i - 1].year));
  }

  const repoOnly = buildContributionTimeline(projects, events, 'project');
  assert.ok(repoOnly.every((b) => b.eventCount === 0 && b.projectCount === b.entries.length));

  const eventOnly = buildContributionTimeline(projects, events, 'event');
  assert.ok(eventOnly.every((b) => b.projectCount === 0 && b.eventCount === b.entries.length));
});

test('pickSpotlightMembers returns verified non-placeholder builders', () => {
  const list = pickSpotlightMembers(getMembers(), 6);
  assert.equal(list.length, 6);
  assert.ok(list.every((m) => !m.isPlaceholderSlot));
});

test('filterFieldNotes filters by category and search term', () => {
  const hackathons = filterFieldNotes(FIELD_NOTES, 'Hackathon Archive', '');
  assert.ok(hackathons.length >= 2);
  assert.ok(hackathons.every((n) => n.category === 'Hackathon Archive'));

  const vimNotes = filterFieldNotes(FIELD_NOTES, 'All', 'vim');
  assert.equal(vimNotes.length, 1);
  assert.equal(vimNotes[0].id, 'linux-vim-day-one');
});

test('buildShareUrl normalizes slashes cleanly', () => {
  assert.equal(
    buildShareUrl('notes?note=htf-2-retrospective', 'https://www.sceptix.in/'),
    'https://www.sceptix.in/notes?note=htf-2-retrospective',
  );
});

test('getShowcaseCatalog lists all 5 standalone HTML demos and snippets', () => {
  const { demos, snippets } = getShowcaseCatalog();
  assert.equal(demos.length, 5);
  assert.ok(snippets.length >= 4);
});

test('scoreTrackQuiz ranks matching domain first and normalizes percentages', () => {
  const fossPick = scoreTrackQuiz({
    'build-style': 'systems',
    saturday: 'linux-lab',
    role: 'architect',
    goal: 'first-pr',
  });
  assert.equal(fossPick.length, 7);
  assert.equal(fossPick[0].domainId, 'foss');
  assert.equal(fossPick[0].percent, 100);
});

test('buildGitWorkflowCommands produces safe clone and branch commands', () => {
  const cmds = buildGitWorkflowCommands('https://github.com/sceptix-club/Hisho/', 'Hisho');
  assert.equal(cmds[0], 'git clone https://github.com/sceptix-club/Hisho.git');
  assert.equal(cmds[1], 'cd Hisho');
});

test('renderAsciiBanner creates 5 non-empty block rows', () => {
  const rows = renderAsciiBanner('FOSS');
  assert.equal(rows.length, 5);
  assert.ok(rows.every((r) => r.includes('█')));
});

test('executeShellCommand supports new interactive commands and autocomplete', () => {
  const ctx = {
    projects: getProjects(),
    events: getEvents(),
    members: getMembers(),
    domains: getDomains(),
    theme: 'dark' as const,
    savedRsvpCount: 0,
    clubName: 'SCEPTIX',
    philosophy: 'Liberate the mind.',
    institution: 'SJEC',
  };
  assert.equal(executeShellCommand('matrix', ctx).toggleMatrix, true);
  assert.equal(executeShellCommand('snake', ctx).launchSnake, true);
  assert.equal(executeShellCommand('motion calm', ctx).setMotion, 'reduced');
  assert.equal(executeShellCommand('open join', ctx).navigate, '/join');
  assert.equal(executeShellCommand('banner sjec', ctx).lines.length, 6);
  assert.ok(executeShellCommand('roadmap', ctx).lines.length >= 5);
  assert.ok(executeShellCommand('notes', ctx).lines.length >= 3);
  assert.ok(executeShellCommand('showcase', ctx).lines.length >= 5);
  assert.ok(executeShellCommand('konami', ctx).lines[0].text.includes('UNLOCKED'));
  assert.equal(autocompleteShellInput('open j', ctx), 'open join');
  assert.equal(autocompleteShellInput('motion c', ctx), 'motion calm');
});
