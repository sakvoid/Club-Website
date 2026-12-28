export interface PixelCell {
  col: number;
  row: number;
  x: number;
  y: number;
  size: number;
  rank: number;
  /** Milliseconds from transition start when this pixel begins flipping. */
  flipAtMs: number;
  /** Duration of this single pixel's crisp flip/settle pulse. */
  flipDurationMs: number;
  /** Normalized radial distance from origin (0..1). */
  normDist: number;
  /** Deterministic jitter (0..1) for subtle organic bloom. */
  jitter: number;
}

export interface PixelCascadePlan {
  width: number;
  height: number;
  cols: number;
  rows: number;
  cellSize: number;
  originCol: number;
  originRow: number;
  cells: PixelCell[];
  totalDurationMs: number;
}

/** Deterministic 0..1 hash based on integer cell coords and optional seed. */
function hashCell(col: number, row: number, seed: number): number {
  let n = Math.imul(col + 13, 374761393) ^ Math.imul(row + 7, 668265263) ^ Math.imul(seed + 1, 2147483647);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  n = (n ^ (n >>> 16)) >>> 0;
  return n / 4294967295;
}

/** Choose a balanced square pixel size so 1 -> 4 -> 10 -> many reads crisply on every viewport. */
export function getDefaultCellSize(width: number): number {
  if (width < 520) return 44;
  if (width < 960) return 52;
  if (width < 1600) return 60;
  return 68;
}

/**
 * Compute an exponential wave timestamp for a sorted cell rank so the reveal
 * visibly starts at 1 pixel -> 4 pixels -> 10 pixels -> dozens -> full viewport.
 */
function computeFlipAtMs(rank: number, totalCells: number, jitter: number): number {
  if (rank === 0) return 0;

  // Stage 1: 1 -> 4 pixels (distinct, unhurried opening beat)
  if (rank <= 3) {
    const t = (rank - 1) / 2; // 0..1
    return Math.round(145 + t * 95 + jitter * 18);
  }

  // Stage 2: 4 -> 10 pixels (cluster visibly multiplies)
  if (rank <= 9) {
    const t = (rank - 4) / 5; // 0..1
    return Math.round(285 + t * 145 + jitter * 22);
  }

  // Stage 3: 10 -> 28 pixels (expanding digital constellation)
  if (rank <= 27) {
    const t = (rank - 10) / 17; // 0..1
    return Math.round(455 + t * 185 + jitter * 24);
  }

  // Stage 4: 28 -> full screen (smooth accelerating exponential cascade)
  const remaining = Math.max(1, totalCells - 28);
  const progress = (rank - 28) / remaining; // 0..1
  // Slightly concave curve keeps early expansion legible before sweeping smoothly to 100%
  const eased = Math.pow(progress, 0.72);
  return Math.round(655 + eased * 665 + jitter * 24);
}

/**
 * Build a complete pixel-cascade transition plan anchored at (originX, originY).
 * Every pixel is sorted outward from the clicked toggle button with gentle
 * deterministic noise so it blooms organically like living pixels awakening.
 */
export function buildPixelCascade(
  width: number,
  height: number,
  originX: number,
  originY: number,
  cellSize = getDefaultCellSize(width),
  seed = 17,
): PixelCascadePlan {
  const safeW = Math.max(1, Math.ceil(width));
  const safeH = Math.max(1, Math.ceil(height));
  const size = Math.max(24, Math.round(cellSize));

  const cols = Math.ceil(safeW / size);
  const rows = Math.ceil(safeH / size);

  const clampedX = Math.min(safeW - 1, Math.max(0, originX));
  const clampedY = Math.min(safeH - 1, Math.max(0, originY));
  const originCol = Math.min(cols - 1, Math.max(0, Math.floor(clampedX / size)));
  const originRow = Math.min(rows - 1, Math.max(0, Math.floor(clampedY / size)));

  const maxDist = Math.max(
    size,
    Math.hypot(
      Math.max(clampedX, safeW - clampedX),
      Math.max(clampedY, safeH - clampedY),
    ),
  );

  const rawCells: Array<{
    col: number;
    row: number;
    x: number;
    y: number;
    dist: number;
    normDist: number;
    score: number;
    jitter: number;
  }> = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * size;
      const y = row * size;
      const cx = x + size / 2;
      const cy = y + size / 2;
      const dist = Math.hypot(cx - clampedX, cy - clampedY);
      const normDist = Math.min(1, dist / maxDist);
      const jitter = hashCell(col, row, seed);

      // Force the exact clicked cell to always be Rank 0 (the single seed pixel)
      const isOrigin = col === originCol && row === originRow;
      // Add modest organic noise so rings break naturally into scattered pixels
      const score = isOrigin ? -1 : normDist + (jitter - 0.5) * 0.14;

      rawCells.push({ col, row, x, y, dist, normDist, score, jitter });
    }
  }

  rawCells.sort((a, b) => a.score - b.score);

  const totalCells = rawCells.length;
  let maxEndMs = 0;

  const cells: PixelCell[] = rawCells.map((item, rank) => {
    const flipAtMs = computeFlipAtMs(rank, totalCells, item.jitter);
    // Early solo pixels breathe slightly slower; late cascade snaps swiftly
    const flipDurationMs =
      rank === 0
        ? 180
        : rank <= 9
          ? 160
          : rank <= 27
            ? 140
            : Math.round(95 + (1 - item.normDist) * 35);
    const endMs = flipAtMs + flipDurationMs;
    if (endMs > maxEndMs) maxEndMs = endMs;

    return {
      col: item.col,
      row: item.row,
      x: item.x,
      y: item.y,
      size,
      rank,
      flipAtMs,
      flipDurationMs,
      normDist: item.normDist,
      jitter: item.jitter,
    };
  });

  return {
    width: safeW,
    height: safeH,
    cols,
    rows,
    cellSize: size,
    originCol,
    originRow,
    cells,
    totalDurationMs: maxEndMs + 40,
  };
}

/** Smooth cubic ease-out for crisp pixel expansion from cell center. */
export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/** Count how many cells have started flipping at elapsedMs. */
export function countStartedPixels(plan: PixelCascadePlan, elapsedMs: number): number {
  let count = 0;
  for (let i = 0; i < plan.cells.length; i++) {
    if (elapsedMs >= plan.cells[i].flipAtMs) count++;
  }
  return count;
}
