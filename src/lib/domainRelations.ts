import type { ClubEvent, Member, Project, TechnicalDomain } from './types';

export interface DomainConnections {
  domain: TechnicalDomain;
  projects: Project[];
  members: Member[];
  projectsHref: string;
  membersHref: string;
}

const DOMAIN_PROJECT_MATCH: Record<
  TechnicalDomain['id'],
  { categoryParam?: string; test: (p: Project) => boolean }
> = {
  web: {
    categoryParam: 'Web',
    test: (p) => p.category === 'Web' || p.category === 'Events' || /react|next|tailwind|web/i.test(p.stack.join(' ')),
  },
  app: {
    categoryParam: 'App',
    test: (p) => p.category === 'App' || /mobile|qr|offline|flutter|android/i.test(p.stack.join(' ')),
  },
  ai: {
    categoryParam: 'AI',
    test: (p) => p.category === 'AI' || /\bai\b|python|ml|automation/i.test(p.stack.join(' ')),
  },
  media: {
    categoryParam: 'Events',
    test: (p) => p.category === 'Events' || /media|field|assets/i.test(`${p.stack.join(' ')} ${p.description}`),
  },
  gaming: {
    categoryParam: 'Events',
    test: (p) => /hack|game|orbit|matrix|interactive/i.test(`${p.name} ${p.description} ${p.visualPattern}`),
  },
  design: {
    categoryParam: 'Web',
    test: (p) => p.category === 'Web' || /motion|tailwind|ui|editorial|design/i.test(`${p.stack.join(' ')} ${p.tagline}`),
  },
  foss: {
    categoryParam: 'Infrastructure',
    test: (p) => p.category === 'Infrastructure' || p.category === 'Tooling' || /linux|open source|self-hosted/i.test(`${p.license} ${p.stack.join(' ')}`),
  },
};

const DOMAIN_MEMBER_MATCH: Record<
  TechnicalDomain['id'],
  { skillParam: string; test: (m: Member) => boolean }
> = {
  web: {
    skillParam: 'Web',
    test: (m) => /web|frontend|css/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
  app: {
    skillParam: 'Mobile',
    test: (m) => /app|mobile/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
  ai: {
    skillParam: 'Python',
    test: (m) => /\bai\b|python|algorithm/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
  media: {
    skillParam: 'Media',
    test: (m) => /media|film|direction|story/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
  gaming: {
    skillParam: 'Game Dev',
    test: (m) => /game|creative|prototyping/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
  design: {
    skillParam: 'Frontend',
    test: (m) => /design|frontend|css|media/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
  foss: {
    skillParam: 'FOSS',
    test: (m) => /foss|linux|systems|open source/i.test(`${m.role} ${m.domain} ${m.focus.join(' ')}`),
  },
};

/**
 * Computes verified cross-page relationships connecting a Home TechnicalDomain
 * straight to matching open-source repos and active members.
 */
export function getDomainConnections(
  domain: TechnicalDomain,
  projects: readonly Project[],
  members: readonly Member[],
): DomainConnections {
  const projRule = DOMAIN_PROJECT_MATCH[domain.id];
  const memRule = DOMAIN_MEMBER_MATCH[domain.id];

  const matchedProjects = projects.filter(projRule.test);
  const matchedMembers = members.filter(memRule.test);

  return {
    domain,
    projects: matchedProjects.slice(0, 4),
    members: matchedMembers.slice(0, 4),
    projectsHref: projRule.categoryParam
      ? `/projects?category=${encodeURIComponent(projRule.categoryParam)}`
      : '/projects',
    membersHref: `/members?skill=${encodeURIComponent(memRule.skillParam)}`,
  };
}

/**
 * Utility to compute counts cleanly for cards/summaries without exposing slice caps.
 */
export function getDomainCounts(
  domain: TechnicalDomain,
  projects: readonly Project[],
  members: readonly Member[],
): { repoCount: number; memberCount: number } {
  const projRule = DOMAIN_PROJECT_MATCH[domain.id];
  const memRule = DOMAIN_MEMBER_MATCH[domain.id];
  return {
    repoCount: projects.filter(projRule.test).length,
    memberCount: members.filter(memRule.test).length,
  };
}

/**
 * Helper to look up a club event cleanly for terminal lore queries.
 */
export function findEventLore(events: readonly ClubEvent[], idOrTerm: string): ClubEvent | undefined {
  const term = idOrTerm.trim().toLowerCase();
  if (!term) return undefined;
  return events.find(
    (e) => e.id.toLowerCase() === term || e.title.toLowerCase().includes(term),
  );
}
