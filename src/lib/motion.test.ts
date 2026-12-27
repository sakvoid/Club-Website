import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyManifestoBrush,
  computeHeaderVisibility,
  filterEvents,
  filterMembers,
  filterProjects,
  manifestoCoverage,
  parseRoute,
  pickAsciiGlyph,
  routeToPath,
  stepLogoRotation,
} from './motion';
import { getProjects, getEvents, getMembers, getProjectBySlug } from './data';

test('applyManifestoBrush paints left-to-right green and right-to-left back to base', () => {
  const initial = new Array(20).fill(0);
  const painted = applyManifestoBrush(initial, 0.0, 0.6);
  assert.ok(manifestoCoverage(painted) > 0.5, 'majority painted green after L->R sweep');
  assert.equal(painted[2], 1);
  assert.equal(painted[18], 0, 'right tail remains unpainted');

  // Stopping does not erase state
  const stopped = applyManifestoBrush(painted, 0.6, 0.6);
  assert.deepEqual(stopped, painted);

  // Sweeping right-to-left restores foreground
  const restored = applyManifestoBrush(painted, 0.6, 0.15);
  assert.ok(manifestoCoverage(restored) < manifestoCoverage(painted), 'R->L reduces green');
  assert.equal(restored[10], 0);
});

test('computeHeaderVisibility handles top, down, up, threshold jitter, and footer', () => {
  const base = { hidden: false, elevated: false, nearFooter: false, lastScrollY: 0 };

  const atTop = computeHeaderVisibility(base, 20, 900, 3000);
  assert.equal(atTop.hidden, false);

  const down = computeHeaderVisibility(atTop, 260, 900, 3000);
  assert.equal(down.hidden, true);
  assert.equal(down.elevated, true);

  // Small jitter should not flicker visibility
  const jitter = computeHeaderVisibility(down, 255, 900, 3000);
  assert.equal(jitter.hidden, true);

  // Intentional upward scroll reveals header
  const up = computeHeaderVisibility(down, 180, 900, 3000);
  assert.equal(up.hidden, false);

  // Near footer hides header gracefully
  const nearEnd = computeHeaderVisibility(up, 2050, 900, 3000);
  assert.equal(nearEnd.hidden, true);
  assert.equal(nearEnd.nearFooter, true);
});

test('stepLogoRotation maintains angle bounds and responds to scroll direction', () => {
  const forward = stepLogoRotation(10, 4, 120, 0.016);
  const reverse = stepLogoRotation(10, 4, -120, 0.016);
  assert.ok(forward.velocity > reverse.velocity);
  assert.ok(forward.angle >= 0 && forward.angle < 360);
});

test('pickAsciiGlyph maps energy within ramp bounds', () => {
  const ramp = ' .:-=+*#';
  assert.equal(pickAsciiGlyph(0, ramp), ' ');
  assert.equal(pickAsciiGlyph(1, ramp), '#');
  assert.equal(pickAsciiGlyph(-0.5, ramp), ' ');
  assert.equal(pickAsciiGlyph(2, ramp), '#');
});

test('route parsing and serialization handle all SCEPTIX routes', () => {
  assert.deepEqual(parseRoute('/'), { name: 'home' });
  assert.deepEqual(parseRoute('/projects'), { name: 'projects' });
  assert.deepEqual(parseRoute('/projects/hisho'), { name: 'project-detail', slug: 'hisho' });
  assert.deepEqual(parseRoute('/events/'), { name: 'events' });
  assert.deepEqual(parseRoute('/members'), { name: 'members' });

  assert.equal(routeToPath({ name: 'home' }), '/');
  assert.equal(routeToPath({ name: 'project-detail', slug: 'sceptix-url' }), '/projects/sceptix-url');
});

test('data filters and project lookup work accurately', () => {
  const projects = getProjects();
  assert.ok(getProjectBySlug('hisho'));
  assert.equal(getProjectBySlug('does-not-exist'), undefined);
  assert.ok(filterProjects(projects, 'AI', '').length >= 1);
  assert.equal(filterProjects(projects, 'All', 'Hisho')[0].slug, 'hisho');
  assert.equal(filterProjects(projects, 'All', 'zzzz-nonexistent').length, 0);

  const events = getEvents();
  assert.ok(filterEvents(events, 'Upcoming', 'All', '').length >= 1);
  assert.ok(filterEvents(events, 'Past', 'Competition', '').length >= 1);

  const members = getMembers();
  assert.ok(filterMembers(members, 'Council', '').length >= 1);
  assert.ok(filterMembers(members, 'Alumni', '').length >= 1);
  assert.ok(filterMembers(members, 'All', 'Web').length >= 1);
});
