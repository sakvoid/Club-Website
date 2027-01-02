import type { Project } from './types';
import type { ShellLine } from './sceptixShell';

export const LIVE_GITHUB_STORAGE_KEY = 'sceptix-live-github-v1';
const CACHE_STORAGE_KEY = 'sceptix-gh-stats-cache-v1';
const CACHE_TTL_MS = 5 * 60 * 1000;
const SPARK_GLYPHS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] as const;
const REPO_PATH_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export interface GitHubContributor {
  login: string;
  contributions: number;
  profileUrl: string;
}

export interface GitHubCommitActivitySummary {
  totalCommits52w: number;
  recentWeeks: number[];
  recentTotal12w: number;
  peakWeek: number;
  sparkline: string;
}

export interface GitHubRepoSnapshot {
  repoPath: string;
  repoUrl: string;
  description: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  language: string | null;
  pushedAt: string | null;
  contributors: GitHubContributor[];
  activity: GitHubCommitActivitySummary | null;
  activityPending: boolean;
  fetchedAtMs: number;
  fromCache?: boolean;
}

export type GitHubFetchResult =
  | { ok: true; snapshot: GitHubRepoSnapshot }
  | { ok: false; status?: number; message: string; rateLimited?: boolean };

/**
 * Extracts a strictly validated `owner/repo` path from a GitHub repository URL.
 * Returns null for org roots (e.g. https://github.com/sceptix-club) or non-GitHub URLs.
 */
export function extractGitHubRepoPath(repoUrl?: string): string | null {
  if (!repoUrl) return null;
  try {
    const parsed = new URL(repoUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') return null;
    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length < 2) return null;
    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');
    const candidate = `${owner}/${repo}`;
    return REPO_PATH_RE.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * Resolves a project slug, repo name, or explicit `owner/repo` into a GitHub repo path.
 */
export function resolveProjectGitHubPath(
  projects: readonly Project[],
  rawArg: string,
): { project?: Project; repoPath: string } | null {
  const trimmed = rawArg.trim();
  if (!trimmed) {
    // Prefer the website repo or first repo with a full GitHub URL
    const preferred =
      projects.find((p) => p.repoName.toLowerCase() === 'hacktofuture' && extractGitHubRepoPath(p.repoUrl)) ??
      projects.find((p) => extractGitHubRepoPath(p.repoUrl));
    if (!preferred) return null;
    const repoPath = extractGitHubRepoPath(preferred.repoUrl);
    return repoPath ? { project: preferred, repoPath } : null;
  }

  const lower = trimmed.toLowerCase();
  const matched = projects.find(
    (p) =>
      p.slug.toLowerCase() === lower ||
      p.repoName.toLowerCase() === lower ||
      p.name.toLowerCase().includes(lower),
  );
  if (matched) {
    const repoPath = extractGitHubRepoPath(matched.repoUrl);
    if (repoPath) return { project: matched, repoPath };
    return null;
  }

  if (REPO_PATH_RE.test(trimmed) && /^sceptix-club\//i.test(trimmed)) {
    return { repoPath: trimmed };
  }

  return null;
}

/**
 * Converts a sequence of weekly commit counts into a compact Unicode sparkline.
 */
export function renderSparkline(values: readonly number[]): string {
  if (values.length === 0) return '—';
  const max = Math.max(...values, 0);
  if (max === 0) return SPARK_GLYPHS[0].repeat(values.length);
  return values
    .map((val) => {
      const clamped = Math.max(0, val);
      const ratio = clamped / max;
      const idx = Math.min(SPARK_GLYPHS.length - 1, Math.round(ratio * (SPARK_GLYPHS.length - 1)));
      return SPARK_GLYPHS[idx];
    })
    .join('');
}

/**
 * Safely validates GitHub `/contributors` JSON payload.
 */
export function parseContributorsResponse(raw: unknown): GitHubContributor[] {
  if (!Array.isArray(raw)) return [];
  const out: GitHubContributor[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.login !== 'string' || typeof rec.contributions !== 'number') continue;
    const rawUrl = typeof rec.html_url === 'string' ? rec.html_url : `https://github.com/${rec.login}`;
    const safeUrl = /^https:\/\/(www\.)?github\.com\//i.test(rawUrl)
      ? rawUrl
      : `https://github.com/${encodeURIComponent(rec.login)}`;
    out.push({
      login: rec.login,
      contributions: Math.max(0, Math.floor(rec.contributions)),
      profileUrl: safeUrl,
    });
  }
  return out.sort((a, b) => b.contributions - a.contributions).slice(0, 6);
}

/**
 * Safely summarizes GitHub `/stats/commit_activity` (52 weekly buckets).
 */
export function parseCommitActivityResponse(raw: unknown): GitHubCommitActivitySummary | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const totals: number[] = [];
  for (const bucket of raw) {
    if (!bucket || typeof bucket !== 'object') continue;
    const total = (bucket as Record<string, unknown>).total;
    if (typeof total === 'number' && Number.isFinite(total)) {
      totals.push(Math.max(0, Math.floor(total)));
    }
  }
  if (totals.length === 0) return null;
  const recentWeeks = totals.slice(-12);
  const totalCommits52w = totals.reduce((acc, n) => acc + n, 0);
  const recentTotal12w = recentWeeks.reduce((acc, n) => acc + n, 0);
  const peakWeek = Math.max(...recentWeeks, 0);
  return {
    totalCommits52w,
    recentWeeks,
    recentTotal12w,
    peakWeek,
    sparkline: renderSparkline(recentWeeks),
  };
}

/**
 * Formats a GitHubRepoSnapshot into crisp terminal lines with clickable links.
 */
export function formatGitHubStatsLines(snapshot: GitHubRepoSnapshot): ShellLine[] {
  const pushedLabel = snapshot.pushedAt
    ? snapshot.pushedAt.slice(0, 10)
    : 'unknown';
  const lines: ShellLine[] = [
    {
      text: `GITHUB LIVE · ${snapshot.repoPath}${snapshot.fromCache ? ' (cached)' : ''}`,
      tone: 'accent',
    },
    { text: '────────────────────────────────────────────────────────', tone: 'muted' },
    {
      text: `★ ${snapshot.stars} stars   ⑂ ${snapshot.forks} forks   ! ${snapshot.openIssues} open issues   branch: ${snapshot.defaultBranch}`,
    },
    {
      text: `Language: ${snapshot.language ?? 'mixed'}   Last push: ${pushedLabel}`,
      tone: 'muted',
    },
  ];

  if (snapshot.contributors.length > 0) {
    lines.push({ text: '' });
    lines.push({ text: 'TOP CONTRIBUTORS', tone: 'accent' });
    const maxContrib = Math.max(...snapshot.contributors.map((c) => c.contributions), 1);
    for (const c of snapshot.contributors) {
      const barLen = Math.max(1, Math.round((c.contributions / maxContrib) * 10));
      const bar = '█'.repeat(barLen).padEnd(10, '░');
      lines.push({
        text: `  @${c.login.padEnd(18)} ${bar}  ${String(c.contributions).padStart(3)} commits`,
        href: c.profileUrl,
      });
    }
  } else {
    lines.push({ text: 'Contributors: none returned by GitHub API.', tone: 'muted' });
  }

  lines.push({ text: '' });
  if (snapshot.activity) {
    lines.push({ text: 'COMMIT ACTIVITY (LAST 12 WEEKS)', tone: 'accent' });
    lines.push({
      text: `  ${snapshot.activity.sparkline}   ${snapshot.activity.recentTotal12w} commits / 12w  (${snapshot.activity.totalCommits52w} / 52w, peak ${snapshot.activity.peakWeek}/wk)`,
    });
  } else if (snapshot.activityPending) {
    lines.push({
      text: 'Commit activity: GitHub is warming up stats (HTTP 202). Retry in a few seconds.',
      tone: 'muted',
    });
  } else {
    lines.push({ text: 'Commit activity: unavailable for this repository.', tone: 'muted' });
  }

  lines.push({ text: `→ Open ${snapshot.repoUrl}`, tone: 'accent', href: snapshot.repoUrl });
  return lines;
}

export function loadLiveGitHubEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LIVE_GITHUB_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function persistLiveGitHubEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVE_GITHUB_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage access errors
  }
}

function readCache(repoPath: string): GitHubRepoSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, GitHubRepoSnapshot>;
    const hit = map[repoPath.toLowerCase()];
    if (!hit) return null;
    if (Date.now() - hit.fetchedAtMs > CACHE_TTL_MS) return null;
    return { ...hit, fromCache: true };
  } catch {
    return null;
  }
}

function writeCache(snapshot: GitHubRepoSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(CACHE_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, GitHubRepoSnapshot>) : {};
    map[snapshot.repoPath.toLowerCase()] = { ...snapshot, fromCache: false };
    window.sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Fetches live repository metadata, contributor counts, and 52-week commit activity
 * directly from GitHub's public REST API (no keys or backend proxy required).
 */
export async function fetchLiveGitHubStats(
  repoPath: string,
  options?: { signal?: AbortSignal; forceRefresh?: boolean },
): Promise<GitHubFetchResult> {
  if (!REPO_PATH_RE.test(repoPath)) {
    return { ok: false, message: `Invalid GitHub repository path: ${repoPath}` };
  }

  if (!options?.forceRefresh) {
    const cached = readCache(repoPath);
    if (cached) return { ok: true, snapshot: cached };
  }

  const base = `https://api.github.com/repos/${repoPath}`;
  const headers: HeadersInit = { Accept: 'application/vnd.github+json' };

  try {
    const [repoRes, contribRes, activityRes] = await Promise.all([
      fetch(base, { headers, signal: options?.signal }),
      fetch(`${base}/contributors?per_page=6`, { headers, signal: options?.signal }),
      fetch(`${base}/stats/commit_activity`, { headers, signal: options?.signal }),
    ]);

    if (repoRes.status === 403 || repoRes.status === 429) {
      return {
        ok: false,
        status: repoRes.status,
        rateLimited: true,
        message: 'GitHub public API rate limit reached (60 req/hr unauthenticated). Try again shortly or switch back to static mode.',
      };
    }

    if (repoRes.status === 404) {
      return {
        ok: false,
        status: 404,
        message: `Repository "${repoPath}" was not found or is not public on GitHub.`,
      };
    }

    if (!repoRes.ok) {
      return {
        ok: false,
        status: repoRes.status,
        message: `GitHub API returned HTTP ${repoRes.status} for ${repoPath}.`,
      };
    }

    const repoJson = (await repoRes.json()) as Record<string, unknown>;
    const contributors =
      contribRes.ok ? parseContributorsResponse(await contribRes.json()) : [];

    let activity: GitHubCommitActivitySummary | null = null;
    let activityPending = false;
    if (activityRes.status === 202) {
      activityPending = true;
    } else if (activityRes.ok) {
      activity = parseCommitActivityResponse(await activityRes.json());
    }

    const snapshot: GitHubRepoSnapshot = {
      repoPath,
      repoUrl:
        typeof repoJson.html_url === 'string' && /^https:\/\/(www\.)?github\.com\//i.test(repoJson.html_url)
          ? repoJson.html_url
          : `https://github.com/${repoPath}`,
      description: typeof repoJson.description === 'string' ? repoJson.description : null,
      stars: typeof repoJson.stargazers_count === 'number' ? repoJson.stargazers_count : 0,
      forks: typeof repoJson.forks_count === 'number' ? repoJson.forks_count : 0,
      openIssues: typeof repoJson.open_issues_count === 'number' ? repoJson.open_issues_count : 0,
      defaultBranch: typeof repoJson.default_branch === 'string' ? repoJson.default_branch : 'main',
      language: typeof repoJson.language === 'string' ? repoJson.language : null,
      pushedAt: typeof repoJson.pushed_at === 'string' ? repoJson.pushed_at : null,
      contributors,
      activity,
      activityPending,
      fetchedAtMs: Date.now(),
    };

    // Only cache when commit activity isn't still warming up on GitHub's side
    if (!activityPending) {
      writeCache(snapshot);
    }

    return { ok: true, snapshot };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, message: 'Live GitHub fetch cancelled.' };
    }
    return {
      ok: false,
      message: 'Network error reaching api.github.com. Verify connectivity or use local static mode.',
    };
  }
}
