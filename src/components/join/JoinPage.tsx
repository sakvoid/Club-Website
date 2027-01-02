import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  RotateCcw,
  Terminal as TerminalIcon,
} from 'lucide-react';
import { Container } from '../ui/Container';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import { ShareLinkButton } from '../ui/ShareLinkButton';
import { CLUB_INFO, getDomains, getMembers, getProjects } from '../../lib/data';
import { getDomainConnections } from '../../lib/domainRelations';
import {
  buildGitWorkflowCommands,
  CLUB_FAQS,
  CONTRIBUTOR_CHECKLIST,
  scoreTrackQuiz,
  TRACK_QUIZ_QUESTIONS,
} from '../../lib/joinGuide';
import { copyTextToClipboard } from '../../lib/shareLinks';
import { useRouter } from '../layout/RouterContext';

interface JoinPageProps {
  onOpenJoinModal?: () => void;
  onOpenTerminal?: () => void;
}

const QUIZ_STORAGE_KEY = 'sceptix-join-quiz-v1';
const CHECKLIST_STORAGE_KEY = 'sceptix-join-checklist-v1';

const DEFAULT_ANSWERS: Record<string, string> = {
  'build-style': 'interfaces',
  saturday: 'ship-site',
  role: 'architect',
  goal: 'first-pr',
};

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Dedicated /join Contributor Guide & Interactive Track Matcher page.
 * Strictly static/local with localStorage persistence for quiz answers and checklist progress.
 */
export const JoinPage: React.FC<JoinPageProps> = ({ onOpenJoinModal, onOpenTerminal }) => {
  const { navigate } = useRouter();
  const domains = useMemo(() => getDomains(), []);
  const projects = useMemo(() => getProjects(), []);
  const members = useMemo(() => getMembers(), []);

  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    loadJson<Record<string, string>>(QUIZ_STORAGE_KEY, DEFAULT_ANSWERS),
  );
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(CHECKLIST_STORAGE_KEY, {}),
  );
  const [openFaqId, setOpenFaqId] = useState<string>(CLUB_FAQS[0].id);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // Ignore storage restrictions
    }
  }, [answers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // Ignore storage restrictions
    }
  }, [checked]);

  const matches = useMemo(() => scoreTrackQuiz(answers), [answers]);
  const topMatch = matches[0];
  const topDomain = domains.find((d) => d.id === topMatch?.domainId) ?? domains[0];
  const runnerUpDomain = domains.find((d) => d.id === matches[1]?.domainId) ?? domains[1];

  const topConnections = useMemo(
    () => getDomainConnections(topDomain, projects, members),
    [topDomain, projects, members],
  );
  const starterRepo = topConnections.projects[0] ?? projects[0];
  const gitCommands = useMemo(
    () => buildGitWorkflowCommands(starterRepo.repoUrl, starterRepo.repoName),
    [starterRepo.repoUrl, starterRepo.repoName],
  );

  const completedCount = CONTRIBUTOR_CHECKLIST.filter((step) => checked[step.id]).length;
  const progressPct = Math.round((completedCount / CONTRIBUTOR_CHECKLIST.length) * 100);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedCmd(id);
      window.setTimeout(() => setCopiedCmd((prev) => (prev === id ? null : prev)), 1800);
    }
  };

  return (
    <div className="pt-28 sm:pt-36 pb-20 sm:pb-28">
      <Container>
        {/* Hero Masthead */}
        <header className="pb-10 border-b border-[var(--sx-border-strong)]">
          <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[var(--sx-foss)] mb-3">
            07 / Join &amp; Contributor Guide
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h1 className="font-display text-[clamp(2.4rem,6vw,4.8rem)] font-bold tracking-[-0.045em] leading-[0.94] text-[var(--sx-fg)]">
                Find your track. Ship your first PR.
              </h1>
              <p className="mt-4 text-base sm:text-lg leading-[1.6] text-[var(--sx-fg-secondary)] max-w-[60ch]">
                Zero prerequisites, open repositories, and peer reviews at {CLUB_INFO.institution}.
                Match into a SCEPTIX domain below, work through the starter playbook, and jump straight in.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <ShareLinkButton path="/join" label="Share guide" />
              {onOpenJoinModal && (
                <PixelButton variant="secondary" size="sm" onClick={onOpenJoinModal}>
                  Quick intro note
                </PixelButton>
              )}
              <PixelLink
                href={CLUB_INFO.allianceUrl}
                target="_blank"
                rel="noreferrer"
                variant="foss"
                size="sm"
              >
                Join Alliance
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </PixelLink>
            </div>
          </div>
        </header>

        {/* Interactive Track Matcher Quiz */}
        <section id="track-matcher" aria-labelledby="matcher-heading" className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-1.5">
                Step 01 · Interactive Matcher
              </p>
              <h2
                id="matcher-heading"
                className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold tracking-[-0.035em] leading-none text-[var(--sx-fg)]"
              >
                Pick four signals to score all seven tracks.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setAnswers(DEFAULT_ANSWERS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--sx-border)] font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-muted)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-fg)] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset quiz
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Left 7 cols: Questions */}
            <div className="lg:col-span-7 space-y-8">
              {TRACK_QUIZ_QUESTIONS.map((q) => (
                <fieldset key={q.id} className="border-t border-[var(--sx-border)] pt-5">
                  <legend className="font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[var(--sx-fg)] mb-3.5">
                    <span className="font-mono-tech text-xs text-[var(--sx-foss)] mr-2.5 align-middle">
                      {q.index}
                    </span>
                    {q.prompt}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const active = answers[q.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          data-testid={`quiz-${q.id}-${opt.id}`}
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: opt.id,
                            }))
                          }
                          className={`group text-left p-4 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)] ${
                            active
                              ? 'border-[var(--sx-foss)] bg-[var(--sx-foss-soft)] shadow-[inset_3px_0_0_0_var(--sx-foss)]'
                              : 'border-[var(--sx-border)] bg-[var(--sx-bg)] hover:border-[var(--sx-border-strong)] hover:bg-[var(--sx-surface)]/55'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-display text-sm sm:text-[15px] font-semibold text-[var(--sx-fg)] leading-snug">
                              {opt.label}
                            </span>
                            {active && (
                              <Check
                                className="w-4 h-4 text-[var(--sx-foss)] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <span className="mt-1.5 block font-mono-tech text-[10.5px] text-[var(--sx-muted)]">
                            {opt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>

            {/* Right 5 cols: Sticky Live Match Spectrum */}
            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-24 border border-[var(--sx-border-strong)] bg-[var(--sx-surface)]/75 p-5 sm:p-6 space-y-6">
                <div className="pb-4 border-b border-[var(--sx-border)] flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)]">
                      Top Matched Track
                    </p>
                    <h3
                      data-testid="join-top-match"
                      className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-[-0.035em] text-[var(--sx-fg)] leading-none"
                    >
                      {topDomain.title}
                    </h3>
                  </div>
                  <span className="px-2 py-1 border border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)] font-mono-tech text-[10px] font-semibold uppercase tracking-[0.1em]">
                    #1 Fit
                  </span>
                </div>

                <p className="text-sm leading-[1.6] text-[var(--sx-fg-secondary)]">
                  {topDomain.summary}
                </p>

                {/* Animated match spectrum bars across all 7 tracks */}
                <div className="space-y-2.5">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)]">
                    Live Domain Spectrum
                  </p>
                  {matches.map((m, idx) => {
                    const dom = domains.find((d) => d.id === m.domainId);
                    if (!dom) return null;
                    return (
                      <div key={m.domainId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
                          <span
                            className={
                              idx === 0
                                ? 'font-semibold text-[var(--sx-fg)]'
                                : 'text-[var(--sx-fg-secondary)]'
                            }
                          >
                            {dom.shortTitle}
                          </span>
                          <span className={idx === 0 ? 'text-[var(--sx-foss)] font-semibold' : 'text-[var(--sx-muted)]'}>
                            {m.percent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[var(--sx-border)] overflow-hidden">
                          <div
                            style={{ width: `${Math.max(4, m.percent)}%` }}
                            className={`h-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              idx === 0
                                ? 'bg-[var(--sx-foss)]'
                                : idx === 1
                                  ? 'bg-[var(--sx-fg)]/75'
                                  : 'bg-[var(--sx-muted)]/55'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Linked starter repos & mentors */}
                <div className="pt-4 border-t border-[var(--sx-border)] space-y-3">
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)]">
                    <span>Starter Repos</span>
                    <span>Runner-up: {runnerUpDomain.shortTitle}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {topConnections.projects.slice(0, 3).map((proj) => (
                      <a
                        key={proj.id}
                        href={`/projects/${proj.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/projects/${proj.slug}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] font-mono-tech text-[11px] text-[var(--sx-fg)] hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] transition-colors"
                      >
                        <span>{proj.name}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <a
                      href={topConnections.membersHref}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(topConnections.membersHref);
                      }}
                      className="sx-underline-link font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-foss)]"
                    >
                      Meet {topConnections.members.length} builders
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    {onOpenTerminal && (
                      <button
                        type="button"
                        onClick={onOpenTerminal}
                        className="sx-underline-link font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[var(--sx-fg-secondary)] hover:text-[var(--sx-foss)] cursor-pointer"
                      >
                        <TerminalIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        Run: domain {topDomain.id}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* First-PR Playbook & Tailored Git Workflow */}
        <section aria-labelledby="playbook-heading" className="mt-20 pt-14 border-t border-[var(--sx-border-strong)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-1.5">
                Step 02 · First-PR Playbook
              </p>
              <h2
                id="playbook-heading"
                className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold tracking-[-0.035em] leading-none text-[var(--sx-fg)]"
              >
                Check off your first contribution.
              </h2>
            </div>
            <div className="w-full sm:w-56">
              <div className="flex items-center justify-between font-mono-tech text-[11px] mb-1.5">
                <span className="text-[var(--sx-muted)]">Progress</span>
                <span data-testid="join-checklist-progress" className="text-[var(--sx-foss)] font-semibold">
                  {completedCount}/{CONTRIBUTOR_CHECKLIST.length} ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-[var(--sx-border)] overflow-hidden">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full bg-[var(--sx-foss)] transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 border-t border-[var(--sx-border-strong)]">
              {CONTRIBUTOR_CHECKLIST.map((step) => {
                const done = Boolean(checked[step.id]);
                return (
                  <div
                    key={step.id}
                    className={`py-4 border-b border-[var(--sx-border)] flex items-start gap-4 transition-colors ${
                      done ? 'bg-[var(--sx-foss-soft)]/50 px-3 -mx-3' : ''
                    }`}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`Mark "${step.title}" complete`}
                      data-testid={`checklist-${step.id}`}
                      onClick={() =>
                        setChecked((prev) => ({
                          ...prev,
                          [step.id]: !prev[step.id],
                        }))
                      }
                      className={`mt-0.5 w-6 h-6 shrink-0 border flex items-center justify-center cursor-pointer transition-colors ${
                        done
                          ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)] text-[var(--sx-on-foss)]'
                          : 'border-[var(--sx-border-strong)] bg-[var(--sx-bg)] hover:border-[var(--sx-foss)]'
                      }`}
                    >
                      {done && <Check className="w-4 h-4" aria-hidden="true" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)]">
                        <span>{step.index}</span>
                        {done && <span className="text-[var(--sx-foss)] font-semibold">Done</span>}
                      </div>
                      <h3
                        className={`mt-0.5 font-display text-lg font-bold tracking-[-0.02em] ${
                          done ? 'line-through text-[var(--sx-muted)]' : 'text-[var(--sx-fg)]'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--sx-fg-secondary)] leading-relaxed">
                        {step.detail}
                      </p>
                      {step.command && (
                        <code className="mt-2 inline-block px-2.5 py-1 border border-[var(--sx-border)] bg-[var(--sx-surface)] font-mono-tech text-[11px] text-[var(--sx-fg)] max-w-full overflow-x-auto">
                          {step.command}
                        </code>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tailored Git snippet box */}
            <div className="lg:col-span-5">
              <div className="border border-[var(--sx-border-strong)] bg-[#060807] text-[#e7f0e9] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#39d353]">
                    Quickstart · {starterRepo.repoName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('all', gitCommands.join('\n'))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-white/25 hover:border-[#39d353] font-mono-tech text-[10px] uppercase tracking-[0.12em] text-white/90 hover:text-[#39d353] cursor-pointer transition-colors"
                  >
                    {copiedCmd === 'all' ? (
                      <>
                        <Check className="w-3 h-3" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        Copy All
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-4 overflow-x-auto font-mono-tech text-xs leading-[1.9] text-[#dce7df]">
                  {gitCommands.map((cmd, idx) => (
                    <div key={cmd} className="flex gap-2.5">
                      <span className="text-[#39d353] select-none">{idx === 0 ? '$' : '>'}</span>
                      <span>{cmd}</span>
                    </div>
                  ))}
                </pre>
                <div className="mt-5 pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-white/60">
                  <span>Auto-synced to your #1 match</span>
                  {starterRepo.repoUrl && (
                    <a
                      href={starterRepo.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#39d353] hover:underline inline-flex items-center gap-1"
                    >
                      View repo
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Accessible FAQ Accordion */}
        <section aria-labelledby="faq-heading" className="mt-20 pt-14 border-t border-[var(--sx-border-strong)]">
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-1.5">
            Step 03 · Frequently Asked
          </p>
          <h2
            id="faq-heading"
            className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold tracking-[-0.035em] leading-none text-[var(--sx-fg)] mb-8"
          >
            Straight answers before you join.
          </h2>
          <div className="border-t border-[var(--sx-border-strong)] max-w-4xl">
            {CLUB_FAQS.map((faq) => {
              const open = openFaqId === faq.id;
              return (
                <div key={faq.id} className="border-b border-[var(--sx-border)]">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaqId(open ? '' : faq.id)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sx-foss)]"
                  >
                    <span className="font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 text-[var(--sx-muted)] transition-transform duration-300 ${
                        open ? 'rotate-180 text-[var(--sx-foss)]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div className="sx-accordion" data-open={open ? 'true' : 'false'}>
                    <div>
                      <p className="pb-5 text-sm sm:text-base leading-[1.68] text-[var(--sx-fg-secondary)] max-w-[68ch]">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </Container>
    </div>
  );
};
