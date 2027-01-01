import type { RoutePath } from './types';

/**
 * Pure math and state utilities for SCEPTIX interactions.
 * Kept DOM-free so they can be unit-tested cleanly via node:test.
 */

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function lerp(current: number, target: number, alpha: number): number {
  return current + (target - current) * clamp(alpha, 0, 1);
}

/**
 * Computes direction-sensitive paint coverage along the manifesto phrase.
 * Moving left -> right paints segments toward FOSS green (1).
 * Moving right -> left restores segments toward foreground monochrome (0).
 * Stopping leaves the existing array untouched.
 */
export function applyManifestoBrush(
  segments: readonly number[],
  prevRatio: number,
  nextRatio: number,
  feather = 0.04,
): number[] {
  const count = segments.length;
  if (count === 0) return [];

  const next = segments.slice();
  const delta = nextRatio - prevRatio;
  if (Math.abs(delta) < 0.0005) {
    return next;
  }

  const start = clamp(prevRatio, 0, 1);
  const end = clamp(nextRatio, 0, 1);
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  const target = delta > 0 ? 1 : 0;

  for (let i = 0; i < count; i++) {
    const segCenter = (i + 0.5) / count;
    if (segCenter >= lo && segCenter <= hi) {
      next[i] = target;
    } else {
      const dist = Math.min(Math.abs(segCenter - lo), Math.abs(segCenter - hi));
      if (dist < feather) {
        const influence = 1 - dist / feather;
        next[i] = lerp(next[i], target, influence * 0.65);
      }
    }
  }

  return next;
}

/**
 * Calculates average manifesto green progress [0..1] for accessible status readout.
 */
export function manifestoCoverage(segments: readonly number[]): number {
  if (segments.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < segments.length; i++) {
    sum += clamp(segments[i], 0, 1);
  }
  return sum / segments.length;
}

export type HeaderScrollMode = 'top' | 'hidden' | 'compact';

export interface HeaderVisibilityState {
  mode?: HeaderScrollMode;
  hidden: boolean;
  elevated: boolean;
  nearFooter: boolean;
  lastScrollY: number;
  downAccum?: number;
  upAccum?: number;
}

export function computeHeaderVisibility(
  prev: HeaderVisibilityState,
  scrollY: number,
  viewportHeight: number,
  documentHeight: number,
  options?: {
    topThreshold?: number;
    hideDownDelta?: number;
    showUpDelta?: number;
    deltaThreshold?: number;
    jitterThreshold?: number;
    footerMargin?: number;
    keepVisible?: boolean;
  },
): HeaderVisibilityState {
  const topThreshold = options?.topThreshold ?? 48;
  const hideDownDelta = options?.hideDownDelta ?? options?.deltaThreshold ?? 26;
  const showUpDelta = options?.showUpDelta ?? 12;
  const jitterThreshold = options?.jitterThreshold ?? 1.5;
  const footerMargin = options?.footerMargin ?? 0;

  const maxScroll = Math.max(0, documentHeight - viewportHeight);
  // Clamp to valid scroll bounds to neutralize iOS overscroll & rubber-band bounce
  const y = maxScroll > 0 ? clamp(scrollY, 0, maxScroll) : Math.max(0, scrollY);
  const delta = y - prev.lastScrollY;
  const prevMode: HeaderScrollMode =
    prev.mode ?? (prev.hidden ? 'hidden' : prev.elevated ? 'compact' : 'top');
  const nearFooter = footerMargin > 0 && maxScroll > 260 && y >= maxScroll - footerMargin;

  // Always show full transparent State A at top of page
  if (y <= topThreshold) {
    return {
      mode: 'top',
      hidden: false,
      elevated: false,
      nearFooter: false,
      lastScrollY: y,
      downAccum: 0,
      upAccum: 0,
    };
  }

  // Keep visible (compact if scrolled) when menu is open, focused, or actively interacting
  if (options?.keepVisible) {
    return {
      mode: 'compact',
      hidden: false,
      elevated: true,
      nearFooter,
      lastScrollY: y,
      downAccum: 0,
      upAccum: 0,
    };
  }

  // Ignore tiny micro-jitter so trackpad/touch wobble never flickers the header
  if (Math.abs(delta) < jitterThreshold) {
    return {
      mode: prevMode,
      hidden: prevMode === 'hidden',
      elevated: prevMode === 'compact',
      nearFooter,
      lastScrollY: prev.lastScrollY,
      downAccum: prev.downAccum ?? 0,
      upAccum: prev.upAccum ?? 0,
    };
  }

  let downAccum = prev.downAccum ?? 0;
  let upAccum = prev.upAccum ?? 0;
  let nextMode: HeaderScrollMode = prevMode === 'top' ? 'compact' : prevMode;

  if (delta > 0) {
    // Scrolling down: accumulate downward travel and reset upward travel
    downAccum += delta;
    upAccum = 0;
    if (downAccum >= hideDownDelta) {
      nextMode = 'hidden';
    }
  } else {
    // Scrolling up: accumulate upward travel and reset downward travel
    upAccum += Math.abs(delta);
    downAccum = 0;
    if (upAccum >= showUpDelta) {
      nextMode = 'compact';
    }
  }

  return {
    mode: nextMode,
    hidden: nextMode === 'hidden',
    elevated: nextMode === 'compact',
    nearFooter,
    lastScrollY: y,
    downAccum,
    upAccum,
  };
}

/**
 * Smoothly updates persistent logo rotational velocity based on scroll delta
 * and continuous ambient rotation.
 */
export function stepLogoRotation(
  currentAngle: number,
  currentVelocity: number,
  scrollDelta: number,
  dtSeconds: number,
  baseSpeedDegPerSec = 4.2,
): { angle: number; velocity: number } {
  const dt = clamp(dtSeconds, 0, 0.08);
  const scrollImpulse = clamp(scrollDelta * 0.28, -90, 90);
  const targetVelocity = baseSpeedDegPerSec + scrollImpulse;
  const nextVelocity = lerp(currentVelocity, targetVelocity, 1 - Math.exp(-dt * 4.5));
  const angle = (currentAngle + nextVelocity * dt) % 360;
  return { angle: angle < 0 ? angle + 360 : angle, velocity: nextVelocity };
}

/**
 * Computes ASCII character index from normalized energy [0..1].
 */
export function pickAsciiGlyph(energy: number, ramp: string): string {
  if (!ramp.length) return ' ';
  const clamped = clamp(energy, 0, 1);
  const idx = Math.min(ramp.length - 1, Math.floor(clamped * ramp.length));
  return ramp[idx];
}

/**
 * Parses a browser pathname into the typed SCEPTIX route union.
 */
export function parseRoute(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'home' };
  if (clean === '/projects') return { name: 'projects' };
  if (clean.startsWith('/projects/')) {
    const slug = decodeURIComponent(clean.slice('/projects/'.length));
    if (slug && !slug.includes('/')) {
      return { name: 'project-detail', slug };
    }
  }
  if (clean === '/events') return { name: 'events' };
  if (clean === '/members') return { name: 'members' };
  if (clean === '/notes') return { name: 'notes' };
  if (clean === '/showcase') return { name: 'showcase' };
  if (clean === '/join') return { name: 'join' };
  return { name: 'home' };
}

export function routeToPath(route: RoutePath): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'projects':
      return '/projects';
    case 'project-detail':
      return `/projects/${encodeURIComponent(route.slug)}`;
    case 'events':
      return '/events';
    case 'members':
      return '/members';
    case 'notes':
      return '/notes';
    case 'showcase':
      return '/showcase';
    case 'join':
      return '/join';
  }
}

export function filterProjects<
  T extends { category: string; stack: string[]; name: string; tagline: string; repoName: string },
>(items: readonly T[], category: string, query: string): T[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesCat = category === 'All' || item.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.repoName.toLowerCase().includes(q) ||
      item.tagline.toLowerCase().includes(q) ||
      item.stack.some((s) => s.toLowerCase().includes(q))
    );
  });
}

export function filterEvents<
  T extends { timing: string; category: string; title: string; summary: string },
>(items: readonly T[], timing: string, category: string, query: string): T[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesTiming = timing === 'All' || item.timing === timing;
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesTiming || !matchesCategory) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });
}

export function filterMembers<
  T extends { group: string; domain: string; displayName: string; role: string },
>(items: readonly T[], group: string, query: string): T[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesGroup = group === 'All' || item.group === group;
    if (!matchesGroup) return false;
    if (!q) return true;
    return (
      item.displayName.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q)
    );
  });
}
