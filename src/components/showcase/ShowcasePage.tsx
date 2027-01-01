import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, Copy, Download, Eye, X } from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { ShareLinkButton } from '../ui/ShareLinkButton';
import { COMPONENT_SNIPPETS, STANDALONE_DEMOS, type StandaloneDemoItem } from '../../lib/showcase';
import { copyTextToClipboard } from '../../lib/shareLinks';
import { useFocusTrap } from '../../hooks/useFocusTrap';

/**
 * Standalone HTML Showcase & Copyable Component Kit Hub (/showcase)
 * Lets teammates preview, download, and reuse all 5 standalone offline HTML demos and core snippets.
 */
export const ShowcasePage: React.FC = () => {
  const [previewDemo, setPreviewDemo] = useState<StandaloneDemoItem | null>(null);
  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(Boolean(previewDemo), modalRef, closeRef);

  useEffect(() => {
    if (!previewDemo) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDemo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [previewDemo]);

  const handleCopySnippet = async (id: string, code: string) => {
    await copyTextToClipboard(code);
    setCopiedSnippetId(id);
    window.setTimeout(() => setCopiedSnippetId((cur) => (cur === id ? null : cur)), 1800);
  };

  return (
    <div className="pt-28 sm:pt-36 pb-20">
      <Container>
        <RevealOnScroll variant="up">
          <div className="pb-10 border-b border-[var(--sx-border-strong)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech text-xs text-[var(--sx-foss)] uppercase tracking-[0.2em] mb-3">
                06 / Teammate Kit
              </p>
              <h1 className="font-display text-[clamp(2.6rem,6vw,5rem)] font-bold tracking-[-0.045em] leading-[0.94] text-[var(--sx-fg)]">
                Standalone Demos &amp;<br />Reusable Snippets.
              </h1>
            </div>
            <div className="flex flex-col items-start lg:items-end gap-3">
              <p className="text-sm sm:text-base text-[var(--sx-muted)] max-w-[42ch] leading-[1.65] lg:text-right">
                Self-contained offline HTML snapshots with embedded icons and ready-to-copy UI
                primitives for rapid sharing with teammates.
              </p>
              <ShareLinkButton path="/showcase" label="Share hub link" />
            </div>
          </div>
        </RevealOnScroll>

        {/* Standalone HTML Demos */}
        <section aria-labelledby="demos-heading" className="mt-14">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2
              id="demos-heading"
              className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--sx-foss)]"
            >
              Offline HTML Snapshots
            </h2>
            <span className="font-mono-tech text-[11px] text-[var(--sx-muted)]">
              {String(STANDALONE_DEMOS.length).padStart(2, '0')} files in /public
            </span>
          </div>

          <div className="border-t border-[var(--sx-border-strong)]">
            {STANDALONE_DEMOS.map((demo) => (
              <div
                key={demo.id}
                className="py-6 border-b border-[var(--sx-border)] grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                <div className="lg:col-span-1 font-mono-tech text-xs text-[var(--sx-foss)]">
                  {demo.index}
                </div>

                <div className="lg:col-span-6">
                  <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                    {demo.title}
                  </h3>
                  <p className="mt-1 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                    {demo.filename}
                  </p>
                  <p className="mt-2.5 text-sm leading-[1.65] text-[var(--sx-fg-secondary)] max-w-[58ch]">
                    {demo.summary}
                  </p>
                  <p className="mt-2.5 font-mono-tech text-[11px] text-[var(--sx-muted)]">
                    {demo.highlights.join(' · ')}
                  </p>
                </div>

                <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-2">
                  <button
                    type="button"
                    data-testid={`preview-demo-${demo.id}`}
                    onClick={() => setPreviewDemo(demo)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--sx-border-strong)] font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-fg)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    Preview
                  </button>
                  <a
                    href={demo.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--sx-border-strong)] font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-fg)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] transition-colors"
                  >
                    Open
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={demo.href}
                    download={demo.filename}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--sx-foss)] font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-foss)] hover:bg-[var(--sx-foss)] hover:text-[var(--sx-on-foss)] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Copyable Component Snippets */}
        <section aria-labelledby="snippets-heading" className="mt-16">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2
              id="snippets-heading"
              className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[var(--sx-foss)]"
            >
              Reusable Component Snippets
            </h2>
            <span className="font-mono-tech text-[11px] text-[var(--sx-muted)]">
              Copy &amp; drop into any project
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {COMPONENT_SNIPPETS.map((snippet) => {
              const copied = copiedSnippetId === snippet.id;
              return (
                <article
                  key={snippet.id}
                  className="border border-[var(--sx-border-strong)] bg-[var(--sx-surface)]/35 flex flex-col"
                >
                  <div className="px-5 py-4 border-b border-[var(--sx-border)] flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold tracking-[-0.025em] text-[var(--sx-fg)]">
                        {snippet.title}
                      </h3>
                      <p className="mt-1 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--sx-muted)]">
                        {snippet.sourceFile}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`copy-snippet-${snippet.id}`}
                      onClick={() => void handleCopySnippet(snippet.id, snippet.code)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-mono-tech text-[11px] uppercase tracking-[0.1em] cursor-pointer transition-colors shrink-0 ${
                        copied
                          ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
                          : 'border-[var(--sx-border-strong)] text-[var(--sx-fg)] hover:border-[var(--sx-foss)]'
                      }`}
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <p className="px-5 pt-4 text-sm text-[var(--sx-fg-secondary)] leading-[1.6]">
                    {snippet.description}
                  </p>

                  <pre className="m-5 p-4 bg-[#070707] text-[#e6e6e6] border border-white/10 font-mono-tech text-[11.5px] leading-[1.58] overflow-x-auto">
                    <code>{snippet.code}</code>
                  </pre>
                </article>
              );
            })}
          </div>
        </section>
      </Container>

      {/* Live Preview Modal */}
      {previewDemo &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${previewDemo.title}`}
            className="fixed inset-0 z-[72] flex items-center justify-center p-3 sm:p-6 bg-black/86 sx-backdrop-in"
            onClick={() => setPreviewDemo(null)}
          >
            <div
              ref={modalRef}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-6xl h-[88dvh] border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] flex flex-col overflow-hidden sx-modal-in"
            >
              <div className="px-4 py-3 border-b border-[var(--sx-border)] flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-foss)] truncate">
                    Live Preview · {previewDemo.filename}
                  </p>
                  <p className="font-display text-base font-bold text-[var(--sx-fg)] truncate">
                    {previewDemo.title}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={previewDemo.href}
                    target="_blank"
                    rel="noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--sx-border-strong)] font-mono-tech text-[11px] hover:border-[var(--sx-foss)]"
                  >
                    New tab ↗
                  </a>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setPreviewDemo(null)}
                    aria-label="Close live preview"
                    className="w-8 h-8 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:bg-[var(--sx-fg)] hover:text-[var(--sx-bg)] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <iframe
                title={previewDemo.title}
                src={previewDemo.href}
                className="flex-1 w-full bg-[var(--sx-bg)] border-0"
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
