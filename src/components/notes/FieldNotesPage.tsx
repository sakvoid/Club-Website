import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { ShareLinkButton } from '../ui/ShareLinkButton';
import {
  FIELD_NOTES,
  HACKATHON_EDITIONS,
  filterFieldNotes,
  getFieldNoteCategories,
  type FieldNote,
} from '../../lib/fieldNotes';
import { useRouter } from '../layout/RouterContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';

/**
 * Field Notes & Hackathon Archive (/notes)
 * Static editorial dispatches & verified hackathon ledger with deep-link reader drawer.
 */
export const FieldNotesPage: React.FC = () => {
  const { navigate } = useRouter();
  const categories = useMemo(() => getFieldNoteCategories(), []);
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [activeNote, setActiveNote] = useState<FieldNote | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(Boolean(activeNote), drawerRef, closeBtnRef);

  const filtered = useMemo(
    () => filterFieldNotes(FIELD_NOTES, category, query),
    [category, query],
  );

  // Open note directly from deep link (/notes?note=<id>)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const noteId = params.get('note');
    if (noteId) {
      const found = FIELD_NOTES.find((n) => n.id === noteId);
      if (found) setActiveNote(found);
    }
  }, []);

  useEffect(() => {
    if (!activeNote) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveNote(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeNote]);

  return (
    <div className="pt-28 sm:pt-36 pb-20">
      <Container>
        <RevealOnScroll variant="up">
          <div className="pb-10 border-b border-[var(--sx-border-strong)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech text-xs text-[var(--sx-foss)] uppercase tracking-[0.2em] mb-3">
                05 / Archive &amp; Dispatches
              </p>
              <h1 className="font-display text-[clamp(2.6rem,6vw,5rem)] font-bold tracking-[-0.045em] leading-[0.94] text-[var(--sx-fg)]">
                Field Notes &amp;<br />Hackathon Archive.
              </h1>
            </div>
            <p className="text-sm sm:text-base text-[var(--sx-muted)] max-w-[44ch] leading-[1.65]">
              Retrospectives from 36-hour build sprints, architecture notes behind club tools,
              and stories from building open software at SJEC.
            </p>
          </div>
        </RevealOnScroll>

        {/* Hackathon Editions Ledger */}
        <section aria-labelledby="hackathon-archive-heading" className="mt-14">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2
              id="hackathon-archive-heading"
              className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--sx-foss)]"
            >
              Hackathon Editions
            </h2>
            <span className="font-mono-tech text-[11px] text-[var(--sx-muted)]">
              {String(HACKATHON_EDITIONS.length).padStart(2, '0')} records
            </span>
          </div>

          <div className="border-t border-[var(--sx-border-strong)]">
            {HACKATHON_EDITIONS.map((ed) => (
              <div
                key={ed.id}
                className="py-6 border-b border-[var(--sx-border)] grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-2 font-mono-tech text-xs">
                  <span className="text-[var(--sx-fg)] font-semibold">{ed.year}</span>
                  <span className="block mt-1 text-[10px] uppercase tracking-[0.14em] text-[var(--sx-foss)]">
                    {ed.status}
                  </span>
                </div>
                <div className="md:col-span-6">
                  <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                    {ed.edition}
                  </h3>
                  <p className="mt-1 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                    {ed.format}
                  </p>
                  <p className="mt-2 text-sm text-[var(--sx-fg-secondary)] leading-[1.6] max-w-[54ch]">
                    {ed.highlight}
                  </p>
                </div>
                <div className="md:col-span-4 flex flex-wrap md:justify-end gap-2">
                  {ed.tooling.map((t) => {
                    const isExt = t.href.startsWith('http');
                    return (
                      <a
                        key={t.label}
                        href={t.href}
                        target={isExt ? '_blank' : undefined}
                        rel={isExt ? 'noreferrer' : undefined}
                        onClick={
                          isExt
                            ? undefined
                            : (e) => {
                                e.preventDefault();
                                navigate(t.href);
                              }
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--sx-border-strong)] font-mono-tech text-[11px] text-[var(--sx-fg)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] transition-colors"
                      >
                        <span>{t.label}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Field Notes Filter Bar */}
        <section aria-labelledby="field-notes-heading" className="mt-16">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--sx-border)]">
            <div>
              <h2
                id="field-notes-heading"
                className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3"
              >
                Dispatches &amp; Field Notes
              </h2>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = cat === category;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(cat)}
                      className={`sx-skill-btn px-3 py-1.5 border font-mono-tech text-[11px] uppercase tracking-[0.1em] cursor-pointer ${
                        active
                          ? 'border-[var(--sx-foss)] text-[var(--sx-fg)] bg-[var(--sx-foss)]/10'
                          : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:border-[var(--sx-border-strong)] hover:text-[var(--sx-fg)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="w-4 h-4 text-[var(--sx-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, years, tags..."
                aria-label="Search field notes"
                className="w-full pl-9 pr-3 py-2 border border-[var(--sx-border-strong)] bg-transparent text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:outline-none focus:border-[var(--sx-foss)]"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-16 text-center font-mono-tech text-sm text-[var(--sx-muted)]">
              No field notes match “{query}”.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {filtered.map((note) => (
                <article
                  key={note.id}
                  className="group border border-[var(--sx-border)] bg-[var(--sx-surface)]/35 hover:border-[var(--sx-foss)] transition-colors p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-[0.16em]">
                      <span className="text-[var(--sx-foss)]">
                        {note.index} · {note.category}
                      </span>
                      <span className="text-[var(--sx-muted)]">
                        {note.dateLabel} · {note.readTime}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.1] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors">
                      {note.title}
                    </h3>
                    <p className="mt-3 text-sm leading-[1.65] text-[var(--sx-fg-secondary)]">
                      {note.summary}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      data-testid={`open-note-${note.id}`}
                      onClick={() => setActiveNote(note)}
                      className="sx-underline-link font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[var(--sx-fg)] hover:text-[var(--sx-foss)] cursor-pointer"
                    >
                      Read note
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <ShareLinkButton path={`/notes?note=${note.id}`} label="Link" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </Container>

      {/* Deep-Linkable Reader Modal */}
      {activeNote &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="note-reader-title"
            className="fixed inset-0 z-[72] flex items-center justify-center p-4 bg-black/82 sx-backdrop-in"
            onClick={() => setActiveNote(null)}
          >
            <div
              ref={drawerRef}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[88dvh] overflow-y-auto border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-6 sm:p-9 sx-modal-in"
            >
              <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[3px] bg-[var(--sx-foss)]" />
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--sx-border)]">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[var(--sx-foss)]">
                  {activeNote.category} · {activeNote.dateLabel}
                </span>
                <div className="flex items-center gap-2">
                  <ShareLinkButton path={`/notes?note=${activeNote.id}`} label="Share" />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setActiveNote(null)}
                    aria-label="Close note reader"
                    className="w-9 h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:bg-[var(--sx-fg)] hover:text-[var(--sx-bg)] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <h3
                id="note-reader-title"
                className="mt-6 font-display text-[clamp(1.85rem,4vw,2.75rem)] font-bold tracking-[-0.035em] leading-[1.06]"
              >
                {activeNote.title}
              </h3>

              <div className="mt-6 space-y-4 text-[15px] leading-[1.75] text-[var(--sx-fg-secondary)]">
                {activeNote.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <div className="mt-8 pt-5 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-4 font-mono-tech text-xs">
                <span className="text-[var(--sx-muted)]">{activeNote.tags.join(' / ')}</span>
                <div className="flex flex-wrap gap-3">
                  {activeNote.relatedProjectSlug && (
                    <a
                      href={`/projects/${activeNote.relatedProjectSlug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const slug = activeNote.relatedProjectSlug!;
                        setActiveNote(null);
                        navigate(`/projects/${slug}`);
                      }}
                      className="sx-underline-link text-[var(--sx-foss)]"
                    >
                      Related repo ↗
                    </a>
                  )}
                  {activeNote.relatedEventId && (
                    <a
                      href={`/events?event=${activeNote.relatedEventId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const id = activeNote.relatedEventId!;
                        setActiveNote(null);
                        navigate(`/events?event=${id}`);
                      }}
                      className="sx-underline-link text-[var(--sx-fg)] hover:text-[var(--sx-foss)]"
                    >
                      Related event ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
