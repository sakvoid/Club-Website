import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Container } from '../ui/Container';
import { Button } from '../ui/Button';
import { RevealOnScroll, SplitText } from '../ui/MotionPrimitives';
import { CLUB_INFO } from '../../lib/data';
import { useRouter } from '../layout/RouterContext';

/**
 * Minimalist Editorial Homepage Hero Section.
 * Architectural contrast between extra-bold Bricolage Grotesque ("sceptix"),
 * hollow stroked outline ("club"), and expressive Instrument Serif italic
 * ("Liberate the mind.") anchored by a crisp hairline and proof bar.
 */
export const HeroSection: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <section
      id="hero"
      className="relative z-10 min-h-[calc(100svh-72px)] pt-24 sm:pt-28 pb-10 sm:pb-14 flex flex-col justify-between overflow-x-clip"
    >
      <Container className="my-auto">
        <div className="max-w-[1180px] py-8 sm:py-14">
          <RevealOnScroll variant="mask" delay={50} immediate>
            {/* Editorial Top Eyebrow Index */}
            <div className="flex items-center gap-3.5 sm:gap-4 mb-5 sm:mb-6 font-mono-tech text-[10px] sm:text-[11px] tracking-[0.26em] uppercase">
              <span className="text-[var(--sx-foss)] font-medium">The</span>
              <span
                aria-hidden="true"
                className="h-[1px] w-10 sm:w-16 bg-[var(--sx-foss)] sx-hero-rule"
              />
              <span className="text-[var(--sx-muted)] tracking-[0.22em]">
                FOSS Collective · SJEC
              </span>
            </div>

            <h1 className="text-[var(--sx-fg)]">
              {/* Primary Display Lockup: Solid Bold + Stroked Outline */}
              <span className="font-display flex flex-wrap items-baseline gap-x-3 sm:gap-x-5 leading-[0.82] tracking-[-0.062em] cursor-default select-none">
                <span className="text-[clamp(4.2rem,14.8vw,12.4rem)] font-extrabold">
                  <SplitText text="sceptix" />
                </span>
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-block w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full bg-[var(--sx-foss)] mb-[0.14em] shrink-0"
                />
                <span className="sx-hero-outline text-[clamp(2.5rem,7.6vw,6.2rem)] font-bold tracking-[-0.045em] leading-[0.88]">
                  <SplitText text="club" />
                </span>
              </span>

              {/* Architectural Offset Manifesto Line */}
              <span className="mt-6 sm:mt-8 lg:pl-[9%] flex flex-col items-start">
                <span className="font-editorial-serif italic font-normal text-[clamp(2.55rem,6.2vw,5.4rem)] tracking-[-0.02em] leading-[0.98] text-[var(--sx-fg)]">
                  Liberate the{' '}
                  <span className="relative inline-block">
                    mind
                    <span
                      aria-hidden="true"
                      className="hidden sm:block absolute left-0 right-0 -bottom-1 h-[2px] bg-[var(--sx-foss)]/80 sx-hero-rule"
                    />
                  </span>
                  <span className="text-[var(--sx-foss)]">.</span>
                </span>
              </span>
            </h1>
          </RevealOnScroll>

          <RevealOnScroll variant="up" delay={170} immediate>
            <div className="mt-10 sm:mt-12 lg:pl-[9%] flex flex-wrap items-center gap-3.5">
              <Button variant="primary" size="lg" onClick={() => navigate('/projects')}>
                The Repo
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  document.getElementById('domains')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Domains
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </RevealOnScroll>
        </div>
      </Container>

      {/* Quiet minimal bottom proof hairline */}
      <Container className="mt-8">
        <RevealOnScroll variant="up" delay={240} immediate>
          <div className="pt-5 border-t border-[var(--sx-border)] grid grid-cols-2 md:grid-cols-4 gap-5 text-[11px] font-mono-tech">
            <div className="flex items-baseline gap-2">
              <span className="text-[var(--sx-muted)]">HackToFuture</span>
              <span className="text-[var(--sx-fg)] font-medium">91+</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[var(--sx-muted)]">Sprint</span>
              <span className="text-[var(--sx-fg)] font-medium">36h</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[var(--sx-muted)]">Tracks</span>
              <span className="text-[var(--sx-fg)] font-medium">07</span>
            </div>
            <div className="flex items-baseline gap-2 md:justify-end">
              <a
                href={CLUB_INFO.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--sx-foss)] hover:underline whitespace-nowrap"
              >
                <span>sceptix-club</span>
                <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </RevealOnScroll>
      </Container>
    </section>
  );
};
