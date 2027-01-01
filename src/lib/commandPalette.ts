import type { ClubEvent, Member, Project } from './types';

export type PaletteCategory = 'action' | 'page' | 'project' | 'event' | 'member';

export interface PaletteItem {
  id: string;
  category: PaletteCategory;
  title: string;
  subtitle: string;
  meta: string;
  keywords: string;
  path?: string;
  actionId?:
    | 'toggle-theme'
    | 'open-join'
    | 'replay-intro'
    | 'open-shortcuts'
    | 'open-graph'
    | 'open-terminal'
    | 'toggle-motion';
}

export interface ScoredPaletteItem {
  item: PaletteItem;
  score: number;
}

const CATEGORY_ORDER: Record<PaletteCategory, number> = {
  action: 0,
  page: 1,
  project: 2,
  event: 3,
  member: 4,
};

/**
 * Builds the flat searchable index for the Cmd+K command palette.
 */
export function buildPaletteIndex(
  projects: Project[],
  events: ClubEvent[],
  members: Member[],
  themeLabel: 'Light' | 'Dark',
): PaletteItem[] {
  const pages: PaletteItem[] = [
    {
      id: 'page-home',
      category: 'page',
      title: 'Home',
      subtitle: 'Landing page, Manifesto & Featured showcase',
      meta: '/',
      keywords: 'home landing index start sceptix hero',
      path: '/',
    },
    {
      id: 'page-projects',
      category: 'page',
      title: 'The Repo (Projects)',
      subtitle: 'Gallery, Index ledger, live sandbox & Git branch graph',
      meta: '/projects',
      keywords: 'projects repo code github open source sandbox graph',
      path: '/projects',
    },
    {
      id: 'page-events',
      category: 'page',
      title: 'Events Archive',
      subtitle: 'Timeline, RSVP passes, reminders & calendar export',
      meta: '/events',
      keywords: 'events hackathon workshop rsvp calendar ics timeline',
      path: '/events',
    },
    {
      id: 'page-members',
      category: 'page',
      title: 'The Team (Members)',
      subtitle: 'Council, active builders, alumni & ASCII portraits',
      meta: '/members',
      keywords: 'members team council alumni ascii portrait people',
      path: '/members',
    },
    {
      id: 'page-notes',
      category: 'page',
      title: 'Field Notes & Hackathon Archive',
      subtitle: 'Sprint retrospectives, architecture dispatches & deep links',
      meta: '/notes',
      keywords: 'notes field archive hackathon blog retrospectives stories htf',
      path: '/notes',
    },
    {
      id: 'page-showcase',
      category: 'page',
      title: 'Standalone HTML Showcase Kit',
      subtitle: 'Preview, download & copy all 5 offline demos and UI snippets',
      meta: '/showcase',
      keywords: 'showcase html demo standalone reuse copy snippet components kit',
      path: '/showcase',
    },
    {
      id: 'page-join',
      category: 'page',
      title: 'Join & Contributor Guide',
      subtitle: '7-track matcher quiz, first-PR checklist, git quickstart & FAQ',
      meta: '/join',
      keywords: 'join quiz track matcher guide contribute first pr faq beginner onboarding',
      path: '/join',
    },
  ];

  const actions: PaletteItem[] = [
    {
      id: 'action-join',
      category: 'action',
      title: 'Join SCEPTIX',
      subtitle: 'Open onboarding guide, track picker & WhatsApp invite',
      meta: 'J',
      keywords: 'join alliance whatsapp apply onboard tracks student club',
      actionId: 'open-join',
    },
    {
      id: 'action-theme',
      category: 'action',
      title: `Switch to ${themeLabel} Theme`,
      subtitle: 'Trigger progressive pixel-cascade color transition',
      meta: 'T',
      keywords: 'theme dark light mode color switch toggle',
      actionId: 'toggle-theme',
    },
    {
      id: 'action-graph',
      category: 'action',
      title: 'Open Interactive Repo Graph',
      subtitle: 'Explore projects, stacks, members & events in Graph mode',
      meta: 'Graph',
      keywords: 'graph network constellation branch map dependencies',
      actionId: 'open-graph',
    },
    {
      id: 'action-shortcuts',
      category: 'action',
      title: 'Keyboard Shortcuts',
      subtitle: 'View quick navigation and interactive hotkeys',
      meta: '?',
      keywords: 'keyboard shortcuts hotkeys help keys',
      actionId: 'open-shortcuts',
    },
    {
      id: 'action-terminal',
      category: 'action',
      title: 'Open SCEPTIX Terminal',
      subtitle: 'Launch interactive lore shell console (sceptix-sh)',
      meta: '`',
      keywords: 'terminal shell console cli bash sceptix-sh neofetch lore easter egg',
      actionId: 'open-terminal',
    },
    {
      id: 'action-motion',
      category: 'action',
      title: 'Toggle Motion Preference',
      subtitle: 'Switch between full editorial motion and calm speed-first mode',
      meta: 'Motion',
      keywords: 'motion reduced calm speed accessibility animation toggle',
      actionId: 'toggle-motion',
    },
    {
      id: 'action-replay',
      category: 'action',
      title: 'Replay Opening Sequence',
      subtitle: 'Watch the logo splash and Liberate the mind. intro',
      meta: 'Intro',
      keywords: 'replay intro splash opening liberate animation',
      actionId: 'replay-intro',
    },
  ];

  const projectItems: PaletteItem[] = projects.map((p) => ({
    id: `proj-${p.id}`,
    category: 'project',
    title: p.name,
    subtitle: p.tagline,
    meta: `${p.category} · ${p.year}`,
    keywords: [p.name, p.repoName, p.category, p.status, p.year, ...p.stack].join(' '),
    path: `/projects/${p.slug}`,
  }));

  const eventItems: PaletteItem[] = events.map((ev) => ({
    id: `ev-${ev.id}`,
    category: 'event',
    title: ev.title,
    subtitle: ev.summary,
    meta: `${ev.timing} · ${ev.displayDate}`,
    keywords: [ev.title, ev.category, ev.timing, ev.venue, ev.displayDate, ...ev.tags].join(' '),
    path: `/events?event=${ev.id}`,
  }));

  const memberItems: PaletteItem[] = members.map((m) => ({
    id: `mem-${m.id}`,
    category: 'member',
    title: m.displayName,
    subtitle: `${m.role} · ${m.domain}`,
    meta: m.group,
    keywords: [m.displayName, m.role, m.group, m.domain, m.cohort, ...m.focus].join(' '),
    path: `/members?member=${m.id}`,
  }));

  return [...pages, ...actions, ...projectItems, ...eventItems, ...memberItems];
}

/**
 * Pure fuzzy + token scoring so Cmd+K ranks exact title prefixes highest,
 * then substring matches, then ordered character subsequences.
 */
export function searchPaletteItems(
  items: PaletteItem[],
  rawQuery: string,
  limit = 18,
): PaletteItem[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    // Show curated overview across categories when empty
    const pages = items.filter((i) => i.category === 'page');
    const actions = items.filter((i) => i.category === 'action');
    const featuredProjects = items.filter((i) => i.category === 'project').slice(0, 3);
    const featuredEvents = items.filter((i) => i.category === 'event').slice(0, 2);
    return [...pages, ...actions, ...featuredProjects, ...featuredEvents].slice(0, limit);
  }

  const tokens = query.split(/\s+/).filter(Boolean);
  const scored: ScoredPaletteItem[] = [];

  for (const item of items) {
    const title = item.title.toLowerCase();
    const subtitle = item.subtitle.toLowerCase();
    const kw = item.keywords.toLowerCase();
    const haystack = `${title} ${subtitle} ${kw}`;

    let total = 0;
    let matchedAll = true;

    for (const token of tokens) {
      if (title === token) {
        total += 120;
      } else if (title.startsWith(token)) {
        total += 90;
      } else if (title.includes(token)) {
        total += 65;
      } else if (subtitle.includes(token)) {
        total += 35;
      } else if (kw.includes(token)) {
        total += 25;
      } else {
        // Lightweight ordered subsequence bonus for typos/shorthand (e.g. "htf")
        let pos = 0;
        let subHit = true;
        for (let i = 0; i < token.length; i++) {
          const found = haystack.indexOf(token[i], pos);
          if (found === -1) {
            subHit = false;
            break;
          }
          pos = found + 1;
        }
        if (subHit && token.length >= 2) {
          total += 12;
        } else {
          matchedAll = false;
          break;
        }
      }
    }

    if (matchedAll && total > 0) {
      scored.push({ item, score: total });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return CATEGORY_ORDER[a.item.category] - CATEGORY_ORDER[b.item.category];
  });

  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Returns true if the keyboard event target is a text entry element where
 * single-letter global shortcuts should be ignored.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: string; isContentEditable?: boolean };
  const tag = (el.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
}
