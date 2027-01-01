import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Radio } from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { ShareLinkButton } from '../ui/ShareLinkButton';
import {
  getEvents,
  getMembers,
  getProjects,
  getRelatedEventsForMember,
  getRelatedProjectsForMember,
} from '../../lib/data';
import { buildContributionTimeline, pickSpotlightMembers } from '../../lib/contributions';
import {
  fetchLiveGitHubStats,
  loadLiveGitHubEnabled,
  persistLiveGitHubEnabled,
  type GitHubRepoSnapshot,
} from '../../lib/githubStats';
import { useRouter } from '../layout/RouterContext';

/**
 * Interactive Contribution Timeline & Builder Spotlight section for the Home page.
 * Grounded purely in local verified club records with an optional live GitHub API toggle.
 */
export const ContributionTimelineSection: React.FC = () => {
  const { navigate } = useRouter();
  const projects = useMemo(() => getProjects(), []);
  const events = useMemo(() => getEvents(), []);
  const spotlights = useMemo(() => pickSpotlightMembers(getMembers(), 6), []);

  const [kindFilter, setKindFilter] = useState<'all' | 'event' | 'project'>('all');
  const buckets = useMemo(
    () => buildContributionTimeline(projects, events, kindFilter),
    [projects, events, kindFilter],
  );
  const [selectedYear, setSelectedYear] = useState<string>(() => {
    const initial = buildContributionTimeline(projects, events, 'all');
    const busiest = initial.reduce(
      (best, cur) => (cur.entries.length >= best.entries.length ? cur : best),
      initial[0],
    );
    return busiest?.year ?? '2024';
  });
  const [activeMemberIdx, setActiveMemberIdx] = useState(0);

  // Optional live GitHub sync sharing the same localStorage flag as SceptixTerminal
  const [liveEnabled, setLiveEnabled] = useState<boolean>(() => loadLiveGitHubEnabled());
  const [liveStats, setLiveStats] = useState<GitHubRepoSnapshot | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const busiestBucket = useMemo(
    () =>
      buckets.reduce(
        (best, cur) => (cur.entries.length >= best.entries.length ? cur : best),
        buckets[0],
      ),
    [buckets],
  );
  const activeBucket = buckets.find((b) => b.year === selectedYear) ?? busiestBucket;
  const spotlight = spotlights[activeMemberIdx] ?? spotlights[0];
  const spotlightProjects = useMemo(
    () => (spotlight ? getRelatedProjectsForMember(spotlight) : []),
    [spotlight],
  );
  const spotlightEvents = useMemo(
    () => (spotlight ? getRelatedEventsForMember(spotlight) : []),
    [spotlight],
  );

  useEffect(() => {
    persistLiveGitHubEnabled(liveEnabled);
    abortRef.current?.abort();
    if (!liveEnabled) {
      setLiveStats(null);
      setLiveError(null);
      setLiveLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setLiveLoading(true);
    setLiveError(null);

    void fetchLiveGitHubStats('sceptix-club/sceptix_club_website_new', {
      signal: controller.signal,
    }).then((res) => {
      if (abortRef.current !== controller) return;
      setLiveLoading(false);
      if (res.ok) {
        setLiveStats(res.snapshot);
      } else {
        setLiveError(res.message);
      }
    });

    return () => {
      controller.abort();
    };
  }, [liveEnabled]);

  const maxCount = Math.max(1, ...buckets.map((b) => b.entries.length));

  return (
    <section
      id="timeline"
      className="relative z-10 py-20 sm:py-28 border-t border-[var(--sx-border)]"
    >
      <Container>
        <RevealOnScroll variant="up">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--sx-border)]">
            <div>
              <p className="font-mono-tech text-xs text-[var(--sx-foss)] mb-2">
                03. / Contribution Timeline &amp; Spotlights
              </p>
              <h2 className="font-display text-[clamp(2rem,4.2vw,3.5rem)] font-bold tracking-[-0.035em] leading-[1.02] text-[var(--sx-fg)]">
                Built in public since 2023.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'event', 'project'] as const).map((k) => {
                const active = kindFilter === k;
                const label = k === 'all' ? 'All' : k === 'event' ? 'Events' : 'Repos';
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKindFilter(k)}
                    className={`sx-skill-btn px-3 py-1.5 border font-mono-tech text-[11px] uppercase tracking-[0.12em] cursor-pointer ${
                      active
                        ? 'border-[var(--sx-foss)] text-[var(--sx-fg)] bg-[var(--sx-foss)]/10'
                        : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:border-[var(--sx-border-strong)] hover:text-[var(--sx-fg)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={liveEnabled}
                onClick={() => setLiveEnabled((prev) => !prev)}
                data-testid="timeline-live-gh-toggle"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono-tech text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                  liveEnabled
                    ? 'border-[var(--sx-foss)] text-[var(--sx-foss)] bg-[var(--sx-foss)]/10'
                    : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-fg)]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{liveEnabled ? 'Live GH: On' : 'Live GH: Off'}</span>
              </button>
            </div>
          </div>
        </RevealOnScroll>

        {/* Optional Live GitHub Pulse strip (only when opted in) */}
        {liveEnabled && (
          <div className="mt-4 border border-[var(--sx-border)] bg-[var(--sx-surface)]/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs">
            {liveLoading ? (
              <span className="text-[var(--sx-muted)]">Fetching sceptix-club/sceptix_club_website_new...</span>
            ) : liveError ? (
              <span className="text-[var(--sx-muted)]">{liveError}</span>
            ) : liveStats ? (
              <>
                <span className="text-[var(--sx-foss)]">
                  {liveStats.repoPath} · {liveStats.stars} stars · {liveStats.forks} forks
                </span>
                <span className="text-[var(--sx-fg-secondary)]">
                  12w commits: {liveStats.activity ? `${liveStats.activity.recentTotal12w} (${liveStats.activity.sparkline})` : 'syncing'}
                </span>
              </>
            ) : null}
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Left 7 cols: Year bars + chronological ledger */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div
              role="tablist"
              aria-label="Timeline years"
              className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
            >
              {buckets.map((bucket) => {
                const active = activeBucket?.year === bucket.year;
                const heightPct = Math.max(18, Math.round((bucket.entries.length / maxCount) * 100));
                const itemCount = bucket.entries.length;
                const repoLabel = bucket.projectCount === 1 ? 'repo' : 'repos';
                const eventLabel = bucket.eventCount === 1 ? 'event' : 'events';
                return (
                  <button
                    key={bucket.year}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`timeline-year-${bucket.year}`}
                    onClick={() => setSelectedYear(bucket.year)}
                    className={`group text-left p-3 border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] ${
                      active
                        ? 'border-[var(--sx-foss)] bg-[var(--sx-surface)]'
                        : 'border-[var(--sx-border)] hover:border-[var(--sx-border-strong)] bg-[var(--sx-bg)]'
                    }`}
                  >
                    <div className="flex items-end justify-between gap-2 h-11 mb-2.5">
                      <span className="font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[var(--sx-muted)] whitespace-nowrap">
                        {String(itemCount).padStart(2, '0')} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                      <span
                        aria-hidden="true"
                        style={{ height: `${heightPct}%` }}
                        className={`w-2.5 shrink-0 transition-colors ${
                          active
                            ? 'bg-[var(--sx-foss)]'
                            : 'bg-[var(--sx-border-strong)] group-hover:bg-[var(--sx-foss)]/60'
                        }`}
                      />
                    </div>
                    <p className="font-display text-xl sm:text-2xl font-bold tracking-[-0.04em] text-[var(--sx-fg)] leading-none">
                      {bucket.year}
                    </p>
                    <p className="mt-1.5 font-mono-tech text-[10px] leading-tight text-[var(--sx-muted)]">
                      {bucket.projectCount} {repoLabel} · {bucket.eventCount} {eventLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeBucket && (
              <div className="border-t border-[var(--sx-border-strong)]">
                {activeBucket.entries.map((entry, idx) => (
                  <a
                    key={entry.id}
                    href={entry.href}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(entry.href);
                    }}
                    className="group flex items-start justify-between gap-4 py-4 border-b border-[var(--sx-border)] hover:bg-[var(--sx-surface)]/45 px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 font-mono-tech text-[10px] uppercase tracking-[0.14em]">
                        <span className="text-[var(--sx-muted)]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={
                            entry.kind === 'project'
                              ? 'text-[var(--sx-foss)]'
                              : 'text-[var(--sx-fg-secondary)]'
                          }
                        >
                          {entry.kind === 'project' ? 'Repo' : 'Event'} · {entry.tag}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors">
                        {entry.title}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--sx-muted)] line-clamp-2 max-w-[54ch]">
                        {entry.subtitle}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 shrink-0 mt-1 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Right 5 cols: Synchronized Builder Spotlight */}
          {spotlight && (
            <div className="lg:col-span-5">
              <div className="border border-[var(--sx-border-strong)] bg-[var(--sx-surface)]/45 p-5 sm:p-6 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--sx-border)]">
                    <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)]">
                      Builder Spotlight
                    </span>
                    <ShareLinkButton path={`/members?member=${spotlight.id}`} label="Share" />
                  </div>

                  <div className="mt-4 flex items-center gap-3.5">
                    <span
                      aria-hidden="true"
                      className="w-12 h-12 shrink-0 border border-[var(--sx-foss)] bg-[var(--sx-bg)] flex items-center justify-center font-mono-tech text-base font-semibold text-[var(--sx-foss)]"
                    >
                      {spotlight.initials}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[var(--sx-fg)] truncate">
                        {spotlight.displayName}
                      </h3>
                      <p className="font-mono-tech text-[11px] text-[var(--sx-muted)] truncate">
                        {spotlight.role} · {spotlight.domain}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-[1.6] text-[var(--sx-fg-secondary)]">
                    {spotlight.bio}
                  </p>

                  {spotlight.quote && (
                    <blockquote className="mt-4 pl-3 border-l-2 border-[var(--sx-foss)] text-sm italic text-[var(--sx-muted)]">
                      “{spotlight.quote}”
                    </blockquote>
                  )}

                  <div className="mt-5 pt-4 border-t border-[var(--sx-border)] grid grid-cols-2 gap-4 font-mono-tech text-[11px]">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-1.5">
                        Linked Repos ({spotlightProjects.length})
                      </p>
                      <ul className="space-y-1 text-[var(--sx-fg)]">
                        {spotlightProjects.slice(0, 3).map((p) => (
                          <li key={p.id}>
                            <a
                              href={`/projects/${p.slug}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/projects/${p.slug}`);
                              }}
                              className="sx-underline-link hover:text-[var(--sx-foss)] truncate block"
                            >
                              {p.name}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)] mb-1.5">
                        Linked Events ({spotlightEvents.length})
                      </p>
                      <ul className="space-y-1 text-[var(--sx-fg)]">
                        {spotlightEvents.slice(0, 3).map((ev) => (
                          <li key={ev.id}>
                            <a
                              href={`/events?event=${ev.id}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/events?event=${ev.id}`);
                              }}
                              className="sx-underline-link hover:text-[var(--sx-foss)] truncate block"
                            >
                              {ev.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {spotlights.map((m, i) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-label={`Spotlight ${m.displayName}`}
                        aria-pressed={i === activeMemberIdx}
                        onClick={() => setActiveMemberIdx(i)}
                        className={`w-7 h-7 border font-mono-tech text-[10px] cursor-pointer transition-colors ${
                          i === activeMemberIdx
                            ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-semibold'
                            : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-fg)]'
                        }`}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </button>
                    ))}
                  </div>

                  <a
                    href={`/members?member=${spotlight.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/members?member=${spotlight.id}`);
                    }}
                    className="sx-underline-link font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-fg)] hover:text-[var(--sx-foss)]"
                  >
                    Full profile
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
};
