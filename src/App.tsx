/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { ThemeProvider, useTheme } from './components/layout/ThemeContext';
import { RouterProvider, useRouter } from './components/layout/RouterContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AsciiBackground } from './components/ui/AsciiBackground';
import { PersistentLogo } from './components/ui/PersistentLogo';
import { ScrollProgressRail } from './components/ui/MotionPrimitives';
import { CustomCursor } from './components/ui/CustomCursor';
import { OpeningSequence } from './components/opening/OpeningSequence';
import { HeroSection } from './components/home/HeroSection';
import { AboutSection } from './components/home/AboutSection';
import { DomainsSection } from './components/home/DomainsSection';
import { ContributionTimelineSection } from './components/home/ContributionTimelineSection';
import { SectionJumpRail } from './components/home/SectionJumpRail';
import { FeaturedProjectsSection } from './components/home/FeaturedProjectsSection';
import { FeaturedEventsSection } from './components/home/FeaturedEventsSection';
import { CommitteeSection } from './components/home/CommitteeSection';
import { ExploreMoreSection } from './components/home/ExploreMoreSection';
import { ProjectsPage } from './components/projects/ProjectsPage';
import { ProjectDetailPage } from './components/projects/ProjectDetailPage';
import { EventsPage } from './components/events/EventsPage';
import { MembersPage } from './components/members/MembersPage';
import { FieldNotesPage } from './components/notes/FieldNotesPage';
import { ShowcasePage } from './components/showcase/ShowcasePage';
import { JoinPage } from './components/join/JoinPage';
import { CommandPalette } from './components/ui/CommandPalette';
import { ShortcutsModal } from './components/ui/ShortcutsModal';
import { SceptixTerminal } from './components/ui/SceptixTerminal';
import { OfflineIndicator } from './components/ui/OfflineIndicator';
import { JoinModal } from './components/layout/JoinModal';
import { useMotionMode } from './hooks/useMotionMode';
import { isEditableTarget } from './lib/commandPalette';
import type { OpeningStage } from './lib/types';

function shouldSkipIntroOnLoad(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1' || params.get('skipIntro') === '1') {
    return true;
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }
  // Do not replay full intro when landing directly on an internal route
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  if (cleanPath !== '/') {
    return true;
  }
  // Avoid replaying once seen during the current browser session
  try {
    return window.sessionStorage.getItem('sceptix-intro-seen') === '1';
  } catch {
    return false;
  }
}

const AppShell: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { route, pathname, navigate } = useRouter();
  const { motionMode, toggleMotionMode } = useMotionMode();
  const [stage, setStage] = useState<OpeningStage>(() =>
    shouldSkipIntroOnLoad() ? 'complete' : 'splash',
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);

  const introComplete = stage === 'complete';

  const markIntroSeen = useCallback(() => {
    try {
      window.sessionStorage.setItem('sceptix-intro-seen', '1');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleIntroComplete = useCallback(() => {
    markIntroSeen();
    setStage('complete');
  }, [markIntroSeen]);

  const handleReplayIntro = useCallback(() => {
    try {
      window.sessionStorage.removeItem('sceptix-intro-seen');
    } catch {
      // Ignore storage access errors
    }
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'auto' });
    setStage('splash');
  }, [navigate]);

  useEffect(() => {
    document.body.dataset.state = introComplete ? 'ready' : stage;
  }, [introComplete, stage]);

  // Route-aware SEO title, description, OpenGraph, and canonical URL sync
  useEffect(() => {
    const metaMap: Record<string, { title: string; desc: string }> = {
      home: {
        title: 'SCEPTIX — Free & Open Source Software Club',
        desc: 'Explore SCEPTIX at St Joseph Engineering College — open-source projects, technical domains, hackathons, field notes, and the builders behind it.',
      },
      projects: {
        title: 'The Repo — SCEPTIX',
        desc: 'Open-source repositories, web platforms, mobile ops apps, and interactive Git branch graph maintained by SCEPTIX.',
      },
      'project-detail': {
        title: 'Project Case Study — SCEPTIX',
        desc: 'Architecture notes, contributors, stack manifest, and live links for a SCEPTIX open-source repository.',
      },
      events: {
        title: 'Events — SCEPTIX',
        desc: 'HackToFuture, Black Mirror, Linux & Vim workshops, local RSVP passes, and calendar export.',
      },
      members: {
        title: 'Members — SCEPTIX',
        desc: 'Meet the Council, builders, and alumni shaping open-source culture at SJEC Mangaluru.',
      },
      notes: {
        title: 'Field Notes & Hackathon Archive — SCEPTIX',
        desc: 'Sprint retrospectives, architecture dispatches, and edition history from HackToFuture and club sessions.',
      },
      showcase: {
        title: 'Standalone HTML Showcase Kit — SCEPTIX',
        desc: 'Preview, download, and reuse all 5 self-contained offline HTML demos and core UI snippets.',
      },
      join: {
        title: 'Join & Contributor Guide — SCEPTIX',
        desc: 'Match into one of 7 technical domains, work through the first-PR playbook, and join The Sceptix Club at SJEC.',
      },
    };
    const meta = metaMap[route.name] ?? metaMap.home;
    document.title = meta.title;

    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', meta.desc);
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.desc);
    setMeta('meta[name="twitter:title"]', 'content', meta.title);
    setMeta('meta[name="twitter:description"]', 'content', meta.desc);

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', canonicalUrl);
  }, [route.name, pathname]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, /, ?, `, T, J, and vim-style G + H/P/E/M
  useEffect(() => {
    let gPending = false;
    let gTimer = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJoinOpen(false);
        setShortcutsOpen(false);
        setTerminalOpen(false);
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '`' || e.key === '~') {
        e.preventDefault();
        setPaletteOpen(false);
        setJoinOpen(false);
        setShortcutsOpen(false);
        setTerminalOpen((prev) => !prev);
        return;
      }

      const key = e.key.toLowerCase();
      if (e.key === '/' && !paletteOpen && !terminalOpen) {
        e.preventDefault();
        setJoinOpen(false);
        setShortcutsOpen(false);
        setTerminalOpen(false);
        setPaletteOpen(true);
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setPaletteOpen(false);
        setJoinOpen(false);
        setTerminalOpen(false);
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (paletteOpen || joinOpen || shortcutsOpen || terminalOpen) return;

      if (gPending) {
        gPending = false;
        window.clearTimeout(gTimer);
        if (key === 'h') navigate('/');
        else if (key === 'p') navigate('/projects');
        else if (key === 'e') navigate('/events');
        else if (key === 'm') navigate('/members');
        return;
      }

      if (key === 'g') {
        gPending = true;
        gTimer = window.setTimeout(() => {
          gPending = false;
        }, 900);
        return;
      }

      if (key === 't') {
        toggleTheme({ x: window.innerWidth - 110, y: 40 });
      } else if (key === 'j') {
        setJoinOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(gTimer);
    };
  }, [paletteOpen, joinOpen, shortcutsOpen, terminalOpen, navigate, toggleTheme]);

  const asciiDensity =
    !introComplete
      ? stage === 'manifesto'
        ? 'manifesto'
        : 'ambient'
      : route.name === 'home'
        ? 'ambient'
        : 'subtle';

  return (
    <div className="relative min-h-[100dvh] bg-[var(--sx-bg)] text-[var(--sx-fg)] sx-surface-transition">
      {/* Skip-to-content accessibility link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[var(--sx-fg)] focus:text-[var(--sx-bg)] focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      {/* Opaque backdrop strictly during opening so homepage content never bleeds through */}
      {!introComplete && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[48] bg-[var(--sx-bg)] transition-opacity duration-[680ms] ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none ${
            stage === 'transitioning' ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}

      {/* Optimized single-canvas interactive ASCII field */}
      <AsciiBackground
        density={asciiDensity}
        theme={theme}
        className={introComplete ? 'z-0' : 'z-[49]'}
      />

      {/* Signature persistent half-offscreen rotating wireframe logo */}
      <PersistentLogo visible={introComplete} routeName={route.name} />

      {/* Three-stage opening sequence: Logo -> Wordmark -> Liberate the mind. -> Home */}
      <OpeningSequence
        stage={stage}
        onStageChange={setStage}
        onComplete={handleIntroComplete}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Scroll reading progress bar (Apple-inspired precision rail) */}
      {introComplete && <ScrollProgressRail />}

      {/* Contextual desktop-only custom cursor */}
      <CustomCursor />

      {/* Shared Apple-inspired disappearing header (#8) */}
      <Header
        visibleAfterIntro={introComplete}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenJoin={() => setJoinOpen(true)}
      />

      {/* Main Routed Content */}
      <main id="main-content" className="relative z-10">
        <div key={pathname} className="sx-page-enter">
          {route.name === 'home' && (
            <>
              <SectionJumpRail />
              <HeroSection />
              <AboutSection />
              <DomainsSection />
              <ContributionTimelineSection />
              <FeaturedProjectsSection />
              <FeaturedEventsSection />
              <CommitteeSection />
              <ExploreMoreSection />
            </>
          )}

          {route.name === 'projects' && <ProjectsPage />}
          {route.name === 'project-detail' && <ProjectDetailPage slug={route.slug} />}
          {route.name === 'events' && <EventsPage />}
          {route.name === 'members' && <MembersPage />}
          {route.name === 'notes' && <FieldNotesPage />}
          {route.name === 'showcase' && <ShowcasePage />}
          {route.name === 'join' && (
            <JoinPage
              onOpenJoinModal={() => setJoinOpen(true)}
              onOpenTerminal={() => setTerminalOpen(true)}
            />
          )}
        </div>
      </main>

      {/* Shared Footer (#8) */}
      <Footer
        onReplayIntro={handleReplayIntro}
        onOpenTerminal={() => setTerminalOpen(true)}
        motionMode={motionMode}
        onToggleMotionMode={toggleMotionMode}
      />

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Global Interactive Overlays */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenJoin={() => setJoinOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenTerminal={() => setTerminalOpen(true)}
        onToggleMotion={toggleMotionMode}
        onReplayIntro={handleReplayIntro}
      />
      <JoinModal open={joinOpen} onClose={() => setJoinOpen(false)} />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <SceptixTerminal
        open={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        motionMode={motionMode}
        onToggleMotionMode={toggleMotionMode}
      />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <AppShell />
      </RouterProvider>
    </ThemeProvider>
  );
}
