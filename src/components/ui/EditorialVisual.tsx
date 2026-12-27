import React from 'react';

interface EditorialVisualProps {
  pattern: 'grid' | 'orbit' | 'wave' | 'matrix' | 'prism' | 'signal';
  label?: string;
  code?: string;
  className?: string;
  accentOnHover?: boolean;
}

/**
 * Monochrome architectural SVG monograph plate for projects and events.
 * Guarantees crisp high-DPI rendering in dark/light themes with zero broken images.
 */
export const EditorialVisual: React.FC<EditorialVisualProps> = ({
  pattern,
  label,
  code,
  className = '',
  accentOnHover = true,
}) => {
  const rawId = React.useId();
  const patternId = `sx-dots-${pattern}-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      className={`group/vis relative overflow-hidden bg-[var(--sx-surface)] border border-[var(--sx-border)] sx-surface-transition ${className}`}
    >
      <svg
        viewBox="0 0 640 400"
        className="w-full h-full block transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/vis:scale-[1.04]"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.9" fill="var(--sx-fg)" opacity="0.14" />
          </pattern>
        </defs>
        <rect width="640" height="400" fill={`url(#${patternId})`} />

        {pattern === 'prism' && (
          <g stroke="var(--sx-fg)" fill="none">
            <polygon points="320,52 500,156 500,296 320,348 140,296 140,156" strokeWidth="1.2" opacity="0.4" />
            <polygon points="320,96 446,168 446,272 320,312 194,272 194,168" strokeWidth="1" opacity="0.65" />
            <polygon points="320,136 392,178 392,248 320,276 248,248 248,178" strokeWidth="1.5" opacity="0.9" />
            <line x1="320" y1="52" x2="320" y2="348" strokeWidth="0.9" opacity="0.28" />
            <line x1="140" y1="156" x2="500" y2="296" strokeWidth="0.9" opacity="0.24" />
            <line x1="500" y1="156" x2="140" y2="296" strokeWidth="0.9" opacity="0.24" />
            <circle
              cx="320"
              cy="206"
              r="8"
              fill={accentOnHover ? 'var(--sx-foss)' : 'var(--sx-fg)'}
              stroke="none"
              className="transition-transform duration-500 origin-center group-hover/vis:scale-125"
            />
          </g>
        )}

        {pattern === 'orbit' && (
          <g stroke="var(--sx-fg)" fill="none">
            <circle cx="320" cy="200" r="150" strokeWidth="1" opacity="0.22" strokeDasharray="12 8" />
            <circle cx="320" cy="200" r="110" strokeWidth="1.1" opacity="0.45" />
            <ellipse cx="320" cy="200" rx="185" ry="62" strokeWidth="1.1" opacity="0.65" transform="rotate(-18 320 200)" />
            <ellipse cx="320" cy="200" rx="185" ry="62" strokeWidth="1" opacity="0.35" transform="rotate(28 320 200)" />
            <circle cx="320" cy="200" r="24" strokeWidth="1.5" opacity="0.9" />
            <circle cx="445" cy="148" r="7" fill="var(--sx-foss)" stroke="none" />
            <circle cx="204" cy="236" r="4.5" fill="var(--sx-fg)" stroke="none" opacity="0.7" />
          </g>
        )}

        {pattern === 'grid' && (
          <g stroke="var(--sx-fg)" fill="none">
            {Array.from({ length: 9 }).map((_, i) => (
              <line key={`v-${i}`} x1={80 + i * 60} y1="40" x2={80 + i * 60} y2="360" strokeWidth="0.8" opacity={i === 4 ? 0.55 : 0.16} />
            ))}
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={`h-${i}`} x1="60" y1={60 + i * 56} x2="580" y2={60 + i * 56} strokeWidth="0.8" opacity={i === 2 ? 0.55 : 0.16} />
            ))}
            <rect x="200" y="116" width="240" height="168" strokeWidth="1.4" opacity="0.8" />
            <rect x="260" y="172" width="120" height="56" fill="var(--sx-foss-soft)" stroke="var(--sx-foss)" strokeWidth="1.2" />
            <circle cx="440" cy="116" r="4.5" fill="var(--sx-fg)" stroke="none" />
          </g>
        )}

        {pattern === 'wave' && (
          <g stroke="var(--sx-fg)" fill="none">
            {Array.from({ length: 11 }).map((_, i) => {
              const y = 78 + i * 24;
              const amp = 16 + Math.sin(i * 0.7) * 26;
              return (
                <path
                  key={`w-${i}`}
                  d={`M 40 ${y} C 180 ${y - amp}, 300 ${y + amp}, 440 ${y - amp * 0.4} S 560 ${y + amp * 0.7}, 600 ${y}`}
                  stroke={i === 5 ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                  strokeWidth={i === 5 ? 1.8 : 0.9}
                  opacity={i === 5 ? 0.95 : 0.22 + (i % 3) * 0.12}
                />
              );
            })}
          </g>
        )}

        {pattern === 'matrix' && (
          <g fill="var(--sx-fg)">
            {Array.from({ length: 14 }).map((_, row) =>
              Array.from({ length: 24 }).map((__, col) => {
                const hash = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453;
                const val = hash - Math.floor(hash);
                if (val < 0.28) return null;
                const x = 68 + col * 22;
                const y = 52 + row * 23;
                const isAccent = val > 0.92;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={x}
                    y={y}
                    width={val > 0.72 ? 11 : 5}
                    height={val > 0.72 ? 4 : 3}
                    fill={isAccent ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                    opacity={isAccent ? 0.95 : 0.16 + val * 0.5}
                  />
                );
              }),
            )}
          </g>
        )}

        {pattern === 'signal' && (
          <g stroke="var(--sx-fg)" fill="none">
            {Array.from({ length: 18 }).map((_, i) => {
              const x = 68 + i * 29;
              const h = 42 + Math.abs(Math.sin(i * 0.55) * 165) + (i % 4 === 0 ? 34 : 0);
              return (
                <line
                  key={`s-${i}`}
                  x1={x}
                  y1={200 - h / 2}
                  x2={x}
                  y2={200 + h / 2}
                  stroke={i === 9 || i === 12 ? 'var(--sx-foss)' : 'var(--sx-fg)'}
                  strokeWidth={i === 9 ? 3.5 : 1.5}
                  opacity={i === 9 ? 0.95 : 0.25 + (i % 3) * 0.18}
                />
              );
            })}
            <line x1="40" y1="200" x2="600" y2="200" strokeWidth="0.8" opacity="0.3" />
          </g>
        )}
      </svg>

      {(label || code) && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 py-3 bg-gradient-to-t from-[var(--sx-bg)]/90 via-[var(--sx-bg)]/45 to-transparent pointer-events-none">
          <span className="font-mono-tech text-[11px] text-[var(--sx-fg-secondary)] truncate">
            {label}
          </span>
          {code && (
            <span className="font-mono-tech text-[11px] text-[var(--sx-muted)] shrink-0 ml-3">
              {code}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
