import React, { useEffect, useRef, useState } from 'react';
import { Code2, MoveHorizontal } from 'lucide-react';
import type { Project } from '../../lib/types';

interface CodeToProductProps {
  project: Project;
  imageUrl: string;
  onImageError?: () => void;
  onOpenCaseStudy: () => void;
}

const ASCII_EDGE = '.:-+*=%#@01<>{}/';

function buildIllustrativeCode(project: Project): string[] {
  const safeId = project.repoName.replace(/[^a-zA-Z0-9_]/g, '_');
  const stackStr = project.stack.map((s) => `'${s}'`).join(', ');
  return [
    `// github.com/sceptix-club/${project.repoName}`,
    `// Illustrative source view · ${project.license}`,
    `import { ship } from '@sceptix/core';`,
    ``,
    `export const ${safeId} = {`,
    `  name: '${project.name}',`,
    `  category: '${project.category}',`,
    `  year: ${project.year},`,
    `  status: '${project.status}',`,
    `  stack: [${stackStr}],`,
    `  openSource: true,`,
    `};`,
    ``,
    `export default function launch() {`,
    `  return ship(${safeId}, {`,
    `    accessibility: 'WCAG-AA',`,
    `    mobileParity: true,`,
    `  });`,
    `}`,
  ];
}

/**
 * Interactive Source Code <-> Product Comparison ("Code becoming reality").
 * - Layer 1: Syntax-highlighted illustrative public code snippet
 * - Layer 2: Actual uncropped project screenshot revealed via clip-path
 * - Desktop: smooth cursor tracking; Mobile: horizontal finger drag with vertical scroll intent guard
 * - Narrow FOSS-green ASCII distortion boundary + short automatic discovery sweep
 */
export const CodeToProduct: React.FC<CodeToProductProps> = ({
  project,
  imageUrl,
  onImageError,
  onOpenCaseStudy,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ratio, setRatio] = useState(0.76);
  const [interacted, setInteracted] = useState(false);
  const [glyphSeed, setGlyphSeed] = useState(0);
  const dragIntentRef = useRef<{ x: number; y: number; mode: 'undecided' | 'h' | 'v' } | null>(
    null,
  );
  const lines = buildIllustrativeCode(project);

  // One-time gentle automatic sweep demo so mobile & desktop visitors discover the slider
  useEffect(() => {
    const el = containerRef.current;
    if (!el || interacted) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    let started = false;
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              if (!entries[0]?.isIntersecting || started) return;
              started = true;
              const start = performance.now();
              const dur = 1900;
              const tick = (now: number) => {
                if (interacted) return;
                const t = Math.min(1, (now - start) / dur);
                const val =
                  t < 0.45
                    ? 0.88 - (t / 0.45) * 0.6
                    : 0.28 + ((t - 0.45) / 0.55) * 0.48;
                setRatio(val);
                setGlyphSeed(Math.floor(t * 24));
                if (t < 1) rafId = requestAnimationFrame(tick);
              };
              rafId = requestAnimationFrame(tick);
              io?.disconnect();
            },
            { threshold: 0.35 },
          )
        : null;

    io?.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, [interacted]);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const next = Math.min(0.96, Math.max(0.04, (clientX - rect.left) / rect.width));
    setRatio(next);
    setGlyphSeed((s) => s + 1);
  };

  const edgeGlyphs = Array.from({ length: 8 })
    .map((_, i) => ASCII_EDGE[(glyphSeed + i * 3) % ASCII_EDGE.length])
    .join('\n');

  return (
    <div
      ref={containerRef}
      data-cursor="DRAG"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        setInteracted(true);
        updateFromClientX(e.clientX);
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (!t) return;
        dragIntentRef.current = { x: t.clientX, y: t.clientY, mode: 'undecided' };
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        const st = dragIntentRef.current;
        if (!t || !st) return;
        const dx = Math.abs(t.clientX - st.x);
        const dy = Math.abs(t.clientY - st.y);
        if (st.mode === 'undecided' && (dx > 8 || dy > 8)) {
          st.mode = dx > dy ? 'h' : 'v';
        }
        if (st.mode === 'h') {
          setInteracted(true);
          updateFromClientX(t.clientX);
        }
      }}
      onTouchEnd={() => {
        dragIntentRef.current = null;
      }}
      style={{ touchAction: 'pan-y' }}
      className="relative w-full h-full aspect-[16/10] bg-[#070a0d] overflow-hidden select-none"
    >
      {/* Layer 1: Syntax-highlighted illustrative source code */}
      <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-between bg-[#070a0d] font-mono-tech text-[10px] sm:text-[11.5px] leading-[1.6] text-[#9aa5b1] overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[9px] sm:text-[10px] text-white/55">
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="w-3 h-3 text-[#39d353]" aria-hidden="true" />
            {project.repoName}/index.ts
          </span>
          <span>Illustrative code</span>
        </div>
        <pre className="my-auto pt-2 overflow-hidden whitespace-pre-wrap break-all">
          {lines.map((line, i) => {
            const isComment = line.trim().startsWith('//');
            const isKey = /^\s*(import|export|return)/.test(line);
            return (
              <div
                key={i}
                className={
                  isComment
                    ? 'text-[#39d353]/70'
                    : isKey
                      ? 'text-[#f5f5f5]'
                      : 'text-[#a1a1a1]'
                }
              >
                <span className="inline-block w-5 text-white/25 select-none">{i + 1}</span>
                {line}
              </div>
            );
          })}
        </pre>
      </div>

      {/* Layer 2: Finished product screenshot revealed smoothly right of divider */}
      <div
        className="absolute inset-0 bg-[#06080c] pointer-events-none"
        style={{ clipPath: `inset(0 0 0 ${(1 - ratio) * 100}%)` }}
      >
        <img
          src={imageUrl}
          alt={`${project.name} finished product interface`}
          referrerPolicy="no-referrer"
          onError={onImageError}
          className="w-full h-full object-contain"
        />
      </div>

      {/* Narrow crackling ASCII distortion divider + draggable handle */}
      <div
        aria-hidden="true"
        style={{ left: `${(1 - ratio) * 100}%` }}
        className="pointer-events-none absolute top-0 bottom-0 w-[2px] -translate-x-1/2 bg-[#39d353] flex flex-col items-center justify-center z-10"
      >
        <span className="absolute inset-y-0 -left-5 w-5 bg-gradient-to-l from-[#070a0d]/95 via-[#070a0d]/70 to-transparent" />
        <span className="absolute top-3 bottom-3 -left-3.5 font-mono-tech text-[9px] leading-[1.6] text-[#39d353]/90 whitespace-pre select-none overflow-hidden flex items-center">
          {edgeGlyphs}
        </span>
        <span className="w-8 h-8 rounded-full bg-[#39d353] text-[#050505] inline-flex items-center justify-center shadow-lg">
          <MoveHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </div>

      {/* Accessible invisible range control so keyboard & screen-reader users can scrub too */}
      <label className="sr-only" htmlFor={`compare-${project.id}`}>
        Compare source code and product preview for {project.name}
      </label>
      <input
        id={`compare-${project.id}`}
        type="range"
        min={5}
        max={95}
        value={Math.round(ratio * 100)}
        onChange={(e) => {
          setInteracted(true);
          setRatio(Number(e.target.value) / 100);
          setGlyphSeed((s) => s + 1);
        }}
        className="sr-only"
      />

      {/* Corner pill action to jump directly to case study */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenCaseStudy();
        }}
        className="absolute right-2.5 bottom-2.5 z-20 px-2.5 py-1 bg-black/80 text-white border border-white/20 hover:border-[#39d353] hover:text-[#39d353] font-mono-tech text-[10px] uppercase tracking-[0.12em] cursor-pointer transition-colors"
      >
        Code / Product
      </button>
    </div>
  );
};
