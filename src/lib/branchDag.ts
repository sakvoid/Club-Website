import type { Project } from './types';
import { formatProjectCreatedDate, getProjectYear } from './projectsArchive';

export type DagLaneId = 'main' | 'release' | 'web' | 'app' | 'tooling' | 'infra' | 'ai';

export interface DagLane {
  id: DagLaneId;
  branchName: string;
  label: string;
  y: number;
  rowIndex: number;
  /** Semantic stroke color token friendly to both dark and light modes */
  accentVar: string;
  dash?: string;
}

export interface DagNode {
  id: string;
  slug: string;
  name: string;
  repoName: string;
  sha: string;
  category: string;
  status: Project['status'];
  featured: boolean;
  year: string;
  createdDateLabel: string;
  timestamp: number;
  laneId: DagLaneId;
  branchName: string;
  x: number;
  y: number;
  commitIndex: number;
  nodeKind: 'commit' | 'merge' | 'head';
  isActiveTip: boolean;
  /** Slugs directly connected as parent/child/merge lineage */
  parentSlugs: string[];
  childSlugs: string[];
  /** Human-readable relationship note for the commit inspector */
  lineageNote: string;
  /** Optional Git tag rendered directly above the node */
  tag?: string;
  /** Stack items for quick filtering & shared-stack discovery */
  stack: string[];
  /** Optional anchor position on main where this node forked from */
  forkFrom?: { x: number; y: number };
  /** Optional target position on main where this branch merged into */
  mergeInto?: { x: number; y: number; tag?: string };
}

export interface DagEdge {
  id: string;
  kind: 'main' | 'fork' | 'branch' | 'merge' | 'ecosystem' | 'active-tail';
  laneId: DagLaneId;
  fromSlug?: string;
  toSlug?: string;
  d: string;
  stroke: string;
  dashed?: boolean;
  /** Earliest commit index at which this edge appears during history replay */
  revealStep: number;
}

export interface DagYearBand {
  year: string;
  x: number;
  width: number;
  labelX: number;
}

export interface BranchDagLayout {
  width: number;
  height: number;
  mainY: number;
  lanes: DagLane[];
  nodes: DagNode[];
  edges: DagEdge[];
  yearBands: DagYearBand[];
  headSlug: string | null;
}

interface LaneMeta {
  branchName: string;
  label: string;
  order: number;
  accentVar: string;
  dash?: string;
}

const LANE_REGISTRY: Record<DagLaneId, LaneMeta> = {
  main: {
    branchName: 'main',
    label: 'main · production',
    order: 0,
    accentVar: 'var(--sx-foss)',
  },
  release: {
    branchName: 'release/htf-2.0',
    label: 'release/htf-2.0',
    order: 1,
    accentVar: 'var(--sx-foss)',
  },
  web: {
    branchName: 'feat/web',
    label: 'feat/web',
    order: 2,
    accentVar: 'var(--sx-branch-web)',
  },
  app: {
    branchName: 'feat/mobile-ops',
    label: 'feat/mobile-ops',
    order: 3,
    accentVar: 'var(--sx-branch-app)',
  },
  tooling: {
    branchName: 'feat/tooling',
    label: 'feat/tooling',
    order: 4,
    accentVar: 'var(--sx-branch-tooling)',
  },
  infra: {
    branchName: 'infra/services',
    label: 'infra/services',
    order: 5,
    accentVar: 'var(--sx-branch-infra)',
  },
  ai: {
    branchName: 'exp/ai-lab',
    label: 'exp/ai-lab',
    order: 6,
    accentVar: 'var(--sx-branch-ai)',
    dash: '5 4',
  },
};

/**
 * Deterministic short Git SHA derived from project slug + createdDate
 * so commits have authentic, stable identifiers across reloads and tests.
 */
export function computeShortSha(slug: string, seed = ''): string {
  const input = `${slug}@${seed}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

function parseTimestamp(project: Pick<Project, 'createdDate' | 'year'>): number {
  if (project.createdDate) {
    const match = project.createdDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const parsed = Date.parse(project.createdDate);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const yr = Number(getProjectYear(project));
  return Number.isFinite(yr) && yr > 0 ? Date.UTC(yr, 0, 1) : 0;
}

/**
 * Maps each project logically to its authentic Git branch lane.
 * HackToFuture ecosystem projects share the release/htf-2.0 lineage
 * unless they live on a dedicated mobile track that merges into it.
 */
export function assignProjectLane(project: Pick<Project, 'slug' | 'repoName' | 'category' | 'featured'>): DagLaneId {
  const slug = project.slug.toLowerCase();
  const repo = project.repoName.toLowerCase();

  if (slug === 'sceptix-website-next') return 'main';
  if (slug === 'hacktofuture-website' || repo === 'hacktofuture') return 'release';
  if (slug === 'htf-jury-webapp') return 'release';
  if (slug === 'htf-volunteer-app') return 'app';

  switch (project.category) {
    case 'Events':
      return 'release';
    case 'App':
      return 'app';
    case 'Tooling':
      return 'tooling';
    case 'Infrastructure':
      return 'infra';
    case 'AI':
      return 'ai';
    case 'Web':
    default:
      return 'web';
  }
}

/**
 * Defines curated, factual lineage relationships grounded in SCEPTIX's real repo history
 * (HackToFuture 2.0 release train, vNext platform integrating earlier tools, etc.).
 */
function buildLineageMap(presentSlugs: Set<string>): Record<
  string,
  { parents: string[]; note: string; tag?: string }
> {
  const raw: Record<string, { parents: string[]; note: string; tag?: string }> = {
    'sjec-placement-repository': {
      parents: [],
      note: 'Initial campus web archive establishing SCEPTIX public documentation patterns.',
      tag: 'v1.0',
    },
    'tree-geotag': {
      parents: ['sjec-placement-repository'],
      note: 'Branched into field-ready web geolocation tooling for campus eco initiatives.',
    },
    'htf-volunteer-app': {
      parents: ['tree-geotag'],
      note: 'Dedicated mobile check-in companion forked for HackToFuture 2.0 floor ops.',
    },
    'htf-jury-webapp': {
      parents: ['htf-volunteer-app'],
      note: 'Real-time scoring console added to the HackToFuture 2.0 release branch.',
    },
    'hacktofuture-website': {
      parents: ['htf-jury-webapp', 'htf-volunteer-app'],
      note: 'Flagship portal merging Volunteer App & Jury WebApp into the HTF 2.0 release.',
      tag: 'v2.0 · HTF',
    },
    'sceptix-url': {
      parents: ['hacktofuture-website'],
      note: 'Lightweight URL shortener forked to power clean sceptix.in event links.',
    },
    hisho: {
      parents: ['sceptix-url'],
      note: 'Active experimental AI secretary branch automating club coordination.',
      tag: 'active',
    },
    'sceptix-website-next': {
      parents: ['hacktofuture-website', 'sceptix-url', 'sjec-placement-repository'],
      note: 'Unifies portal motion, short-link routing, and archive craft on main HEAD.',
      tag: 'HEAD',
    },
  };

  const filtered: Record<string, { parents: string[]; note: string; tag?: string }> = {};
  for (const [slug, entry] of Object.entries(raw)) {
    if (!presentSlugs.has(slug)) continue;
    filtered[slug] = {
      parents: entry.parents.filter((p) => presentSlugs.has(p)),
      note: entry.note,
      tag: entry.tag,
    };
  }
  return filtered;
}

function makeCubicCurve(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(28, Math.abs(x2 - x1) * 0.52);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/**
 * Pure DAG layout engine turning published projects into a true chronological
 * Git branch & merge topology with zero hard-coded straight-line limitations.
 */
export function buildBranchDag(projects: readonly Project[]): BranchDagLayout {
  if (projects.length === 0) {
    return {
      width: 960,
      height: 280,
      mainY: 110,
      lanes: [],
      nodes: [],
      edges: [],
      yearBands: [],
      headSlug: null,
    };
  }

  // Chronological order (oldest -> newest) so the graph reads naturally left to right
  const sorted = [...projects].sort((a, b) => {
    const diff = parseTimestamp(a) - parseTimestamp(b);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });

  const presentSlugs = new Set(sorted.map((p) => p.slug));
  const lineageMap = buildLineageMap(presentSlugs);

  // Determine which lanes are actually used (always keep 'main' spine)
  const usedLaneIds = new Set<DagLaneId>(['main']);
  const projLane = new Map<string, DagLaneId>();
  for (const p of sorted) {
    const laneId = assignProjectLane(p);
    usedLaneIds.add(laneId);
    projLane.set(p.slug, laneId);
  }

  // Order active lanes top-to-bottom starting with main, then release, then feature/infra/ai
  const orderedLaneIds = Array.from(usedLaneIds).sort(
    (a, b) => LANE_REGISTRY[a].order - LANE_REGISTRY[b].order,
  );

  const labelPadLeft = 148;
  const padRight = 96;
  const topMargin = 66;
  const rowGap = 76;
  const bottomMargin = 66;

  // Dynamic horizontal spacing guarantees zero text collisions even on many projects
  const minStep = 146;
  const plotWidth = Math.max(760, sorted.length * minStep);
  const width = labelPadLeft + plotWidth + padRight;
  const height = topMargin + Math.max(1, orderedLaneIds.length - 1) * rowGap + bottomMargin;

  const lanes: DagLane[] = orderedLaneIds.map((id, rowIndex) => {
    const meta = LANE_REGISTRY[id];
    return {
      id,
      branchName: meta.branchName,
      label: meta.label,
      rowIndex,
      y: topMargin + rowIndex * rowGap,
      accentVar: meta.accentVar,
      dash: meta.dash,
    };
  });

  const laneById = new Map<DagLaneId, DagLane>(lanes.map((l) => [l.id, l]));
  const mainY = laneById.get('main')!.y;

  // Compute chronological X positions with guaranteed minimum horizontal clearance
  const xStart = labelPadLeft + 52;
  const xEnd = labelPadLeft + plotWidth - 52;
  const stepX = sorted.length === 1 ? 0 : (xEnd - xStart) / (sorted.length - 1);

  const nodes: DagNode[] = [];
  const nodeBySlug = new Map<string, DagNode>();
  const headProj = sorted[sorted.length - 1];

  sorted.forEach((p, idx) => {
    const laneId = projLane.get(p.slug) ?? 'web';
    const lane = laneById.get(laneId)!;
    const x = sorted.length === 1 ? Math.round((xStart + xEnd) / 2) : Math.round(xStart + idx * stepX);
    const lineage = lineageMap[p.slug];
    const isHead = p.slug === headProj.slug;
    const isMerge =
      p.slug === 'hacktofuture-website' ||
      p.slug === 'sceptix-website-next' ||
      (lineage?.parents.length ?? 0) >= 2;

    const node: DagNode = {
      id: p.id,
      slug: p.slug,
      name: p.name,
      repoName: p.repoName,
      sha: computeShortSha(p.slug, p.createdDate ?? p.year),
      category: p.category,
      status: p.status,
      featured: p.featured,
      year: getProjectYear(p),
      createdDateLabel: formatProjectCreatedDate(p.createdDate, p.year),
      timestamp: parseTimestamp(p),
      laneId,
      branchName: lane.branchName,
      x,
      y: lane.y,
      commitIndex: idx,
      nodeKind: isHead ? 'head' : isMerge ? 'merge' : 'commit',
      isActiveTip: p.status === 'Active' && (isHead || p.slug === 'hisho'),
      parentSlugs: lineage?.parents ?? (idx > 0 ? [sorted[idx - 1].slug] : []),
      childSlugs: [],
      lineageNote: lineage?.note ?? `Shipped on ${lane.branchName} (${getProjectYear(p)}).`,
      tag: isHead ? 'HEAD' : lineage?.tag,
      stack: p.stack,
    };
    nodes.push(node);
    nodeBySlug.set(node.slug, node);
  });

  // Populate reciprocal childSlugs from resolved parentSlugs
  for (const node of nodes) {
    for (const parentSlug of node.parentSlugs) {
      const parent = nodeBySlug.get(parentSlug);
      if (parent && !parent.childSlugs.includes(node.slug)) {
        parent.childSlugs.push(node.slug);
      }
    }
  }

  // Year epoch bands along the X axis
  const yearGroups = new Map<string, { minX: number; maxX: number }>();
  for (const node of nodes) {
    const g = yearGroups.get(node.year);
    if (!g) yearGroups.set(node.year, { minX: node.x, maxX: node.x });
    else {
      g.minX = Math.min(g.minX, node.x);
      g.maxX = Math.max(g.maxX, node.x);
    }
  }
  const yearEntries = Array.from(yearGroups.entries()).sort((a, b) => Number(a[0]) - Number(b[0]));
  const halfGap = Math.max(46, stepX * 0.5);
  const yearBands: DagYearBand[] = yearEntries.map(([year, range], idx) => {
    const prevRange = idx > 0 ? yearEntries[idx - 1][1] : null;
    const nextRange = idx < yearEntries.length - 1 ? yearEntries[idx + 1][1] : null;
    const left = prevRange ? (prevRange.maxX + range.minX) / 2 : labelPadLeft;
    const right = nextRange ? (range.maxX + nextRange.minX) / 2 : width - 24;
    return {
      year,
      x: Math.round(left),
      width: Math.max(60, Math.round(right - left)),
      labelX: Math.round(left + Math.max(18, Math.min(28, halfGap * 0.35))),
    };
  });

  const edges: DagEdge[] = [];

  // 1. Continuous main production spine from origin to HEAD + active tail
  const originX = labelPadLeft + 8;
  const tailX = width - 42;
  edges.push({
    id: 'main-spine',
    kind: 'main',
    laneId: 'main',
    d: `M ${originX} ${mainY} L ${tailX} ${mainY}`,
    stroke: 'var(--sx-foss)',
    revealStep: 0,
  });

  // 2. Group nodes by non-main lane to draw authentic forks, horizontal runs, and merges
  for (const lane of lanes) {
    if (lane.id === 'main') continue;
    const laneNodes = nodes.filter((n) => n.laneId === lane.id);
    if (laneNodes.length === 0) continue;

    const first = laneNodes[0];
    const last = laneNodes[laneNodes.length - 1];

    // Fork smoothly off main slightly before the first commit on this lane
    const forkStartX = Math.max(originX + 12, first.x - Math.min(72, Math.max(44, stepX * 0.45)));
    first.forkFrom = { x: forkStartX, y: mainY };
    edges.push({
      id: `fork-${lane.id}`,
      kind: 'fork',
      laneId: lane.id,
      toSlug: first.slug,
      d: makeCubicCurve(forkStartX, mainY, first.x, lane.y),
      stroke: lane.accentVar,
      dashed: Boolean(lane.dash),
      revealStep: first.commitIndex,
    });

    // Horizontal segment connecting sequential commits on the same lane
    for (let i = 0; i < laneNodes.length - 1; i++) {
      const a = laneNodes[i];
      const b = laneNodes[i + 1];
      edges.push({
        id: `seg-${a.slug}-${b.slug}`,
        kind: 'branch',
        laneId: lane.id,
        fromSlug: a.slug,
        toSlug: b.slug,
        d: `M ${a.x} ${lane.y} L ${b.x} ${lane.y}`,
        stroke: lane.accentVar,
        dashed: Boolean(lane.dash),
        revealStep: b.commitIndex,
      });
    }

    // Active unmerged branch tail vs clean merge back to main
    if (last.isActiveTip) {
      edges.push({
        id: `tail-${lane.id}`,
        kind: 'active-tail',
        laneId: lane.id,
        fromSlug: last.slug,
        d: `M ${last.x} ${lane.y} L ${tailX} ${lane.y}`,
        stroke: lane.accentVar,
        dashed: true,
        revealStep: last.commitIndex,
      });
    } else {
      const mergeX = Math.min(tailX - 18, last.x + Math.min(76, Math.max(46, stepX * 0.48)));
      last.mergeInto = { x: mergeX, y: mainY, tag: lane.id === 'release' ? 'merge v2.0' : undefined };
      edges.push({
        id: `merge-${lane.id}`,
        kind: 'merge',
        laneId: lane.id,
        fromSlug: last.slug,
        d: makeCubicCurve(last.x, lane.y, mergeX, mainY),
        stroke: lane.accentVar,
        dashed: Boolean(lane.dash),
        revealStep: last.commitIndex,
      });
    }
  }

  // 3. Explicit cross-branch ecosystem / merge dependency arcs (e.g. Volunteer App -> HTF Portal -> vNext)
  for (const node of nodes) {
    for (const parentSlug of node.parentSlugs) {
      const parent = nodeBySlug.get(parentSlug);
      if (!parent) continue;
      if (parent.laneId === node.laneId) continue;
      // Only draw prominent cross-lane arcs for true ecosystem merges/integrations
      const isCuratedEcosystem =
        (parent.slug === 'htf-volunteer-app' && node.slug === 'hacktofuture-website') ||
        (parent.slug === 'htf-jury-webapp' && node.slug === 'hacktofuture-website') ||
        (parent.slug === 'hacktofuture-website' && node.slug === 'sceptix-website-next') ||
        (parent.slug === 'sceptix-url' && node.slug === 'sceptix-website-next');
      if (!isCuratedEcosystem) continue;
      edges.push({
        id: `eco-${parent.slug}-${node.slug}`,
        kind: 'ecosystem',
        laneId: node.laneId,
        fromSlug: parent.slug,
        toSlug: node.slug,
        d: makeCubicCurve(parent.x, parent.y, node.x, node.y),
        stroke: 'var(--sx-foss)',
        dashed: true,
        revealStep: Math.max(parent.commitIndex, node.commitIndex),
      });
    }
  }

  return {
    width,
    height,
    mainY,
    lanes,
    nodes,
    edges,
    yearBands,
    headSlug: headProj.slug,
  };
}

/**
 * Returns the full connected lineage (node + parents + children) for hover/focus highlighting.
 */
export function getLineageSlugSet(dag: BranchDagLayout, slug: string | null): Set<string> {
  const result = new Set<string>();
  if (!slug) return result;
  const target = dag.nodes.find((n) => n.slug === slug);
  if (!target) return result;
  result.add(target.slug);
  target.parentSlugs.forEach((s) => result.add(s));
  target.childSlugs.forEach((s) => result.add(s));
  return result;
}
