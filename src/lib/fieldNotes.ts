export type NoteCategory = 'Hackathon Archive' | 'Field Note' | 'Culture';

export interface FieldNote {
  id: string;
  index: string;
  title: string;
  dateLabel: string;
  year: string;
  category: NoteCategory;
  readTime: string;
  summary: string;
  body: string[];
  tags: string[];
  relatedProjectSlug?: string;
  relatedEventId?: string;
}

export interface HackathonEdition {
  id: string;
  edition: string;
  year: string;
  format: string;
  status: 'Archived' | 'Upcoming';
  highlight: string;
  tooling: { label: string; slug?: string; href: string }[];
}

export const FIELD_NOTES: FieldNote[] = [
  {
    id: 'htf-2-retrospective',
    index: '01',
    title: 'Inside HackToFuture 2.0: Shipping Ops Software for a 36-Hour Sprint',
    dateLabel: 'March 2024',
    year: '2024',
    category: 'Hackathon Archive',
    readTime: '4 min read',
    summary:
      'How student teams split the event portal, volunteer QR check-in app, and judge rubric console into focused open repositories.',
    body: [
      'Running a 36-hour national hackathon with over 91 participating institutions quickly exposes brittle spreadsheet workflows. For HackToFuture 2.0, Sceptix treated the hackathon itself as a software engineering project.',
      'The Web Development track built the public portal and the HTF Jury WebApp so mentors and guest judges could score teams cleanly across rounds. Meanwhile, the App Development domain shipped the HTF Volunteer App to coordinate check-ins, team verification, and floor logistics right from mobile devices.',
      'Asset pipelines were intentionally split into dedicated repositories and AVIF photography so pages stayed fast even under registration spikes and crowded campus Wi-Fi.',
    ],
    tags: ['HackToFuture', 'Ops Tooling', 'Web & App'],
    relatedProjectSlug: 'hacktofuture-website',
    relatedEventId: 'hacktofuture-2',
  },
  {
    id: 'black-mirror-story-hunt',
    index: '02',
    title: 'Designing Black Mirror: Two Days of Code, Puzzles & Narrative',
    dateLabel: 'November 2024',
    year: '2024',
    category: 'Hackathon Archive',
    readTime: '3 min read',
    summary:
      'Behind the two-day technical treasure hunt combining quick scripting challenges, cryptic clues, and campus-wide teamwork.',
    body: [
      'Not every technical event needs to look like a pitch deck. Black Mirror paired classic problem solving with an interactive story arc across St Joseph Engineering College.',
      'Participants decoded clues, wrote lightweight scripts to unlock stages, and collaborated under clock pressure. The same playful experimentation feeds our Game Development track and alternate-reality experiences like A Guide To ARG.',
    ],
    tags: ['Puzzle', 'ARG', 'Game Dev'],
    relatedEventId: 'black-mirror',
  },
  {
    id: 'linux-vim-day-one',
    index: '03',
    title: 'Why We Still Start Every Cohort With Linux & Vim',
    dateLabel: 'April 2023',
    year: '2023',
    category: 'Culture',
    readTime: '3 min read',
    summary:
      'Notes from Session 01: helping students across departments become comfortable in the terminal and modal editing.',
    body: [
      'Our very first hands-on session after inaugurating the club in March 2023 wasn’t about a trendy framework — it was Introduction to Linux and Vim.',
      'When newcomers realize their operating system is inspectable, scriptable, and modifiable, open-source software stops being abstract theory. That foundation carries directly into Git collaboration, CI/CD, and public code review.',
    ],
    tags: ['Linux', 'Vim', 'FOSS'],
    relatedEventId: 'intro-linux-vim',
  },
  {
    id: 'modular-vnext-architecture',
    index: '04',
    title: 'Building sceptix.in vNext With Independent Contributor Tracks',
    dateLabel: '2026',
    year: '2026',
    category: 'Field Note',
    readTime: '4 min read',
    summary:
      'Decoupling data seams, monochrome design tokens, and kinetic UI primitives so eight student contributors can ship in parallel.',
    body: [
      'A club website is rebuilt by a new wave of students every year or two. Rather than coupling layouts to brittle backend APIs, vNext isolates all projects, events, domains, and members inside a typed data module.',
      'That same discipline lets teammates reuse standalone HTML snapshots—Home, Intro, Members, Projects, and Events—offline on any laptop, or progressively opt into live GitHub API repository metrics whenever they want fresh commit activity.',
    ],
    tags: ['Architecture', 'Design System', 'Open Source'],
    relatedProjectSlug: 'sceptix-website-next',
  },
  {
    id: 'premiere-30-days-finale',
    index: '05',
    title: 'From Daily Commits to the Premiere Hackathon',
    dateLabel: 'November 2023',
    year: '2023',
    category: 'Hackathon Archive',
    readTime: '2 min read',
    summary:
      'How 30 Days of Code built consistency across campus before culminating in a four-theme build finale.',
    body: [
      'Momentum beats cramming. During October 2023, 30 Days of Code kept students shipping daily solutions with weekly community milestones.',
      'The Premiere Hackathon turned that habit into finished team prototypes across four main themes, proving that peer accountability scales further than solo tutorials.',
    ],
    tags: ['30 Days of Code', 'Habit', 'Hackathon'],
    relatedEventId: 'premiere-hackathon',
  },
  {
    id: 'small-public-utilities',
    index: '06',
    title: 'Small Public Utilities Matter: Tree GeoTag & SceptixUrl',
    dateLabel: '2025',
    year: '2025',
    category: 'Field Note',
    readTime: '3 min read',
    summary:
      'Shipping modest, durable open tools—from campus geospatial tree catalogs to minimal monochrome short links.',
    body: [
      'Flagship hackathons get the posters, yet quiet utility repos sustain open-source culture week to week. Tree GeoTag helped organize outdoor GPS-tagged photography, while SceptixUrl keeps official sceptix.in links fast and tracking-free.',
      'Forking responsibly, attributing upstream projects like kuruk.am, and keeping code readable are practical habits every incoming member learns by shipping small utilities first.',
    ],
    tags: ['Tooling', 'Open Source', 'Utility'],
    relatedProjectSlug: 'tree-geotag',
  },
];

export const HACKATHON_EDITIONS: HackathonEdition[] = [
  {
    id: 'htf-next',
    edition: 'HackToFuture — Next Edition',
    year: '2027',
    format: 'Flagship multi-track open build sprint',
    status: 'Upcoming',
    highlight: 'Schedule and track briefs sync prior to launch via github.com/sceptix-club.',
    tooling: [
      { label: 'HackToFuture Repo', href: 'https://github.com/sceptix-club/hacktofuture' },
      { label: 'Event Portal', slug: 'hacktofuture-website', href: '/projects/hacktofuture-website' },
    ],
  },
  {
    id: 'htf-2',
    edition: 'HackToFuture 2.0',
    year: '2024',
    format: '36-hour national hackathon · 91+ institutions',
    status: 'Archived',
    highlight: 'Powered end-to-end by student-built portal, volunteer app, and real-time jury console.',
    tooling: [
      { label: 'Portal', slug: 'hacktofuture-website', href: '/projects/hacktofuture-website' },
      { label: 'Jury WebApp', slug: 'htf-jury-webapp', href: '/projects/htf-jury-webapp' },
      { label: 'Volunteer App', slug: 'htf-volunteer-app', href: '/projects/htf-volunteer-app' },
    ],
  },
  {
    id: 'premiere-2023',
    edition: 'Premiere Hackathon',
    year: '2023',
    format: '4-theme finale of 30 Days of Code',
    status: 'Archived',
    highlight: 'Turned a month of daily coding discipline into judged team prototypes at SJEC.',
    tooling: [
      { label: 'Event Entry', href: '/events?event=premiere-hackathon' },
    ],
  },
];

export function getFieldNoteCategories(): ('All' | NoteCategory)[] {
  return ['All', 'Hackathon Archive', 'Field Note', 'Culture'];
}

export function filterFieldNotes(
  notes: readonly FieldNote[],
  category: string,
  query: string,
): FieldNote[] {
  const q = query.trim().toLowerCase();
  return notes.filter((n) => {
    const matchesCat = category === 'All' || n.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q)) ||
      n.year.includes(q)
    );
  });
}
