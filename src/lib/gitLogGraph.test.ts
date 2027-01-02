import assert from 'node:assert/strict';
import test from 'node:test';
import { PROJECTS } from './data';
import { buildGitLogGraph } from './gitLogGraph';

test('buildGitLogGraph orders commits newest-first with HEAD at row 0 and root last', () => {
  const layout = buildGitLogGraph(PROJECTS);
  assert.equal(layout.rows.length, PROJECTS.length);
  assert.equal(layout.rows[0].node.slug, 'sceptix-website-next');
  assert.ok(layout.rows[0].refs.some((r) => r.startsWith('HEAD -> main')));
  assert.equal(layout.rows[layout.rows.length - 1].node.slug, 'sjec-placement-repository');
  assert.ok(layout.rows[layout.rows.length - 1].refs.some((r) => r.includes('v1.0')));
});

test('buildGitLogGraph connects parent/child rails and preserves ISO dates + SHAs', () => {
  const layout = buildGitLogGraph(PROJECTS);
  const htfRow = layout.rows.find((r) => r.node.slug === 'hacktofuture-website');
  assert.ok(htfRow);
  assert.equal(htfRow.isoDate, '2025-04-04');
  assert.match(htfRow.node.sha, /^[0-9a-f]{7}$/);
  assert.ok(htfRow.parentShas.some((p) => p.slug === 'htf-volunteer-app'));
  assert.ok(htfRow.parentShas.some((p) => p.slug === 'htf-jury-webapp'));
  assert.ok(htfRow.childShas.some((c) => c.slug === 'sceptix-website-next'));
  assert.ok(htfRow.rails.length >= 2);
});

test('buildGitLogGraph compacts lane columns cleanly for filtered subsets and empty lists', () => {
  const empty = buildGitLogGraph([]);
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.laneColumns.length, 0);

  const webOnly = buildGitLogGraph(PROJECTS.filter((p) => p.category === 'Web'));
  assert.equal(webOnly.rows.length, 3);
  assert.ok(webOnly.laneColumns.length <= 3);
  assert.ok(webOnly.railWidth >= 54);
});
