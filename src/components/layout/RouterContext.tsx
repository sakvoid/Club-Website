import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RoutePath>(() =>
    typeof window === 'undefined' ? { name: 'home' } : parseRoute(window.location.pathname),
  );
  const [shutterKey, setShutterKey] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [transitionMode, setTransitionMode] = useState<'events' | 'shutter'>('shutter');

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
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

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      window.history.pushState({}, '', nextFullPath);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    // Tailored directional transitions per creative concept
    setTransitionMode(nextRoute.name === 'events' ? 'events' : 'shutter');
    setIsTransitioning(true);
    setShutterKey((k) => k + 1);

    window.setTimeout(() => {
      window.history.pushState({}, '', nextFullPath);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 280);

    window.setTimeout(() => {
      setIsTransitioning(false);
    }, 700);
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
      {children}

      {/* Full-viewport route-aware transition choreography */}
      {isTransitioning &&
        (transitionMode === 'events' ? (
          <div
            key={shutterKey}
            aria-hidden="true"
            className="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center bg-[var(--sx-bg)]/85"
          >
            <div className="w-full h-full bg-[var(--sx-foss)] origin-center sx-line-to-timeline" />
          </div>
        ) : (
          <div
            key={shutterKey}
            aria-hidden="true"
            className="fixed inset-0 z-[70] pointer-events-none sx-route-shutter bg-[var(--sx-fg)] flex items-center justify-center"
          >
            <span className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.04em] text-[var(--sx-bg)]">
              SCEPTIX
            </span>
          </div>
        ))}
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
