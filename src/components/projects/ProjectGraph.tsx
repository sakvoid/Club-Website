import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import type { Project } from '../../lib/types';
import { getRelatedMembersForProject } from '../../lib/data';

interface ProjectGraphProps {
  projects: Project[];
  onOpenProject: (slug: string) => void;
  onOpenMember: (id: string) => void;
}

/**
 * Interactive Git Branch Graph View ("GALLERY / INDEX / GRAPH").
 * Conceptual relationship visualization derived from actual project categories,
 * repositories, and verified Council/domain leads.
 * - Supports click/tap highlighting, zoom (+/-), drag-pan, pinch-to-zoom, and Reset/Fit.
 * - Includes an explicit accessible node list underneath so mobile & keyboard users
 *   never feel trapped inside the pan canvas.
 */
export const ProjectGraph: React.FC<ProjectGraphProps> = ({
  projects,
  onOpenProject,
  onOpenMember,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>(projects[0]?.slug ?? '');
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  const branches = useMemo(() => {
    const map = new Map<string, Project[]>();
    projects.forEach((p) => {
      if (!map.has(p.category)) map.set(p.category, []);
      map.get(p.category)!.push(p);
    });
    return Array.from(map.entries());
  }, [projects]);

  const width = 920;
  const height = Math.max(290, branches.length * 64 + 44);
  const selectedProject = projects.find((p) => p.slug === selectedSlug) ?? projects[0] ?? null;
  const relatedPeople = selectedProject ? getRelatedMembersForProject(selectedProject) : [];

  const resetView = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs">
        <p className="text-[var(--sx-muted)]">
          Conceptual Git branch map · tap any commit node to illuminate connections
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.65, Number((s - 0.18).toFixed(2))))}
            aria-label="Zoom out graph"
            className="w-10 h-10 sm:w-9 sm:h-9 border border-[var(--sx-border)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.1, Number((s + 0.18).toFixed(2))))}
            aria-label="Zoom in graph"
            className="w-10 h-10 sm:w-9 sm:h-9 border border-[var(--sx-border)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Fit graph to screen"
            className="min-h-[40px] sm:min-h-[36px] px-3 border border-[var(--sx-border)] inline-flex items-center gap-1.5 hover:border-[var(--sx-foss)] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Fit
          </button>
        </div>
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
          aria-label="Interactive Sceptix repository branch relationship graph"
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
            {/* Main trunk line */}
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
              const y = 60 + bIdx * 64;
              const isBranchLit = items.some((p) => p.slug === selectedSlug);
              const opacity = selectedSlug ? (isBranchLit ? 1 : 0.68) : 0.92;

              return (
                <g key={branchName} style={{ transition: 'opacity 300ms ease' }} opacity={opacity}>
                  {/* Branch curve off trunk */}
                  <path
                    d={`M 76 ${y - 20} C 76 ${y}, 116 ${y}, 164 ${y} L ${Math.min(width - 90, 220 + items.length * 195)} ${y}`}
                    fill="none"
                    stroke={isBranchLit ? 'var(--sx-foss)' : 'var(--sx-border-strong)'}
                    strokeWidth={isBranchLit ? 2 : 1.35}
                  />

                  {/* Trunk origin dot */}
                  <circle cx={76} cy={y - 20} r={4.5} fill="var(--sx-foss)" />

                  {/* Branch label */}
                  <text
                    x={170}
                    y={y - 12}
                    fill={isBranchLit ? 'var(--sx-foss)' : 'var(--sx-muted)'}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    branch/{branchName.toLowerCase()}
                  </text>

                  {/* Commit / Project nodes */}
                  {items.map((proj, pIdx) => {
                    const cx = 240 + pIdx * 195;
                    const isSelected = proj.slug === selectedSlug;
                    return (
                      <g
                        key={proj.id}
                        data-node={proj.slug}
                        onClick={() => setSelectedSlug(proj.slug)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={cx}
                          cy={y}
                          r={isSelected ? 12 : 8}
                          fill={isSelected ? 'var(--sx-foss)' : 'var(--sx-bg)'}
                          stroke={isSelected ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                          strokeWidth={2}
                        />
                        <text
                          x={cx}
                          y={y + 26}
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
                          y={y + 40}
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
          </g>
        </svg>
      </div>

      {/* Inspector Panel for Selected Node */}
      {selectedProject && (
        <div className="border border-[var(--sx-foss)] bg-[var(--sx-bg)]/95 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[60ch]">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[var(--sx-foss)] mb-2">
              <span>{selectedProject.index}</span>
              <span aria-hidden="true">·</span>
              <span>branch/{selectedProject.category.toLowerCase()}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--sx-muted)]">{selectedProject.year}</span>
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
            <button
              type="button"
              onClick={() => onOpenProject(selectedProject.slug)}
              className="sx-btn sx-btn-primary min-h-[44px] px-5 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              Case study
            </button>
            <a
              href={selectedProject.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="sx-btn sx-btn-secondary min-h-[44px] px-4 text-xs font-mono-tech inline-flex items-center gap-1.5"
            >
              GitHub
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* Accessible tappable quick-select node strip (ideal for mobile & keyboard) */}
      <div className="flex flex-wrap gap-2">
        {projects.map((p) => {
          const active = p.slug === selectedSlug;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedSlug(p.slug)}
              className={`min-h-[40px] px-3 font-mono-tech text-[11px] border transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[#050505] font-medium'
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
