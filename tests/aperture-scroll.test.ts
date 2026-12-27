import test from 'node:test';
import assert from 'node:assert/strict';
import { computeHeaderVisibility } from '../src/lib/motion.ts';
import type { HeaderVisibilityState } from '../src/lib/motion.ts';

const baseState: HeaderVisibilityState = {
  mode: 'top',
  hidden: false,
  elevated: false,
  nearFooter: false,
  lastScrollY: 0,
  downAccum: 0,
  upAccum: 0,
};

test('stays in top state at y=0 and through top threshold', () => {
  const s1 = computeHeaderVisibility(baseState, 0, 900, 3200);
  assert.equal(s1.mode, 'top');
  assert.equal(s1.hidden, false);
  assert.equal(s1.elevated, false);

  const s2 = computeHeaderVisibility(s1, 42, 900, 3200);
  assert.equal(s2.mode, 'top');
});

test('clamps iOS negative overscroll to top without hiding', () => {
  const s = computeHeaderVisibility(baseState, -120, 900, 3200);
  assert.equal(s.mode, 'top');
  assert.equal(s.lastScrollY, 0);
  assert.equal(s.hidden, false);
});

test('requires cumulative downward travel (~26px) before hiding', () => {
  let s = computeHeaderVisibility(baseState, 100, 900, 3200);
  // First step jumped past topThreshold (from 0 to 100 -> downAccum >= 26)
  assert.equal(s.mode, 'hidden');

  // Reset from a compact visible state mid-page
  const compactMid: HeaderVisibilityState = {
    mode: 'compact',
    hidden: false,
    elevated: true,
    nearFooter: false,
    lastScrollY: 400,
    downAccum: 0,
    upAccum: 0,
  };
  s = computeHeaderVisibility(compactMid, 412, 900, 3200);
  assert.equal(s.mode, 'compact');
  assert.equal(s.hidden, false);

  // Small additional push totals 22px -> still compact
  s = computeHeaderVisibility(s, 422, 900, 3200);
  assert.equal(s.mode, 'compact');

  // Crossing 26px cumulative downward -> hides
  s = computeHeaderVisibility(s, 430, 900, 3200);
  assert.equal(s.mode, 'hidden');
  assert.equal(s.hidden, true);
});

test('reveals compact floating state after ~12px cumulative upward travel from anywhere', () => {
  const deepHidden: HeaderVisibilityState = {
    mode: 'hidden',
    hidden: true,
    elevated: false,
    nearFooter: false,
    lastScrollY: 2250,
    downAccum: 100,
    upAccum: 0,
  };

  // Micro wobble of 5px up -> stays hidden
  let s = computeHeaderVisibility(deepHidden, 2245, 900, 3200);
  assert.equal(s.mode, 'hidden');

  // Cumulative 14px up -> reveals compact floating header even near bottom of page
  s = computeHeaderVisibility(s, 2236, 900, 3200);
  assert.equal(s.mode, 'compact');
  assert.equal(s.hidden, false);
  assert.equal(s.elevated, true);
});

test('ignores micro jitter under 1.5px', () => {
  const compactMid: HeaderVisibilityState = {
    mode: 'compact',
    hidden: false,
    elevated: true,
    nearFooter: false,
    lastScrollY: 600,
    downAccum: 10,
    upAccum: 0,
  };
  const s = computeHeaderVisibility(compactMid, 601, 900, 3200);
  assert.equal(s.lastScrollY, 600);
  assert.equal(s.downAccum, 10);
  assert.equal(s.mode, 'compact');
});

test('clamps bottom overscroll bounce so it does not falsely reveal header', () => {
  const maxScroll = 3200 - 900; // 2300
  const hiddenAtBottom: HeaderVisibilityState = {
    mode: 'hidden',
    hidden: true,
    elevated: false,
    nearFooter: false,
    lastScrollY: maxScroll,
    downAccum: 80,
    upAccum: 0,
  };
  const bounced = computeHeaderVisibility(hiddenAtBottom, maxScroll + 120, 900, 3200);
  assert.equal(bounced.lastScrollY, maxScroll);
  assert.equal(bounced.mode, 'hidden');
});

test('keeps header visible when keepVisible (focus / menu / hover) is true', () => {
  const hiddenState: HeaderVisibilityState = {
    mode: 'hidden',
    hidden: true,
    elevated: false,
    nearFooter: false,
    lastScrollY: 600,
    downAccum: 50,
    upAccum: 0,
  };
  const s = computeHeaderVisibility(hiddenState, 720, 900, 3200, { keepVisible: true });
  assert.equal(s.mode, 'compact');
  assert.equal(s.hidden, false);
});
