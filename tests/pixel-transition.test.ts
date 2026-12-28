import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPixelCascade,
  countStartedPixels,
  easeOutCubic,
  getDefaultCellSize,
} from '../src/lib/pixelTransition';

test('covers entire desktop viewport with exact square cell grid', () => {
  const plan = buildPixelCascade(1440, 900, 1280, 48);
  assert.equal(plan.cols * plan.rows, plan.cells.length);
  assert.ok(plan.cols * plan.cellSize >= 1440);
  assert.ok(plan.rows * plan.cellSize >= 900);
});

test('origin pixel is always rank 0 and starts at t=0ms', () => {
  const plan = buildPixelCascade(1440, 900, 1302, 46);
  const first = plan.cells[0];
  assert.equal(first.rank, 0);
  assert.equal(first.col, plan.originCol);
  assert.equal(first.row, plan.originRow);
  assert.equal(first.flipAtMs, 0);
});

test('progresses monotonically through 1 -> 4 -> 10 -> many -> full screen', () => {
  const plan = buildPixelCascade(1440, 900, 1300, 48);
  const c0 = countStartedPixels(plan, 10);
  const c1 = countStartedPixels(plan, 270);
  const c2 = countStartedPixels(plan, 460);
  const c3 = countStartedPixels(plan, 670);
  const c4 = countStartedPixels(plan, 1000);
  const cFinal = countStartedPixels(plan, plan.totalDurationMs);

  assert.equal(c0, 1, 'starts with exactly 1 seed pixel');
  assert.ok(c1 >= 4 && c1 <= 6, `expected ~4 pixels at 270ms, got ${c1}`);
  assert.ok(c2 >= 10 && c2 <= 16, `expected ~10 pixels at 460ms, got ${c2}`);
  assert.ok(c3 >= 28, `expected constellation >=28 at 670ms, got ${c3}`);
  assert.ok(c4 > c3 && c4 < plan.cells.length, 'smoothly sweeps midway at 1000ms');
  assert.equal(cFinal, plan.cells.length, 'completes all pixels by totalDurationMs');
});

test('mobile viewport uses smaller cell size and covers full height', () => {
  const cellSize = getDefaultCellSize(390);
  assert.equal(cellSize, 44);
  const plan = buildPixelCascade(390, 844, 195, 760, cellSize);
  assert.equal(plan.cells[0].col, plan.originCol);
  assert.equal(plan.cells[0].row, plan.originRow);
  assert.equal(countStartedPixels(plan, plan.totalDurationMs), plan.cells.length);
});

test('easeOutCubic clamps and eases cleanly from 0 to 1', () => {
  assert.equal(easeOutCubic(-0.5), 0);
  assert.equal(easeOutCubic(0), 0);
  assert.ok(easeOutCubic(0.5) > 0.8);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutCubic(2), 1);
});
