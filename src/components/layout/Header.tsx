import React, { useEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun, X, ArrowUpRight } from 'lucide-react';
import { useRouter } from './RouterContext';
import { useTheme } from './ThemeContext';
import { computeHeaderVisibility } from '../../lib/motion';
import { CLUB_INFO } from '../../lib/data';
import { SceptixLogo } from '../ui/SceptixLogo';

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Projects', path: '/projects' },
  { label: 'Events', path: '/events' },
  { label: 'Members', path: '/members' },
] as const;

interface HeaderProps {
  visibleAfterIntro: boolean;
}

/**
 * Shared Header (#8) following the 3-zone Top Bar Contract.
 * Features Apple-inspired buttery disappearing/reappearing scroll choreography:
 * smoothly slides upward & fades out when scrolling down, glides back immediately on scroll up.
 */
export const Header: React.FC<HeaderProps> = ({ visibleAfterIntro }) => {
  const { pathname, navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [visibility, setVisibility] = useState({
    hidden: false,
    elevated: false,
    nearFooter: false,
    lastScrollY: 0,
  });
  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState({ x: 0, w: 0, ready: false });

  useEffect(() => {
    const activeItem =
      NAV_ITEMS.find((item) =>
        item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
      ) ?? NAV_ITEMS[0];
    const el = linkRefs.current[activeItem.path];
    const container = navRef.current;
    if (!el || !container) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (eRect.width > 0) {
      setIndicator({ x: eRect.left - cRect.left, w: eRect.width, ready: true });
    }
  }, [pathname, visibleAfterIntro]);

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setVisibility((prev) =>
        computeHeaderVisibility(
          prev,
          y,
          window.innerHeight,
          document.documentElement.scrollHeight,
          { topThreshold: 36, deltaThreshold: 5, footerMargin: 160 },
        ),
      );
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setMenuOpen(false);
      };
      window.addEventListener('keydown', onKey);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', onKey);
      };
    }
    document.body.style.overflow = '';
  }, [menuOpen]);

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setMenuOpen(false);
    navigate(path);
  };

  const isRetracted = !visibleAfterIntro || (visibility.hidden && !menuOpen);

  return (
    <>
      <header
        data-testid="site-header"
        data-hidden={isRetracted ? 'true' : 'false'}
        style={{
          transform: isRetracted
            ? 'translate3d(0, -110%, 0) scale(0.985)'
            : 'translate3d(0, 0, 0) scale(1)',
          opacity: isRetracted ? 0 : 1,
          transition:
            'transform 540ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, background-color 420ms ease, border-color 420ms ease',
        }}
        className={`fixed top-0 inset-x-0 z-40 sx-safe-top will-change-transform ${
          isRetracted ? 'pointer-events-none' : 'pointer-events-auto'
        } ${
          visibility.elevated
            ? 'bg-[var(--sx-header-bg)] backdrop-blur-xl border-b border-[var(--sx-border)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="mx-auto max-w-[1280px] h-[64px] sm:h-[72px] px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark + tiny official logo */}
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-[-0.03em] text-[var(--sx-fg)] whitespace-nowrap shrink-0 group"
          >
            <span className="inline-flex w-5 h-5 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-180">
              <SceptixLogo variant="solid" title="" className="w-full h-full" />
            </span>
            <span>SCEPTIX</span>
          </a>

          {/* Zone 2: 4 concise single-line nav links with smooth sliding active indicator */}
          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className="relative hidden md:flex items-center gap-8 text-sm text-[var(--sx-muted)]"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
              return (
                <a
                  key={item.path}
                  ref={(el) => {
                    linkRefs.current[item.path] = el;
                  }}
                  href={item.path}
                  onClick={(e) => handleNav(e, item.path)}
                  aria-current={active ? 'page' : undefined}
                  data-cursor="EXPLORE"
                  className={`whitespace-nowrap shrink-0 transition-colors py-1.5 ${
                    active ? 'text-[var(--sx-fg)] font-medium' : 'hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <span
              aria-hidden="true"
              style={{
                width: `${indicator.w}px`,
                transform: `translate3d(${indicator.x}px, 0, 0)`,
                opacity: indicator.ready ? 1 : 0,
              }}
              className="pointer-events-none absolute left-0 bottom-0 h-[1.5px] bg-[var(--sx-foss)] transition-[transform,width,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </nav>

          {/* Zone 3: Theme action + mobile drawer trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleThemeClick}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="sx-btn sx-btn-secondary inline-flex items-center justify-center w-11 h-11 sm:w-auto sm:h-10 sm:px-3.5 gap-2 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[var(--sx-fg)] border border-[var(--sx-border)] cursor-pointer shrink-0"
            >
              {menuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Dedicated Mobile Navigation Drawer */}
      <div
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-50 md:hidden bg-[var(--sx-bg)] flex flex-col justify-between px-6 py-6 sx-safe-top sx-safe-bottom transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          menuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between h-[56px] border-b border-[var(--sx-border)] pb-4">
          <div className="flex items-center gap-3">
            <SceptixLogo variant="solid" title="" className="w-7 h-7" />
            <span className="font-display text-lg font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
              SCEPTIX
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-11 h-11 border border-[var(--sx-border)] text-[var(--sx-fg)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile navigation" className="my-auto py-8 flex flex-col gap-3">
          {NAV_ITEMS.map((item, idx) => {
            const active =
              item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleNav(e, item.path)}
                style={{ transitionDelay: menuOpen ? `${idx * 45}ms` : '0ms' }}
                className={`group flex items-baseline justify-between py-3 border-b border-[var(--sx-border)] font-display text-[2.25rem] font-semibold tracking-[-0.03em] leading-none transition-all duration-500 ${
                  menuOpen ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                } ${active ? 'text-[var(--sx-foss)]' : 'text-[var(--sx-fg)]'}`}
              >
                <span>{item.label}</span>
                <span className="font-mono-tech text-xs text-[var(--sx-muted)]">
                  0{idx + 1}
                </span>
              </a>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[var(--sx-border)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-xs text-[var(--sx-muted)]">Appearance</span>
            <button
              type="button"
              onClick={handleThemeClick}
              className="sx-btn sx-btn-secondary inline-flex items-center gap-2 min-h-[44px] px-4 text-sm font-medium cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Light theme</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Dark theme</span>
                </>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--sx-muted)] font-mono-tech">
            <span>{CLUB_INFO.philosophy}</span>
            <a
              href={CLUB_INFO.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--sx-fg)]"
            >
              GitHub
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
};
