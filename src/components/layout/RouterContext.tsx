import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { RoutePath } from '../../lib/types';
import { parseRoute, routeToPath } from '../../lib/motion';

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
    case 'project-detail':
      return { index: '05', label: 'CASE STUDY' };
  }
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RoutePath>(() =>
    typeof window === 'undefined' ? { name: 'home' } : parseRoute(window.location.pathname),
  );
  const [veilKey, setVeilKey] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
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
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      clearTimers();
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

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

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      window.history.pushState({}, '', nextFullPath);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    setTargetMeta(getRouteMeta(nextRoute));
    setIsTransitioning(true);
    setVeilKey((k) => k + 1);

    swapTimerRef.current = window.setTimeout(() => {
      window.history.pushState({}, '', nextFullPath);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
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
