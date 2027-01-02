import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  GitBranch,
  Minus,
  Network,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type { Project } from '../../lib/types';
import { buildTechConstellation, getConnectedNodeIds } from '../../lib/repoGraph';
import { getLineageSlugSet } from '../../lib/branchDag';
import { buildGitLogGraph } from '../../lib/gitLogGraph';
import {
  formatProjectCreatedDate,
  getProjectExternalLinks,
  getProjectYear,
} from '../../lib/projectsArchive';
import { PixelButton, PixelLink } from '../ui/PixelButton';

interface ProjectGraphProps {
  projects: Project[];
  onOpenProject: (slug: string) => void;
}

type GraphMode = 'branches' | 'matrix';

/**
 * Minimal Repository Graph:
 * - BRANCHES: Clean vertical Git branch rails + repo name + year with a calm inspector
 * - MATRIX: Clean orbital constellation (Projects <-> Tech Stack) with compact zoom controls
 * Both inspectors display strictly the required details: name, summary, stack, status,
 * created date, and conditional GitHub / Live Demo links.
 */
export const ProjectGraph: React.FC<ProjectGraphProps> = ({ projects, onOpenProject }) => {
  const [graphMode, setGraphMode] = useState<GraphMode>('branches');
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Matrix zoom/pan state
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  const gitLog = useMemo(() => buildGitLogGraph(projects, 52), [projects]);
  const constellation = useMemo(
    () => buildTechConstellation(projects, 960, 520),
    [projects],
  );

  useEffect(() => {
    if (gitLog.rows.length === 0) return;
    if (!gitLog.rows.some((r) => r.node.slug === selectedSlug)) {
      setSelectedSlug(gitLog.dag.headSlug ?? gitLog.rows[0].node.slug);
    }
  }, [gitLog, selectedSlug]);

  const activeFocusSlug = hoveredSlug ?? (selectedSlug || gitLog.dag.headSlug);
  const lineageSlugs = useMemo(
    () => getLineageSlugSet(gitLog.dag, activeFocusSlug),
    [gitLog.dag, activeFocusSlug],
  );

  const selectedRow =
    gitLog.rows.find((r) => r.node.slug === selectedSlug) ?? gitLog.rows[0] ?? null;
  const selectedProject = selectedRow?.project ?? null;
  const selectedLinks = selectedProject ? getProjectExternalLinks(selectedProject) : null;
  const selectedCreatedLabel = selectedProject
    ? formatProjectCreatedDate(selectedProject.createdDate, selectedProject.year)
    : '';

  const activeMatrixFocus = hoveredId ?? (selectedSlug ? `proj:${selectedSlug}` : null);
  const connectedIds = useMemo(
    () => getConnectedNodeIds(constellation.edges, activeMatrixFocus),
    [constellation.edges, activeMatrixFocus],
  );

  const resetView = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const stepSelection = (delta: number) => {
    const ordered = graphMode === 'branches' ? gitLog.rows.map((r) => r.node.slug) : projects.map((p) => p.slug);
    if (ordered.length === 0) return;
    const idx = Math.max(0, ordered.indexOf(selectedSlug));
    setSelectedSlug(ordered[(idx + delta + ordered.length) % ordered.length]);
  };

  return (
    <div
      className="mt-8 space-y-5"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === 'INPUT') return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          stepSelection(1);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          stepSelection(-1);
        } else if (e.key === 'Enter' && selectedProject) {
          onOpenProject(selectedProject.slug);
        }
      }}
    >
      {/* Single Minimal Mode Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div
          className="inline-flex border border-[var(--sx-border)] bg-[var(--sx-bg)] font-mono-tech"
          role="group"
          aria-label="Graph layout mode"
        >
          {(
            [
              { id: 'branches', label: 'Branches', Icon: GitBranch },
              { id: 'matrix', label: 'Matrix', Icon: Network },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = graphMode === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`graph-mode-${id}`}
                aria-pressed={active}
                onClick={() => {
                  setGraphMode(id);
                  resetView();
                }}
                className={`min-h-[36px] px-3.5 inline-flex items-center gap-1.5 uppercase tracking-[0.12em] text-[10px] whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)] font-medium'
                    : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {graphMode === 'branches' ? (
        /* BRANCHES: Clean Minimal Vertical Git Graph + Essential Project Details */
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] border border-[var(--sx-border)] bg-[var(--sx-bg)]">
          {/* Left Pane: Vertical Branch Graph */}
          <div className="min-w-0 lg:border-r border-[var(--sx-border)]">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 border-b border-[var(--sx-border)] bg-[var(--sx-surface)] font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[var(--sx-muted)]">
              <div style={{ width: gitLog.railWidth }} className="shrink-0">
                Graph
              </div>
              <div>Project</div>
              <div className="text-right">Year</div>
            </div>

            <div role="list" aria-label="Project branch history">
              {gitLog.rows.map((row) => {
                const isSelected = row.node.slug === selectedSlug;
                const isHovered = row.node.slug === hoveredSlug;
                const isInLineage = lineageSlugs.has(row.node.slug);
                const explicitHover = Boolean(hoveredSlug);
                const rowOpacity = explicitHover && !isInLineage ? 0.4 : 1;
                const primaryRef = row.refs.find((r) => !r.startsWith('tag:')) ?? null;
                const yearLabel = getProjectYear(row.project);

                return (
                  <div
                    key={row.node.id}
                    role="listitem"
                    data-testid="git-log-row"
                    data-node={row.node.slug}
                    data-dag-sha={row.node.sha}
                    onMouseEnter={() => setHoveredSlug(row.node.slug)}
                    onMouseLeave={() => setHoveredSlug(null)}
                    onClick={() => setSelectedSlug(row.node.slug)}
                    onDoubleClick={() => onOpenProject(row.node.slug)}
                    style={{ opacity: rowOpacity, height: gitLog.rowHeight }}
                    className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 border-b border-[var(--sx-border)] last:border-b-0 cursor-pointer transition-colors overflow-hidden ${
                      isSelected
                        ? 'bg-[var(--sx-foss-soft)]'
                        : isHovered
                          ? 'bg-[var(--sx-surface)]'
                          : 'bg-[var(--sx-bg)]'
                    }`}
                  >
                    <div
                      style={{ width: gitLog.railWidth, height: gitLog.rowHeight }}
                      className="shrink-0 relative"
                      aria-hidden="true"
                    >
                      <svg
                        width={gitLog.railWidth}
                        height={gitLog.rowHeight}
                        viewBox={`0 0 ${gitLog.railWidth} ${gitLog.rowHeight}`}
                        className="block"
                      >
                        {row.rails.map((rail) => {
                          const lit =
                            rail.relatedSlugs.includes(activeFocusSlug ?? '') ||
                            (rail.relatedSlugs.some((s) => lineageSlugs.has(s)) && isInLineage);
                          return (
                            <path
                              key={rail.id}
                              d={rail.d}
                              fill="none"
                              stroke={rail.color}
                              strokeWidth={lit ? 2.1 : 1.5}
                              strokeDasharray={rail.dashed ? '3 3' : undefined}
                              opacity={explicitHover ? (lit ? 1 : 0.3) : lit ? 0.96 : 0.72}
                            />
                          );
                        })}

                        {row.node.nodeKind === 'merge' ? (
                          <rect
                            x={row.cx - 4.8}
                            y={row.cy - 4.8}
                            width={9.6}
                            height={9.6}
                            transform={`rotate(45 ${row.cx} ${row.cy})`}
                            fill={isSelected ? row.color : 'var(--sx-bg)'}
                            stroke={row.color}
                            strokeWidth={2}
                          />
                        ) : row.node.nodeKind === 'head' ? (
                          <>
                            <circle
                              cx={row.cx}
                              cy={row.cy}
                              r={7.5}
                              fill="none"
                              stroke={row.color}
                              strokeWidth={1.1}
                              opacity={0.45}
                            />
                            <circle
                              cx={row.cx}
                              cy={row.cy}
                              r={4.8}
                              fill={row.color}
                              stroke="var(--sx-bg)"
                              strokeWidth={1.4}
                            />
                          </>
                        ) : (
                          <circle
                            cx={row.cx}
                            cy={row.cy}
                            r={isSelected ? 4.8 : 4}
                            fill={isSelected ? row.color : 'var(--sx-bg)'}
                            stroke={row.color}
                            strokeWidth={2}
                          />
                        )}
                      </svg>
                    </div>

                    <div className="min-w-0 flex items-center gap-2 overflow-hidden">
                      <span
                        className={`text-[13px] truncate ${
                          isSelected
                            ? 'text-[var(--sx-fg)] font-semibold'
                            : 'text-[var(--sx-fg-secondary)] font-medium'
                        }`}
                      >
                        {row.node.repoName}
                      </span>
                      {primaryRef && (
                        <span
                          className={`hidden sm:inline font-mono-tech text-[9.5px] leading-none px-1.5 py-0.5 whitespace-nowrap shrink-0 ${
                            primaryRef.startsWith('HEAD ->')
                              ? 'bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                              : 'border border-[var(--sx-border)] text-[var(--sx-muted)]'
                          }`}
                        >
                          {primaryRef.startsWith('HEAD ->') ? 'HEAD' : primaryRef}
                        </span>
                      )}
                    </div>

                    <span className="font-mono-tech text-[11px] text-[var(--sx-muted)] tabular-nums shrink-0">
                      {yearLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Minimal Required Details */}
          {selectedProject && (
            <aside
              data-testid="graph-inspector"
              aria-label="Selected project details"
              className="border-t lg:border-t-0 border-[var(--sx-border)] bg-[var(--sx-surface)] p-5 sm:p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      selectedProject.status === 'Active'
                        ? 'bg-[var(--sx-foss)]'
                        : 'bg-[var(--sx-muted)]'
                    }`}
                  />
                  <span className="text-[var(--sx-fg)]">{selectedProject.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{selectedCreatedLabel}</span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-bold tracking-[-0.025em] leading-[1.1] text-[var(--sx-fg)]">
                    {selectedProject.name}
                  </h3>
                  <p className="text-[13.5px] leading-[1.6] text-[var(--sx-fg-secondary)]">
                    {selectedProject.tagline}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--sx-border)]">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[var(--sx-muted)] mb-1.5">
                    Tech stack
                  </p>
                  <p className="font-mono-tech text-[11.5px] leading-relaxed text-[var(--sx-fg-secondary)]">
                    {selectedProject.stack.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <PixelButton
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenProject(selectedProject.slug)}
                >
                  View project
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </PixelButton>
                {selectedLinks?.githubUrl && (
                  <PixelLink
                    href={selectedLinks.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="sm"
                  >
                    GitHub
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </PixelLink>
                )}
                {selectedLinks?.liveDemoUrl && (
                  <PixelLink
                    href={selectedLinks.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="ghost"
                    size="sm"
                  >
                    Live Demo
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </PixelLink>
                )}
              </div>
            </aside>
          )}
        </div>
      ) : (
        /* MATRIX: Clean Orbital Constellation + Minimal Essential Inspector */
        <>
          <div className="border border-[var(--sx-border)] bg-[var(--sx-bg)] relative overflow-hidden">
            {/* Compact Corner Zoom Controls */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1 font-mono-tech">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.65, Number((s - 0.18).toFixed(2))))}
                aria-label="Zoom out graph"
                className="w-8 h-8 border border-[var(--sx-border)] bg-[var(--sx-bg)]/90 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-foss)] cursor-pointer transition-colors"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.1, Number((s + 0.18).toFixed(2))))}
                aria-label="Zoom in graph"
                className="w-8 h-8 border border-[var(--sx-border)] bg-[var(--sx-bg)]/90 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-foss)] cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={resetView}
                aria-label="Reset zoom"
                className="h-8 px-2.5 border border-[var(--sx-border)] bg-[var(--sx-bg)]/90 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:border-[var(--sx-foss)] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Fit
              </button>
            </div>

            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button, a, [data-node]')) return;
                dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
              }}
              onPointerMove={(e) => {
                const d = dragRef.current;
                if (!d) return;
                setPan({ x: d.px + (e.clientX - d.x), y: d.py + (e.clientY - d.y) });
              }}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              onPointerLeave={() => {
                dragRef.current = null;
                setHoveredId(null);
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 2) {
                  const dist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY,
                  );
                  if (pinchDistRef.current !== null) {
                    const delta = (dist - pinchDistRef.current) * 0.004;
                    setScale((s) => Math.min(2.1, Math.max(0.65, s + delta)));
                  }
                  pinchDistRef.current = dist;
                }
              }}
              onTouchEnd={() => {
                pinchDistRef.current = null;
              }}
              style={{ touchAction: 'pan-x pan-y' }}
              className="relative overflow-hidden cursor-grab active:cursor-grabbing"
            >
              <svg
                viewBox={`0 0 ${constellation.width} ${constellation.height}`}
                preserveAspectRatio="xMidYMid meet"
                className="block select-none w-full h-auto max-h-[450px]"
                role="img"
                aria-label="Orbital constellation connecting SCEPTIX projects and tech stacks"
              >
                <defs>
                  <pattern
                    id="sx-matrix-dots"
                    width="24"
                    height="24"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="12" cy="12" r="0.85" fill="var(--sx-border-strong)" opacity="0.5" />
                  </pattern>
                  <radialGradient id="sx-matrix-glow" cx="50%" cy="50%" r="48%">
                    <stop offset="0%" stopColor="var(--sx-foss)" stopOpacity="0.08" />
                    <stop offset="60%" stopColor="var(--sx-foss)" stopOpacity="0.02" />
                    <stop offset="100%" stopColor="var(--sx-foss)" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <rect
                  x="0"
                  y="0"
                  width={constellation.width}
                  height={constellation.height}
                  fill="url(#sx-matrix-dots)"
                />
                <rect
                  x="0"
                  y="0"
                  width={constellation.width}
                  height={constellation.height}
                  fill="url(#sx-matrix-glow)"
                />

                <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
                  <line
                    x1={constellation.width / 2 - 220}
                    y1={constellation.height / 2}
                    x2={constellation.width / 2 + 220}
                    y2={constellation.height / 2}
                    stroke="var(--sx-border)"
                    strokeWidth="0.75"
                    opacity="0.5"
                  />
                  <line
                    x1={constellation.width / 2}
                    y1={constellation.height / 2 - 135}
                    x2={constellation.width / 2}
                    y2={constellation.height / 2 + 135}
                    stroke="var(--sx-border)"
                    strokeWidth="0.75"
                    opacity="0.5"
                  />

                  <ellipse
                    cx={constellation.width / 2}
                    cy={constellation.height / 2}
                    rx={Math.min(constellation.width * 0.195, 184)}
                    ry={Math.min(constellation.height * 0.215, 110)}
                    fill="none"
                    stroke="var(--sx-border-strong)"
                    strokeWidth="0.9"
                    strokeDasharray="4 6"
                    opacity={0.7}
                  />
                  <ellipse
                    cx={constellation.width / 2}
                    cy={constellation.height / 2}
                    rx={Math.min(constellation.width * 0.33, 316)}
                    ry={Math.min(constellation.height * 0.375, 194)}
                    fill="none"
                    stroke="var(--sx-border)"
                    strokeWidth="0.85"
                    strokeDasharray="2 7"
                    opacity={0.65}
                  />

                  {/* Graceful curved chord arcs */}
                  {constellation.edges.map((edge) => {
                    const cx = constellation.width / 2;
                    const cy = constellation.height / 2;
                    const mx = (edge.x1 + edge.x2) / 2;
                    const my = (edge.y1 + edge.y2) / 2;
                    const qx = mx + (cx - mx) * 0.24;
                    const qy = my + (cy - my) * 0.24;
                    const d = `M ${edge.x1} ${edge.y1} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${edge.x2} ${edge.y2}`;
                    const lit =
                      Boolean(activeMatrixFocus) &&
                      (edge.from === activeMatrixFocus || edge.to === activeMatrixFocus);
                    const edgeOpacity = activeMatrixFocus
                      ? lit
                        ? 0.94
                        : hoveredId
                          ? 0.14
                          : 0.28
                      : 0.44;
                    return (
                      <path
                        key={edge.id}
                        d={d}
                        fill="none"
                        stroke={lit ? 'var(--sx-foss)' : 'var(--sx-border-strong)'}
                        strokeWidth={lit ? 1.85 : 0.9}
                        strokeLinecap="round"
                        opacity={edgeOpacity}
                        style={{
                          transition: 'opacity 220ms ease, stroke 220ms ease, stroke-width 220ms ease',
                        }}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {constellation.nodes.map((node) => {
                    const cx = constellation.width / 2;
                    const cy = constellation.height / 2;
                    const isProject = node.kind === 'project';
                    const isSelected = isProject && node.slug === selectedSlug;
                    const isHoveredNode = hoveredId === node.id;
                    const isConnected = !activeMatrixFocus || connectedIds.has(node.id);
                    const nodeOpacity = isConnected ? 1 : hoveredId ? 0.28 : 0.68;
                    const dx = node.x - cx;
                    const dy = node.y - cy;

                    const outerAnchor: 'start' | 'end' | 'middle' =
                      Math.abs(dx) < 52 ? 'middle' : dx > 0 ? 'start' : 'end';
                    const outerLx =
                      Math.abs(dx) < 52 ? node.x : node.x + (dx > 0 ? 12 : -12);
                    const outerLy =
                      Math.abs(dx) < 52 ? node.y + (dy < 0 ? -13 : 19) : node.y + 3.5;

                    const projRadius = isSelected
                      ? 10.5
                      : isHoveredNode
                        ? 9.5
                        : 7 + Math.min(2.5, node.degree * 0.4);
                    const techSize = Math.min(13, 8.5 + node.degree * 0.9);

                    return (
                      <g
                        key={node.id}
                        data-node={node.slug ?? node.label}
                        opacity={nodeOpacity}
                        onMouseEnter={() => setHoveredId(node.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        onClick={() => {
                          if (isProject && node.slug) {
                            setSelectedSlug(node.slug);
                          }
                        }}
                        onDoubleClick={() => {
                          if (isProject && node.slug) onOpenProject(node.slug);
                        }}
                        className={isProject ? 'cursor-pointer' : 'cursor-default'}
                        style={{ transition: 'opacity 220ms ease' }}
                      >
                        {isProject ? (
                          <>
                            {(isSelected || isHoveredNode) && (
                              <circle
                                cx={node.x}
                                cy={node.y}
                                r={projRadius + 5.5}
                                fill="var(--sx-foss)"
                                opacity={isSelected ? 0.16 : 0.1}
                              />
                            )}
                            {isSelected && (
                              <circle
                                cx={node.x}
                                cy={node.y}
                                r={projRadius + 4.5}
                                fill="none"
                                stroke="var(--sx-foss)"
                                strokeWidth={1}
                                opacity={0.55}
                              />
                            )}
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r={projRadius}
                              fill={isSelected ? 'var(--sx-foss)' : 'var(--sx-bg)'}
                              stroke={isSelected || isHoveredNode ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                              strokeWidth={isSelected ? 2 : 1.75}
                            />
                            {isSelected && (
                              <circle
                                cx={node.x}
                                cy={node.y}
                                r={3}
                                fill="var(--sx-on-foss)"
                              />
                            )}
                            <text
                              x={node.x}
                              y={node.y + projRadius + 15}
                              textAnchor="middle"
                              fill={
                                isSelected || isHoveredNode
                                  ? 'var(--sx-fg)'
                                  : 'var(--sx-fg-secondary)'
                              }
                              stroke="var(--sx-bg)"
                              strokeWidth={4}
                              paintOrder="stroke fill"
                              strokeLinejoin="round"
                              fontSize="11"
                              fontWeight={isSelected ? 700 : 500}
                              fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                            >
                              {node.label}
                            </text>
                          </>
                        ) : (
                          <>
                            <rect
                              x={node.x - techSize / 2}
                              y={node.y - techSize / 2}
                              width={techSize}
                              height={techSize}
                              fill={
                                isConnected && activeMatrixFocus
                                  ? 'var(--sx-foss-soft)'
                                  : 'var(--sx-surface)'
                              }
                              stroke={
                                activeMatrixFocus && isConnected
                                  ? 'var(--sx-foss)'
                                  : 'var(--sx-border-strong)'
                              }
                              strokeWidth={1.25}
                            />
                            <text
                              x={outerLx}
                              y={outerLy}
                              textAnchor={outerAnchor}
                              fill={
                                activeMatrixFocus && isConnected
                                  ? 'var(--sx-foss)'
                                  : 'var(--sx-muted)'
                              }
                              stroke="var(--sx-bg)"
                              strokeWidth={3.5}
                              paintOrder="stroke fill"
                              strokeLinejoin="round"
                              fontSize="10"
                              fontWeight={isHoveredNode ? 600 : 400}
                              fontFamily="IBM Plex Mono, monospace"
                            >
                              {node.label}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          </div>

          {/* Minimal Required Inspector */}
          {selectedProject && (
            <div
              data-testid="graph-inspector"
              className="border border-[var(--sx-border)] bg-[var(--sx-surface)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="max-w-[64ch] space-y-2 min-w-0">
                <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      selectedProject.status === 'Active'
                        ? 'bg-[var(--sx-foss)]'
                        : 'bg-[var(--sx-muted)]'
                    }`}
                  />
                  <span className="text-[var(--sx-fg)]">{selectedProject.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{selectedCreatedLabel}</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--sx-fg)]">
                  {selectedProject.name}
                </h3>
                <p className="text-[13.5px] leading-[1.6] text-[var(--sx-fg-secondary)]">
                  {selectedProject.tagline}
                </p>
                <p className="font-mono-tech text-[11px] text-[var(--sx-muted)] pt-0.5">
                  {selectedProject.stack.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <PixelButton
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenProject(selectedProject.slug)}
                >
                  View project
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </PixelButton>
                {selectedLinks?.githubUrl && (
                  <PixelLink
                    href={selectedLinks.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="sm"
                  >
                    GitHub
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </PixelLink>
                )}
                {selectedLinks?.liveDemoUrl && (
                  <PixelLink
                    href={selectedLinks.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="ghost"
                    size="sm"
                  >
                    Live Demo
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </PixelLink>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
