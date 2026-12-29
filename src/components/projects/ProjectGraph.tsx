import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, GitBranch, Maximize2, Minus, Network, Plus, RotateCcw } from 'lucide-react';
import type { Project } from '../../lib/types';
import { getRelatedEventsForProject, getRelatedMembersForProject } from '../../lib/data';
import { buildTechConstellation, getConnectedNodeIds } from '../../lib/repoGraph';
import { PixelButton, PixelLink } from '../ui/PixelButton';

interface ProjectGraphProps {
  projects: Project[];
  onOpenProject: (slug: string) => void;
  onOpenMember: (id: string) => void;
}

type GraphMode = 'branches' | 'matrix';

/**
 * Upgraded Interactive Repository Graph:
 * - BRANCHES: Conceptual Git branch map with animated commit pulses
 * - MATRIX: Orbital constellation connecting Projects <-> Shared Tech Stack nodes
 * - Supports hover edge illumination, tech filter, pan/zoom/pinch, keyboard stepping,
 *   double-click node navigation, and accessible quick-select strip.
 */
export const ProjectGraph: React.FC<ProjectGraphProps> = ({
  projects,
  onOpenProject,
  onOpenMember,
}) => {
  const [graphMode, setGraphMode] = useState<GraphMode>('branches');
  const [selectedSlug, setSelectedSlug] = useState<string>(projects[0]?.slug ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [techFilter, setTechFilter] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  const visibleProjects = useMemo(() => {
    if (!techFilter) return projects;
    return projects.filter((p) => p.stack.includes(techFilter));
  }, [projects, techFilter]);

  const branches = useMemo(() => {
    const map = new Map<string, Project[]>();
    visibleProjects.forEach((p) => {
      if (!map.has(p.category)) map.set(p.category, []);
      map.get(p.category)!.push(p);
    });
    return Array.from(map.entries());
  }, [visibleProjects]);

  const constellation = useMemo(
    () => buildTechConstellation(visibleProjects, 960, 520),
    [visibleProjects],
  );

  const activeMatrixFocus = hoveredId ?? (selectedSlug ? `proj:${selectedSlug}` : null);
  const connectedIds = useMemo(
    () => getConnectedNodeIds(constellation.edges, activeMatrixFocus),
    [constellation.edges, activeMatrixFocus],
  );

  const allTechs = useMemo(() => {
    const counts = new Map<string, number>();
    projects.forEach((p) => p.stack.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([t]) => t);
  }, [projects]);

  const width = graphMode === 'matrix' ? constellation.width : 920;
  const height =
    graphMode === 'matrix' ? constellation.height : Math.max(300, branches.length * 66 + 48);

  const selectedProject =
    visibleProjects.find((p) => p.slug === selectedSlug) ?? visibleProjects[0] ?? null;
  const relatedPeople = selectedProject ? getRelatedMembersForProject(selectedProject) : [];
  const relatedEvents = selectedProject ? getRelatedEventsForProject(selectedProject) : [];

  const resetView = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const stepSelection = (delta: number) => {
    if (visibleProjects.length === 0) return;
    const idx = Math.max(
      0,
      visibleProjects.findIndex((p) => p.slug === selectedSlug),
    );
    const next = visibleProjects[(idx + delta + visibleProjects.length) % visibleProjects.length];
    setSelectedSlug(next.slug);
  };

  return (
    <div
      className="mt-8 space-y-5"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepSelection(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepSelection(-1);
        } else if (e.key === 'Enter' && selectedProject) {
          onOpenProject(selectedProject.slug);
        }
      }}
    >
      {/* Top Toolbar: Mode Switch + Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[var(--sx-border)]" role="group" aria-label="Graph layout mode">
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
                  className={`min-h-[38px] px-3.5 inline-flex items-center gap-1.5 uppercase tracking-[0.12em] text-[10.5px] cursor-pointer transition-colors ${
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
          <span className="hidden xl:inline text-[var(--sx-muted)] text-[11px]">
            ←/→ step · double-click node to open case study
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.65, Number((s - 0.18).toFixed(2))))}
            aria-label="Zoom out graph"
            className="w-9 h-9 border border-[var(--sx-border)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] cursor-pointer transition-colors"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.1, Number((s + 0.18).toFixed(2))))}
            aria-label="Zoom in graph"
            className="w-9 h-9 border border-[var(--sx-border)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <PixelButton variant="ghost" size="sm" onClick={resetView} className="min-h-[36px] px-3">
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Fit
          </PixelButton>
        </div>
      </div>

      {/* Tech stack quick filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 font-mono-tech text-[10.5px]">
        <button
          type="button"
          onClick={() => setTechFilter(null)}
          className={`min-h-[32px] px-2.5 border shrink-0 cursor-pointer transition-colors ${
            techFilter === null
              ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
              : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
          }`}
        >
          All stacks
        </button>
        {allTechs.map((tech) => {
          const active = techFilter === tech;
          return (
            <button
              key={tech}
              type="button"
              onClick={() => setTechFilter((prev) => (prev === tech ? null : tech))}
              className={`min-h-[32px] px-2.5 border shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
                  : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
              }`}
            >
              {tech}
            </button>
          );
        })}
      </div>

      {/* Interactive Pan/Zoom SVG Stage */}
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
        style={{ touchAction: 'pan-y' }}
        className="relative border border-[var(--sx-border)] bg-[var(--sx-surface)]/45 overflow-hidden cursor-grab active:cursor-grabbing"
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={
            graphMode === 'matrix'
              ? 'Orbital constellation graph connecting SCEPTIX projects and tech stacks'
              : 'Interactive Sceptix repository branch relationship graph'
          }
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
            {graphMode === 'branches' ? (
              <>
                <line
                  x1={76}
                  y1={36}
                  x2={76}
                  y2={height - 32}
                  stroke="var(--sx-foss)"
                  strokeWidth={2}
                  opacity={0.75}
                />
                <text
                  x={76}
                  y={22}
                  textAnchor="middle"
                  fill="var(--sx-foss)"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  main
                </text>

                {branches.map(([branchName, items], bIdx) => {
                  const y = 62 + bIdx * 66;
                  const isBranchLit = items.some((p) => p.slug === selectedSlug);
                  const opacity = selectedSlug ? (isBranchLit ? 1 : 0.62) : 0.92;
                  const endX = Math.min(width - 90, 220 + items.length * 195);
                  const pathD = `M 76 ${y - 20} C 76 ${y}, 116 ${y}, 164 ${y} L ${endX} ${y}`;

                  return (
                    <g key={branchName} style={{ transition: 'opacity 280ms ease' }} opacity={opacity}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isBranchLit ? 'var(--sx-foss)' : 'var(--sx-border-strong)'}
                        strokeWidth={isBranchLit ? 2 : 1.35}
                      />
                      {isBranchLit && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke="var(--sx-foss)"
                          strokeWidth={2}
                          strokeDasharray="10 18"
                          className="sx-graph-pulse"
                          opacity={0.75}
                        />
                      )}
                      <circle cx={76} cy={y - 20} r={4.5} fill="var(--sx-foss)" />
                      <text
                        x={170}
                        y={y - 12}
                        fill={isBranchLit ? 'var(--sx-foss)' : 'var(--sx-muted)'}
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        branch/{branchName.toLowerCase()}
                      </text>

                      {items.map((proj, pIdx) => {
                        const cx = 240 + pIdx * 195;
                        const isSelected = proj.slug === selectedSlug;
                        return (
                          <g
                            key={proj.id}
                            data-node={proj.slug}
                            onClick={() => setSelectedSlug(proj.slug)}
                            onDoubleClick={() => onOpenProject(proj.slug)}
                            className="cursor-pointer"
                          >
                            {isSelected && (
                              <circle
                                cx={cx}
                                cy={y}
                                r={19}
                                fill="none"
                                stroke="var(--sx-foss)"
                                strokeWidth={1}
                                opacity={0.45}
                              />
                            )}
                            <circle
                              cx={cx}
                              cy={y}
                              r={isSelected ? 11.5 : 8}
                              fill={isSelected ? 'var(--sx-foss)' : 'var(--sx-bg)'}
                              stroke={isSelected ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                              strokeWidth={2}
                            />
                            <text
                              x={cx}
                              y={y + 27}
                              textAnchor="middle"
                              fill={isSelected ? 'var(--sx-fg)' : 'var(--sx-fg-secondary)'}
                              fontSize="12"
                              fontWeight={isSelected ? 700 : 500}
                              fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                            >
                              {proj.repoName}
                            </text>
                            <text
                              x={cx}
                              y={y + 41}
                              textAnchor="middle"
                              fill="var(--sx-muted)"
                              fontSize="9.5"
                              fontFamily="IBM Plex Mono, monospace"
                            >
                              {proj.year}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </>
            ) : (
              <>
                {/* Guide rings */}
                <ellipse
                  cx={constellation.width / 2}
                  cy={constellation.height / 2}
                  rx={Math.min(constellation.width * 0.22, 200)}
                  ry={Math.min(constellation.height * 0.24, 118)}
                  fill="none"
                  stroke="var(--sx-border)"
                  strokeDasharray="4 6"
                />
                <ellipse
                  cx={constellation.width / 2}
                  cy={constellation.height / 2}
                  rx={Math.min(constellation.width * 0.42, 396)}
                  ry={Math.min(constellation.height * 0.41, 206)}
                  fill="none"
                  stroke="var(--sx-border)"
                  strokeDasharray="2 8"
                  opacity={0.7}
                />

                {/* Edges */}
                {constellation.edges.map((edge) => {
                  const lit =
                    activeMatrixFocus &&
                    (edge.from === activeMatrixFocus || edge.to === activeMatrixFocus);
                  return (
                    <line
                      key={edge.id}
                      x1={edge.x1}
                      y1={edge.y1}
                      x2={edge.x2}
                      y2={edge.y2}
                      stroke={lit ? 'var(--sx-foss)' : 'var(--sx-border-strong)'}
                      strokeWidth={lit ? 1.9 : 0.9}
                      opacity={activeMatrixFocus ? (lit ? 0.96 : 0.24) : 0.5}
                      style={{ transition: 'opacity 220ms ease, stroke 220ms ease' }}
                    />
                  );
                })}

                {/* Nodes */}
                {constellation.nodes.map((node) => {
                  const isProject = node.kind === 'project';
                  const isSelected = isProject && node.slug === selectedSlug;
                  const isConnected = !activeMatrixFocus || connectedIds.has(node.id);
                  return (
                    <g
                      key={node.id}
                      data-node={node.slug ?? node.label}
                      opacity={isConnected ? 1 : 0.44}
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => {
                        if (isProject && node.slug) {
                          setSelectedSlug(node.slug);
                        } else {
                          setTechFilter((prev) => (prev === node.label ? null : node.label));
                        }
                      }}
                      onDoubleClick={() => {
                        if (isProject && node.slug) onOpenProject(node.slug);
                      }}
                      className="cursor-pointer"
                      style={{ transition: 'opacity 220ms ease' }}
                    >
                      {isProject ? (
                        <>
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={isSelected ? 11.5 : 8}
                            fill={isSelected ? 'var(--sx-foss)' : 'var(--sx-bg)'}
                            stroke={isSelected ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                            strokeWidth={2}
                          />
                          <text
                            x={node.x}
                            y={node.y + 23}
                            textAnchor="middle"
                            fill="var(--sx-fg)"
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
                            x={node.x - 5.5}
                            y={node.y - 5.5}
                            width={11}
                            height={11}
                            fill={techFilter === node.label ? 'var(--sx-foss)' : 'var(--sx-surface)'}
                            stroke="var(--sx-foss)"
                            strokeWidth={1.3}
                          />
                          <text
                            x={node.x}
                            y={node.y - 12}
                            textAnchor="middle"
                            fill={
                              techFilter === node.label || (activeMatrixFocus && isConnected)
                                ? 'var(--sx-foss)'
                                : 'var(--sx-muted)'
                            }
                            fontSize="10"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {node.label}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}
              </>
            )}
          </g>
        </svg>
      </div>

      {/* Inspector Panel for Selected Node */}
      {selectedProject && (
        <div className="border border-[var(--sx-foss)] bg-[var(--sx-bg)]/95 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[62ch]">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[var(--sx-foss)] mb-2">
              <span>{selectedProject.index}</span>
              <span aria-hidden="true">·</span>
              <span>branch/{selectedProject.category.toLowerCase()}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--sx-muted)]">{selectedProject.year}</span>
              {relatedEvents.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--sx-muted)]">
                    {relatedEvents.length} linked event{relatedEvents.length === 1 ? '' : 's'}
                  </span>
                </>
              )}
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
              {selectedProject.name}
            </h3>
            <p className="mt-2 text-sm leading-[1.65] text-[var(--sx-fg-secondary)]">
              {selectedProject.tagline}
            </p>
            {relatedPeople.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 font-mono-tech text-[10px]">
                <span className="text-[var(--sx-muted)]">Tracks &amp; leads:</span>
                {relatedPeople.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onOpenMember(person.id)}
                    className="px-2.5 py-1 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] transition-colors cursor-pointer"
                  >
                    {person.displayName}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <PixelButton
              variant="primary"
              size="md"
              onClick={() => onOpenProject(selectedProject.slug)}
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              Case study
            </PixelButton>
            <PixelLink
              href={selectedProject.repoUrl}
              target="_blank"
              rel="noreferrer"
              variant="secondary"
              size="md"
            >
              GitHub
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </PixelLink>
          </div>
        </div>
      )}

      {/* Accessible quick-select node strip */}
      <div className="flex flex-wrap gap-2">
        {visibleProjects.map((p) => {
          const active = p.slug === selectedSlug;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedSlug(p.slug)}
              className={`min-h-[38px] px-3 font-mono-tech text-[11px] border transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-medium'
                  : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
              }`}
            >
              {p.index} · {p.repoName}
            </button>
          );
        })}
      </div>
    </div>
  );
};
