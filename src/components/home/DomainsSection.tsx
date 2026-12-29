import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Container } from '../ui/Container';
import { SectionHeading } from '../ui/SectionHeading';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { PixelButton } from '../ui/PixelButton';
import { getDomains, getMembers, getProjects } from '../../lib/data';
import { getDomainConnections, getDomainCounts } from '../../lib/domainRelations';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useRouter } from '../layout/RouterContext';
import type { TechnicalDomain } from '../../lib/types';

/**
 * Interactive green / black / white pixel-block mosaic tile.
 * - Hover / move: triggers living geometric block matrix ripple.
 * - Single tap / click: triggers full burst mosaic + pulse feedback.
 * - Double tap / double click: opens the full domain briefing overlay modal.
 */
const PixelBlockTile: React.FC<{
  domain: TechnicalDomain;
  repoCount: number;
  memberCount: number;
  isActive: boolean;
  pulseKey: number;
  spanWide: boolean;
  onTap: () => void;
  onOpenBriefing: () => void;
}> = ({ domain, repoCount, memberCount, isActive, pulseKey, spanWide, onTap, onOpenBriefing }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hostRef = useRef<HTMLButtonElement | null>(null);
  const cellsRef = useRef<Float32Array | null>(null);
  const colorsRef = useRef<Uint8Array | null>(null); // 0: green, 1: white, 2: black
  const hoveredRef = useRef(false);
  const rafRef = useRef<number>(0);
  const gridRef = useRef({ cols: 0, rows: 0, size: 18 });
  const renderRef = useRef<() => void>(() => {});
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#39d353', '#f7f7f4', '#050505'];

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = 18;
      const cols = Math.ceil(rect.width / size);
      const rows = Math.ceil(rect.height / size);
      gridRef.current = { cols, rows, size };
      cellsRef.current = new Float32Array(cols * rows);
      colorsRef.current = new Uint8Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        const r = Math.random();
        colorsRef.current[i] = r < 0.48 ? 0 : r < 0.78 ? 1 : 2;
      }
    };

    const draw = () => {
      const cells = cellsRef.current;
      const colors = colorsRef.current;
      const { cols, rows, size } = gridRef.current;
      if (!cells || !colors) return;

      ctx.clearRect(0, 0, cols * size, rows * size);
      let alive = false;
      const decay = hoveredRef.current ? 0.978 : 0.968;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const v = cells[i];
          if (v > 0.02) {
            ctx.globalAlpha = Math.min(0.95, v);
            ctx.fillStyle = palette[colors[i]];
            ctx.fillRect(c * size + 1, r * size + 1, size - 2, size - 2);
            cells[i] = v * decay;
            alive = true;
          } else if (v !== 0) {
            cells[i] = 0;
          }
        }
      }
      ctx.globalAlpha = 1;

      if (alive) {
        rafRef.current = requestAnimationFrame(draw);
      } else {
        rafRef.current = 0;
      }
    };

    renderRef.current = () => {
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, []);

  const splashAt = (clientX: number, clientY: number, radius = 3.4) => {
    const host = hostRef.current;
    const cells = cellsRef.current;
    const colors = colorsRef.current;
    if (!host || !cells || !colors) return;
    const rect = host.getBoundingClientRect();
    const { cols, rows, size } = gridRef.current;
    const cx = (clientX - rect.left) / size;
    const cy = (clientY - rect.top) / size;

    for (let r = Math.max(0, Math.floor(cy - radius)); r < Math.min(rows, Math.ceil(cy + radius)); r++) {
      for (let c = Math.max(0, Math.floor(cx - radius)); c < Math.min(cols, Math.ceil(cx + radius)); c++) {
        const dist = Math.hypot(c - cx, r - cy);
        if (dist <= radius && Math.random() > 0.16) {
          const i = r * cols + c;
          cells[i] = Math.max(cells[i], 0.85 + Math.random() * 0.25);
          if (Math.random() > 0.52) {
            const pick = Math.random();
            colors[i] = pick < 0.5 ? 0 : pick < 0.8 ? 1 : 2;
          }
        }
      }
    }
    renderRef.current();
  };

  const triggerBurst = () => {
    const cells = cellsRef.current;
    const colors = colorsRef.current;
    if (!cells || !colors) return;
    for (let i = 0; i < cells.length; i++) {
      if (Math.random() < 0.62) {
        cells[i] = Math.max(cells[i], 0.78 + Math.random() * 0.3);
        const pick = Math.random();
        colors[i] = pick < 0.48 ? 0 : pick < 0.78 ? 1 : 2;
      }
    }
    renderRef.current();
  };

  const handleClick = () => {
    const now = Date.now();
    const elapsed = now - lastTapRef.current;
    onTap();
    triggerBurst();
    if (elapsed > 0 && elapsed < 380) {
      // Reliable cross-device double-tap / double-click detection
      lastTapRef.current = 0;
      onOpenBriefing();
    } else {
      lastTapRef.current = now;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onTap();
      triggerBurst();
      onOpenBriefing();
    }
  };

  return (
    <button
      ref={hostRef}
      type="button"
      onClick={handleClick}
      onDoubleClick={(e) => {
        e.preventDefault();
        lastTapRef.current = 0;
        onTap();
        triggerBurst();
        onOpenBriefing();
      }}
      onKeyDown={handleKeyDown}
      onPointerEnter={(e) => {
        hoveredRef.current = true;
        splashAt(e.clientX, e.clientY, 4);
      }}
      onPointerMove={(e) => {
        splashAt(e.clientX, e.clientY, 3);
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
      }}
      onFocus={() => {
        triggerBurst();
      }}
      aria-label={`${domain.title} — tap to burst, double-tap to open briefing`}
      className={`group relative overflow-hidden text-left p-6 sm:p-8 lg:p-9 border transition-colors duration-400 cursor-pointer flex items-center justify-between gap-6 min-h-[126px] sm:min-h-[144px] ${
        spanWide ? 'md:col-span-2' : ''
      } ${
        isActive
          ? 'border-[var(--sx-foss)] bg-[var(--sx-surface)]'
          : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/90 hover:border-[var(--sx-border-strong)]'
      }`}
    >
      {/* Non-destructive tap pulse ring overlay (canvas never unmounts) */}
      {pulseKey > 0 && (
        <span
          key={pulseKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-[var(--sx-foss)] sx-domain-pulse z-20"
        />
      )}

      {/* Dynamic pixel-block mosaic canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      />

      <div className="relative z-10 flex flex-col gap-3 min-w-0">
        <div className="flex items-center gap-3">
          <span
            className={`font-mono-tech text-xs px-2 py-0.5 bg-[var(--sx-bg)]/92 border border-[var(--sx-border)] transition-colors ${
              isActive
                ? 'text-[var(--sx-foss)] border-[var(--sx-foss)]/50'
                : 'text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)]'
            }`}
          >
            {domain.index}
          </span>
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] bg-[var(--sx-bg)]/90 px-2 py-0.5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-300">
            Double-tap for briefing
          </span>
        </div>

        <h3 className="font-display text-[clamp(1.65rem,2.9vw,2.55rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[var(--sx-fg)] bg-[var(--sx-bg)]/88 px-2.5 py-1 inline-block w-fit">
          {domain.title}
        </h3>
      </div>

      <div className="relative z-10 flex flex-col items-end gap-2 shrink-0">
        {domain.iconUrl ? (
          <span className="w-16 h-16 sm:w-20 sm:h-20 bg-[#010b13] border border-white/15 p-2 flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108">
            <img
              src={domain.iconUrl}
              alt=""
              aria-hidden="true"
              className={`w-full h-full object-contain transition-all duration-400 ${
                isActive
                  ? 'grayscale-0 scale-105 opacity-100'
                  : 'grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100'
              }`}
            />
          </span>
        ) : (
          <span className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.06em] text-[var(--sx-fg)]/80 bg-[var(--sx-bg)]/90 px-3 py-1 leading-none select-none">
            {domain.index}
          </span>
        )}
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--sx-muted)] bg-[var(--sx-bg)]/90 px-2 py-0.5 whitespace-nowrap">
          {String(repoCount).padStart(2, '0')} {repoCount === 1 ? 'repo' : 'repos'} · {String(memberCount).padStart(2, '0')} {memberCount === 1 ? 'builder' : 'builders'}
        </span>
      </div>
    </button>
  );
};

/**
 * Technical Domains Section (#13).
 * Pure full-width interactive green/black/white pixel-block matrix grid.
 * No permanent briefing card below — hovering ripples blocks, single tap
 * fires a full burst transition, and double-tap opens the briefing overlay.
 */
export const DomainsSection: React.FC = () => {
  const { navigate } = useRouter();
  const domains = getDomains();
  const projects = getProjects();
  const members = getMembers();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pulseCounter, setPulseCounter] = useState<Record<string, number>>({});
  const [briefingId, setBriefingId] = useState<string | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const briefingIdx = briefingId ? domains.findIndex((d) => d.id === briefingId) : -1;
  const briefing = briefingIdx >= 0 ? domains[briefingIdx] : null;

  useFocusTrap(Boolean(briefing), modalPanelRef, closeBtnRef);

  const connections = useMemo(
    () => (briefing ? getDomainConnections(briefing, projects, members) : null),
    [briefing, projects, members],
  );

  useEffect(() => {
    if (!briefing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBriefingId(null);
      if (e.key === 'ArrowRight') {
        const next = (briefingIdx + 1) % domains.length;
        setBriefingId(domains[next].id);
      }
      if (e.key === 'ArrowLeft') {
        const prev = (briefingIdx - 1 + domains.length) % domains.length;
        setBriefingId(domains[prev].id);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [briefing, briefingIdx, domains]);

  const handleTap = (id: string) => {
    setActiveId(id);
    setPulseCounter((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  return (
    <section id="domains" className="relative z-10 py-20 sm:py-28">
      <Container>
        <RevealOnScroll variant="up">
          <SectionHeading
            index="02"
            eyebrow="Technical Domains"
            title="Seven tracks. One living grid."
            description="Hover to ripple the green, black & white block matrix. Tap to trigger a full burst. Double-tap any track to open its briefing."
          />
        </RevealOnScroll>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {domains.map((domain, idx) => {
            const counts = getDomainCounts(domain, projects, members);
            return (
              <PixelBlockTile
                key={domain.id}
                domain={domain}
                repoCount={counts.repoCount}
                memberCount={counts.memberCount}
                isActive={activeId === domain.id}
                pulseKey={pulseCounter[domain.id] ?? 0}
                spanWide={idx === domains.length - 1 && domains.length % 2 === 1}
                onTap={() => handleTap(domain.id)}
                onOpenBriefing={() => {
                  setActiveId(domain.id);
                  setBriefingId(domain.id);
                }}
              />
            );
          })}
        </div>
      </Container>

      {/* Double-tap Briefing Overlay Modal (portaled outside transformed main) */}
      {briefing &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="domain-briefing-title"
            data-testid="domain-briefing-modal"
            onClick={() => setBriefingId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/84 sx-backdrop-in"
          >
            <div
              ref={modalPanelRef}
              key={briefing.id}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-6 sm:p-9 sx-modal-in"
            >
              {/* Top green hairline bar */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-[var(--sx-foss)]"
              />

              <div className="flex items-center justify-between gap-4 pb-5 border-b border-[var(--sx-border)]">
                <div className="flex items-center gap-3 font-mono-tech text-xs">
                  <span className="text-[var(--sx-foss)]">TRACK {briefing.index} / 07</span>
                  <span className="text-[var(--sx-border-strong)]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--sx-muted)]">{briefing.repoCountLabel}</span>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setBriefingId(null)}
                  aria-label="Close domain briefing"
                  className="sx-btn sx-btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="pt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <h3
                  id="domain-briefing-title"
                  className="font-display text-[clamp(2rem,4.6vw,3.3rem)] font-bold tracking-[-0.04em] leading-[0.98] text-[var(--sx-fg)]"
                >
                  {briefing.title}
                </h3>

                {briefing.iconUrl ? (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-[#010b13] border border-[var(--sx-border-strong)] p-3 flex items-center justify-center">
                    <img
                      src={briefing.iconUrl}
                      alt=""
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <span className="font-display text-7xl font-bold tracking-[-0.06em] text-[var(--sx-foss)]/30 leading-none select-none shrink-0">
                    {briefing.index}
                  </span>
                )}
              </div>

              <p className="mt-6 text-base leading-[1.68] text-[var(--sx-fg-secondary)] max-w-[58ch]">
                {briefing.summary}
              </p>

              <div className="mt-6 pt-4 border-t border-[var(--sx-border)] font-mono-tech text-xs flex flex-wrap gap-x-3 gap-y-2">
                {briefing.focusAreas.map((area, idx) => (
                  <React.Fragment key={area}>
                    <span className="text-[var(--sx-fg)]">{area}</span>
                    {idx < briefing.focusAreas.length - 1 && (
                      <span className="text-[var(--sx-foss)]" aria-hidden="true">
                        /
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Live Connected Repositories & Active Builders */}
              {connections && (
                <div className="mt-6 pt-6 border-t border-[var(--sx-border)] grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)]">
                        Connected Repositories
                      </p>
                      <span className="font-mono-tech text-[10px] text-[var(--sx-muted)]">
                        {connections.projects.length} shown
                      </span>
                    </div>
                    {connections.projects.length > 0 ? (
                      <div className="divide-y divide-[var(--sx-border)] border-t border-b border-[var(--sx-border)]">
                        {connections.projects.map((proj) => (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => {
                              setBriefingId(null);
                              navigate(`/projects/${proj.slug}`);
                            }}
                            className="w-full py-2.5 text-left flex items-center justify-between gap-2 group cursor-pointer"
                          >
                            <span className="min-w-0">
                              <span className="block text-sm font-medium text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] truncate transition-colors">
                                {proj.name}
                              </span>
                              <span className="block font-mono-tech text-[10px] text-[var(--sx-muted)] truncate">
                                {proj.category} · {proj.year}
                              </span>
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] shrink-0 transition-colors" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="font-mono-tech text-xs text-[var(--sx-muted)]">
                        No repositories tagged yet.
                      </p>
                    )}
                    <div className="mt-3">
                      <PixelButton
                        variant="secondary"
                        size="sm"
                        data-testid="domain-open-projects-btn"
                        onClick={() => {
                          setBriefingId(null);
                          navigate(connections.projectsHref);
                        }}
                      >
                        Explore matching repos
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </PixelButton>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)]">
                        Active Builders
                      </p>
                      <span className="font-mono-tech text-[10px] text-[var(--sx-muted)]">
                        {connections.members.length} shown
                      </span>
                    </div>
                    {connections.members.length > 0 ? (
                      <div className="divide-y divide-[var(--sx-border)] border-t border-b border-[var(--sx-border)]">
                        {connections.members.map((mem) => (
                          <button
                            key={mem.id}
                            type="button"
                            onClick={() => {
                              setBriefingId(null);
                              navigate(`/members?member=${mem.id}`);
                            }}
                            className="w-full py-2.5 text-left flex items-center justify-between gap-2 group cursor-pointer"
                          >
                            <span className="min-w-0">
                              <span className="block text-sm font-medium text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] truncate transition-colors">
                                {mem.displayName}
                              </span>
                              <span className="block font-mono-tech text-[10px] text-[var(--sx-muted)] truncate">
                                {mem.role}
                              </span>
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] shrink-0 transition-colors" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="font-mono-tech text-xs text-[var(--sx-muted)]">
                        No builders matched yet.
                      </p>
                    )}
                    <div className="mt-3">
                      <PixelButton
                        variant="secondary"
                        size="sm"
                        data-testid="domain-open-members-btn"
                        onClick={() => {
                          setBriefingId(null);
                          navigate(connections.membersHref);
                        }}
                      >
                        Meet matching builders
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </PixelButton>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-7 pt-4 border-t border-[var(--sx-border)] flex items-center justify-between gap-4">
                <span className="font-mono-tech text-[11px] text-[var(--sx-muted)]">
                  Press Esc to close · ←/→ to cycle tracks
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBriefingId(
                        domains[(briefingIdx - 1 + domains.length) % domains.length].id
                      )
                    }
                    aria-label="Previous domain briefing"
                    className="sx-btn sx-btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBriefingId(domains[(briefingIdx + 1) % domains.length].id)
                    }
                    aria-label="Next domain briefing"
                    className="sx-btn sx-btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
