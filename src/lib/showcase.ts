export interface StandaloneDemoItem {
  id: string;
  index: string;
  title: string;
  filename: string;
  href: string;
  summary: string;
  highlights: string[];
}

export interface ComponentSnippetItem {
  id: string;
  title: string;
  sourceFile: string;
  description: string;
  language: string;
  code: string;
}

export const STANDALONE_DEMOS: StandaloneDemoItem[] = [
  {
    id: 'home',
    index: '01',
    title: 'Home Design Showcase',
    filename: 'sceptix-home-demo.html',
    href: '/sceptix-home-demo.html',
    summary:
      'Aperture header, scroll-driven rotating edge logo, pixel-cascade dark/light theme wipe, hero dot-vortex manifesto, 7-track living Technical Domains grid + briefing modal, and physics masthead footer.',
    highlights: ['Logo Rotator', 'Pixel Theme Wipe', 'Living Domain Matrix', 'Shatter Masthead'],
  },
  {
    id: 'intro',
    index: '02',
    title: 'Opening Splash & Intro',
    filename: 'sceptix-intro-demo.html',
    href: '/sceptix-intro-demo.html',
    summary:
      'Self-contained splash sequence leading into the interactive "Liberate the mind." introduction with dark/light toggle.',
    highlights: ['Splash Sequence', 'Manifesto Intro', 'Theme Toggle', 'Offline Ready'],
  },
  {
    id: 'members',
    index: '03',
    title: 'Members Directory',
    filename: 'sceptix-members-demo.html',
    href: '/sceptix-members-demo.html',
    summary:
      'Full members showcase with staggered wave entrance, skill tag filtering with FLIP transitions, ASCII portraits, and roster mode.',
    highlights: ['Staggered Wave', 'FLIP Skill Filters', 'ASCII Portraits', 'Roster Mode'],
  },
  {
    id: 'projects',
    index: '04',
    title: 'Projects & Branch Graph',
    filename: 'sceptix-projects-demo.html',
    href: '/sceptix-projects-demo.html',
    summary:
      'Interactive repository archive with Gallery, Ledger, and Git branch network graph plus deep-dive project briefing modals.',
    highlights: ['Gallery & Ledger', 'Branch Graph SVG', 'Project Modals', 'Embedded AVIFs'],
  },
  {
    id: 'events',
    index: '05',
    title: 'Events & RSVP Pass',
    filename: 'sceptix-events-demo.html',
    href: '/sceptix-events-demo.html',
    summary:
      'Live countdown panel, chronological timeline scrubber, archival filmstrip, and local RSVP pass generator with .ics calendar export.',
    highlights: ['Countdown Panel', 'Timeline Scrubber', 'RSVP Pass + .ics', 'LocalStorage'],
  },
];

export const COMPONENT_SNIPPETS: ComponentSnippetItem[] = [
  {
    id: 'pixel-btn-css',
    title: 'Pixel-Corner Action Button',
    sourceFile: 'src/index.css + PixelButton.tsx',
    description:
      'Sharp Swiss-editorial button with four snapping FOSS-green corner brackets on hover and zero rounded pill chrome.',
    language: 'css',
    code: `.sx-px-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border: 1px solid var(--sx-border-strong);
  padding: 0.65rem 1.25rem;
  font-family: var(--sx-font-mono);
  transition: border-color 220ms ease, color 220ms ease;
}
.sx-px-btn::before,
.sx-px-btn::after {
  content: '';
  position: absolute;
  width: 6px;
  height: 6px;
  border-color: var(--sx-foss);
  opacity: 0;
  transition: opacity 200ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
.sx-px-btn::before { top: -1px; left: -1px; border-top: 2px solid; border-left: 2px solid; }
.sx-px-btn::after { bottom: -1px; right: -1px; border-bottom: 2px solid; border-right: 2px solid; }
.sx-px-btn:hover { border-color: var(--sx-foss); }
.sx-px-btn:hover::before,
.sx-px-btn:hover::after { opacity: 1; }`,
  },
  {
    id: 'reduced-motion-toggle',
    title: 'Speed-First Motion Mode Toggle',
    sourceFile: 'src/hooks/useMotionMode.ts',
    description:
      'Persists an explicit Auto / Reduced motion override in localStorage and syncs data-motion="reduced" on <html>.',
    language: 'ts',
    code: `export type MotionMode = 'auto' | 'reduced';
const KEY = 'sceptix-motion-mode';

export function applyMotionMode(mode: MotionMode): void {
  if (typeof document === 'undefined') return;
  if (mode === 'reduced') document.documentElement.dataset.motion = 'reduced';
  else delete document.documentElement.dataset.motion;
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {}
}`,
  },
  {
    id: 'dual-layer-nav',
    title: 'Dual-Layer Vertical Slide Nav Link',
    sourceFile: 'src/index.css + Header.tsx',
    description:
      'Zero-layout-shift hover effect where a green twin label slides cleanly up from beneath the monochrome text mask.',
    language: 'css',
    code: `.sx-ap-label {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  overflow: hidden;
  line-height: 1.25;
  height: 1.25em;
}
.sx-ap-label > span {
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
.sx-ap-label > span:last-child {
  position: absolute;
  left: 0;
  top: 100%;
  color: var(--sx-foss);
}
.sx-ap-link:hover .sx-ap-label > span {
  transform: translate3d(0, -100%, 0);
}`,
  },
  {
    id: 'share-link-helper',
    title: 'Shareable Deep-Link Builder',
    sourceFile: 'src/lib/shareLinks.ts',
    description:
      'Normalizes origin and route paths into clean shareable deep links across projects, events, notes, and spotlights.',
    language: 'ts',
    code: `export function buildShareUrl(path: string, origin = window.location.origin): string {
  const base = origin.replace(/\\/+$/, '');
  const clean = path.startsWith('/') ? path : \`/\${path}\`;
  return \`\${base}\${clean}\`;
}`,
  },
];

export function getShowcaseCatalog() {
  return { demos: STANDALONE_DEMOS, snippets: COMPONENT_SNIPPETS };
}
