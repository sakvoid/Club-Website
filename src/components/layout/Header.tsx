import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ArrowUpRight, Moon, Search, Sun } from 'lucide-react';
import { useRouter } from './RouterContext';
import { useTheme } from './ThemeContext';
import { clamp, computeHeaderVisibility, lerp } from '../../lib/motion';
import type { HeaderVisibilityState } from '../../lib/motion';
import { CLUB_INFO } from '../../lib/data';
import { SceptixLogo } from '../ui/SceptixLogo';
import { ApertureDotFormation } from './ApertureDotFormation';
import type { DotFormationDirection, NavDotTarget } from './ApertureDotFormation';

const LEFT_ITEMS = [
  { label: 'Home', path: '/', num: '01' },
  { label: 'Projects', path: '/projects', num: '02' },
] as const;

const RIGHT_ITEMS = [
  { label: 'Events', path: '/events', num: '03' },
  { label: 'Members', path: '/members', num: '04' },
] as const;

const ALL_NAV_ITEMS = [...LEFT_ITEMS, ...RIGHT_ITEMS] as const;

interface HeaderProps {
  visibleAfterIntro: boolean;
  /** Independently toggle the subtle Design 04 Horizon hairline curve beneath the nav group. */
  enableHorizon?: boolean;
  onOpenPalette?: () => void;
  onOpenJoin?: () => void;
}

interface MagneticNavLinkProps {
  label: string;
  path: string;
  active: boolean;
  entranceClass: string;
  tabIndex?: number;
  linkRef: (el: HTMLAnchorElement | null) => void;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>, path: string) => void;
  onHoverEnter: (el: HTMLAnchorElement) => void;
  onHoverLeave: () => void;
}

/**
 * Restrained magnetic nav item with dual-layer vertical slide typography mask.
 * The outer <a> stays fixed so clickable hit boundaries never shift.
 */
const ApertureNavLink: React.FC<MagneticNavLinkProps> = ({
  label,
  path,
  active,
  entranceClass,
  tabIndex = 0,
  linkRef,
  onClick,
  onHoverEnter,
  onHoverLeave,
}) => {
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const anchorRef = useRef<HTMLAnchorElement | null>(null);
  const prefersReducedRef = useRef(false);

  useEffect(() => {
    prefersReducedRef.current =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedRef.current || !innerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const dx = clamp(relX * 4, -4.5, 4.5);
    const dy = clamp(relY * 3.5, -3.5, 3.5);
    innerRef.current.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
  };

  const handlePointerLeave = () => {
    if (innerRef.current) {
      innerRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    onHoverLeave();
  };

  return (
    <a
      ref={(el) => {
        anchorRef.current = el;
        linkRef(el);
      }}
      href={path}
      tabIndex={tabIndex}
      onClick={(e) => onClick(e, path)}
      onPointerEnter={(e) => {
        if (e.currentTarget) onHoverEnter(e.currentTarget);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onFocus={(e) => onHoverEnter(e.currentTarget)}
      onBlur={handlePointerLeave}
      aria-current={active ? 'page' : undefined}
      className={`sx-ap-link group relative inline-flex items-center justify-center py-2.5 px-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--sx-bg)] ${
        active
          ? 'text-[var(--sx-fg)] font-semibold'
          : 'text-[var(--sx-fg)]/80 hover:text-[var(--sx-fg)] font-medium'
      } ${entranceClass}`}
    >
      <span
        ref={innerRef}
        className="inline-flex items-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
      >
        <span className="sx-ap-label">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
      </span>
    </a>
  );
};

interface ApertureLogoProps {
  compact: boolean;
  mobileSize: boolean;
  entranceClass: string;
  expanded: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverEnter?: (el: HTMLButtonElement) => void;
  onHoverLeave?: () => void;
}

/**
 * Calm-at-rest original SCEPTIX logo centerpiece acting as the Aperture toggle.
 * Hovering tilts gently in 3D; pressing collapses/reforms the navigation links via dots.
 */
const ApertureLogo: React.FC<ApertureLogoProps> = ({
  compact,
  mobileSize,
  entranceClass,
  expanded,
  onClick,
  onHoverEnter,
  onHoverLeave,
}) => {
  const visualRef = useRef<HTMLSpanElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' || !visualRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1);
    const ny = clamp((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1);
    const rotY = nx * 12;
    const rotX = -ny * 12;
    const twist = (expanded ? 22 : -22) + nx * 6;
    visualRef.current.style.transform = `perspective(260px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${twist.toFixed(2)}deg) scale(1.08)`;
  };

  const handleEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') {
      setHovered(true);
    }
    onHoverEnter?.(e.currentTarget);
  };

  const handleLeave = () => {
    setHovered(false);
    if (visualRef.current) {
      visualRef.current.style.transform =
        'perspective(260px) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)';
    }
    onHoverLeave?.();
  };

  const sizeClasses = mobileSize
    ? compact
      ? 'w-[34px] h-[34px]'
      : 'w-[40px] h-[40px]'
    : compact
      ? 'w-[36px] h-[36px] lg:w-[40px] lg:h-[40px]'
      : 'w-[44px] h-[44px] lg:w-[50px] lg:h-[50px] xl:w-[54px] xl:h-[54px]';

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={handleEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handleLeave}
      aria-expanded={expanded}
      aria-label={
        expanded ? 'Collapse navigation links into logo' : 'Reform navigation links from logo'
      }
      data-testid={mobileSize ? 'header-logo-mobile' : 'header-logo-desktop'}
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer active:scale-95 transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--sx-bg)] ${
        mobileSize ? 'min-w-[44px] min-h-[44px]' : 'p-1.5'
      } ${entranceClass}`}
    >
      {/* Ultra-restrained concentric FOSS-green ring whisper on hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full border border-[var(--sx-foss)] transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          hovered ? 'opacity-45 scale-110' : 'opacity-0 scale-90'
        }`}
      />
      <span
        ref={visualRef}
        style={{
          transition:
            'width 400ms cubic-bezier(0.22,1,0.36,1), height 400ms cubic-bezier(0.22,1,0.36,1), transform 320ms cubic-bezier(0.22,1,0.36,1)',
        }}
        className={`relative inline-flex items-center justify-center will-change-transform ${sizeClasses}`}
      >
        <SceptixLogo variant="solid" title="SCEPTIX" className="w-full h-full" />
      </span>
    </button>
  );
};

interface HorizonLineProps {
  width: number;
  targetX: number;
  activeX: number;
  engaged: boolean;
}

/**
 * Optional Design 04 Horizon signature effect:
 * An extremely thin 1px SVG curve beneath the navigation group that bends
 * subtly toward the hovered item with a tracking FOSS-green highlight.
 */
const HorizonLine: React.FC<HorizonLineProps> = ({ width, targetX, activeX, engaged }) => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const gradRef = useRef<SVGLinearGradientElement | null>(null);
  const currentRef = useRef({ x: activeX || width / 2, bend: 0 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (width <= 0) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      if (pathRef.current) pathRef.current.setAttribute('d', `M 0 6 L ${width} 6`);
      return;
    }

    const goalX = engaged ? targetX : activeX || width / 2;
    const goalBend = engaged ? 9 : 0;

    const tick = () => {
      const cur = currentRef.current;
      cur.x = lerp(cur.x, goalX, 0.16);
      cur.bend = lerp(cur.bend, goalBend, 0.14);

      const cx = clamp(cur.x, 24, Math.max(24, width - 24));
      const cy = 6 + cur.bend;
      if (pathRef.current) {
        pathRef.current.setAttribute('d', `M 0 6 Q ${cx.toFixed(1)} ${cy.toFixed(2)} ${width} 6`);
      }
      if (gradRef.current) {
        const span = Math.max(56, width * 0.18);
        gradRef.current.setAttribute('x1', String(cx - span));
        gradRef.current.setAttribute('x2', String(cx + span));
      }

      if (Math.abs(cur.x - goalX) > 0.3 || Math.abs(cur.bend - goalBend) > 0.08) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [width, targetX, activeX, engaged]);

  if (width <= 0) return null;

  return (
    <svg
      aria-hidden="true"
      width={width}
      height={18}
      viewBox={`0 0 ${width} 18`}
      fill="none"
      className={`pointer-events-none absolute left-0 bottom-0 overflow-visible transition-opacity duration-350 ${
        engaged ? 'opacity-85' : 'opacity-[0.10]'
      }`}
    >
      <defs>
        <linearGradient
          ref={gradRef}
          id="sx-horizon-grad"
          gradientUnits="userSpaceOnUse"
          x1={width * 0.35}
          x2={width * 0.65}
          y1="0"
          y2="0"
        >
          <stop offset="0%" stopColor="var(--sx-fg)" stopOpacity="0.16" />
          <stop offset="50%" stopColor="var(--sx-foss)" stopOpacity={engaged ? '0.9' : '0.35'} />
          <stop offset="100%" stopColor="var(--sx-fg)" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <path
        ref={pathRef}
        d={`M 0 6 Q ${(activeX || width / 2).toFixed(1)} 6 ${width} 6`}
        stroke="url(#sx-horizon-grad)"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
};

/**
 * SCEPTIX APERTURE Header (Design 05 + optional subtle Horizon curve).
 * Symmetrical mathematically centered logo via CSS Grid, three distinct scroll states
 * (transparent top -> completely hidden on down -> compact floating glass on up),
 * shared traveling active dot, dual-layer slide hover, and full-screen mobile expansion.
 */
export const Header: React.FC<HeaderProps> = ({
  visibleAfterIntro,
  enableHorizon = true,
  onOpenPalette,
  onOpenJoin,
}) => {
  const { pathname, navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [visibility, setVisibility] = useState<HeaderVisibilityState>({
    mode: 'top',
    hidden: false,
    elevated: false,
    nearFooter: false,
    lastScrollY: 0,
    downAccum: 0,
    upAccum: 0,
  });

  // Bidirectional Aperture dot formation (expand: logo -> words | collapse: words -> logo)
  const prevVisibleRef = useRef(visibleAfterIntro);
  const [entranceActive, setEntranceActive] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [dotState, setDotState] = useState<{
    runId: number;
    direction: DotFormationDirection;
    active: boolean;
    showDomText: boolean;
  }>({
    runId: 0,
    direction: 'expand',
    active: false,
    showDomText: true,
  });
  const [dotTargets, setDotTargets] = useState<NavDotTarget[]>([]);

  // Shared active indicator & Horizon geometry
  const desktopBarRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const triggerDotTransition = useCallback((direction: DotFormationDirection) => {
    const isDesktop = window.innerWidth >= 768;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (!isDesktop || prefersReduced) {
      setNavCollapsed(direction === 'collapse');
      setDotState((prev) => ({
        ...prev,
        direction,
        active: false,
        showDomText: direction === 'expand',
      }));
      return;
    }

    const freshTargets = ALL_NAV_ITEMS.map((item) => ({
      label: item.label,
      el: linkRefs.current[item.path] ?? null,
    }));
    setDotTargets(freshTargets);
    if (direction === 'expand') {
      setNavCollapsed(false);
    }
    setDotState((prev) => ({
      runId: prev.runId + 1,
      direction,
      active: true,
      showDomText: false,
    }));
  }, []);

  useEffect(() => {
    const wasHidden = !prevVisibleRef.current;
    prevVisibleRef.current = visibleAfterIntro;
    if (wasHidden && visibleAfterIntro) {
      setEntranceActive(true);
      setNavCollapsed(false);
      requestAnimationFrame(() => {
        triggerDotTransition('expand');
      });
      const t = window.setTimeout(() => setEntranceActive(false), 1400);
      return () => window.clearTimeout(t);
    }
  }, [visibleAfterIntro, triggerDotTransition]);

  const handleDotHandoff = useCallback((direction: DotFormationDirection) => {
    if (direction === 'expand') {
      setDotState((prev) => ({ ...prev, showDomText: true }));
    } else {
      setNavCollapsed(true);
    }
  }, []);

  const handleDotComplete = useCallback((direction: DotFormationDirection) => {
    setDotState((prev) => ({
      ...prev,
      active: false,
      showDomText: direction === 'expand',
    }));
    if (direction === 'collapse') {
      setNavCollapsed(true);
    }
  }, []);

  const handleDesktopLogoToggle = useCallback(() => {
    const currentlyCollapsing = dotState.active && dotState.direction === 'collapse';
    if (navCollapsed || currentlyCollapsing) {
      triggerDotTransition('expand');
    } else {
      setHorizon((prev) => ({ ...prev, engaged: false }));
      triggerDotTransition('collapse');
    }
  }, [navCollapsed, dotState.active, dotState.direction, triggerDotTransition]);

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const savedScrollYRef = useRef<number>(0);
  const menuHistoryPushedRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);
  const [swipeOffsetY, setSwipeOffsetY] = useState(0);

  const [indicator, setIndicator] = useState({ x: 0, ready: false, stretching: false });
  const indicatorStretchTimerRef = useRef<number | null>(null);
  const [horizon, setHorizon] = useState({ width: 0, targetX: 0, activeX: 0, engaged: false });

  const activePath =
    ALL_NAV_ITEMS.find((item) =>
      item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
    )?.path ?? '';

  const scrollMode = visibility.mode ?? 'top';
  const isCompact = scrollMode === 'compact' || (menuOpen && visibility.lastScrollY > 48);
  const isHidden =
    !visibleAfterIntro ||
    (scrollMode === 'hidden' && !menuOpen && !isFocused && !isInteracting);

  const measureIndicator = useCallback(
    (allowStretch = false) => {
      if (!activePath) {
        setIndicator((prev) => (prev.ready ? { ...prev, ready: false, stretching: false } : prev));
        return;
      }
      const container = desktopBarRef.current;
      const el = linkRefs.current[activePath];
      if (!container || !el) return;
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      if (eRect.width <= 0 || cRect.width <= 0) return;

      const centerX = eRect.left - cRect.left + eRect.width / 2;

      setIndicator((prev) => {
        const moved = prev.ready && Math.abs(prev.x - centerX) > 20;
        if (allowStretch && moved) {
          if (indicatorStretchTimerRef.current) {
            window.clearTimeout(indicatorStretchTimerRef.current);
          }
          indicatorStretchTimerRef.current = window.setTimeout(() => {
            setIndicator((curr) => ({ ...curr, stretching: false }));
          }, 210);
          return { x: centerX, ready: true, stretching: true };
        }
        return { x: centerX, ready: true, stretching: prev.stretching };
      });

      setHorizon((prev) => ({
        ...prev,
        width: cRect.width,
        activeX: centerX,
        targetX: prev.engaged ? prev.targetX : centerX,
      }));
    },
    [activePath],
  );

  // Measure on route change, intro completion, and State A <-> C spacing transition
  useLayoutEffect(() => {
    measureIndicator(true);
    const t1 = window.setTimeout(() => measureIndicator(false), 260);
    const t2 = window.setTimeout(() => measureIndicator(false), 480);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [activePath, visibleAfterIntro, isCompact, entranceActive, measureIndicator]);

  useEffect(() => {
    const container = desktopBarRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureIndicator(false));
    ro.observe(container);
    return () => ro.disconnect();
  }, [measureIndicator]);

  useEffect(() => {
    return () => {
      if (indicatorStretchTimerRef.current) {
        window.clearTimeout(indicatorStretchTimerRef.current);
      }
    };
  }, []);

  // Scroll detection via rAF + passive listener with directional hysteresis
  useEffect(() => {
    let rafId = 0;
    const keepVisible = menuOpen || isFocused || isInteracting;

    const update = () => {
      rafId = 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setVisibility((prev) =>
        computeHeaderVisibility(
          prev,
          y,
          window.innerHeight,
          document.documentElement.scrollHeight,
          {
            topThreshold: 48,
            hideDownDelta: 26,
            showUpDelta: 12,
            jitterThreshold: 1.5,
            keepVisible,
          },
        ),
      );
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname, menuOpen, isFocused, isInteracting]);

  // Mobile Aperture overlay: scroll lock, Escape, browser Back handling, focus restore
  const closeMenu = useCallback((popHistory = true) => {
    setMenuOpen(false);
    setSwipeOffsetY(0);
    if (popHistory && menuHistoryPushedRef.current) {
      menuHistoryPushedRef.current = false;
      try {
        if (window.history.state?.apertureMenu) {
          window.history.back();
        }
      } catch {
        // Ignore history restrictions
      }
    } else {
      menuHistoryPushedRef.current = false;
    }
    window.setTimeout(() => {
      menuButtonRef.current?.focus({ preventScroll: true });
    }, 60);
  }, []);

  const openMenu = useCallback(() => {
    savedScrollYRef.current = window.scrollY || 0;
    setMenuOpen(true);
    setSwipeOffsetY(0);
    try {
      window.history.pushState(
        { ...(window.history.state ?? {}), apertureMenu: true },
        '',
        window.location.href,
      );
      menuHistoryPushedRef.current = true;
    } catch {
      menuHistoryPushedRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      }
    };
    const onPopState = () => {
      // Pressing browser back closes the overlay without jumping away
      menuHistoryPushedRef.current = false;
      setMenuOpen(false);
      setSwipeOffsetY(0);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPopState);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPopState);
      if (savedScrollYRef.current > 0) {
        window.scrollTo({ top: savedScrollYRef.current, behavior: 'auto' });
      }
    };
  }, [menuOpen, closeMenu]);

  // Close menu & clear mobile focus/hover flags if viewport widens past mobile breakpoint
  useEffect(() => {
    const mq = window.matchMedia?.('(min-width: 768px)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => {
      setIsFocused(false);
      setIsInteracting(false);
      if (e.matches && menuOpen) closeMenu(true);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [menuOpen, closeMenu]);

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    if (menuOpen) {
      savedScrollYRef.current = 0;
      menuHistoryPushedRef.current = false;
      setMenuOpen(false);
      setSwipeOffsetY(0);
    }
    if (path === '/' && pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(path);
  };

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const handleHorizonEnter = (el: HTMLElement) => {
    if (!enableHorizon || navCollapsed || !dotState.showDomText || !desktopBarRef.current) return;
    const cRect = desktopBarRef.current.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    setHorizon((prev) => ({
      ...prev,
      width: cRect.width,
      targetX: eRect.left - cRect.left + eRect.width / 2,
      engaged: true,
    }));
  };

  const handleHorizonLeave = () => {
    setHorizon((prev) => ({ ...prev, engaged: false }));
  };

  // Touch swipe-to-close on mobile Aperture expansion overlay (swipe up or down > 72px)
  const handleMenuTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };
  const handleMenuTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const dy = (e.touches[0]?.clientY ?? touchStartYRef.current) - touchStartYRef.current;
    // Allow natural visual drag feedback upward (collapsing toward top header) or gentle downward pull
    if (dy < 0 || dy > 0) {
      setSwipeOffsetY(clamp(dy * 0.4, -72, 72));
    }
  };
  const handleMenuTouchEnd = () => {
    if (Math.abs(swipeOffsetY) > 36) {
      closeMenu(true);
    } else {
      setSwipeOffsetY(0);
    }
    touchStartYRef.current = null;
  };

  // Subtle inward drift toward center logo while hiding downward (State B)
  const leftDriftStyle: React.CSSProperties = {
    transform: isHidden ? 'translate3d(18px, 0, 0)' : 'translate3d(0, 0, 0)',
    transition: 'transform 300ms cubic-bezier(0.32, 0.08, 0.24, 1), gap 420ms cubic-bezier(0.22, 1, 0.36, 1), margin 420ms cubic-bezier(0.22, 1, 0.36, 1)',
  };
  const rightDriftStyle: React.CSSProperties = {
    transform: isHidden ? 'translate3d(-18px, 0, 0)' : 'translate3d(0, 0, 0)',
    transition: 'transform 300ms cubic-bezier(0.32, 0.08, 0.24, 1), gap 420ms cubic-bezier(0.22, 1, 0.36, 1), margin 420ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const headerTransitionTiming = isHidden
    ? 'transform 300ms cubic-bezier(0.32, 0.08, 0.24, 1), opacity 260ms ease, background-color 360ms ease, border-color 360ms ease'
    : isCompact
      ? 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease, background-color 360ms ease, border-color 360ms ease'
      : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease, background-color 460ms ease, border-color 460ms ease';

  const enterClass = entranceActive ? 'sx-ap-enter' : '';

  return (
    <>
      <header
        data-testid="site-header"
        data-state={scrollMode}
        data-hidden={isHidden ? 'true' : 'false'}
        data-compact={isCompact ? 'true' : 'false'}
        data-nav-collapsed={navCollapsed ? 'true' : 'false'}
        onFocusCapture={(e) => {
          const target = e.target;
          if (target instanceof HTMLElement && target.matches(':focus-visible')) {
            setIsFocused(true);
          }
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocused(false);
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setIsInteracting(true);
        }}
        onPointerLeave={() => setIsInteracting(false)}
        style={{
          transform: isHidden ? 'translate3d(0, -112%, 0)' : 'translate3d(0, 0, 0)',
          opacity: isHidden ? 0 : 1,
          transition: headerTransitionTiming,
        }}
        className={`fixed top-0 inset-x-0 z-50 sx-safe-top will-change-transform ${
          isHidden ? 'pointer-events-none' : 'pointer-events-auto'
        } ${enterClass} ${
          isCompact || menuOpen
            ? menuOpen
              ? 'bg-[var(--sx-bg)] border-b border-[var(--sx-border)]'
              : 'bg-[var(--sx-header-bg)] backdrop-blur-md border-b border-[var(--sx-border)]/70'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        {/* ================= DESKTOP APERTURE HEADER (>= md) ================= */}
        <div
          ref={desktopBarRef}
          className={`relative hidden md:grid grid-cols-[1fr_auto_1fr] items-center mx-auto max-w-[1440px] px-6 lg:px-10 xl:px-12 transition-[height] duration-420 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isCompact ? 'h-[66px] lg:h-[70px]' : 'h-[88px] lg:h-[96px]'
          }`}
        >
          {/* Left wing: Home, Projects (right-aligned toward mathematically centered logo) */}
          <nav
            aria-label="Primary navigation left"
            aria-hidden={navCollapsed || !dotState.showDomText}
            style={{
              ...leftDriftStyle,
              opacity: dotState.showDomText && !navCollapsed ? 1 : 0,
              transition:
                dotState.active && dotState.direction === 'collapse'
                  ? `${leftDriftStyle.transition}, opacity 60ms linear`
                  : `${leftDriftStyle.transition}, opacity 260ms ease`,
            }}
            className={`flex items-center justify-end text-[14px] lg:text-[15.5px] xl:text-[16px] tracking-[-0.01em] ${
              navCollapsed || !dotState.showDomText ? 'pointer-events-none' : 'pointer-events-auto'
            } ${
              isCompact
                ? 'gap-5 lg:gap-9 xl:gap-11 mr-5 lg:mr-9 xl:mr-11'
                : 'gap-5 lg:gap-11 xl:gap-14 mr-6 lg:mr-12 xl:mr-14'
            }`}
          >
            {LEFT_ITEMS.map((item) => (
              <ApertureNavLink
                key={item.path}
                label={item.label}
                path={item.path}
                active={activePath === item.path}
                entranceClass=""
                tabIndex={navCollapsed || !dotState.showDomText ? -1 : 0}
                linkRef={(el) => {
                  linkRefs.current[item.path] = el;
                }}
                onClick={handleNav}
                onHoverEnter={handleHorizonEnter}
                onHoverLeave={handleHorizonLeave}
              />
            ))}
          </nav>

          {/* Mathematical Centerpiece: Original SCEPTIX Club Logo (press to collapse/reform nav dots) */}
          <div className="flex items-center justify-center">
            <ApertureLogo
              compact={isCompact}
              mobileSize={false}
              expanded={!navCollapsed}
              entranceClass="sx-ap-enter-logo"
              onClick={handleDesktopLogoToggle}
              onHoverEnter={handleHorizonEnter}
              onHoverLeave={handleHorizonLeave}
            />
          </div>

          {/* Right wing: Events, Members + Independent Far-Right Utility Controls (Mode & Join stay visible!) */}
          <div className="flex items-center justify-between">
            <nav
              aria-label="Primary navigation right"
              aria-hidden={navCollapsed || !dotState.showDomText}
              style={{
                ...rightDriftStyle,
                opacity: dotState.showDomText && !navCollapsed ? 1 : 0,
                transition:
                  dotState.active && dotState.direction === 'collapse'
                    ? `${rightDriftStyle.transition}, opacity 60ms linear`
                    : `${rightDriftStyle.transition}, opacity 260ms ease`,
              }}
              className={`flex items-center justify-start text-[14px] lg:text-[15.5px] xl:text-[16px] tracking-[-0.01em] ${
                navCollapsed || !dotState.showDomText ? 'pointer-events-none' : 'pointer-events-auto'
              } ${
                isCompact
                  ? 'gap-5 lg:gap-9 xl:gap-11 ml-5 lg:ml-9 xl:ml-11'
                  : 'gap-5 lg:gap-11 xl:gap-14 ml-6 lg:ml-12 xl:ml-14'
              }`}
            >
              {RIGHT_ITEMS.map((item) => (
                <ApertureNavLink
                  key={item.path}
                  label={item.label}
                  path={item.path}
                  active={activePath === item.path}
                  entranceClass=""
                  tabIndex={navCollapsed || !dotState.showDomText ? -1 : 0}
                  linkRef={(el) => {
                    linkRefs.current[item.path] = el;
                  }}
                  onClick={handleNav}
                  onHoverEnter={handleHorizonEnter}
                  onHoverLeave={handleHorizonLeave}
                />
              ))}
            </nav>

            {/* Independent Far-Right Utility Group: Minimal Search (Cmd+K), Theme Toggle + Join */}
            <div className="flex items-center gap-2.5 lg:gap-4 shrink-0 sx-ap-enter-util">
              {onOpenPalette && (
                <button
                  type="button"
                  onClick={onOpenPalette}
                  aria-label="Open command palette search (Cmd+K)"
                  data-testid="palette-trigger-desktop"
                  title="Search (⌘K)"
                  className="relative inline-flex items-center justify-center w-9 h-9 text-[var(--sx-fg)]/75 hover:text-[var(--sx-foss)] transition-colors duration-250 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] rounded-full"
                >
                  <Search className="w-[16px] h-[16px]" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={handleThemeClick}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                data-testid="theme-toggle-desktop"
                className="relative inline-flex items-center justify-center w-9 h-9 text-[var(--sx-fg)]/75 hover:text-[var(--sx-foss)] transition-colors duration-250 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] rounded-full"
              >
                <span className="relative w-[17px] h-[17px] inline-flex items-center justify-center">
                  <Sun
                    aria-hidden="true"
                    className={`w-[17px] h-[17px] absolute transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      theme === 'dark'
                        ? 'opacity-100 rotate-0 scale-100'
                        : 'opacity-0 -rotate-90 scale-50'
                    }`}
                  />
                  <Moon
                    aria-hidden="true"
                    className={`w-[17px] h-[17px] absolute transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      theme === 'light'
                        ? 'opacity-100 rotate-0 scale-100'
                        : 'opacity-0 rotate-90 scale-50'
                    }`}
                  />
                </span>
              </button>

              {onOpenJoin ? (
                <button
                  type="button"
                  onClick={onOpenJoin}
                  data-testid="join-trigger-desktop"
                  className="group inline-flex items-center gap-1 py-1.5 text-[14px] lg:text-[15px] font-medium text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--sx-bg)]"
                >
                  <span>Join</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <a
                  href={CLUB_INFO.allianceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1 py-1.5 text-[14px] lg:text-[15px] font-medium text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--sx-bg)]"
                >
                  <span>Join</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                    aria-hidden="true"
                  />
                </a>
              )}
            </div>
          </div>

          {/* Single Shared Traveling Active-Page Indicator (FOSS-green dot with subtle stretch) */}
          <span
            aria-hidden="true"
            data-testid="active-nav-indicator"
            style={{
              transform: `translate3d(${(indicator.x - 2.5).toFixed(1)}px, 0, 0) scaleX(${
                indicator.stretching ? 2.6 : 1
              })`,
              opacity:
                indicator.ready && Boolean(activePath) && dotState.showDomText && !navCollapsed
                  ? 1
                  : 0,
            }}
            className={`pointer-events-none absolute left-0 h-[5px] w-[5px] rounded-full bg-[var(--sx-foss)] transition-[transform,opacity,bottom] duration-420 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
              isCompact ? 'bottom-[13px]' : 'bottom-[18px] lg:bottom-[22px]'
            }`}
          />

          {/* Bidirectional Particle-Dot Engine: words erupt out of / dissolve into the SCEPTIX logo */}
          <ApertureDotFormation
            runId={dotState.runId}
            direction={dotState.direction}
            active={dotState.active && dotTargets.length > 0}
            containerRef={desktopBarRef}
            targets={dotTargets}
            theme={theme}
            onHandoff={handleDotHandoff}
            onComplete={handleDotComplete}
          />

          {/* Optional Signature Effect — Design 04 Horizon curved hairline */}
          {enableHorizon && !navCollapsed && dotState.showDomText && (
            <HorizonLine
              width={horizon.width}
              targetX={horizon.targetX}
              activeX={horizon.activeX}
              engaged={horizon.engaged}
            />
          )}
        </div>

        {/* ================= MOBILE APERTURE HEADER (< md) ================= */}
        <div
          className={`grid md:hidden grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6 transition-[height] duration-380 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isCompact && !menuOpen ? 'h-[58px]' : 'h-[68px]'
          }`}
        >
          {/* Left: Minimal two-line Menu icon that morphs cleanly to close (X) */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => (menuOpen ? closeMenu(true) : openMenu())}
            aria-expanded={menuOpen}
            aria-controls="aperture-mobile-overlay"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            data-testid="mobile-menu-toggle"
            className="justify-self-start inline-flex items-center gap-2.5 min-h-[44px] min-w-[44px] pr-2 text-[var(--sx-fg)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
          >
            <span className="relative inline-block w-[22px] h-[10px]" aria-hidden="true">
              <span
                className="sx-ap-burger-line"
                style={{
                  top: menuOpen ? '4px' : '1px',
                  transform: menuOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                }}
              />
              <span
                className="sx-ap-burger-line"
                style={{
                  top: menuOpen ? '4px' : '8px',
                  transform: menuOpen ? 'rotate(-45deg)' : 'rotate(0deg)',
                }}
              />
            </span>
            <span className="text-[13px] font-medium tracking-[-0.01em] hidden min-[360px]:inline">
              {menuOpen ? 'Close' : 'Menu'}
            </span>
          </button>

          {/* Mathematical Center: Original SCEPTIX Club Logo (toggles mobile Aperture overlay) */}
          <div className="justify-self-center flex items-center justify-center">
            <ApertureLogo
              compact={isCompact && !menuOpen}
              mobileSize={true}
              expanded={menuOpen}
              entranceClass="sx-ap-enter-logo"
              onClick={() => (menuOpen ? closeMenu(true) : openMenu())}
            />
          </div>

          {/* Right: Join */}
          {onOpenJoin ? (
            <button
              type="button"
              onClick={onOpenJoin}
              data-testid="join-trigger-mobile"
              className="justify-self-end inline-flex items-center justify-end gap-1 min-h-[44px] min-w-[44px] pl-2 text-[14px] font-medium text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
            >
              <span>Join</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <a
              href={CLUB_INFO.allianceUrl}
              target="_blank"
              rel="noreferrer"
              className="justify-self-end inline-flex items-center justify-end gap-1 min-h-[44px] min-w-[44px] pl-2 text-[14px] font-medium text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
            >
              <span>Join</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      {/* ================= MOBILE FULL-SCREEN APERTURE EXPANSION ================= */}
      <div
        id="aperture-mobile-overlay"
        data-testid="mobile-menu-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!menuOpen}
        onTouchStart={handleMenuTouchStart}
        onTouchMove={handleMenuTouchMove}
        onTouchEnd={handleMenuTouchEnd}
        style={{
          clipPath: menuOpen ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)',
          transform: menuOpen ? `translate3d(0, ${swipeOffsetY}px, 0)` : 'translate3d(0, 0, 0)',
          transition:
            swipeOffsetY !== 0
              ? 'none'
              : 'clip-path 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease',
          opacity: menuOpen ? 1 : 0,
        }}
        className={`fixed inset-0 z-40 md:hidden bg-[var(--sx-bg)] flex flex-col justify-between pt-[84px] px-6 pb-8 sx-safe-top sx-safe-bottom will-change-[clip-path,transform] ${
          menuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <nav aria-label="Mobile navigation" className="my-auto py-4 flex flex-col">
          {ALL_NAV_ITEMS.map((item, idx) => {
            const active = activePath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleNav(e, item.path)}
                aria-current={active ? 'page' : undefined}
                tabIndex={menuOpen ? 0 : -1}
                className="group relative flex items-baseline justify-between py-4 min-h-[60px] border-b border-[var(--sx-border)] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
              >
                <span
                  style={{
                    transform: menuOpen ? 'translate3d(0, 0, 0)' : 'translate3d(0, 108%, 0)',
                    opacity: menuOpen ? 1 : 0,
                    transition: `transform 520ms cubic-bezier(0.22, 1, 0.36, 1) ${
                      menuOpen ? 120 + idx * 55 : 0
                    }ms, opacity 360ms ease ${menuOpen ? 120 + idx * 55 : 0}ms`,
                  }}
                  className="flex items-baseline gap-4"
                >
                  <span className="font-mono-tech text-xs text-[var(--sx-muted)] tracking-[0.14em]">
                    {item.num} /
                  </span>
                  <span
                    className={`font-display text-[clamp(2.25rem,11vw,3.4rem)] font-bold tracking-[-0.04em] leading-none transition-colors duration-200 ${
                      active
                        ? 'text-[var(--sx-fg)]'
                        : 'text-[var(--sx-fg)]/80 group-hover:text-[var(--sx-fg)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </span>

                {active && (
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[var(--sx-foss)] shrink-0 self-center"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Bottom utilities & community links inside overlay */}
        <div
          style={{
            opacity: menuOpen ? 1 : 0,
            transform: menuOpen ? 'translate3d(0, 0, 0)' : 'translate3d(0, 16px, 0)',
            transition: `opacity 420ms ease ${menuOpen ? 340 : 0}ms, transform 480ms cubic-bezier(0.22, 1, 0.36, 1) ${
              menuOpen ? 340 : 0
            }ms`,
          }}
          className="pt-5 border-t border-[var(--sx-border)] flex flex-col gap-5"
        >
          <div className="flex items-center justify-between gap-2">
            {onOpenPalette && (
              <button
                type="button"
                onClick={() => {
                  closeMenu(true);
                  onOpenPalette();
                }}
                tabIndex={menuOpen ? 0 : -1}
                className="inline-flex items-center gap-2 min-h-[44px] px-3 text-sm font-medium text-[var(--sx-fg)] border border-[var(--sx-border-strong)] cursor-pointer hover:border-[var(--sx-foss)] transition-colors"
              >
                <Search className="w-4 h-4 text-[var(--sx-foss)]" aria-hidden="true" />
                <span>Search</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleThemeClick}
              tabIndex={menuOpen ? 0 : -1}
              data-testid="theme-toggle-mobile"
              className="inline-flex items-center gap-2.5 min-h-[44px] px-3 text-sm font-medium text-[var(--sx-fg)] border border-[var(--sx-border-strong)] cursor-pointer hover:border-[var(--sx-foss)] transition-colors ml-auto"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 font-mono-tech text-xs text-[var(--sx-muted)]">
            <div className="flex items-center gap-4">
              <a
                href={CLUB_INFO.githubUrl}
                target="_blank"
                rel="noreferrer"
                tabIndex={menuOpen ? 0 : -1}
                className="inline-flex items-center gap-1 min-h-[36px] text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors"
              >
                GitHub
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
              <a
                href={CLUB_INFO.instagramUrl}
                target="_blank"
                rel="noreferrer"
                tabIndex={menuOpen ? 0 : -1}
                className="inline-flex items-center gap-1 min-h-[36px] text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors"
              >
                Instagram
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
              <a
                href={CLUB_INFO.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                tabIndex={menuOpen ? 0 : -1}
                className="inline-flex items-center gap-1 min-h-[36px] text-[var(--sx-fg)] hover:text-[var(--sx-foss)] transition-colors"
              >
                LinkedIn
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
            <span className="text-[11px]">{CLUB_INFO.philosophy}</span>
          </div>
        </div>
      </div>
    </>
  );
};
