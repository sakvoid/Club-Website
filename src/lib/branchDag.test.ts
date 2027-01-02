import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignProjectLane,
  buildBranchDag,
  computeShortSha,
  getLineageSlugSet,
} from './branchDag';
import { getProjects } from './data';

test('computeShortSha is deterministic 7-char lowercase hex', () => {
  const a = computeShortSha('hacktofuture-website', '2025-04-04');
  const b = computeShortSha('hacktofuture-website', '2025-04-04');
  const c = computeShortSha('hisho', '2025-07-08');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /^[0-9a-f]{7}$/);
});

test('assignProjectLane groups projects onto logical Git branches', () => {
  assert.equal(
    assignProjectLane({
      slug: 'sceptix-website-next',
      repoName: 'sceptix_club_website_new',
      category: 'Web',
      featured: false,
    }),
    'main',
  );
  assert.equal(
    assignProjectLane({
      slug: 'hacktofuture-website',
      repoName: 'hacktofuture',
      category: 'Events',
      featured: true,
    }),
    'release',
  );
  assert.equal(
    assignProjectLane({
      slug: 'htf-jury-webapp',
      repoName: 'htf-jury-webapp',
      category: 'Web',
      featured: true,
    }),
    'release',
  );
  assert.equal(
    assignProjectLane({
      slug: 'hisho',
      repoName: 'Hisho',
      category: 'AI',
      featured: false,
    }),
    'ai',
  );
});

test('buildBranchDag orders commits chronologically, assigns HEAD, and builds forks and merges', () => {
  const projects = getProjects();
  const dag = buildBranchDag(projects);

  assert.equal(dag.nodes.length, projects.length);
  assert.ok(dag.lanes.length >= 5, 'should create distinct swimlanes including main & release');

  // Strict left-to-right chronological ordering
  for (let i = 1; i < dag.nodes.length; i++) {
    assert.ok(dag.nodes[i].timestamp >= dag.nodes[i - 1].timestamp);
    assert.ok(dag.nodes[i].x > dag.nodes[i - 1].x);
  }

  // HEAD must be the newest project (sceptix-website-next, Jan 2026)
  assert.equal(dag.headSlug, 'sceptix-website-next');
  const headNode = dag.nodes.find((n) => n.slug === dag.headSlug);
  assert.equal(headNode?.nodeKind, 'head');
  assert.equal(headNode?.tag, 'HEAD');

  // Year bands must cover 2024, 2025, 2026 in ascending order
  assert.deepEqual(
    dag.yearBands.map((b) => b.year),
    ['2024', '2025', '2026'],
  );

  // Must generate fork, merge, main spine, active tail, and curated ecosystem edges
  const kinds = new Set(dag.edges.map((e) => e.kind));
  assert.ok(kinds.has('main'));
  assert.ok(kinds.has('fork'));
  assert.ok(kinds.has('merge'));
  assert.ok(kinds.has('active-tail'));
  assert.ok(kinds.has('ecosystem'));

  // Active experimental AI branch (hisho) stays unmerged with an active tail
  const hisho = dag.nodes.find((n) => n.slug === 'hisho');
  assert.equal(hisho?.isActiveTip, true);
  assert.equal(hisho?.mergeInto, undefined);
});

test('getLineageSlugSet traverses direct parents and children cleanly', () => {
  const dag = buildBranchDag(getProjects());
  const htfLineage = getLineageSlugSet(dag, 'hacktofuture-website');
  assert.ok(htfLineage.has('hacktofuture-website'));
  assert.ok(htfLineage.has('htf-jury-webapp'));
  assert.ok(htfLineage.has('htf-volunteer-app'));
  assert.ok(htfLineage.has('sceptix-website-next'));
  assert.equal(htfLineage.has('tree-geotag'), false);
});

test('buildBranchDag handles filtered subsets and empty arrays gracefully', () => {
  const empty = buildBranchDag([]);
  assert.equal(empty.nodes.length, 0);
  assert.equal(empty.headSlug, null);

  const only2024 = getProjects().filter((p) => p.year === '2024');
  const dag2024 = buildBranchDag(only2024);
  assert.equal(dag2024.nodes.length, 2);
  assert.deepEqual(
    dag2024.yearBands.map((b) => b.year),
    ['2024'],
  );
  // Every parent reference must stay strictly inside the filtered subset
  const slugSet = new Set(dag2024.nodes.map((n) => n.slug));
  for (const node of dag2024.nodes) {
    for (const parent of node.parentSlugs) {
      assert.ok(slugSet.has(parent));
    }
  }
});
