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

export interface HeaderVisibilityState {
  hidden: boolean;
  elevated: boolean;
  nearFooter: boolean;
  lastScrollY: number;
}

export function computeHeaderVisibility(
  prev: HeaderVisibilityState,
  scrollY: number,
  viewportHeight: number,
  documentHeight: number,
  options?: { topThreshold?: number; deltaThreshold?: number; footerMargin?: number },
): HeaderVisibilityState {
  const topThreshold = options?.topThreshold ?? 64;
  const deltaThreshold = options?.deltaThreshold ?? 12;
  const footerMargin = options?.footerMargin ?? 180;

  const y = Math.max(0, scrollY);
  const delta = y - prev.lastScrollY;
  const maxScroll = Math.max(0, documentHeight - viewportHeight);
  const nearFooter = maxScroll > 260 && y >= maxScroll - footerMargin;
  const elevated = y > 24;

  if (y <= topThreshold) {
    return { hidden: false, elevated, nearFooter: false, lastScrollY: y };
  }

  if (nearFooter) {
    return { hidden: true, elevated, nearFooter: true, lastScrollY: y };
  }

  if (Math.abs(delta) < deltaThreshold) {
    return { ...prev, elevated, nearFooter, lastScrollY: prev.lastScrollY };
  }

  return {
    hidden: delta > 0,
    elevated,
    nearFooter: false,
    lastScrollY: y,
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
