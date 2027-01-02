import type { Project } from './types';

export interface MatrixNode {
  id: string;
  kind: 'project' | 'tech';
  label: string;
  x: number;
  y: number;
  slug?: string;
  category?: string;
  year?: string;
  degree: number;
}

export interface MatrixEdge {
  id: string;
  from: string;
  to: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  techLabel: string;
}

export interface MatrixGraphLayout {
  width: number;
  height: number;
  nodes: MatrixNode[];
  edges: MatrixEdge[];
  techTags: string[];
}

/**
 * Pure orbital constellation layout connecting Projects (inner ring) to
 * shared Tech Stack nodes (outer ring) so visitors can explore dependencies
 * across the entire open-source archive.
 */
export function buildTechConstellation(
  projects: Project[],
  width = 960,
  height = 520,
): MatrixGraphLayout {
  const cx = width / 2;
  const cy = height / 2;

  const techCounts = new Map<string, number>();
  for (const p of projects) {
    for (const tech of p.stack) {
      techCounts.set(tech, (techCounts.get(tech) ?? 0) + 1);
    }
  }

  // Keep tech nodes crisp and readable by prioritizing shared stacks (then first few unique ones)
  const techEntries = Array.from(techCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 14);

  const techSet = new Set(techEntries.map(([t]) => t));
  const nodes: MatrixNode[] = [];
  const nodeMap = new Map<string, MatrixNode>();

  const innerRx = Math.min(width * 0.195, 184);
  const innerRy = Math.min(height * 0.215, 110);

  projects.forEach((p, idx) => {
    const angle = (idx / Math.max(1, projects.length)) * Math.PI * 2 - Math.PI / 2;
    const node: MatrixNode = {
      id: `proj:${p.slug}`,
      kind: 'project',
      label: p.repoName,
      slug: p.slug,
      category: p.category,
      year: p.year,
      x: Number((cx + Math.cos(angle) * innerRx).toFixed(1)),
      y: Number((cy + Math.sin(angle) * innerRy).toFixed(1)),
      degree: p.stack.filter((t) => techSet.has(t)).length,
    };
    nodes.push(node);
    nodeMap.set(node.id, node);
  });

  const outerRx = Math.min(width * 0.33, 316);
  const outerRy = Math.min(height * 0.375, 194);

  techEntries.forEach(([tech, count], idx) => {
    const angle = (idx / Math.max(1, techEntries.length)) * Math.PI * 2 - Math.PI / 2;
    const node: MatrixNode = {
      id: `tech:${tech}`,
      kind: 'tech',
      label: tech,
      x: Number((cx + Math.cos(angle) * outerRx).toFixed(1)),
      y: Number((cy + Math.sin(angle) * outerRy).toFixed(1)),
      degree: count,
    };
    nodes.push(node);
    nodeMap.set(node.id, node);
  });

  const edges: MatrixEdge[] = [];
  for (const p of projects) {
    const pNode = nodeMap.get(`proj:${p.slug}`);
    if (!pNode) continue;
    for (const tech of p.stack) {
      if (!techSet.has(tech)) continue;
      const tNode = nodeMap.get(`tech:${tech}`);
      if (!tNode) continue;
      edges.push({
        id: `${pNode.id}->${tNode.id}`,
        from: pNode.id,
        to: tNode.id,
        x1: pNode.x,
        y1: pNode.y,
        x2: tNode.x,
        y2: tNode.y,
        techLabel: tech,
      });
    }
  }

  return {
    width,
    height,
    nodes,
    edges,
    techTags: techEntries.map(([t]) => t),
  };
}

/**
 * Returns the set of node IDs directly connected to a focused node (including itself).
 */
export function getConnectedNodeIds(
  edges: MatrixEdge[],
  focusId: string | null,
): Set<string> {
  const connected = new Set<string>();
  if (!focusId) return connected;
  connected.add(focusId);
  for (const edge of edges) {
    if (edge.from === focusId) connected.add(edge.to);
    else if (edge.to === focusId) connected.add(edge.from);
  }
  return connected;
}
