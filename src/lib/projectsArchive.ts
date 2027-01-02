import type { Project } from './types';

export const ALL_YEARS_OPTION = 'All Years';

export interface ProjectFilterCriteria {
  category?: string;
  year?: string;
  query?: string;
}

export interface ProjectExternalLinks {
  githubUrl: string | null;
  liveDemoUrl: string | null;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Derives the 4-digit publication year strictly from createdDate when present
 * and valid, otherwise falling back to project.year.
 */
export function getProjectYear(project: Pick<Project, 'createdDate' | 'year'>): string {
  if (project.createdDate) {
    const match = project.createdDate.trim().match(ISO_DATE_RE);
    if (match) return match[1];
    const parsed = new Date(project.createdDate);
    if (!Number.isNaN(parsed.getTime())) {
      return String(parsed.getUTCFullYear());
    }
  }
  const yearMatch = (project.year ?? '').trim().match(/^(\d{4})/);
  return yearMatch ? yearMatch[1] : '';
}

/**
 * Formats an ISO createdDate (e.g. "2025-04-12") into a stable UTC editorial label
 * ("Apr 12, 2025"), avoiding local timezone off-by-one shifts.
 */
export function formatProjectCreatedDate(createdDate?: string, fallbackYear?: string): string {
  if (createdDate) {
    const match = createdDate.trim().match(ISO_DATE_RE);
    if (match) {
      const year = match[1];
      const monthIdx = Number(match[2]) - 1;
      const day = Number(match[3]);
      if (monthIdx >= 0 && monthIdx < 12 && day >= 1 && day <= 31) {
        return `${MONTH_NAMES[monthIdx]} ${day}, ${year}`;
      }
    }
    const parsed = new Date(createdDate);
    if (!Number.isNaN(parsed.getTime())) {
      return `${MONTH_NAMES[parsed.getUTCMonth()]} ${parsed.getUTCDate()}, ${parsed.getUTCFullYear()}`;
    }
  }
  return fallbackYear?.trim() || 'Date TBD';
}

function getSortableTimestamp(project: Pick<Project, 'createdDate' | 'year'>): number {
  if (project.createdDate) {
    const match = project.createdDate.trim().match(ISO_DATE_RE);
    if (match) {
      return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const parsed = Date.parse(project.createdDate);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const year = Number(getProjectYear(project));
  return Number.isFinite(year) && year > 0 ? Date.UTC(year, 0, 1) : 0;
}

/**
 * Orders projects strictly Featured first, then newest by createdDate (or year) descending.
 */
export function sortProjectsFeaturedFirst<
  T extends Pick<Project, 'featured' | 'createdDate' | 'year' | 'name'>,
>(projects: readonly T[]): T[] {
  return [...projects].sort((a, b) => {
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    const timeDiff = getSortableTimestamp(b) - getSortableTimestamp(a);
    if (timeDiff !== 0) return timeDiff;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Returns only years that have at least one published project, sorted newest first.
 */
export function getAvailableProjectYears<
  T extends Pick<Project, 'createdDate' | 'year'>,
>(projects: readonly T[]): string[] {
  const seen = new Set<string>();
  for (const project of projects) {
    const year = getProjectYear(project);
    if (year) seen.add(year);
  }
  return [...seen].sort((a, b) => Number(b) - Number(a));
}

/**
 * Counts published projects grouped by year derived from createdDate.
 */
export function countProjectsByYear<
  T extends Pick<Project, 'createdDate' | 'year'>,
>(projects: readonly T[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const project of projects) {
    const year = getProjectYear(project);
    if (!year) continue;
    counts[year] = (counts[year] ?? 0) + 1;
  }
  return counts;
}

/**
 * Filters projects by category, year (default "All Years"), and search query,
 * always preserving Featured-first then newest-first ordering.
 */
export function filterProjectsByCriteria<
  T extends Pick<
    Project,
    'featured' | 'createdDate' | 'year' | 'name' | 'repoName' | 'tagline' | 'category' | 'stack'
  >,
>(projects: readonly T[], criteria: ProjectFilterCriteria): T[] {
  const category = criteria.category ?? 'All';
  const year = criteria.year ?? ALL_YEARS_OPTION;
  const query = (criteria.query ?? '').trim().toLowerCase();

  const matches = projects.filter((project) => {
    const matchesCategory = category === 'All' || project.category === category;
    if (!matchesCategory) return false;

    const matchesYear = year === ALL_YEARS_OPTION || getProjectYear(project) === year;
    if (!matchesYear) return false;

    if (!query) return true;
    return (
      project.name.toLowerCase().includes(query) ||
      project.repoName.toLowerCase().includes(query) ||
      project.tagline.toLowerCase().includes(query) ||
      project.stack.some((s) => s.toLowerCase().includes(query))
    );
  });

  return sortProjectsFeaturedFirst(matches);
}

/**
 * Returns strictly validated external links so GitHub and Live Demo buttons
 * render conditionally only when valid http(s) URLs exist.
 */
export function getProjectExternalLinks(
  project: Pick<Project, 'repoUrl' | 'demoUrl'>,
): ProjectExternalLinks {
  return {
    githubUrl: sanitizeExternalUrl(project.repoUrl),
    liveDemoUrl: sanitizeExternalUrl(project.demoUrl),
  };
}
