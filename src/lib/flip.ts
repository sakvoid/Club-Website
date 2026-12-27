/**
 * Lightweight, zero-dependency FLIP (First-Last-Invert-Play) spatial animator.
 * Gives genuine physical element travel between layout modes (Wall <-> Roster,
 * Gallery <-> Index) without conflicting with React reconciliation or adding
 * heavyweight animation dependencies.
 */

export interface FlipSnapshot {
  rects: Map<string, DOMRect>;
}

export function captureFlipSnapshot(container: HTMLElement | null): FlipSnapshot {
  const rects = new Map<string, DOMRect>();
  if (!container) return { rects };
  const nodes = container.querySelectorAll<HTMLElement>('[data-flip-id]');
  nodes.forEach((node) => {
    const id = node.dataset.flipId;
    if (!id) return;
    const rect = node.getBoundingClientRect();
    // Skip hidden/collapsed elements
    if (rect.width === 0 && rect.height === 0) return;
    rects.set(id, rect);
  });
  return { rects };
}

export function playFlipAnimation(
  container: HTMLElement | null,
  snapshot: FlipSnapshot,
  options: { duration?: number; easing?: string; stagger?: number } = {},
): void {
  if (!container || snapshot.rects.size === 0) return;
  if (
    typeof window === 'undefined' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const {
    duration = 560,
    easing = 'cubic-bezier(0.22, 1, 0.36, 1)',
    stagger = 14,
  } = options;

  const nodes = container.querySelectorAll<HTMLElement>('[data-flip-id]');
  let animatedIdx = 0;

  nodes.forEach((node) => {
    const id = node.dataset.flipId;
    if (!id) return;
    const first = snapshot.rects.get(id);
    if (!first) return;
    const last = node.getBoundingClientRect();
    if (last.width === 0 && last.height === 0) return;

    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const sx = first.width / Math.max(1, last.width);
    const sy = first.height / Math.max(1, last.height);

    // Skip negligible movements
    if (
      Math.abs(dx) < 1.5 &&
      Math.abs(dy) < 1.5 &&
      Math.abs(sx - 1) < 0.03 &&
      Math.abs(sy - 1) < 0.03
    ) {
      return;
    }

    const delay = Math.min(animatedIdx * stagger, 180);
    animatedIdx++;

    // Use Web Animations API so inline styles & CSS hover transforms remain untouched
    node.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
        },
        {
          transformOrigin: 'top left',
          transform: 'translate3d(0, 0, 0) scale(1, 1)',
        },
      ],
      {
        duration,
        delay,
        easing,
        fill: 'both',
      },
    );
  });
}
