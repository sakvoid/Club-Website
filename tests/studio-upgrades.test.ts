import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaletteIndex,
  isEditableTarget,
  searchPaletteItems,
} from '../src/lib/commandPalette.ts';
import {
  buildSandboxSource,
  evaluateSandboxSource,
} from '../src/lib/codeSandbox.ts';
import {
  buildTechConstellation,
  getConnectedNodeIds,
} from '../src/lib/repoGraph.ts';
import { getEvents, getMembers, getProjects } from '../src/lib/data.ts';

test('commandPalette indexes pages, actions, projects, events, and members', () => {
  const index = buildPaletteIndex(getProjects(), getEvents(), getMembers(), 'Light');
  const categories = new Set(index.map((i) => i.category));
  assert.ok(categories.has('page'));
  assert.ok(categories.has('action'));
  assert.ok(categories.has('project'));
  assert.ok(categories.has('event'));
  assert.ok(categories.has('member'));
});

test('commandPalette ranks prefix and subsequence matches cleanly', () => {
  const index = buildPaletteIndex(getProjects(), getEvents(), getMembers(), 'Light');
  const emptyResults = searchPaletteItems(index, '');
  assert.ok(emptyResults.length > 0);
  assert.ok(emptyResults.some((i) => i.category === 'page'));

  const repoHits = searchPaletteItems(index, 'hacktofuture');
  assert.ok(repoHits.length > 0);
  assert.ok(repoHits.some((i) => /hacktofuture/i.test(i.title)));

  const miss = searchPaletteItems(index, 'zzzzxqkvj');
  assert.equal(miss.length, 0);
});

test('isEditableTarget detects form elements safely', () => {
  assert.equal(isEditableTarget({ tagName: 'INPUT' } as unknown as EventTarget), true);
  assert.equal(isEditableTarget({ tagName: 'textarea' } as unknown as EventTarget), true);
  assert.equal(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget), true);
  assert.equal(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget), false);
  assert.equal(isEditableTarget(null), false);
});

test('codeSandbox validates presets, catches syntax errors, and clamps values', () => {
  const project = getProjects()[0];
  const src = buildSandboxSource(project, 'manifest');
  const report = evaluateSandboxSource(src, project);
  assert.equal(report.ok, true);
  assert.equal(report.errors.length, 0);
  assert.ok(report.metrics.readinessScore >= 80);

  const bad = evaluateSandboxSource('{ broken json', project);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors[0].includes('Syntax error'));

  const clamped = evaluateSandboxSource(
    JSON.stringify({ name: project.name, gridDensity: 99, stack: ['TypeScript'], openSource: false }),
    project,
  );
  assert.equal(clamped.ok, true);
  assert.equal(clamped.config.gridDensity, 20);
  assert.ok(clamped.warnings.length >= 2);
});

test('repoGraph builds connected constellation and highlights neighbor IDs', () => {
  const projects = getProjects();
  const layout = buildTechConstellation(projects, 960, 520);
  assert.ok(layout.nodes.some((n) => n.kind === 'project'));
  assert.ok(layout.nodes.some((n) => n.kind === 'tech'));
  assert.ok(layout.edges.length > 0);

  const firstProjectNode = layout.nodes.find((n) => n.kind === 'project');
  assert.ok(firstProjectNode);
  const connected = getConnectedNodeIds(layout.edges, firstProjectNode!.id);
  assert.ok(connected.has(firstProjectNode!.id));
  assert.ok(connected.size > 1);
  assert.equal(getConnectedNodeIds(layout.edges, null).size, 0);
});
