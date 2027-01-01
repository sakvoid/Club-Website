import React, { useCallback, useRef } from 'react';
import { ArrowUp, ArrowUpRight, Gauge, RotateCcw, Terminal } from 'lucide-react';
import { Container } from '../ui/Container';
import { SceptixLogo } from '../ui/SceptixLogo';
import { PixelButton } from '../ui/PixelButton';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { UnhingedSceptixMasthead } from './UnhingedSceptixMasthead';
import { CLUB_INFO } from '../../lib/data';
import { useRouter } from './RouterContext';
import { useTheme } from './ThemeContext';
import type { MotionMode } from '../../hooks/useMotionMode';

interface FooterProps {
  onReplayIntro: () => void;
  onOpenTerminal?: () => void;
  motionMode?: MotionMode;
  onToggleMotionMode?: () => void;
}

/**
 * Monumental Editorial Footer with pixelate action buttons and an unhinged
 * interactive pixel-physics SCEPTIX masthead (drag to shatter, click to detonate).
 */
export const Footer: React.FC<FooterProps> = ({
  onReplayIntro,
  onOpenTerminal,
  motionMode = 'auto',
  onToggleMotionMode,
}) => {
  const { navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const emblemRef = useRef<HTMLSpanElement | null>(null);
  const spinAngleRef = useRef(0);

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  // Drive the companion emblem rotation/jitter directly via DOM ref for zero React re-renders
  const handleChaosChange = useCallback((level: number) => {
    const el = emblemRef.current;
    if (!el) return;
    if (level > 0.04) {
      spinAngleRef.current = (spinAngleRef.current + level * 14) % 360;
      const jitterX = (Math.random() - 0.5) * level * 7;
      const jitterY = (Math.random() - 0.5) * level * 7;
      const scale = 1 + level * 0.14;
      el.style.transform = `translate3d(${jitterX.toFixed(1)}px, ${jitterY.toFixed(1)}px, 0) rotate(${spinAngleRef.current.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.filter = `drop-shadow(0 0 ${Math.round(level * 18)}px var(--sx-foss))`;
    } else {
      el.style.transform = `translate3d(0, 0, 0) rotate(${spinAngleRef.current.toFixed(1)}deg) scale(1)`;
      el.style.filter = 'none';
    }
  }, []);

  return (
    <footer className="relative z-10 border-t border-[var(--sx-border-strong)] bg-[var(--sx-bg)] sx-surface-transition mt-24 sm:mt-32 overflow-hidden">
      <Container className="pt-16 sm:pt-20 pb-10">
        {/* Top utility row */}
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 pb-14 border-b border-[var(--sx-border)]">
          {/* Philosophy & controls */}
          <div className="md:col-span-5">
            <p className="font-mono-tech text-xs text-[var(--sx-foss)] uppercase tracking-[0.2em] mb-4">
              {CLUB_INFO.institution}
            </p>
            <p className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[var(--sx-fg)] leading-[1.05]">
              {CLUB_INFO.philosophy}
            </p>
            <p className="mt-4 text-sm leading-[1.68] text-[var(--sx-muted)] max-w-[40ch]">
              Student-run Free and Open Source Software collective building open tools,
              national hackathons, and peer engineering culture since 2023.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <PixelButton
                variant="secondary"
                size="sm"
                onClick={onReplayIntro}
                className="font-mono-tech"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Replay opening
              </PixelButton>
              <PixelButton
                variant="secondary"
                size="sm"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="font-mono-tech"
              >
                {theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </PixelButton>
              {onToggleMotionMode && (
                <PixelButton
                  variant="ghost"
                  size="sm"
                  data-testid="footer-motion-btn"
                  onClick={onToggleMotionMode}
                  aria-pressed={motionMode === 'reduced'}
                  aria-label="Toggle reduced motion speed-first mode"
                  className="font-mono-tech"
                >
                  <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                  {motionMode === 'reduced' ? 'Motion: Calm' : 'Motion: Full'}
                </PixelButton>
              )}
              {onOpenTerminal && (
                <PixelButton
                  variant="ghost"
                  size="sm"
                  data-testid="footer-terminal-btn"
                  onClick={onOpenTerminal}
                  aria-label="Open interactive lore terminal (backtick shortcut)"
                  className="font-mono-tech"
                >
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  ~ Terminal
                </PixelButton>
              )}
              <PWAInstallButton />
            </div>
          </div>

          {/* Directory */}
          <div className="md:col-span-2 md:col-start-7">
            <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-muted)] mb-5">
              Navigate
            </h3>
            <ul className="flex flex-col gap-3 text-sm text-[var(--sx-fg-secondary)]">
              {[
                { label: 'Home', path: '/' },
                { label: 'The Repo', path: '/projects' },
                { label: 'Events', path: '/events' },
                { label: 'Members', path: '/members' },
                { label: 'Field Notes', path: '/notes' },
                { label: 'Showcase Kit', path: '/showcase' },
                { label: 'Join Guide', path: '/join' },
              ].map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => handleNav(e, link.path)}
                    className="sx-underline-link hover:text-[var(--sx-foss)] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Verified Connect */}
          <div className="md:col-span-3">
            <h3 className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-muted)] mb-5">
              Connect
            </h3>
            <ul className="flex flex-col gap-3 text-sm text-[var(--sx-fg-secondary)]">
              <li>
                <a
                  href={CLUB_INFO.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sx-underline-link hover:text-[var(--sx-foss)]"
                >
                  GitHub Organization
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={CLUB_INFO.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sx-underline-link hover:text-[var(--sx-foss)]"
                >
                  LinkedIn
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={CLUB_INFO.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sx-underline-link hover:text-[var(--sx-foss)]"
                >
                  Instagram
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={CLUB_INFO.allianceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sx-underline-link hover:text-[var(--sx-foss)]"
                >
                  Alliance (WhatsApp)
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${CLUB_INFO.email}`}
                  className="sx-underline-link hover:text-[var(--sx-fg)]"
                >
                  {CLUB_INFO.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Back to top trigger */}
          <div className="md:col-span-1 flex md:justify-end items-start">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Scroll back to top"
              className="sx-btn sx-btn-secondary w-12 h-12 rounded-full flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Unhinged Interactive Pixel-Physics Masthead */}
        <div className="py-8 sm:py-12 flex items-center justify-between gap-6 border-b border-[var(--sx-border)] select-none">
          <UnhingedSceptixMasthead onChaosChange={handleChaosChange} />
          <span
            ref={emblemRef}
            className="hidden sm:inline-flex w-20 h-20 lg:w-28 lg:h-28 shrink-0 transition-[transform,filter] duration-150 ease-out will-change-transform"
          >
            <SceptixLogo variant="solid" title="SCEPTIX emblem" className="w-full h-full" />
          </span>
        </div>

        {/* Bottom colophon */}
        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono-tech text-[var(--sx-muted)]">
          <span>
            {CLUB_INFO.fullName} · {CLUB_INFO.location}
          </span>
          <span>Open Source · Built in public · {new Date().getFullYear()}</span>
        </div>
      </Container>
    </footer>
  );
};
