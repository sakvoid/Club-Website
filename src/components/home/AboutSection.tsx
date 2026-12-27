import React from 'react';
import { ArrowUpRight, Code2, Cpu, GitBranch, Users } from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { CLUB_INFO } from '../../lib/data';
import { useRouter } from '../layout/RouterContext';

const PILLARS = [
  {
    index: '01',
    icon: Code2,
    title: 'Learn by building, not slides',
    description:
      'We run hands-on workshops on Linux, Vim, Git, JavaScript, and web/app fundamentals where beginners pair directly with senior student leads.',
    tags: ['Linux & Vim', 'JS Jumpstart', 'Peer mentoring'],
  },
  {
    index: '02',
    icon: GitBranch,
    title: 'Real open-source campus software',
    description:
      'Every project we ship lives publicly on GitHub — from the HackToFuture portal, Jury WebApp, and Volunteer App to the SJEC Placement Repository.',
    tags: ['Public GitHub', 'MIT / Open', 'Fork & learn'],
  },
  {
    index: '03',
    icon: Cpu,
    title: 'Flagship hackathons & challenges',
    description:
      'We organize HackToFuture, our 36-hour national hackathon bringing together 91+ institutions, plus coding sprints like 30 Days of Code and puzzle hunts.',
    tags: ['HackToFuture', '30 Days of Code', 'Black Mirror'],
  },
  {
    index: '04',
    icon: Users,
    title: 'Open to every discipline',
    description:
      'Seven active tracks across Web, App, AI, Media & Film, Game Dev, Design, and FOSS/Linux. Whether you code, design, shoot video, or organize — you belong.',
    tags: ['7 active tracks', 'All departments', 'No gatekeeping'],
  },
];

const PROOF_STATS = [
  { value: '91+', label: 'Institutions joined HackToFuture' },
  { value: '36h', label: 'Non-stop national hackathon sprint' },
  { value: '07', label: 'Technical & creative club tracks' },
  { value: '2023', label: 'Founded at SJEC Mangaluru' },
];

/**
 * Homepage About Section (01. / About Sceptix).
 * Written plainly and concretely so any newcomer, student, or visitor
 * immediately understands what The Sceptix Club is, what we build,
 * what events we run, and how to get involved — without cryptic jargon.
 */
export const AboutSection: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <section id="about" className="relative z-10 py-20 sm:py-28">
      {/* Opposing kinetic marquee bands */}
      <div
        aria-hidden="true"
        className="mb-20 sm:mb-28 border-y border-[var(--sx-border)] overflow-hidden select-none"
      >
        <div className="py-3.5 border-b border-[var(--sx-border)]">
          <div className="sx-marquee-track font-display text-2xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--sx-fg)]">
            {Array.from({ length: 2 }).map((_, copy) => (
              <span key={copy} className="whitespace-nowrap pr-10">
                Free &amp; Open Source <span className="text-[var(--sx-foss)] px-4">/</span> Built
                by Students <span className="text-[var(--sx-foss)] px-4">/</span> HackToFuture{' '}
                <span className="text-[var(--sx-foss)] px-4">/</span> Open to Every Branch{' '}
                <span className="text-[var(--sx-foss)] px-4">/</span> Liberate the mind.{' '}
                <span className="text-[var(--sx-foss)] px-4">/</span>
              </span>
            ))}
          </div>
        </div>
        <div className="py-2.5 bg-[var(--sx-surface)]/55">
          <div className="sx-marquee-track-fast font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-muted)]">
            {Array.from({ length: 2 }).map((_, copy) => (
              <span key={copy} className="whitespace-nowrap pr-10">
                Workshops &nbsp;·&nbsp; Open-Source Repos &nbsp;·&nbsp; National Hackathons
                &nbsp;·&nbsp; Linux &amp; Vim &nbsp;·&nbsp; Web &amp; App Dev &nbsp;·&nbsp;
                Applied AI &nbsp;·&nbsp; Media &amp; Film &nbsp;·&nbsp; Game Dev &nbsp;·&nbsp;
              </span>
            ))}
          </div>
        </div>
      </div>

      <Container>
        {/* Clear Hero Narrative Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-end pb-14 border-b border-[var(--sx-border)]">
          <div className="lg:col-span-7">
            <RevealOnScroll variant="up">
              <p className="font-mono-tech text-xs text-[var(--sx-foss)] mb-4">
                01. / About Sceptix
              </p>
            </RevealOnScroll>
            <RevealOnScroll variant="mask" delay={70}>
              <h2 className="font-display sx-text-balance text-[clamp(2.2rem,4.5vw,3.9rem)] font-bold leading-[1.0] tracking-[-0.04em] text-[var(--sx-fg)]">
                The student-run{' '}
                <span className="font-editorial-serif italic font-normal text-[var(--sx-foss)]">
                  open-source
                </span>{' '}
                club at SJEC.
              </h2>
            </RevealOnScroll>
          </div>

          <div className="lg:col-span-5">
            <RevealOnScroll variant="up" delay={140}>
              <p className="text-[15px] sm:text-base leading-[1.7] text-[var(--sx-fg-secondary)]">
                Founded in 2023 under the {CLUB_INFO.department}, <strong className="text-[var(--sx-fg)] font-semibold">The Sceptix Club</strong> helps students move beyond textbooks by building real, public software together. We host beginner-friendly workshops, run campus coding challenges, and ship the apps and websites behind SJEC&rsquo;s flagship events.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="/projects"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/projects');
                  }}
                  className="sx-btn sx-btn-primary min-h-[42px] px-5 text-xs font-medium inline-flex items-center gap-2"
                >
                  See what we built
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href={CLUB_INFO.allianceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sx-btn sx-btn-secondary min-h-[42px] px-5 text-xs font-mono-tech inline-flex items-center gap-2"
                >
                  Join community
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </RevealOnScroll>
          </div>
        </div>

        {/* 4 Concrete Club Pillars — Instantly readable, zero hidden click-traps */}
        <div className="grid grid-cols-1 md:grid-cols-2 border-l border-[var(--sx-border)]">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <RevealOnScroll key={pillar.index} variant="up" delay={idx * 70}>
                <article className="group relative h-full overflow-hidden border-r border-b border-[var(--sx-border)] p-7 sm:p-9 lg:p-11 flex flex-col justify-between bg-[var(--sx-bg)]/80">
                  {/* Kinetic sweeping inversion curtain on hover */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[var(--sx-fg)] origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-4">
                    <span className="font-mono-tech text-xs text-[var(--sx-foss)]">
                      {pillar.index}
                    </span>
                    <span className="w-10 h-10 border border-[var(--sx-border)] group-hover:border-[var(--sx-bg)]/25 inline-flex items-center justify-center text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors duration-300">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="relative z-10 mt-10 sm:mt-14">
                    <h3 className="font-display text-2xl sm:text-[1.85rem] font-bold tracking-[-0.03em] leading-[1.08] text-[var(--sx-fg)] group-hover:text-[var(--sx-bg)] transition-colors duration-400">
                      {pillar.title}
                    </h3>
                    <p className="mt-3.5 text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)] group-hover:text-[var(--sx-bg)]/82 transition-colors duration-400 max-w-[46ch]">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="relative z-10 mt-7 pt-4 border-t border-[var(--sx-border)] group-hover:border-[var(--sx-bg)]/18 flex flex-wrap gap-x-3 gap-y-1 font-mono-tech text-[11px] text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] transition-colors duration-400">
                    {pillar.tags.map((tag, i) => (
                      <React.Fragment key={tag}>
                        <span>{tag}</span>
                        {i < pillar.tags.length - 1 && (
                          <span aria-hidden="true" className="opacity-45">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </article>
              </RevealOnScroll>
            );
          })}
        </div>

        {/* Grounded Proof Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-l border-[var(--sx-border)]">
          {PROOF_STATS.map((stat, idx) => (
            <RevealOnScroll key={stat.label} variant="scale" delay={idx * 65}>
              <div className="group relative overflow-hidden p-6 sm:p-8 border-r border-b border-[var(--sx-border)] h-full flex flex-col justify-between bg-[var(--sx-surface)]/45 hover:bg-[var(--sx-surface)] transition-colors duration-400">
                <span className="font-display text-[clamp(2.4rem,4.5vw,3.9rem)] font-bold tracking-[-0.045em] leading-none text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors duration-300">
                  {stat.value}
                </span>
                <span className="mt-3 font-mono-tech text-[11px] text-[var(--sx-muted)] leading-snug">
                  {stat.label}
                </span>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </Container>
    </section>
  );
};
