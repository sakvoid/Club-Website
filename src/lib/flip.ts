/**
 * Lightweight, zero-dependency FLIP (First-Last-Invert-Play) spatial animator.
 * Gives genuine physical element travel between layout modes (Wall <-> Roster,
 * Gallery <-> Index) without conflicting with React reconciliation or adding
 * heavyweight animation dependencies.
 */

export interface FlipSnapshot {
  rects: Map<string, DOMRect>;
}

export function captureFlipSnapshot(
  container: HTMLElement | null,
  selector = '[data-flip-id]',
): FlipSnapshot {
  const rects = new Map<string, DOMRect>();
  if (!container) return { rects };
  const attrKey = selector.match(/data-([a-z-]+)/i)?.[1];
  const datasetKey = attrKey
    ? attrKey.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())
    : 'flipId';
  const nodes = container.querySelectorAll<HTMLElement>(selector);
  nodes.forEach((node) => {
    const id = node.dataset[datasetKey];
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
  options: {
    duration?: number;
    easing?: string;
    stagger?: number;
    maxDelay?: number;
    selector?: string;
    fill?: FillMode;
  } = {},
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
    maxDelay = 180,
    selector = '[data-flip-id]',
    fill = 'both',
  } = options;

  const attrKey = selector.match(/data-([a-z-]+)/i)?.[1];
  const datasetKey = attrKey
    ? attrKey.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())
    : 'flipId';

  const nodes = container.querySelectorAll<HTMLElement>(selector);
  let animatedIdx = 0;

  nodes.forEach((node) => {
    const id = node.dataset[datasetKey];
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

    const delay = Math.min(animatedIdx * stagger, maxDelay);
    animatedIdx++;

    // Cancel any prior in-flight FLIP animation on this node so rapid toggles stay crisp
    node.getAnimations?.().forEach((anim) => {
      if ((anim as Animation & { id?: string }).id === 'sx-flip') {
        anim.cancel();
      }
    });

    // Use Web Animations API so inline styles & CSS hover transforms remain untouched
    const anim = node.animate(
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
        fill,
      },
    );
    anim.id = 'sx-flip';
  });
}
