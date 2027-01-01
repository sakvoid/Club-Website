import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, Copy, Sparkles, X } from 'lucide-react';
import { CLUB_INFO, getEvents, getProjects } from '../../lib/data';
import { PixelButton, PixelLink } from '../ui/PixelButton';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useRouter } from './RouterContext';

interface JoinModalProps {
  open: boolean;
  onClose: () => void;
}

const STORAGE_KEY = 'sceptix-join-profile-v1';

const TRACKS = [
  { id: 'web', label: 'Web Engineering', match: /web|react|next/i },
  { id: 'app', label: 'App Dev', match: /app|flutter|mobile/i },
  { id: 'ai', label: 'Applied AI', match: /ai|ml|data/i },
  { id: 'foss', label: 'Linux & FOSS', match: /linux|vim|tooling|infra/i },
  { id: 'design', label: 'Design & Media', match: /design|media|ui/i },
  { id: 'gaming', label: 'Games & Hacks', match: /hack|game|event/i },
] as const;

interface JoinProfile {
  name: string;
  yearBranch: string;
  tracks: string[];
}

function loadJoinProfile(): JoinProfile {
  if (typeof window === 'undefined') {
    return { name: '', yearBranch: '', tracks: ['web', 'foss'] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { name: '', yearBranch: '', tracks: ['web', 'foss'] };
    const parsed = JSON.parse(raw) as Partial<JoinProfile>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      yearBranch: typeof parsed.yearBranch === 'string' ? parsed.yearBranch : '',
      tracks: Array.isArray(parsed.tracks) && parsed.tracks.length > 0 ? parsed.tracks : ['web'],
    };
  } catch {
    return { name: '', yearBranch: '', tracks: ['web', 'foss'] };
  }
}

/**
 * Interactive Join SCEPTIX Onboarding Modal replacing the bare external WhatsApp jump.
 * Generates a personalized starter checklist, recommended repos, and copyable intro message.
 */
export const JoinModal: React.FC<JoinModalProps> = ({ open, onClose }) => {
  const { navigate } = useRouter();
  const [profile, setProfile] = useState<JoinProfile>(() => loadJoinProfile());
  const [step, setStep] = useState<'tracks' | 'starter'>('tracks');
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(open, panelRef, closeBtnRef);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage restrictions
    }
  }, [profile]);

  const toggleTrack = (id: string) => {
    setProfile((prev) => {
      const exists = prev.tracks.includes(id);
      const next = exists ? prev.tracks.filter((t) => t !== id) : [...prev.tracks, id];
      return { ...prev, tracks: next.length > 0 ? next : [id] };
    });
  };

  const selectedTrackLabels = useMemo(
    () => TRACKS.filter((t) => profile.tracks.includes(t.id)).map((t) => t.label),
    [profile.tracks],
  );

  const recommendedProjects = useMemo(() => {
    const all = getProjects();
    const activeMatchers = TRACKS.filter((t) => profile.tracks.includes(t.id)).map((t) => t.match);
    const hits = all.filter((p) => {
      const text = `${p.category} ${p.stack.join(' ')} ${p.name}`;
      return activeMatchers.some((re) => re.test(text));
    });
    return (hits.length > 0 ? hits : all).slice(0, 3);
  }, [profile.tracks]);

  const nextEvent = useMemo(
    () => getEvents().find((ev) => ev.timing === 'Upcoming') ?? getEvents()[0] ?? null,
    [],
  );

  const introMessage = useMemo(() => {
    const who = profile.name.trim() || 'a fellow SJEC builder';
    const cohort = profile.yearBranch.trim() ? ` (${profile.yearBranch.trim()})` : '';
    const interests = selectedTrackLabels.join(', ');
    return `Hey SCEPTIX! I'm ${who}${cohort}. I'm excited to contribute to ${interests} and build in the open.`;
  }, [profile.name, profile.yearBranch, selectedTrackLabels]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(introMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-modal-title"
      data-testid="join-modal"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/84 sx-backdrop-in"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto border border-[var(--sx-border-strong)] bg-[var(--sx-bg)] text-[var(--sx-fg)] p-5 sm:p-8 sx-modal-in"
      >
        <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[2px] bg-[var(--sx-foss)]" />
        <div
          aria-hidden="true"
          className="sm:hidden w-12 h-1 bg-[var(--sx-border-strong)] rounded-full mx-auto mb-4"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--sx-border)]">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Onboarding · SJEC Mangaluru
            </p>
            <h2
              id="join-modal-title"
              className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold tracking-[-0.04em] leading-[0.98]"
            >
              Join The Sceptix Club
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close join dialog"
            className="w-11 h-11 sm:w-9 sm:h-9 border border-[var(--sx-border-strong)] inline-flex items-center justify-center hover:border-[var(--sx-foss)] hover:text-[var(--sx-foss)] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step tabs */}
        <div className="flex items-center gap-5 border-b border-[var(--sx-border)]" role="tablist">
          {[
            { id: 'tracks' as const, label: '01 · Pick Tracks' },
            { id: 'starter' as const, label: '02 · Starter Kit' },
          ].map((tab) => {
            const active = step === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStep(tab.id)}
                className={`relative min-h-[44px] font-mono-tech text-[11px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                  active ? 'text-[var(--sx-fg)] font-medium' : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                }`}
              >
                {tab.label}
                <span
                  aria-hidden="true"
                  style={{ transform: active ? 'scaleX(1)' : 'scaleX(0)' }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--sx-foss)] origin-left transition-transform duration-300"
                />
              </button>
            );
          })}
        </div>

        {step === 'tracks' ? (
          <div className="pt-6 space-y-6">
            <div>
              <p className="text-sm text-[var(--sx-fg-secondary)] mb-3">
                Select what you want to learn or ship. We’ll generate a tailored first-week checklist and intro note.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {TRACKS.map((track) => {
                  const active = profile.tracks.includes(track.id);
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => toggleTrack(track.id)}
                      aria-pressed={active}
                      className={`min-h-[46px] px-2.5 sm:px-3 py-2 border text-left font-mono-tech text-[11px] sm:text-xs flex items-center justify-between gap-1.5 sm:gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--sx-foss)] bg-[var(--sx-foss)]/12 text-[var(--sx-fg)]'
                          : 'border-[var(--sx-border)] text-[var(--sx-muted)] hover:border-[var(--sx-border-strong)] hover:text-[var(--sx-fg)]'
                      }`}
                    >
                      <span className="truncate">{track.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[var(--sx-foss)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)]">
                  Your name (optional)
                </span>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Aarav Shetty"
                  className="w-full min-h-[42px] px-3 bg-transparent border border-[var(--sx-border-strong)] text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:border-[var(--sx-foss)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)]">
                  Year / Branch (optional)
                </span>
                <input
                  type="text"
                  value={profile.yearBranch}
                  onChange={(e) => setProfile((prev) => ({ ...prev, yearBranch: e.target.value }))}
                  placeholder="e.g. 2nd Year CSE"
                  className="w-full min-h-[42px] px-3 bg-transparent border border-[var(--sx-border-strong)] text-sm text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:border-[var(--sx-foss)] focus:outline-none"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/join');
                }}
                className="sx-underline-link font-mono-tech text-[11px] text-[var(--sx-foss)] cursor-pointer"
              >
                Open full Track Matcher &amp; Guide
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <PixelButton variant="primary" size="md" onClick={() => setStep('starter')}>
                Generate Starter Kit
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </PixelButton>
            </div>
          </div>
        ) : (
          <div className="pt-6 space-y-6">
            {/* Copyable intro card */}
            <div className="p-4 border border-[var(--sx-foss)]/60 bg-[var(--sx-surface)]/55 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-foss)]">
                  Ready-to-paste intro message
                </span>
                <PixelButton variant="secondary" size="sm" onClick={handleCopy}>
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </PixelButton>
              </div>
              <p className="text-sm leading-relaxed text-[var(--sx-fg)] font-mono-tech">
                {introMessage}
              </p>
            </div>

            {/* Recommended starter repos */}
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--sx-muted)] mb-2.5">
                Start with these repositories
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {recommendedProjects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/projects/${proj.slug}`);
                    }}
                    className="p-3 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] text-left transition-colors cursor-pointer group"
                  >
                    <span className="font-mono-tech text-[10px] text-[var(--sx-foss)] block">
                      {proj.category}
                    </span>
                    <span className="mt-1 font-display font-semibold text-sm text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] block truncate">
                      {proj.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Next event callout */}
            {nextEvent && (
              <div className="p-4 border border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--sx-muted)]">
                    Next community stop
                  </p>
                  <p className="font-display text-base font-semibold text-[var(--sx-fg)]">
                    {nextEvent.title} · <span className="text-[var(--sx-foss)]">{nextEvent.displayDate}</span>
                  </p>
                </div>
                <PixelButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onClose();
                    navigate(`/events?event=${nextEvent.id}`);
                  }}
                >
                  Open Event
                </PixelButton>
              </div>
            )}

            {/* Primary CTA */}
            <div className="pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
              <PixelButton variant="ghost" size="sm" onClick={() => setStep('tracks')}>
                Edit tracks
              </PixelButton>
              <PixelLink
                href={CLUB_INFO.allianceUrl}
                target="_blank"
                rel="noreferrer"
                variant="foss"
                size="md"
              >
                Join WhatsApp Alliance
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </PixelLink>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};
