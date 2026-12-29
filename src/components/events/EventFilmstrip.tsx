import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface EventFilmstripProps {
  images: string[];
  title: string;
}

/**
 * Interactive Photography Filmstrip for completed events.
 * - Desktop: moving cursor left-to-right scrubs across available frames like a video editor
 * - Mobile: native horizontal scroll-snap swipe gallery with frame counter
 * - Tap any frame for fullscreen viewer with swipe-down dismissal & Prev/Next controls
 */
export const EventFilmstrip: React.FC<EventFilmstripProps> = ({ images, title }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const railRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(lightboxOpen, lightboxRef, lightboxCloseRef);

  const validImages = images.filter((url) => !failed[url]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveIdx((i) => (i + 1) % validImages.length);
      if (e.key === 'ArrowLeft')
        setActiveIdx((i) => (i - 1 + validImages.length) % validImages.length);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen, validImages.length]);

  if (validImages.length === 0) return null;

  const handleDesktopScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || validImages.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(0.999, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const next = Math.floor(ratio * validImages.length);
    if (next !== activeIdx) setActiveIdx(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-muted)]">
        <span>
          <span className="hidden sm:inline">Hover to scrub frames · tap to expand</span>
          <span className="sm:hidden">Swipe frames · tap to expand</span>
        </span>
        <span className="text-[var(--sx-foss)]">
          {String(activeIdx + 1).padStart(2, '0')} / {String(validImages.length).padStart(2, '0')}
        </span>
      </div>

      {/* Desktop scrubbable main viewer + frame bar */}
      <div
        onPointerMove={handleDesktopScrub}
        onClick={() => setLightboxOpen(true)}
        data-cursor="VIEW"
        className="hidden sm:block relative aspect-[16/9] bg-[#06080c] border border-[var(--sx-border)] overflow-hidden cursor-pointer group"
      >
        <img
          src={validImages[activeIdx]}
          alt={`${title} frame ${activeIdx + 1}`}
          referrerPolicy="no-referrer"
          onError={() =>
            setFailed((prev) => ({ ...prev, [validImages[activeIdx]]: true }))
          }
          className="w-full h-full object-contain transition-opacity duration-200"
        />
        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/80 text-white font-mono-tech text-[10px] uppercase tracking-[0.12em]">
          <Maximize2 className="w-3 h-3" aria-hidden="true" />
          Full screen
        </span>
      </div>

      {/* Thumbnail strip (desktop) / swipeable gallery (mobile) */}
      <div
        ref={railRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const cardW = el.firstElementChild?.getBoundingClientRect().width ?? 1;
          const idx = Math.round(el.scrollLeft / (cardW + 8));
          const clamped = Math.max(0, Math.min(validImages.length - 1, idx));
          if (clamped !== activeIdx && window.innerWidth < 640) setActiveIdx(clamped);
        }}
        className="flex sm:grid sm:grid-cols-4 gap-2 overflow-x-auto sm:overflow-visible snap-x snap-mandatory no-scrollbar"
      >
        {validImages.map((url, idx) => (
          <button
            key={url}
            type="button"
            onClick={() => {
              setActiveIdx(idx);
              if (window.innerWidth < 640) setLightboxOpen(true);
            }}
            aria-label={`Open frame ${idx + 1} of ${title}`}
            className={`snap-center shrink-0 w-[78vw] sm:w-auto aspect-[16/10] bg-[#06080c] border overflow-hidden cursor-pointer transition-all ${
              idx === activeIdx
                ? 'border-[var(--sx-foss)] opacity-100'
                : 'border-[var(--sx-border)] opacity-60 hover:opacity-100'
            }`}
          >
            <img
              src={url}
              alt={`${title} photo ${idx + 1}`}
              referrerPolicy="no-referrer"
              onError={() => setFailed((prev) => ({ ...prev, [url]: true }))}
              className="w-full h-full object-contain"
            />
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox with swipe-down & swipe left/right */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${title} fullscreen gallery`}
            onClick={() => setLightboxOpen(false)}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const s = touchStartRef.current;
              const t = e.changedTouches[0];
              touchStartRef.current = null;
              if (!s || !t) return;
              const dx = t.clientX - s.x;
              const dy = t.clientY - s.y;
              if (dy > 90 && Math.abs(dy) > Math.abs(dx)) setLightboxOpen(false);
              else if (Math.abs(dx) > 55 && validImages.length > 1) {
                setActiveIdx(
                  (i) => (i + (dx < 0 ? 1 : -1) + validImages.length) % validImages.length,
                );
              }
            }}
            className="fixed inset-0 z-[80] bg-black/95 flex flex-col justify-between p-4 sm:p-8 sx-backdrop-in"
          >
            <div
              className="flex items-center justify-between font-mono-tech text-xs text-white/80"
              onClick={(e) => e.stopPropagation()}
            >
              <span>
                {String(activeIdx + 1).padStart(2, '0')} /{' '}
                {String(validImages.length).padStart(2, '0')} · {title}
              </span>
              <button
                ref={lightboxCloseRef}
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close fullscreen gallery"
                className="w-11 h-11 border border-white/25 text-white inline-flex items-center justify-center hover:border-[#39d353] hover:text-[#39d353] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div
              className="relative flex-1 flex items-center justify-center my-4 min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={validImages[activeIdx]}
                alt={`${title} fullscreen frame ${activeIdx + 1}`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain"
              />
            </div>

            {validImages.length > 1 && (
              <div
                className="flex items-center justify-center gap-4"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveIdx((i) => (i - 1 + validImages.length) % validImages.length)
                  }
                  aria-label="Previous image"
                  className="w-11 h-11 border border-white/25 text-white inline-flex items-center justify-center hover:border-[#39d353] hover:text-[#39d353] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => (i + 1) % validImages.length)}
                  aria-label="Next image"
                  className="w-11 h-11 border border-white/25 text-white inline-flex items-center justify-center hover:border-[#39d353] hover:text-[#39d353] cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
};
