import React, { useEffect, useState } from 'react';

const HOME_SECTIONS = [
  { id: 'hero', num: '00', label: 'Hero' },
  { id: 'about', num: '01', label: 'About' },
  { id: 'domains', num: '02', label: 'Domains' },
  { id: 'timeline', num: '03', label: 'Timeline' },
  { id: 'featured-projects', num: '04', label: 'Projects' },
  { id: 'featured-events', num: '05', label: 'Events' },
  { id: 'committee', num: '06', label: 'Council' },
  { id: 'explore', num: '07', label: 'Explore' },
] as const;

/**
 * Quiet editorial desktop-only section jump rail pinned left on wide screens.
 * Tracks reading position across the Home narrative without obstructing content.
 */
export const SectionJumpRail: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('hero');

  useEffect(() => {
    const els = HOME_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!els.length || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: [0.05, 0.25, 0.6] },
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      aria-label="Home section index"
      className="hidden 2xl:flex fixed left-5 top-1/2 -translate-y-1/2 z-30 flex-col gap-1.5 select-none"
    >
      {HOME_SECTIONS.map((s) => {
        const active = activeId === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              const target = document.getElementById(s.id);
              if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            aria-label={`Jump to ${s.label}`}
            aria-current={active ? 'true' : undefined}
            className="group flex items-center gap-2 py-0.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
          >
            <span
              className={`h-px transition-all duration-300 ${
                active
                  ? 'w-5 bg-[var(--sx-foss)]'
                  : 'w-2.5 bg-[var(--sx-border-strong)] group-hover:w-4 group-hover:bg-[var(--sx-fg)]'
              }`}
            />
            <span
              className={`font-mono-tech text-[10px] tracking-[0.12em] transition-colors ${
                active
                  ? 'text-[var(--sx-foss)]'
                  : 'text-[var(--sx-muted)]/60 group-hover:text-[var(--sx-fg)]'
              }`}
            >
              {s.num}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
