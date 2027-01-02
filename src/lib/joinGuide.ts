import type { DomainId } from './types';

export interface QuizOption {
  id: string;
  label: string;
  hint: string;
  weights: Partial<Record<DomainId, number>>;
}

export interface QuizQuestion {
  id: string;
  index: string;
  prompt: string;
  options: QuizOption[];
}

export interface DomainMatch {
  domainId: DomainId;
  score: number;
  percent: number;
}

export interface ChecklistStep {
  id: string;
  index: string;
  title: string;
  detail: string;
  command?: string;
}

export interface ClubFaq {
  id: string;
  question: string;
  answer: string;
}

export const ALL_DOMAIN_IDS: readonly DomainId[] = [
  'web',
  'app',
  'ai',
  'media',
  'gaming',
  'design',
  'foss',
] as const;

export const TRACK_QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'build-style',
    index: '01',
    prompt: 'What kind of output makes you want to open your laptop?',
    options: [
      {
        id: 'interfaces',
        label: 'Fast web portals & interactive UIs',
        hint: 'React, TypeScript, browser engines',
        weights: { web: 3, design: 2 },
      },
      {
        id: 'mobile',
        label: 'Pocket apps people use on campus',
        hint: 'Flutter, mobile workflows, offline UX',
        weights: { app: 3, web: 1 },
      },
      {
        id: 'systems',
        label: 'Terminals, Linux configs & open tooling',
        hint: 'CLI scripts, self-hosting, git internals',
        weights: { foss: 3, ai: 1 },
      },
      {
        id: 'experiments',
        label: 'Models, games & visual storytelling',
        hint: 'Applied AI, interactive canvas, motion',
        weights: { ai: 3, gaming: 2, media: 2 },
      },
    ],
  },
  {
    id: 'saturday',
    index: '02',
    prompt: 'Pick your ideal Saturday sprint session.',
    options: [
      {
        id: 'ship-site',
        label: 'Shipping a hackathon landing page live',
        hint: 'Typography, animation, responsive polish',
        weights: { web: 3, design: 2, media: 1 },
      },
      {
        id: 'linux-lab',
        label: 'Debugging kernels, dotfiles & automation',
        hint: 'Vim, bash, Docker, open licenses',
        weights: { foss: 3, web: 1 },
      },
      {
        id: 'dataset',
        label: 'Training a pipeline on messy real data',
        hint: 'Python, benchmarks, inference APIs',
        weights: { ai: 3, app: 1 },
      },
      {
        id: 'jam',
        label: 'Prototyping a playful mechanic or reel',
        hint: 'Game loops, shaders, film editing',
        weights: { gaming: 3, media: 2, design: 1 },
      },
    ],
  },
  {
    id: 'role',
    index: '03',
    prompt: 'On a 4-person build squad, which seat feels natural?',
    options: [
      {
        id: 'architect',
        label: 'Wiring features & squashing PR bugs',
        hint: 'Code reviews, clean APIs, builds',
        weights: { web: 2, app: 2, foss: 2 },
      },
      {
        id: 'visual-dir',
        label: 'Design systems, layout & typography',
        hint: 'Figma, color contrast, interaction feel',
        weights: { design: 3, web: 1, media: 1 },
      },
      {
        id: 'storyteller',
        label: 'Capturing shoots, edits & launch reels',
        hint: 'Photography, motion cuts, narrative',
        weights: { media: 3, design: 1, gaming: 1 },
      },
      {
        id: 'solver',
        label: 'Prototyping the hard technical core',
        hint: 'Algorithms, AI models, game physics',
        weights: { ai: 2, gaming: 3, foss: 1 },
      },
    ],
  },
  {
    id: 'goal',
    index: '04',
    prompt: 'What do you want to finish in your first month?',
    options: [
      {
        id: 'first-pr',
        label: 'Merge my first public GitHub PR',
        hint: 'Issues, branches, clean commit messages',
        weights: { foss: 3, web: 2, app: 1 },
      },
      {
        id: 'case-study',
        label: 'Publish a sharp interactive showcase',
        hint: 'UI polish, brand craft, documentation',
        weights: { design: 3, web: 1, media: 2 },
      },
      {
        id: 'working-app',
        label: 'Demo a working mobile or AI tool',
        hint: 'End-to-end build, real users',
        weights: { app: 3, ai: 2 },
      },
      {
        id: 'hackathon',
        label: 'Team up for a 36-hour sprint',
        hint: 'Rapid prototyping & pitching live',
        weights: { gaming: 2, web: 1, ai: 1, media: 1 },
      },
    ],
  },
];

export function scoreTrackQuiz(answers: Record<string, string>): DomainMatch[] {
  const scores: Record<DomainId, number> = {
    web: 0,
    app: 0,
    ai: 0,
    media: 0,
    gaming: 0,
    design: 0,
    foss: 0,
  };

  for (const question of TRACK_QUIZ_QUESTIONS) {
    const pickedId = answers[question.id];
    const opt = question.options.find((o) => o.id === pickedId);
    if (!opt) continue;
    for (const domainId of ALL_DOMAIN_IDS) {
      scores[domainId] += opt.weights[domainId] ?? 0;
    }
  }

  const maxScore = Math.max(1, ...ALL_DOMAIN_IDS.map((id) => scores[id]));

  return ALL_DOMAIN_IDS.map((domainId) => ({
    domainId,
    score: scores[domainId],
    percent: scores[domainId] === 0 ? 0 : Math.round((scores[domainId] / maxScore) * 100),
  })).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.domainId.localeCompare(b.domainId);
  });
}

export const CONTRIBUTOR_CHECKLIST: readonly ChecklistStep[] = [
  {
    id: 'pick-repo',
    index: '01',
    title: 'Pick a starter repository',
    detail: 'Start with a repository aligned to your top track match and scan open issues or docs tweaks.',
  },
  {
    id: 'fork-clone',
    index: '02',
    title: 'Fork & clone locally',
    detail: 'Create your own fork on github.com/sceptix-club so you can experiment freely before opening a PR.',
    command: 'git clone https://github.com/<you>/<repo>.git',
  },
  {
    id: 'branch',
    index: '03',
    title: 'Create a focused branch',
    detail: 'Keep every change scoped to one clean topic so peer reviewers can give fast, useful feedback.',
    command: 'git checkout -b feat/my-first-fix',
  },
  {
    id: 'verify',
    index: '04',
    title: 'Run checks & commit clearly',
    detail: 'Build or lint locally, test dark and light themes if touching UI, and explain the why in your commit.',
    command: 'git add -A && git commit -m "fix: improve mobile spacing"',
  },
  {
    id: 'open-pr',
    index: '05',
    title: 'Open a Pull Request & share it',
    detail: 'Push your branch, link the issue, and drop your PR link in the Alliance group for review.',
    command: 'git push -u origin feat/my-first-fix',
  },
];

export const CLUB_FAQS: readonly ClubFaq[] = [
  {
    id: 'who-can-join',
    question: 'Do I need to be a senior or already know Git to join?',
    answer:
      'No. SCEPTIX started with beginner Linux and Vim labs at St Joseph Engineering College. First-year students and complete beginners are welcome — curiosity and shipping together matter more than prior titles.',
  },
  {
    id: 'open-source',
    question: 'What does building in public actually mean here?',
    answer:
      'Our portals, hackathon sites, and tooling live openly under the sceptix-club GitHub organization. You learn by reading real PRs, leaving reviews, writing docs, and maintaining software students actually use.',
  },
  {
    id: 'domains',
    question: 'Can I contribute across multiple tracks?',
    answer:
      'Yes. Most builders mix tracks — for example pairing Web Engineering with Design systems, or Applied AI with Linux tooling. Use the matcher as a starting lane, not a fixed boundary.',
  },
  {
    id: 'events',
    question: 'How do I catch workshops and HackToFuture sprints?',
    answer:
      'Check the Events timeline (/events) for upcoming dates, save local RSVP passes or .ics calendar files, and join the WhatsApp Alliance channel for live session drops.',
  },
  {
    id: 'propose',
    question: 'Can I pitch a workshop talk or open-source project?',
    answer:
      'Absolutely. Draft a short outline or starter repo and message the Council in the Alliance community or email the club directly. Peer-led sessions are how most club labs start.',
  },
];

export function buildGitWorkflowCommands(repoUrl: string | undefined, repoName: string): string[] {
  const safeName = (repoName || 'sceptix-repo').trim().replace(/[^a-zA-Z0-9._-]/g, '-');
  const cleanUrl = (repoUrl ?? '').trim().replace(/\/+$/, '') || `https://github.com/sceptix-club/${safeName}`;
  return [
    `git clone ${cleanUrl}.git`,
    `cd ${safeName}`,
    'git checkout -b feat/starter-improvement',
    'git commit -am "feat: add starter improvement"',
    'git push -u origin feat/starter-improvement',
  ];
}
