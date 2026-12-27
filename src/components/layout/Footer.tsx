import React from 'react';
import { ArrowUp, ArrowUpRight, RotateCcw } from 'lucide-react';
import { Container } from '../ui/Container';
import { SceptixLogo } from '../ui/SceptixLogo';
import { SplitText } from '../ui/MotionPrimitives';
import { CLUB_INFO } from '../../lib/data';
import { useRouter } from './RouterContext';
import { useTheme } from './ThemeContext';

interface FooterProps {
  onReplayIntro: () => void;
}

/**
 * Redesigned Monumental Editorial Footer (#8).
 * Features a full-width interactive SCEPTIX masthead, clean directory & verified
 * socials, scroll-to-top button, replay intro action, and theme toggle.
 */
export const Footer: React.FC<FooterProps> = ({ onReplayIntro }) => {
  const { navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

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
              <button
                type="button"
                onClick={onReplayIntro}
                className="sx-btn sx-btn-secondary inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-mono-tech cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Replay opening
              </button>
              <button
                type="button"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="sx-btn sx-btn-secondary inline-flex items-center gap-2 min-h-[40px] px-4 text-xs font-mono-tech cursor-pointer"
              >
                {theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </button>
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

        {/* Monumental edge-to-edge brand masthead */}
        <div className="py-8 sm:py-12 flex items-center justify-between gap-6 border-b border-[var(--sx-border)] select-none">
          <div className="font-display text-[clamp(3.2rem,14vw,11.5rem)] font-bold tracking-[-0.055em] leading-[0.82] text-[var(--sx-fg)] cursor-default">
            <SplitText text="SCEPTIX" />
          </div>
          <span className="hidden sm:inline-flex w-20 h-20 lg:w-28 lg:h-28 shrink-0 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:rotate-180">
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
