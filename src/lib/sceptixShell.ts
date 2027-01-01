import type { ClubEvent, Member, Project, TechnicalDomain } from './types';
import { getDomainConnections } from './domainRelations';
import { extractGitHubRepoPath, resolveProjectGitHubPath } from './githubStats';
import { renderAsciiBanner } from './asciiBanner';
import { FIELD_NOTES } from './fieldNotes';
import { STANDALONE_DEMOS } from './showcase';
import { buildContributionTimeline } from './contributions';

export type ShellTone = 'normal' | 'accent' | 'muted' | 'warn';

export interface ShellLine {
  text: string;
  tone?: ShellTone;
  href?: string;
}

export interface ShellContext {
  projects: readonly Project[];
  events: readonly ClubEvent[];
  members: readonly Member[];
  domains: readonly TechnicalDomain[];
  theme: 'dark' | 'light';
  savedRsvpCount: number;
  liveGitHubEnabled?: boolean;
  clubName: string;
  philosophy: string;
  institution: string;
}

export interface ShellResult {
  lines: ShellLine[];
  clear?: boolean;
  close?: boolean;
  navigate?: string;
  setTheme?: 'dark' | 'light' | 'toggle';
  setMotion?: 'auto' | 'reduced' | 'toggle';
  setLiveGitHub?: boolean | 'toggle';
  toggleMatrix?: boolean;
  launchSnake?: boolean;
  fetchGitHubStats?: string;
}

const KNOWN_COMMANDS = [
  'help',
  'neofetch',
  'whoami',
  'about',
  'roadmap',
  'join',
  'notes',
  'showcase',
  'ls',
  'cat',
  'open',
  'domain',
  'grep',
  'stats',
  'live',
  'rsvp',
  'banner',
  'ascii',
  'matrix',
  'snake',
  'motion',
  'theme',
  'fortune',
  'konami',
  'ping',
  'uname',
  'date',
  'sudo',
  'vim',
  'clear',
  'exit',
] as const;

const FORTUNES = [
  '“Liberate the mind.” — SCEPTIX Core Philosophy, SJEC Mangaluru',
  '“In case of fire: git commit, git push, leave the building.” — Vyshnav K',
  '“I use arch btw.” — Muhammad Saheed',
  '“It’s not a bug — it’s an undocumented feature.” — Pranavv Raja C P',
  '“Ship first, polish relentlessly, keep it open.” — Rachan Karkera',
  '“If at first you don’t succeed; call it version 1.0.” — Charis Pinto',
  '“When life gives you null, make sure you handle it.” — Anusha K',
];

const ASCII_MARK = [
  '   ╔══╗  ╔══╗  ',
  '  ╔╝  ╚══╝  ╚╗ ',
  '  ╚╗  S C P  ╔╝',
  '  ╔╝  T I X  ╚╗',
  '  ╚╗  ╔══╗  ╔╝ ',
  '   ╚══╝  ╚══╝  ',
];

/**
 * Pure, zero-eval command interpreter for the hidden SCEPTIX-SH lore shell.
 */
export function executeShellCommand(rawInput: string, ctx: ShellContext): ShellResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { lines: [] };

  const tokens = trimmed.split(/\s+/);
  const cmd = tokens[0].toLowerCase();
  const argStr = tokens.slice(1).join(' ');
  const argLower = argStr.toLowerCase();

  switch (cmd) {
    case 'clear':
      return { lines: [], clear: true };

    case 'exit':
    case 'quit':
      return { lines: [{ text: 'Session detached. See you in the open.', tone: 'muted' }], close: true };

    case 'help':
      return {
        lines: [
          { text: 'SCEPTIX-SH · Interactive Lore & Archive Console', tone: 'accent' },
          { text: '────────────────────────────────────────────────────────', tone: 'muted' },
          { text: '  neofetch               System & collective telemetry' },
          { text: '  whoami / about         Origin story, motto & institution' },
          { text: '  roadmap                2023–2027 open-source output timeline' },
          { text: '  join                   Track matcher & first-PR playbook (/join)' },
          { text: '  notes / showcase       Field Notes & standalone HTML kit' },
          { text: '  ls [repos|events|members|core|domains]' },
          { text: '  cat <slug|name|id>     Inspect repo, event, or member lore' },
          { text: '  domain <id>            Show linked repos & builders for a track' },
          { text: '  grep <query>           Fuzzy search the entire static archive' },
          { text: '  banner <word>          Print 5-row block ASCII art' },
          { text: '  matrix                 Toggle live FOSS-green rain backdrop' },
          { text: '  snake                  Play embedded SCEPTIX Snake mini-game' },
          { text: '  motion [full|calm]     Switch global motion mode' },
          { text: '  live [on|off|status]   Toggle live GitHub public API access' },
          { text: '  stats [repo-slug]      Fetch live contributors & commit activity' },
          { text: '  open <home|projects|graph|events|members|notes|showcase|join>' },
          { text: '  rsvp                   Show locally saved event RSVP count' },
          { text: '  theme [dark|light]     Trigger pixel-cascade theme switch' },
          { text: '  fortune                Print a verified club quote' },
          { text: '  clear / exit           Clear buffer or close terminal' },
          { text: 'Tip: Press Tab to autocomplete, ↑/↓ for history, ` to toggle.', tone: 'muted' },
        ],
      };

    case 'neofetch': {
      const coreCount = ctx.members.filter((m) => m.isCommitteeFeatured).length;
      const upcoming = ctx.events.find((e) => e.timing === 'Upcoming');
      const liveMode = ctx.liveGitHubEnabled ? 'live · api.github.com' : 'local · static';
      const info = [
        `visitor@sceptix-sjec`,
        `──────────────────────────`,
        `Collective : ${ctx.clubName} (est. 2023)`,
        `Campus     : ${ctx.institution}`,
        `Motto      : ${ctx.philosophy}`,
        `Repos      : ${ctx.projects.length} open-source builds`,
        `Events     : ${ctx.events.length} chapters (${upcoming ? `next: ${upcoming.displayDate}` : 'archive'})`,
        `Team       : ${ctx.members.length} people (${coreCount} core leads)`,
        `Theme      : ${ctx.theme} mode · pixel-cascade`,
        `Source     : ${liveMode}`,
        `Local RSVPs: ${ctx.savedRsvpCount} stored in browser`,
      ];
      return {
        lines: info.map((line, i) => ({
          text: `${(ASCII_MARK[i] ?? '               ')}  ${line}`,
          tone: i === 0 ? 'accent' : 'normal',
        })),
      };
    }

    case 'whoami':
    case 'about':
      return {
        lines: [
          { text: `${ctx.clubName} — ${ctx.institution}`, tone: 'accent' },
          { text: `Philosophy: "${ctx.philosophy}"` },
          {
            text: 'Student-run Free and Open Source Software collective founded in March 2023.',
          },
          {
            text: 'Started with Linux & Vim workshops, scaled to 36-hour national HackToFuture sprints (91+ colleges).',
            tone: 'muted',
          },
          { text: '→ Open /members?spotlight=nihaal-yk for Council leads', tone: 'accent', href: '/members?spotlight=nihaal-yk' },
        ],
      };

    case 'ls': {
      const target = argLower || 'all';
      if (target === 'repos' || target === 'projects') {
        return {
          lines: [
            { text: `REPOS (${ctx.projects.length})`, tone: 'accent' },
            ...ctx.projects.map((p) => ({
              text: `  ${p.index}  ${p.slug.padEnd(26)} [${p.category}] ${p.name}`,
              href: `/projects/${p.slug}`,
            })),
          ],
        };
      }
      if (target === 'events') {
        return {
          lines: [
            { text: `EVENTS (${ctx.events.length})`, tone: 'accent' },
            ...ctx.events.map((e) => ({
              text: `  ${e.index}  ${e.id.padEnd(22)} [${e.timing}] ${e.title}`,
              href: `/events?event=${e.id}`,
            })),
          ],
        };
      }
      if (target === 'core') {
        const core = ctx.members.filter((m) => m.isCommitteeFeatured);
        return {
          lines: [
            { text: `CORE CONTRIBUTORS (${core.length})`, tone: 'accent' },
            ...core.map((m) => ({
              text: `  ${m.index}  ${m.displayName.padEnd(22)} ${m.role}`,
              href: `/members?spotlight=${m.id}`,
            })),
          ],
        };
      }
      if (target === 'members' || target === 'team') {
        return {
          lines: [
            { text: `MEMBERS (${ctx.members.length})`, tone: 'accent' },
            ...ctx.members.map((m) => ({
              text: `  ${m.index}  ${m.displayName.padEnd(24)} [${m.group}] ${m.role}`,
              href: `/members?member=${m.id}`,
            })),
          ],
        };
      }
      if (target === 'domains' || target === 'tracks') {
        return {
          lines: [
            { text: `TECHNICAL DOMAINS (${ctx.domains.length})`, tone: 'accent' },
            ...ctx.domains.map((d) => ({
              text: `  ${d.index}  ${d.id.padEnd(10)} ${d.title}`,
            })),
            { text: 'Run `domain <id>` (e.g. `domain foss`) to inspect connected work.', tone: 'muted' },
          ],
        };
      }
      return {
        lines: [
          { text: 'DIRECTORIES:', tone: 'accent' },
          { text: '  repos/    events/    members/    core/    domains/' },
          { text: 'Try: ls repos   |   ls core   |   ls domains', tone: 'muted' },
        ],
      };
    }

    case 'cat': {
      if (!argLower) {
        return { lines: [{ text: 'Usage: cat <repo-slug | event-id | member-name>', tone: 'warn' }] };
      }
      const proj = ctx.projects.find(
        (p) => p.slug.toLowerCase() === argLower || p.name.toLowerCase().includes(argLower),
      );
      if (proj) {
        return {
          lines: [
            { text: `${proj.name} (${proj.year} · ${proj.status})`, tone: 'accent' },
            { text: proj.tagline },
            { text: `Stack: ${proj.stack.join(', ')}`, tone: 'muted' },
            { text: `→ Open /projects/${proj.slug}`, tone: 'accent', href: `/projects/${proj.slug}` },
          ],
        };
      }
      const ev = ctx.events.find(
        (e) => e.id.toLowerCase() === argLower || e.title.toLowerCase().includes(argLower),
      );
      if (ev) {
        return {
          lines: [
            { text: `${ev.title} (${ev.timing} · ${ev.displayDate})`, tone: 'accent' },
            { text: ev.summary },
            { text: `Venue: ${ev.venue} · ${ev.category}`, tone: 'muted' },
            { text: `→ Open /events?event=${ev.id}`, tone: 'accent', href: `/events?event=${ev.id}` },
          ],
        };
      }
      const mem = ctx.members.find(
        (m) => m.id.toLowerCase() === argLower || m.displayName.toLowerCase().includes(argLower),
      );
      if (mem) {
        return {
          lines: [
            { text: `${mem.displayName} — ${mem.role} (${mem.group})`, tone: 'accent' },
            ...(mem.quote ? [{ text: `“${mem.quote}”` }] : []),
            { text: mem.bio, tone: 'muted' },
            { text: `Skills: ${mem.focus.map((s) => `#${s}`).join(' ')}` },
            {
              text: `→ Open profile`,
              tone: 'accent',
              href: mem.isCommitteeFeatured ? `/members?spotlight=${mem.id}` : `/members?member=${mem.id}`,
            },
          ],
        };
      }
      return { lines: [{ text: `cat: ${argStr}: no matching repo, event, or member.`, tone: 'warn' }] };
    }

    case 'domain': {
      const target = argLower || 'foss';
      const dom = ctx.domains.find(
        (d) => d.id.toLowerCase() === target || d.title.toLowerCase().includes(target),
      );
      if (!dom) {
        return {
          lines: [
            { text: `domain: unknown track "${argStr}". Valid: ${ctx.domains.map((d) => d.id).join(', ')}`, tone: 'warn' },
          ],
        };
      }
      const conn = getDomainConnections(dom, ctx.projects, ctx.members);
      return {
        lines: [
          { text: `${dom.index} · ${dom.title}`, tone: 'accent' },
          { text: dom.summary },
          { text: `Repos (${conn.projects.length}): ${conn.projects.map((p) => p.repoName).join(', ') || 'none'}`, href: conn.projectsHref },
          { text: `Builders (${conn.members.length}): ${conn.members.map((m) => m.displayName).join(', ') || 'none'}`, href: conn.membersHref },
        ],
      };
    }

    case 'grep': {
      if (!argLower) {
        return { lines: [{ text: 'Usage: grep <keyword>', tone: 'warn' }] };
      }
      const hits: ShellLine[] = [];
      ctx.projects.forEach((p) => {
        if (`${p.name} ${p.tagline} ${p.stack.join(' ')}`.toLowerCase().includes(argLower)) {
          hits.push({ text: `  [repo]   ${p.name} — ${p.category}`, href: `/projects/${p.slug}` });
        }
      });
      ctx.events.forEach((e) => {
        if (`${e.title} ${e.summary} ${e.tags.join(' ')}`.toLowerCase().includes(argLower)) {
          hits.push({ text: `  [event]  ${e.title} — ${e.displayDate}`, href: `/events?event=${e.id}` });
        }
      });
      ctx.members.forEach((m) => {
        if (`${m.displayName} ${m.role} ${m.focus.join(' ')}`.toLowerCase().includes(argLower)) {
          hits.push({ text: `  [member] ${m.displayName} — ${m.role}`, href: `/members?member=${m.id}` });
        }
      });
      if (hits.length === 0) {
        return { lines: [{ text: `0 matches for "${argStr}".`, tone: 'muted' }] };
      }
      return {
        lines: [{ text: `${hits.length} match${hits.length === 1 ? '' : 'es'} for "${argStr}":`, tone: 'accent' }, ...hits.slice(0, 12)],
      };
    }

    case 'open': {
      const map: Record<string, string> = {
        home: '/',
        projects: '/projects',
        repos: '/projects',
        repo: '/projects',
        graph: '/projects?view=graph',
        events: '/events',
        members: '/members',
        team: '/members',
        notes: '/notes',
        showcase: '/showcase',
        join: '/join',
        spotlight: `/members?spotlight=${ctx.members.find((m) => m.isCommitteeFeatured)?.id ?? ''}`,
      };
      const dest = map[argLower];
      if (!dest) {
        return {
          lines: [
            {
              text: `Usage: open <home|projects|graph|events|members|notes|showcase|join|spotlight>`,
              tone: 'warn',
            },
          ],
        };
      }
      return {
        lines: [{ text: `Navigating to ${dest} ...`, tone: 'accent' }],
        navigate: dest,
        close: true,
      };
    }

    case 'roadmap': {
      const timeline = buildContributionTimeline(ctx.projects, ctx.events, 'all');
      return {
        lines: [
          { text: 'SCEPTIX OUTPUT ROADMAP (2023–2027)', tone: 'accent' },
          ...timeline.map((bucket) => ({
            text: `  ${bucket.year}  [${String(bucket.entries.length).padStart(2, '0')}]  ${bucket.entries
              .slice(0, 3)
              .map((e) => e.title)
              .join(' · ')}`,
          })),
          { text: '→ View interactive timeline on Home (#timeline)', tone: 'accent', href: '/' },
        ],
      };
    }

    case 'join':
      return {
        lines: [
          { text: 'JOIN THE SCEPTIX CLUB — ZERO PREREQUISITES', tone: 'accent' },
          { text: '  01. Match into one of 7 tracks with the live quiz' },
          { text: '  02. Pick a starter repo & check off your first-PR playbook' },
          { text: '  03. Drop into the SJEC WhatsApp Alliance for peer review' },
          { text: '→ Open /join Contributor Guide & Track Matcher', tone: 'accent', href: '/join' },
        ],
      };

    case 'notes':
      return {
        lines: [
          { text: `FIELD NOTES (${FIELD_NOTES.length})`, tone: 'accent' },
          ...FIELD_NOTES.map((n) => ({
            text: `  [${n.category}] ${n.title}`,
            href: `/notes?note=${n.id}`,
          })),
        ],
      };

    case 'showcase':
      return {
        lines: [
          { text: `STANDALONE HTML DEMOS (${STANDALONE_DEMOS.length})`, tone: 'accent' },
          ...STANDALONE_DEMOS.map((d) => ({
            text: `  ${d.filename.padEnd(28)} ${d.title}`,
            href: '/showcase',
          })),
          { text: '→ Open /showcase to preview, download, or copy snippets', tone: 'muted', href: '/showcase' },
        ],
      };

    case 'banner':
    case 'ascii': {
      const rows = renderAsciiBanner(argStr || 'SCEPTIX');
      return {
        lines: [
          ...rows.map((r) => ({ text: r, tone: 'accent' as ShellTone })),
          { text: `  // rendered in 5-row Unicode block font`, tone: 'muted' },
        ],
      };
    }

    case 'matrix':
    case 'rain':
      return {
        lines: [{ text: 'Toggling live FOSS-green matrix rain backdrop.', tone: 'accent' }],
        toggleMatrix: true,
      };

    case 'snake':
      return {
        lines: [{ text: 'Launching SCEPTIX-SNAKE. Use Arrow keys / WASD, Q to return.', tone: 'accent' }],
        launchSnake: true,
      };

    case 'motion': {
      if (argLower === 'full' || argLower === 'auto') {
        return {
          lines: [{ text: 'Motion mode set to FULL editorial animations.', tone: 'accent' }],
          setMotion: 'auto',
        };
      }
      if (argLower === 'calm' || argLower === 'reduced') {
        return {
          lines: [{ text: 'Motion mode set to CALM (speed-first reduced motion).', tone: 'accent' }],
          setMotion: 'reduced',
        };
      }
      return {
        lines: [{ text: 'Toggling global motion preference.', tone: 'accent' }],
        setMotion: 'toggle',
      };
    }

    case 'konami':
      return {
        lines: [
          { text: '↑ ↑ ↓ ↓ ← → ← → B A  — UNLOCKED!', tone: 'accent' },
          { text: '“You found the hidden terminal handshake. Stay curious, ship open.”' },
        ],
      };

    case 'live': {
      if (argLower === 'on' || argLower === 'enable') {
        return {
          lines: [
            { text: 'Live GitHub API mode enabled (public REST, no keys, 5m cache).', tone: 'accent' },
            { text: 'Try: stats hacktofuture   |   stats Hisho   |   stats SceptixUrl', tone: 'muted' },
          ],
          setLiveGitHub: true,
        };
      }
      if (argLower === 'off' || argLower === 'disable') {
        return {
          lines: [
            { text: 'Live GitHub API mode disabled. Returned to local static archive.', tone: 'muted' },
          ],
          setLiveGitHub: false,
        };
      }
      if (argLower === 'status') {
        return {
          lines: [
            {
              text: ctx.liveGitHubEnabled
                ? 'Live GitHub API: ON (requests api.github.com on `stats`)'
                : 'Live GitHub API: OFF (strictly local static archive)',
              tone: ctx.liveGitHubEnabled ? 'accent' : 'muted',
            },
          ],
        };
      }
      const next = !ctx.liveGitHubEnabled;
      return {
        lines: [
          {
            text: next
              ? 'Live GitHub API mode enabled. Run `stats <repo>` to query contributors & commits.'
              : 'Live GitHub API mode disabled. Returned to local static archive.',
            tone: next ? 'accent' : 'muted',
          },
        ],
        setLiveGitHub: 'toggle',
      };
    }

    case 'stats': {
      if (!ctx.liveGitHubEnabled) {
        return {
          lines: [
            { text: 'Live GitHub API mode is currently OFF (local static mode).', tone: 'warn' },
            { text: 'Toggle "LIVE · GITHUB" in the terminal header or run `live on` to fetch live contributor stats and commit activity.', tone: 'muted' },
          ],
        };
      }
      const resolved = resolveProjectGitHubPath(ctx.projects, argStr);
      if (!resolved) {
        const available = ctx.projects
          .filter((p) => extractGitHubRepoPath(p.repoUrl))
          .map((p) => p.repoName)
          .join(', ');
        return {
          lines: [
            {
              text: argStr
                ? `No direct GitHub repository URL mapped for "${argStr}".`
                : 'No GitHub repositories available to query.',
              tone: 'warn',
            },
            {
              text: available
                ? `Available repos: ${available}`
                : 'Try passing an owner/repo under sceptix-club/.',
              tone: 'muted',
            },
          ],
        };
      }
      return {
        lines: [
          {
            text: `Fetching live contributors & commit activity from api.github.com/repos/${resolved.repoPath} ...`,
            tone: 'muted',
          },
        ],
        fetchGitHubStats: resolved.repoPath,
      };
    }

    case 'rsvp':
      return {
        lines: [
          {
            text: `Local RSVP storage: ${ctx.savedRsvpCount} event pass${ctx.savedRsvpCount === 1 ? '' : 'es'} saved in this browser.`,
            tone: 'accent',
          },
          { text: '→ Open /events to manage RSVPs & export .ics calendar files', href: '/events' },
        ],
      };

    case 'theme': {
      if (argLower === 'dark' || argLower === 'light') {
        return {
          lines: [{ text: `Switching theme to ${argLower} mode via pixel cascade.`, tone: 'accent' }],
          setTheme: argLower,
        };
      }
      return {
        lines: [{ text: `Toggling theme from ${ctx.theme} mode.`, tone: 'accent' }],
        setTheme: 'toggle',
      };
    }

    case 'fortune': {
      const idx = Math.abs(Math.floor(Date.now() / 1000)) % FORTUNES.length;
      return { lines: [{ text: FORTUNES[idx], tone: 'accent' }] };
    }

    case 'ping':
      return {
        lines: [
          { text: 'PING sceptix.in (127.0.0.1): 56 data bytes' },
          { text: '64 bytes from mangaluru: icmp_seq=0 ttl=64 time=0.42 ms — curiosity online.', tone: 'accent' },
        ],
      };

    case 'uname':
      return {
        lines: [{ text: 'SCEPTIX-OS 2026.12 SJEC-Mangaluru x86_64 Free-Open-Source-Software' }],
      };

    case 'date':
      return { lines: [{ text: new Date().toString() }] };

    case 'sudo':
      if (argLower === 'liberate' || argLower === 'liberate the mind') {
        return {
          lines: [
            { text: '[sudo] password not required — knowledge wants to be free.', tone: 'accent' },
            { text: 'Mind liberated. Welcome to The Sceptix Club.', tone: 'accent' },
          ],
        };
      }
      return {
        lines: [{ text: `sudo: ${argStr || '(empty)'}: try "sudo liberate"`, tone: 'warn' }],
      };

    case 'vim':
    case 'vi':
      return {
        lines: [{ text: 'Hint: type `:q!` next time. (You are safely back inside sceptix-sh.)', tone: 'muted' }],
      };

    default:
      return {
        lines: [
          { text: `sceptix-sh: command not found: ${cmd}. Type "help" for available commands.`, tone: 'warn' },
        ],
      };
  }
}

/**
 * Simple Tab-autocomplete helper for commands and known arguments.
 */
export function autocompleteShellInput(rawInput: string, ctx: ShellContext): string {
  const trimmed = rawInput.trimStart();
  if (!trimmed.includes(' ')) {
    const match = KNOWN_COMMANDS.find((c) => c.startsWith(trimmed.toLowerCase()));
    return match ? `${match} ` : rawInput;
  }
  const [cmd, ...rest] = trimmed.split(/\s+/);
  const partial = rest.join(' ').toLowerCase();
  if (cmd.toLowerCase() === 'domain') {
    const hit = ctx.domains.find((d) => d.id.startsWith(partial));
    return hit ? `domain ${hit.id}` : rawInput;
  }
  if (cmd.toLowerCase() === 'ls') {
    const options = ['repos', 'events', 'members', 'core', 'domains'];
    const hit = options.find((o) => o.startsWith(partial));
    return hit ? `ls ${hit}` : rawInput;
  }
  if (cmd.toLowerCase() === 'open') {
    const options = ['home', 'projects', 'graph', 'events', 'members', 'notes', 'showcase', 'join', 'spotlight'];
    const hit = options.find((o) => o.startsWith(partial));
    return hit ? `open ${hit}` : rawInput;
  }
  if (cmd.toLowerCase() === 'motion') {
    const options = ['full', 'calm'];
    const hit = options.find((o) => o.startsWith(partial));
    return hit ? `motion ${hit}` : rawInput;
  }
  if (cmd.toLowerCase() === 'live') {
    const options = ['on', 'off', 'status'];
    const hit = options.find((o) => o.startsWith(partial));
    return hit ? `live ${hit}` : rawInput;
  }
  if (cmd.toLowerCase() === 'stats') {
    const repoNames = ctx.projects
      .filter((p) => extractGitHubRepoPath(p.repoUrl))
      .map((p) => p.repoName);
    const hit = repoNames.find((name) => name.toLowerCase().startsWith(partial));
    return hit ? `stats ${hit}` : rawInput;
  }
  if (cmd.toLowerCase() === 'cat') {
    const candidates = [
      ...ctx.projects.map((p) => p.slug),
      ...ctx.events.map((e) => e.id),
      ...ctx.members.map((m) => m.id),
    ];
    const hit = candidates.find((c) => c.toLowerCase().startsWith(partial));
    return hit ? `cat ${hit}` : rawInput;
  }
  return rawInput;
}
