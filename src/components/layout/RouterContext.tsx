import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { RoutePath } from '../../lib/types';
import { parseRoute, routeToPath } from '../../lib/motion';
import { isProjectRoutePair, setActiveMorphSlug } from '../../lib/projectMorph';

interface RouterContextValue {
  route: RoutePath;
  pathname: string;
  isTransitioning: boolean;
  navigate: (to: string) => void;
  navigateRoute: (route: RoutePath) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function getRouteMeta(route: RoutePath): { index: string; label: string } {
  switch (route.name) {
    case 'home':
      return { index: '01', label: 'HOME' };
    case 'projects':
      return { index: '02', label: 'THE REPO' };
    case 'events':
      return { index: '03', label: 'EVENTS' };
    case 'members':
      return { index: '04', label: 'THE TEAM' };
    case 'notes':
      return { index: '05', label: 'FIELD NOTES' };
    case 'showcase':
      return { index: '06', label: 'SHOWCASE KIT' };
    case 'join':
      return { index: '07', label: 'JOIN & GUIDE' };
    case 'project-detail':
      return { index: '08', label: 'CASE STUDY' };
  }
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RoutePath>(() =>
    typeof window === 'undefined' ? { name: 'home' } : parseRoute(window.location.pathname),
  );
  const [veilKey, setVeilKey] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [targetMeta, setTargetMeta] = useState<{ index: string; label: string }>(() =>
    getRouteMeta(
      typeof window === 'undefined' ? { name: 'home' } : parseRoute(window.location.pathname),
    ),
  );

  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (endTimerRef.current !== null) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const next = parseRoute(window.location.pathname);
      setRoute(next);
      setAnnouncement(`Navigated to ${getRouteMeta(next).label}`);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      clearTimers();
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const focusMainContent = () => {
    window.requestAnimationFrame(() => {
      const mainEl = document.getElementById('main-content');
      if (mainEl) {
        if (!mainEl.hasAttribute('tabindex')) mainEl.setAttribute('tabindex', '-1');
        mainEl.focus({ preventScroll: true });
      }
    });
  };

  const performNavigation = useCallback((nextFullPath: string) => {
    const [pathOnly] = nextFullPath.split('?');
    const cleanPath = pathOnly || '/';
    const nextRoute = parseRoute(cleanPath);
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentFull === nextFullPath) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    clearTimers();

    const meta = getRouteMeta(nextRoute);
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'reduced';
    if (prefersReduced) {
      window.history.pushState({}, '', nextFullPath);
      setRoute(nextRoute);
      setAnnouncement(`Navigated to ${meta.label}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
      focusMainContent();
      return;
    }

    // Shared-element card-to-detail morph transition when navigating between /projects and /projects/<slug>
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    const canMorph =
      isProjectRoutePair(window.location.pathname, nextFullPath) &&
      typeof docWithVT.startViewTransition === 'function';

    if (canMorph && docWithVT.startViewTransition) {
      const slugFromTarget = nextRoute.name === 'project-detail' ? nextRoute.slug : null;
      const slugFromCurrent =
        window.location.pathname.startsWith('/projects/')
          ? window.location.pathname.replace('/projects/', '').replace(/\/+$/, '')
          : null;
      setActiveMorphSlug(slugFromTarget ?? slugFromCurrent);

      const rootEl = document.documentElement;
      rootEl.classList.add('sx-project-morph-vt');

      try {
        const vt = docWithVT.startViewTransition(() => {
          flushSync(() => {
            window.history.pushState({}, '', nextFullPath);
            setRoute(nextRoute);
            setAnnouncement(`Navigated to ${meta.label}`);
          });
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
        vt.finished.finally(() => {
          rootEl.classList.remove('sx-project-morph-vt');
          focusMainContent();
        });
      } catch {
        rootEl.classList.remove('sx-project-morph-vt');
        window.history.pushState({}, '', nextFullPath);
        setRoute(nextRoute);
        setAnnouncement(`Navigated to ${meta.label}`);
        window.scrollTo({ top: 0, behavior: 'auto' });
        focusMainContent();
      }
      return;
    }

    setTargetMeta(meta);
    setIsTransitioning(true);
    setVeilKey((k) => k + 1);

    swapTimerRef.current = window.setTimeout(() => {
      window.history.pushState({}, '', nextFullPath);
      setRoute(nextRoute);
      setAnnouncement(`Navigated to ${meta.label}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
      focusMainContent();
    }, 175);

    endTimerRef.current = window.setTimeout(() => {
      setIsTransitioning(false);
    }, 480);
  }, []);

  const navigateRoute = useCallback(
    (nextRoute: RoutePath) => {
      performNavigation(routeToPath(nextRoute));
    },
    [performNavigation],
  );

  return (
    <RouterContext.Provider
      value={{
        route,
        pathname: routeToPath(route),
        isTransitioning,
        navigate: performNavigation,
        navigateRoute,
      }}
    >
      <div className="sx-route-stage" data-transitioning={isTransitioning ? 'true' : 'false'}>
        {children}
      </div>

      {/* Screen-reader route announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Smooth Editorial Route Veil + Top FOSS-Green Progress Beam */}
      {isTransitioning && (
        <div
          key={veilKey}
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-none"
        >
          <div className="absolute top-0 inset-x-0 h-[2px] bg-[var(--sx-foss)] sx-route-beam" />
          <div className="absolute inset-0 bg-[var(--sx-bg)]/94 sx-route-veil flex items-center justify-center border-y border-[var(--sx-border)]">
            <div className="flex flex-col items-center gap-2 sx-route-label">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[var(--sx-foss)]">
                {targetMeta.index} / SCEPTIX
              </span>
              <span className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.045em] text-[var(--sx-fg)]">
                {targetMeta.label}
              </span>
            </div>
          </div>
        </div>
      )}
    </RouterContext.Provider>
  );
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}
