import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Keyboard, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Navigation',
    items: [
      { keys: ['⌘', 'K'], label: 'Open Command Palette search' },
      { keys: ['/'], label: 'Quick search across archive' },
      { keys: ['G', 'H'], label: 'Go to Home' },
      { keys: ['G', 'P'], label: 'Go to The Repo (Projects)' },
      { keys: ['G', 'E'], label: 'Go to Events Archive' },
      { keys: ['G', 'M'], label: 'Go to The Team (Members)' },
    ],
  },
  {
    title: 'Actions & Views',
    items: [
      { keys: ['T'], label: 'Toggle Dark / Light pixel cascade' },
      { keys: ['J'], label: 'Open Join SCEPTIX onboarding' },
      { keys: ['`'], label: 'Toggle interactive lore terminal' },
      { keys: ['?'], label: 'Toggle this shortcuts reference' },
      { keys: ['Esc'], label: 'Close any open modal or menu' },
    ],
  },
] as const;

/**
 * Minimal keyboard shortcuts reference sheet triggered by pressing "?".
 */
export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  useFocusTrap(open, panelRef, closeBtnRef);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      data-testid="shortcuts-modal"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/84 sx-backdrop-in"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-6 sm:p-7 sx-modal-in"
      >
        <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[2px] bg-[var(--sx-foss)]" />
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--sx-border)]">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-[var(--sx-foss)]" aria-hidden="true" />
            <h2 id="shortcuts-modal-title" className="font-display text-xl font-bold tracking-[-0.03em]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="w-9 h-9 border border-[var(--sx-border)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-2.5">
                {group.title}
              </p>
              <div className="divide-y divide-[var(--sx-border)] border-t border-b border-[var(--sx-border)]">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-[var(--sx-fg-secondary)]">{item.label}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={k}>
                          <kbd className="min-w-[24px] px-1.5 py-0.5 border border-[var(--sx-border-strong)] bg-[var(--sx-surface)] font-mono-tech text-[11px] text-[var(--sx-fg)] text-center">
                            {k}
                          </kbd>
                          {idx < item.keys.length - 1 && (
                            <span className="font-mono-tech text-[10px] text-[var(--sx-muted)]">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};
