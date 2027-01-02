import type { Project } from './types';
import { buildBranchDag, type BranchDagLayout, type DagLaneId, type DagNode } from './branchDag';

export interface GitRailSegment {
  id: string;
  laneId: DagLaneId;
  color: string;
  d: string;
  dashed?: boolean;
  /** Slugs whose presence lights up this rail during hover/focus */
  relatedSlugs: string[];
}

export interface GitLogRow {
  rowIndex: number;
  node: DagNode;
  project: Project;
  laneCol: number;
  cx: number;
  cy: number;
  color: string;
  dashed: boolean;
  /** Compact `git log --decorate` refs */
  refs: string[];
  /** Human ISO date string e.g. 2026-01-16 */
  isoDate: string;
  /** Vertical passing rails & local fork/merge segments inside this row cell */
  rails: GitRailSegment[];
  /** Direct parent commit SHAs shown in `git show` */
  parentShas: Array<{ slug: string; sha: string; repoName: string; branchName: string }>;
  /** Direct child commit SHAs shown in `git show` */
  childShas: Array<{ slug: string; sha: string; repoName: string; branchName: string }>;
}

export interface GitLogGraphLayout {
  dag: BranchDagLayout;
  rows: GitLogRow[];
  railWidth: number;
  rowHeight: number;
  colGap: number;
  colStartX: number;
  laneColors: Record<DagLaneId, string>;
  laneColumns: Array<{ laneId: DagLaneId; branchName: string; color: string; col: number }>;
}

const LANE_COLOR_MAP: Record<DagLaneId, string> = {
  main: 'var(--sx-foss)',
  release: 'var(--sx-foss-bright)',
  web: 'var(--sx-branch-web)',
  app: 'var(--sx-branch-app)',
  tooling: 'var(--sx-branch-tooling)',
  infra: 'var(--sx-branch-infra)',
  ai: 'var(--sx-branch-ai)',
};

const LANE_COL_PRIORITY: Record<DagLaneId, number> = {
  main: 0,
  release: 1,
  web: 2,
  app: 3,
  tooling: 4,
  infra: 5,
  ai: 6,
};

function curveVertical(x1: number, y1: number, x2: number, y2: number): string {
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}

/**
 * Transforms the pure chronological BranchDAG into a vertical IDE-grade
 * `git log --graph --all --decorate` layout (newest HEAD on top -> root on bottom).
 */
export function buildGitLogGraph(
  projects: readonly Project[],
  rowHeight = 60,
): GitLogGraphLayout {
  const dag = buildBranchDag(projects);
  const projectBySlug = new Map(projects.map((p) => [p.slug, p]));
  const nodeBySlug = new Map(dag.nodes.map((n) => [n.slug, n]));

  // Assign compact left-to-right column indices only to lanes present in `dag`
  const activeLaneIds = Array.from(new Set(dag.nodes.map((n) => n.laneId))).sort(
    (a, b) => LANE_COL_PRIORITY[a] - LANE_COL_PRIORITY[b],
  );
  // Ensure `main` always gets track 0 when present
  const colByLane = new Map<DagLaneId, number>();
  activeLaneIds.forEach((laneId, idx) => colByLane.set(laneId, idx));

  const laneColumns = activeLaneIds.map((laneId, col) => ({
    laneId,
    branchName: dag.lanes.find((l) => l.id === laneId)?.branchName ?? laneId,
    color: LANE_COLOR_MAP[laneId],
    col,
  }));

  const colGap = 15;
  const colStartX = 13;
  const railWidth = Math.max(46, colStartX * 2 + Math.max(0, activeLaneIds.length - 1) * colGap);
  const cy = rowHeight / 2;

  // Real Git logs display newest commits at top (row 0 = HEAD) down to root at bottom
  const newestFirst = [...dag.nodes].reverse();
  const rowIndexBySlug = new Map<string, number>();
  newestFirst.forEach((node, idx) => rowIndexBySlug.set(node.slug, idx));

  // Precompute vertical edges connecting every commit row -> its parent commit row(s)
  interface VerticalEdge {
    id: string;
    fromSlug: string;
    toSlug: string;
    fromRow: number;
    toRow: number;
    fromCol: number;
    toCol: number;
    laneId: DagLaneId;
    color: string;
    dashed: boolean;
  }

  const edges: VerticalEdge[] = [];
  newestFirst.forEach((child) => {
    const fromRow = rowIndexBySlug.get(child.slug)!;
    const fromCol = colByLane.get(child.laneId) ?? 0;

    child.parentSlugs.forEach((parentSlug) => {
      const parent = nodeBySlug.get(parentSlug);
      if (!parent) return;
      const toRow = rowIndexBySlug.get(parent.slug)!;
      if (toRow <= fromRow) return;
      const toCol = colByLane.get(parent.laneId) ?? 0;
      // Pick the branch color of the diverging side so merges/forks read naturally
      const edgeLane = child.laneId !== 'main' ? child.laneId : parent.laneId;
      edges.push({
        id: `${child.slug}->${parent.slug}`,
        fromSlug: child.slug,
        toSlug: parent.slug,
        fromRow,
        toRow,
        fromCol,
        toCol,
        laneId: edgeLane,
        color: LANE_COLOR_MAP[edgeLane],
        dashed: edgeLane === 'ai',
      });
    });
  });

  // Always keep a continuous vertical trunk rail connecting all commits on `main` if >= 2,
  // or from HEAD downward if non-main root needs visual continuity
  const mainColor = LANE_COLOR_MAP.main;
  const colX = (col: number) => colStartX + col * colGap;

  const rows: GitLogRow[] = newestFirst.map((node, rowIndex) => {
    const project = projectBySlug.get(node.slug)!;
    const laneCol = colByLane.get(node.laneId) ?? 0;
    const color = LANE_COLOR_MAP[node.laneId];
    const dashed = node.laneId === 'ai';
    const rails: GitRailSegment[] = [];

    // 1. Continuous passing edges that span strictly above -> below this row
    edges.forEach((edge) => {
      if (edge.fromRow < rowIndex && edge.toRow > rowIndex) {
        // Vertical pass-through lane uses the column closer to destination (parent track)
        const passCol = edge.fromCol === edge.toCol ? edge.fromCol : edge.toCol;
        const x = colX(passCol);
        rails.push({
          id: `pass-${edge.id}-r${rowIndex}`,
          laneId: edge.laneId,
          color: edge.color,
          d: `M ${x} 0 L ${x} ${rowHeight}`,
          dashed: edge.dashed,
          relatedSlugs: [edge.fromSlug, edge.toSlug],
        });
      }
    });

    // 2. Edges starting AT this commit row and going downward toward older parent rows
    edges.forEach((edge) => {
      if (edge.fromRow !== rowIndex) return;
      const sx = colX(edge.fromCol);
      const ex = colX(edge.toCol);
      const d =
        edge.fromCol === edge.toCol
          ? `M ${sx} ${cy} L ${sx} ${rowHeight}`
          : curveVertical(sx, cy, ex, rowHeight);
      rails.push({
        id: `out-${edge.id}`,
        laneId: edge.laneId,
        color: edge.color,
        d,
        dashed: edge.dashed,
        relatedSlugs: [edge.fromSlug, edge.toSlug],
      });
    });

    // 3. Edges arriving AT this commit row from newer child rows above
    edges.forEach((edge) => {
      if (edge.toRow !== rowIndex) return;
      const tx = colX(edge.toCol);
      rails.push({
        id: `in-${edge.id}`,
        laneId: edge.laneId,
        color: edge.color,
        d: `M ${tx} 0 L ${tx} ${cy}`,
        dashed: edge.dashed,
        relatedSlugs: [edge.fromSlug, edge.toSlug],
      });
    });

    // Keep track 0 (`main`) subtle backbone line if HEAD is on main and root isn't reached yet
    if (
      colByLane.has('main') &&
      rowIndex > 0 &&
      rowIndex < newestFirst.length - 1 &&
      !rails.some((r) => r.laneId === 'main') &&
      edges.some((e) => e.fromRow < rowIndex && e.toRow > rowIndex && e.fromCol === 0)
    ) {
      rails.unshift({
        id: `main-backbone-r${rowIndex}`,
        laneId: 'main',
        color: mainColor,
        d: `M ${colX(0)} 0 L ${colX(0)} ${rowHeight}`,
        relatedSlugs: [],
      });
    }

    const refs: string[] = [];
    if (node.slug === dag.headSlug) {
      refs.push(`HEAD -> ${node.branchName}`);
    } else if (
      node.laneId !== 'main' &&
      newestFirst.find((n) => n.laneId === node.laneId)?.slug === node.slug
    ) {
      refs.push(node.branchName);
    }
    if (node.tag && node.tag !== 'HEAD') {
      refs.push(`tag: ${node.tag}`);
    }

    const parentShas = node.parentSlugs
      .map((ps) => nodeBySlug.get(ps))
      .filter((n): n is DagNode => Boolean(n))
      .map((n) => ({
        slug: n.slug,
        sha: n.sha,
        repoName: n.repoName,
        branchName: n.branchName,
      }));

    const childShas = node.childSlugs
      .map((cs) => nodeBySlug.get(cs))
      .filter((n): n is DagNode => Boolean(n))
      .map((n) => ({
        slug: n.slug,
        sha: n.sha,
        repoName: n.repoName,
        branchName: n.branchName,
      }));

    return {
      rowIndex,
      node,
      project,
      laneCol,
      cx: colX(laneCol),
      cy,
      color,
      dashed,
      refs,
      isoDate: project.createdDate ?? `${node.year}-01-01`,
      rails,
      parentShas,
      childShas,
    };
  });

  return {
    dag,
    rows,
    railWidth,
    rowHeight,
    colGap,
    colStartX,
    laneColors: LANE_COLOR_MAP,
    laneColumns,
  };
}
