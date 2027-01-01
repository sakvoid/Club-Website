import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Container } from '../ui/Container';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { CLUB_INFO } from '../../lib/data';
import { useRouter } from '../layout/RouterContext';

interface BentoLink {
  index: string;
  title: string;
  tag: string;
  caption: string;
  path: string;
  external: boolean;
  span: string;
  accent?: boolean;
}

const DECK_LINKS: BentoLink[] = [
  {
    index: '01',
    title: 'THE REPO',
    tag: 'SOURCE ARCHIVE',
    caption: 'Explore public portals, mobile ops apps, and open-source tools.',
    path: '/projects',
    external: false,
    span: 'md:col-span-7 md:row-span-2 min-h-[260px] md:min-h-[340px]',
    accent: true,
  },
  {
    index: '02',
    title: 'EVENTS',
    tag: 'TIMELINE',
    caption: 'HackToFuture, Black Mirror, Linux labs & sprints.',
    path: '/events',
    external: false,
    span: 'md:col-span-5 min-h-[164px]',
  },
  {
    index: '03',
    title: 'MEMBERS',
    tag: 'COLLECTIVE',
    caption: 'The Council, builders, and founding alumni.',
    path: '/members',
    external: false,
    span: 'md:col-span-5 min-h-[164px]',
  },
  {
    index: '04',
    title: 'FIELD NOTES',
    tag: 'HACKATHON ARCHIVE',
    caption: 'Sprint retrospectives, architecture dispatches & deep-linked notes.',
    path: '/notes',
    external: false,
    span: 'md:col-span-6 min-h-[168px]',
  },
  {
    index: '05',
    title: 'SHOWCASE KIT',
    tag: 'OFFLINE HTML DEMOS',
    caption: 'All 5 standalone HTML snapshots & copyable UI snippets for teammates.',
    path: '/showcase',
    external: false,
    span: 'md:col-span-6 min-h-[168px]',
  },
  {
    index: '06',
    title: 'GITHUB',
    tag: 'SCEPTIX-CLUB',
    caption: 'Fork, open issues, ship PRs.',
    path: CLUB_INFO.githubUrl,
    external: true,
    span: 'md:col-span-4 min-h-[168px]',
  },
  {
    index: '07',
    title: 'LINKEDIN',
    tag: 'UPDATES',
    caption: 'Launches & institutional news.',
    path: CLUB_INFO.linkedinUrl,
    external: true,
    span: 'md:col-span-4 min-h-[168px]',
  },
  {
    index: '08',
    title: 'INSTAGRAM',
    tag: '@THE_SCEPTIX_CLUB',
    caption: 'Behind-the-scenes reels & frames.',
    path: CLUB_INFO.instagramUrl,
    external: true,
    span: 'md:col-span-4 min-h-[168px]',
  },
  {
    index: '09',
    title: 'JOIN & CONTRIBUTE',
    tag: 'TRACK MATCHER & GUIDE',
    caption: 'Take the 7-domain quiz, check off your first-PR playbook, and hop into the Alliance.',
    path: '/join',
    external: false,
    span: 'md:col-span-12 min-h-[135px]',
  },
];

const SCRAMBLE_CHARS = '/\\#*%+=_-:01';

const MagneticDeckCard: React.FC<{
  item: BentoLink;
  onNavigate: (path: string) => void;
}> = ({ item, onNavigate }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [scrambledTag, setScrambledTag] = useState(item.tag);

  const runScramble = () => {
    let tick = 0;
    const target = item.tag;
    const id = window.setInterval(() => {
      tick += 1;
      setScrambledTag(
        target
          .split('')
          .map((ch, idx) => {
            if (ch === ' ') return ' ';
            if (idx < tick) return target[idx];
            return SCRAMBLE_CHARS[(idx + tick * 3) % SCRAMBLE_CHARS.length];
          })
          .join(''),
      );
      if (tick >= target.length) {
        window.clearInterval(id);
        setScrambledTag(target);
      }
    }, 28);
  };

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 8,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const inner = (
    <div
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg)',
        transition: tilt.active
          ? 'transform 90ms linear, border-color 300ms ease, background-color 300ms ease'
          : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), border-color 300ms ease, background-color 300ms ease',
      }}
      className={`group relative h-full w-full p-6 sm:p-8 flex flex-col justify-between overflow-hidden border will-change-transform ${
        item.accent
          ? 'bg-[var(--sx-fg)] text-[var(--sx-bg)] border-[var(--sx-fg)] hover:border-[var(--sx-foss)]'
          : 'bg-[var(--sx-surface)]/55 text-[var(--sx-fg)] border-[var(--sx-border)] hover:border-[var(--sx-foss)] hover:bg-[var(--sx-surface)]'
      }`}
    >
      {/* Dynamic cursor-tracked FOSS green radial glow */}
      <div
        aria-hidden="true"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(57,211,83,0.18), transparent 70%)`,
          transition: 'opacity 400ms ease',
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Giant sliding background index watermark */}
      <span
        aria-hidden="true"
        className={`pointer-events-none select-none absolute -right-3 -bottom-8 font-display text-[7.5rem] sm:text-[9.5rem] font-bold tracking-[-0.06em] leading-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-3 group-hover:-translate-y-2 ${
          item.accent ? 'text-[var(--sx-bg)]/[0.08]' : 'text-[var(--sx-fg)]/[0.05]'
        }`}
      >
        {item.index}
      </span>

      <div className="relative z-10 flex items-center justify-between gap-3 font-mono-tech text-[11px]">
        <span className="text-[var(--sx-foss)] tracking-[0.14em]">{scrambledTag}</span>
        <span
          className={`inline-flex items-center justify-center w-9 h-9 border transition-all duration-400 group-hover:bg-[var(--sx-foss)] group-hover:text-[var(--sx-on-foss)] group-hover:border-[var(--sx-foss)] ${
            item.accent ? 'border-[var(--sx-bg)]/25' : 'border-[var(--sx-border-strong)]'
          }`}
        >
          <ArrowUpRight
            className="w-4 h-4 transition-transform duration-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>

      <div className="relative z-10 mt-8">
        <h3
          className={`font-display font-bold tracking-[-0.04em] leading-[0.95] ${
            item.accent
              ? 'text-[clamp(2.4rem,5vw,4.4rem)]'
              : 'text-[clamp(1.75rem,3vw,2.6rem)]'
          }`}
        >
          {item.title}
        </h3>
        <p
          className={`mt-2.5 text-sm leading-[1.55] max-w-[46ch] ${
            item.accent ? 'text-[var(--sx-bg)]/75' : 'text-[var(--sx-muted)]'
          }`}
        >
          {item.caption}
        </p>
      </div>
    </div>
  );

  const commonProps = {
    onMouseEnter: runScramble,
    onMouseMove: handleMove,
    onMouseLeave: () => setTilt((t) => ({ ...t, rx: 0, ry: 0, active: false })),
    className: `block h-full ${item.span}`,
  };

  if (item.external) {
    return (
      <a href={item.path} target="_blank" rel="noreferrer" {...commonProps}>
        {inner}
      </a>
    );
  }

  return (
    <a
      href={item.path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(item.path);
      }}
      {...commonProps}
    >
      {inner}
    </a>
  );
};

/**
 * Explore More (#14) — completely reimagined Spatial 3D-Tilt Magnetic Command Deck
 * with radial FOSS-green cursor tracking and ASCII label scramble decoding.
 */
export const ExploreMoreSection: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <section id="explore" className="relative z-10 py-20 sm:py-28">
      <Container>
        <RevealOnScroll variant="up">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 border-b border-[var(--sx-border)] pb-6">
            <div>
              <p className="font-mono-tech text-xs text-[var(--sx-foss)] mb-2">
                07. / Explore More
              </p>
              <h2 className="font-display text-[clamp(2rem,4vw,3.4rem)] font-bold tracking-[-0.035em] leading-none text-[var(--sx-fg)]">
                Jump anywhere in the ecosystem.
              </h2>
            </div>
            <p className="font-mono-tech text-xs text-[var(--sx-muted)]">
              Interactive portal deck
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {DECK_LINKS.map((item, idx) => (
            <RevealOnScroll
              key={item.index}
              variant="scale"
              delay={idx * 55}
              className={item.span}
            >
              <MagneticDeckCard item={item} onNavigate={navigate} />
            </RevealOnScroll>
          ))}
        </div>
      </Container>
    </section>
  );
};
