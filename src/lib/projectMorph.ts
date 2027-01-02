/**
 * Tracks which project slug is actively participating in a shared-element
 * View Transition between /projects and /projects/<slug> so two DOM nodes
 * never share the same view-transition-name at once.
 */

let activeMorphSlug: string | null = null;
let morphTimer: number | null = null;

export function setActiveMorphSlug(slug: string | null): void {
  activeMorphSlug = slug;
  if (typeof window !== 'undefined') {
    if (morphTimer !== null) {
      window.clearTimeout(morphTimer);
      morphTimer = null;
    }
    if (slug) {
      morphTimer = window.setTimeout(() => {
        activeMorphSlug = null;
        morphTimer = null;
      }, 900);
    }
  }
}

export function getActiveMorphSlug(): string | null {
  return activeMorphSlug;
}

export function isProjectRoutePair(fromPath: string, toPath: string): boolean {
  const fromBase = fromPath.split('?')[0].replace(/\/+$/, '') || '/';
  const toBase = toPath.split('?')[0].replace(/\/+$/, '') || '/';
  const fromIsList = fromBase === '/projects';
  const toIsList = toBase === '/projects';
  const fromIsDetail = fromBase.startsWith('/projects/');
  const toIsDetail = toBase.startsWith('/projects/');
  return (fromIsList && toIsDetail) || (fromIsDetail && toIsList);
}
