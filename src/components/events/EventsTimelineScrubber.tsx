import React, { useState } from 'react';
import type { TimelineNode } from '../../lib/eventsTimeline';

interface EventsTimelineScrubberProps {
  nodes: readonly TimelineNode[];
  activeEventId: string | null;
  onSelectNode: (eventId: string) => void;
}

/**
 * Interactive Horizontal Chronology Scrubber connecting every SCEPTIX event
 * from Club Inauguration (2023) to the upcoming flagship edition.
 * Clicking any node smoothly scrolls to that card and highlights it.
 */
export const EventsTimelineScrubber: React.FC<EventsTimelineScrubberProps> = ({
  nodes,
  activeEventId,
  onSelectNode,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  if (nodes.length === 0) return null;

  const focusedNode =
    nodes.find((n) => n.id === hoveredId) ??
    nodes.find((n) => n.id === activeEventId) ??
    nodes[nodes.length - 1];

  const activeIdx = nodes.findIndex((n) => n.id === activeEventId);
  const progress =
    activeIdx >= 0 ? nodes[activeIdx].position : 1;

  return (
    <section
      aria-label="Interactive chronology scrubber"
      data-testid="events-timeline-scrubber"
      className="relative z-10 mt-5 border border-[var(--sx-border)] bg-[var(--sx-bg)]/80 px-4 sm:px-6 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 font-mono-tech text-[10.5px]">
        <span className="uppercase tracking-[0.18em] text-[var(--sx-foss)]">
          Timeline Scrubber · {String(nodes.length).padStart(2, '0')} Milestones
        </span>
        {focusedNode && (
          <span className="text-[var(--sx-fg-secondary)] truncate max-w-full">
            <strong className="text-[var(--sx-fg)]">{focusedNode.year}</strong> ·{' '}
            {focusedNode.title}{' '}
            <span className="text-[var(--sx-muted)]">({focusedNode.category})</span>
          </span>
        )}
      </div>

      {/* Scrollable track container for narrow mobile viewports */}
      <div className="overflow-x-auto no-scrollbar pb-1">
        <div className="relative min-w-[540px] px-2 pt-3 pb-6">
          {/* Base hairline */}
          <div
            aria-hidden="true"
            className="absolute left-2 right-2 top-[17px] h-[2px] bg-[var(--sx-border)]"
          />
          {/* Progress highlight hairline */}
          <div
            aria-hidden="true"
            style={{ transform: `scaleX(${Math.max(0.05, progress)})` }}
            className="absolute left-2 right-2 top-[17px] h-[2px] bg-[var(--sx-foss)] origin-left transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />

          <div className="relative flex items-start justify-between">
            {nodes.map((node) => {
              const isSelected = node.id === activeEventId;
              const isUpcoming = node.timing === 'Upcoming';
              return (
                <button
                  key={node.id}
                  type="button"
                  data-testid={`timeline-node-${node.id}`}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(node.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => onSelectNode(node.id)}
                  aria-label={`Jump to ${node.title} (${node.year})`}
                  className="group relative flex flex-col items-center cursor-pointer focus-visible:outline-none"
                >
                  <span
                    className={`w-3 h-3 border-2 transition-all duration-250 ${
                      isSelected
                        ? 'bg-[var(--sx-foss)] border-[var(--sx-foss)] scale-125'
                        : isUpcoming
                          ? 'bg-[var(--sx-bg)] border-[var(--sx-foss)] group-hover:bg-[var(--sx-foss)] group-hover:scale-125'
                          : 'bg-[var(--sx-bg)] border-[var(--sx-border-strong)] group-hover:border-[var(--sx-foss)] group-hover:bg-[var(--sx-foss)] group-hover:scale-125'
                    }`}
                  />
                  <span
                    className={`mt-2.5 font-mono-tech text-[9.5px] uppercase tracking-[0.12em] whitespace-nowrap transition-colors ${
                      isSelected || isUpcoming
                        ? 'text-[var(--sx-foss)] font-medium'
                        : 'text-[var(--sx-muted)] group-hover:text-[var(--sx-fg)]'
                    }`}
                  >
                    {node.year}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
