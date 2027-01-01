import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Calendar,
  Code2,
  Compass,
  CornerDownLeft,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  buildPaletteIndex,
  searchPaletteItems,
  type PaletteCategory,
  type PaletteItem,
} from '../../lib/commandPalette';
import { getEvents, getMembers, getProjects } from '../../lib/data';
import { useTheme } from '../layout/ThemeContext';
import { useRouter } from '../layout/RouterContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenJoin: () => void;
  onOpenShortcuts: () => void;
  onOpenTerminal?: () => void;
  onToggleMotion?: () => void;
  onReplayIntro: () => void;
}

const CATEGORY_LABEL: Record<PaletteCategory, string> = {
  action: 'Quick Actions',
  page: 'Pages',
  project: 'Projects',
  event: 'Events',
  member: 'Members',
};

const CATEGORY_ICON: Record<PaletteCategory, React.FC<{ className?: string }>> = {
  action: Sparkles,
  page: Compass,
  project: Code2,
  event: Calendar,
  member: User,
};

/**
 * Interactive Cmd+K Command Palette across Pages, Projects, Events, Members, and Quick Actions.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onOpenJoin,
  onOpenShortcuts,
  onOpenTerminal,
  onToggleMotion,
  onReplayIntro,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(open, panelRef, inputRef);

  const items = useMemo(
    () =>
      buildPaletteIndex(
        getProjects(),
        getEvents(),
        getMembers(),
        theme === 'dark' ? 'Light' : 'Dark',
      ),
    [theme],
  );

  const results = useMemo(() => searchPaletteItems(items, query, 20), [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const executeItem = (item: PaletteItem) => {
    onClose();
    if (item.path) {
      navigate(item.path);
      return;
    }
    if (item.actionId === 'toggle-theme') {
      toggleTheme({ x: window.innerWidth / 2, y: 40 });
    } else if (item.actionId === 'open-join') {
      onOpenJoin();
    } else if (item.actionId === 'open-shortcuts') {
      onOpenShortcuts();
    } else if (item.actionId === 'open-terminal') {
      onOpenTerminal?.();
    } else if (item.actionId === 'toggle-motion') {
      onToggleMotion?.();
    } else if (item.actionId === 'replay-intro') {
      onReplayIntro();
    } else if (item.actionId === 'open-graph') {
      navigate('/projects?view=graph');
    }
  };

  if (!open || typeof document === 'undefined') return null;

  // Group results while keeping a continuous flat index for keyboard stepping
  const grouped: { category: PaletteCategory; entries: { item: PaletteItem; flatIndex: number }[] }[] = [];
  results.forEach((item, flatIndex) => {
    const existing = grouped.find((g) => g.category === item.category);
    if (existing) existing.entries.push({ item, flatIndex });
    else grouped.push({ category: item.category, entries: [{ item, flatIndex }] });
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
      data-testid="command-palette"
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-3 sm:px-6 bg-black/82 sx-backdrop-in"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) =>
              results.length ? (prev - 1 + results.length) % results.length : 0,
            );
          } else if (e.key === 'Enter' && results[activeIndex]) {
            e.preventDefault();
            executeItem(results[activeIndex]);
          }
        }}
        className="relative w-full max-w-2xl border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] shadow-2xl sx-modal-in overflow-hidden"
      >
        {/* Top FOSS hairline accent */}
        <div aria-hidden="true" className="h-[2px] w-full bg-[var(--sx-foss)]" />

        {/* Search bar */}
        <div className="flex items-center gap-3 px-4 sm:px-5 border-b border-[var(--sx-border)]">
          <Search className="w-4 h-4 text-[var(--sx-foss)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to project, event, member, or action..."
            data-testid="command-palette-input"
            aria-label="Search commands and archive"
            className="w-full h-14 sm:h-[58px] bg-transparent text-sm sm:text-[15px] text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear query"
              className="w-8 h-8 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="px-2 py-1 border border-[var(--sx-border)] font-mono-tech text-[10px] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-fg)] cursor-pointer transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          className="max-h-[56vh] overflow-y-auto divide-y divide-[var(--sx-border)]/50"
        >
          {results.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <p className="font-display text-lg text-[var(--sx-fg)]">No matches for “{query}”.</p>
              <p className="mt-1.5 font-mono-tech text-xs text-[var(--sx-muted)]">
                Try searching React, Hackathon, Council, or Join.
              </p>
            </div>
          ) : (
            grouped.map((group) => {
              const Icon = CATEGORY_ICON[group.category];
              return (
                <div key={group.category} className="py-2">
                  <p className="px-4 sm:px-5 pt-1.5 pb-1 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-muted)]">
                    {CATEGORY_LABEL[group.category]}
                  </p>
                  {group.entries.map(({ item, flatIndex }) => {
                    const active = flatIndex === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-idx={flatIndex}
                        data-testid={`palette-item-${item.id}`}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => executeItem(item)}
                        className={`w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--sx-surface)] text-[var(--sx-fg)]'
                            : 'text-[var(--sx-fg-secondary)] hover:bg-[var(--sx-surface)]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-7 h-7 border inline-flex items-center justify-center shrink-0 transition-colors ${
                              active
                                ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
                                : 'border-[var(--sx-border)] text-[var(--sx-muted)]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--sx-fg)] truncate">
                              {item.title}
                            </p>
                            <p className="font-mono-tech text-[11px] text-[var(--sx-muted)] truncate">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="hidden sm:inline font-mono-tech text-[10px] text-[var(--sx-muted)]">
                            {item.meta}
                          </span>
                          {active ? (
                            <CornerDownLeft
                              className="w-3.5 h-3.5 text-[var(--sx-foss)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowUpRight
                              className="w-3.5 h-3.5 text-[var(--sx-border-strong)]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-[var(--sx-border)] bg-[var(--sx-surface)]/45 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-[var(--sx-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span>Press ? for all shortcuts</span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
