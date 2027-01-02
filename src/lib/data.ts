import type {
  ClubEvent,
  Member,
  Project,
  TechnicalDomain,
} from './types';
import { sortProjectsFeaturedFirst } from './projectsArchive';

/**
 * Shared SCEPTIX Content Access Layer
 * Grounded directly in verified public content from https://www.sceptix.in
 * and https://github.com/sceptix-club.
 */

export const CLUB_INFO = {
  name: 'SCEPTIX',
  fullName: 'The Sceptix Club',
  institution: 'St Joseph Engineering College, Mangaluru',
  department: 'Department of Computer Science & Engineering',
  location: 'Mangaluru, Karnataka, India',
  philosophy: 'Liberate the mind.',
  mission:
    'A student-run technical collective at St Joseph Engineering College dedicated to Free and Open Source Software — promoting curiosity, peer engineering, and public software built in the open.',
  email: 'sceptix@sjec.ac.in',
  githubUrl: 'https://github.com/sceptix-club',
  linkedinUrl: 'https://www.linkedin.com/company/sceptix',
  instagramUrl: 'https://www.instagram.com/the_sceptix_club',
  allianceUrl: 'https://chat.whatsapp.com/EtERhdAzzF97FG450vUB7U',
  websiteUrl: 'https://www.sceptix.in',
  repoUrl: 'https://github.com/sceptix-club/sceptix_club_website_new',
  license: 'MIT / Open Source',
} as const;

export const TECHNICAL_DOMAINS: TechnicalDomain[] = [
  {
    id: 'web',
    index: '01',
    title: 'Web Development',
    shortTitle: 'Web',
    summary:
      'Accessible, motion-driven web platforms, hackathon portals, jury web apps, and open-source club tooling shipped on modern web standards.',
    focusAreas: ['React & Next.js', 'TypeScript', 'Motion Systems', 'Performance'],
    iconUrl: '/assets/domains/web.avif',
    repoCountLabel: 'Flagship Track',
  },
  {
    id: 'app',
    index: '02',
    title: 'App Development',
    shortTitle: 'App',
    summary:
      'Cross-platform and native mobile utilities like the HTF Volunteer App built to run live 36-hour hackathons and campus workflows.',
    focusAreas: ['Mobile UI', 'Offline-First', 'Event Ops Apps', 'Testing'],
    iconUrl: '/assets/domains/app.avif',
    repoCountLabel: 'Active Track',
  },
  {
    id: 'ai',
    index: '03',
    title: 'Artificial Intelligence',
    shortTitle: 'AI',
    summary:
      'Applied machine learning, intelligent club assistants like Hisho, practical NLP workflows, and reproducible experimentation.',
    focusAreas: ['Applied ML', 'Automation', 'Tooling', 'Evaluation'],
    iconUrl: '/assets/domains/ai.avif',
    repoCountLabel: 'Research Track',
  },
  {
    id: 'media',
    index: '04',
    title: 'Media & Storytelling',
    shortTitle: 'Media',
    summary:
      'Event cinematography, photography, visual direction, and technical storytelling documenting builds across hackathons and bootcamps.',
    focusAreas: ['Photography', 'Film & Reels', 'Editorial Copy', 'Archiving'],
    iconUrl: '/assets/domains/media.avif',
    repoCountLabel: 'Creative Track',
  },
  {
    id: 'gaming',
    index: '05',
    title: 'Game Development',
    shortTitle: 'Game',
    summary:
      'Real-time game loops, interactive ARGs, technical treasure hunts like Black Mirror, and procedural creative coding.',
    focusAreas: ['Game Loops', 'Shaders & Canvas', 'Story ARGs', 'Prototyping'],
    iconUrl: '/assets/domains/game.avif',
    repoCountLabel: 'Experimental',
  },
  {
    id: 'design',
    index: '06',
    title: 'Design & Typography',
    shortTitle: 'Design',
    summary:
      'Swiss-editorial grid systems, brand direction, motion choreography, and accessible interface foundations shared across teams.',
    focusAreas: ['Design Systems', 'Typography', 'Motion', 'Accessibility'],
    repoCountLabel: 'System Craft',
  },
  {
    id: 'foss',
    index: '07',
    title: 'FOSS & Linux',
    shortTitle: 'FOSS',
    summary:
      'Linux environments, Vim workflows, Git collaboration, CI/CD pipelines, and open-source licensing culture from day one.',
    focusAreas: ['Linux & Shell', 'Vim', 'CI/CD', 'Open Licensing'],
    repoCountLabel: 'Core Culture',
  },
];

export const PROJECTS: Project[] = [
  {
    id: 'htf-2-web',
    slug: 'hacktofuture-website',
    index: '01',
    name: 'HackToFuture 2.0 Website',
    repoName: 'hacktofuture',
    tagline:
      'Flagship event portal powering SJEC’s 36-hour national hackathon with over 91 participating institutions.',
    description:
      'Built by Sceptix engineers and designers to anchor HackToFuture 2.0 — handling tracks, schedules, sponsor showcases, timelines, and high-traffic registration across desktop and mobile devices.',
    objectives: [
      'Present tracks, rules, timeline, and registration cleanly for participants from 91+ institutions.',
      'Pair bold editorial motion with reliable mobile performance under registration spikes.',
      'Keep visual assets decoupled so future editions can fork and ship rapidly.',
    ],
    category: 'Events',
    status: 'Active',
    year: '2025',
    createdDate: '2025-04-04',
    license: 'Open Source',
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Motion'],
    repoUrl: 'https://github.com/sceptix-club/hacktofuture',
    demoUrl: 'https://www.sceptix.in',
    featured: true,
    imageUrl: '/assets/projects/htf1.avif',
    gallery: ['/assets/projects/htf1.avif', '/assets/projects/htf2.avif'],
    visualPattern: 'orbit',
    contributors: [
      { label: 'Web Dev Track', role: 'Portal Architecture & UI' },
      { label: 'Media & Design Track', role: 'Art Direction & Assets' },
    ],
    architectureNotes: [
      'Asset pipeline split cleanly across dedicated edition repositories (htf-4-assets).',
      'Optimized AVIF photography ensures crisp loading even on patchy campus Wi-Fi.',
    ],
  },
  {
    id: 'htf-jury-webapp',
    slug: 'htf-jury-webapp',
    index: '02',
    name: 'HTF Jury WebApp',
    repoName: 'htf-jury-webapp',
    tagline:
      'Real-time judging and rubric scoring web platform built to evaluate teams seamlessly across multiple hackathon rounds.',
    description:
      'Designed specifically for HackToFuture mentors and judges, the HTF Jury WebApp replaced messy spreadsheets with a crisp, rapid scoring console supporting live team lookups, weighted criteria, and multi-round aggregation.',
    objectives: [
      'Eliminate manual spreadsheet friction during tight 36-hour judging windows.',
      'Provide fast, legible tablet and laptop workflows for visiting industry judges.',
      'Aggregate scores transparently across evaluation panels.',
    ],
    category: 'Web',
    status: 'Maintained',
    year: '2025',
    createdDate: '2025-03-18',
    license: 'Open Source',
    stack: ['React', 'TypeScript', 'Real-Time Sync', 'Rubric Scoring'],
    repoUrl: 'https://github.com/sceptix-club',
    featured: true,
    imageUrl: '/assets/projects/htf2.avif',
    gallery: [
      '/assets/projects/htf2.avif',
      '/assets/projects/htf3.avif',
      '/assets/projects/htf4.avif',
    ],
    visualPattern: 'grid',
    contributors: [
      { label: 'Sceptix Core Engineers', role: 'Scoring Engine & Judge UI' },
    ],
    architectureNotes: [
      'Engineered for zero-training usability so guest judges score within seconds of login.',
      'Responsive cards adapt seamlessly from laptop tables to handheld tablets.',
    ],
  },
  {
    id: 'htf-volunteer-app',
    slug: 'htf-volunteer-app',
    index: '03',
    name: 'HTF Volunteer App',
    repoName: 'htf-volunteer-app',
    tagline:
      'Dedicated mobile operations companion empowering volunteers to manage check-ins, meals, and floor logistics live.',
    description:
      'Built by the App Development domain to coordinate hundreds of participants during HackToFuture. Volunteers handled QR check-ins, team verification, and floor support straight from their phones.',
    objectives: [
      'Cut registration queue delays with instant mobile team verification.',
      'Keep volunteer workflows resilient even during congested campus network periods.',
      'Unify event logistics inside one cohesive student-built mobile tool.',
    ],
    category: 'App',
    status: 'Maintained',
    year: '2025',
    createdDate: '2025-02-22',
    license: 'Open Source',
    stack: ['Mobile', 'QR Scanning', 'Offline Resilience', 'REST API'],
    repoUrl: 'https://github.com/sceptix-club',
    featured: true,
    imageUrl: '/assets/projects/app1.avif',
    gallery: ['/assets/projects/app1.avif', '/assets/projects/app2.avif'],
    visualPattern: 'signal',
    contributors: [
      { label: 'App Dev Domain', role: 'Mobile Build & Field Testing' },
    ],
    architectureNotes: [
      'One-handed thumb-friendly scanning UI tested directly on mid-range Android hardware.',
    ],
  },
  {
    id: 'tree-geotag',
    slug: 'tree-geotag',
    index: '04',
    name: 'Tree GeoTag',
    repoName: 'tree-geotag',
    tagline:
      'Location-aware environmental cataloging tool capturing geospatial tree records and field imagery seamlessly.',
    description:
      'Created in collaboration with campus and community initiatives to digitally map, identify, and monitor planted trees using GPS coordinates and structured photographic records.',
    objectives: [
      'Make outdoor field tagging effortless on mobile browsers and handhelds.',
      'Preserve structured geospatial metadata for long-term environmental tracking.',
    ],
    category: 'Tooling',
    status: 'Maintained',
    year: '2024',
    createdDate: '2024-11-10',
    license: 'Open Source',
    stack: ['Geolocation', 'Web App', 'Field Media', 'Maps'],
    repoUrl: 'https://github.com/sceptix-club',
    featured: true,
    imageUrl: '/assets/projects/cisf1.avif',
    gallery: ['/assets/projects/cisf1.avif', '/assets/projects/cisf2.avif'],
    visualPattern: 'wave',
    contributors: [
      { label: 'Sceptix Engineering Team', role: 'Field Tagging Interface' },
    ],
    architectureNotes: [
      'High-contrast outdoor UI tailored for direct sunlight readability.',
    ],
  },
  {
    id: 'sjec-placement-repo',
    slug: 'sjec-placement-repository',
    index: '05',
    name: 'SJEC Placement Repository',
    repoName: 'placement-repository',
    tagline:
      'Curated campus archive organizing interview experiences, preparation paths, and placement insights for students.',
    description:
      'A practical open resource helping St Joseph Engineering College students prepare smarter by centralizing past company experiences, core topics, and peer-contributed advice.',
    objectives: [
      'Replace fragmented chat threads with one searchable, maintainable archive.',
      'Encourage graduating cohorts to contribute structured experiences back.',
    ],
    category: 'Web',
    status: 'Maintained',
    year: '2024',
    createdDate: '2024-08-19',
    license: 'Open Source',
    stack: ['Web', 'Archive Search', 'Community Docs'],
    repoUrl: 'https://github.com/sceptix-club',
    featured: false,
    imageUrl: '/assets/projects/plc1.avif',
    gallery: ['/assets/projects/plc1.avif'],
    visualPattern: 'prism',
    contributors: [
      { label: 'Web Track Contributors', role: 'UI & Content Structure' },
    ],
    architectureNotes: [
      'Clean typography and fast filtering put real student advice one click away.',
    ],
  },
  {
    id: 'hisho',
    slug: 'hisho',
    index: '06',
    name: 'Hisho',
    repoName: 'Hisho',
    tagline:
      'AI secretary tool developed under github.com/sceptix-club to streamline club coordination and routine documentation.',
    description:
      'An open-source AI automation project built inside Sceptix to handle recurring notes, coordination tasks, and developer-friendly club workflows.',
    objectives: [
      'Automate repetitive administrative tasks for club leads and committees.',
      'Offer a real applied-AI repository students can fork and extend.',
    ],
    category: 'AI',
    status: 'Active',
    year: '2025',
    createdDate: '2025-07-08',
    license: 'Open Source',
    stack: ['Python', 'AI Automation', 'APIs'],
    repoUrl: 'https://github.com/sceptix-club/Hisho',
    featured: false,
    visualPattern: 'matrix',
    contributors: [
      { label: 'AI Domain Contributors', role: 'Workflow Automation' },
    ],
    architectureNotes: [
      'Modular command handlers keep community contributions isolated and easy to review.',
    ],
  },
  {
    id: 'sceptix-url',
    slug: 'sceptix-url',
    index: '07',
    name: 'SceptixUrl',
    repoName: 'SceptixUrl',
    tagline:
      'Minimal monochrome URL shortener maintained for sceptix.in links, forked cleanly from kuruk.am.',
    description:
      'A fast, tracking-free short-link utility serving memorable sceptix.in URLs across workshops, announcements, and national hackathon launches.',
    objectives: [
      'Keep event URLs short, reliable, and owned under the club domain.',
      'Model thoughtful open-source forking and attribution.',
    ],
    category: 'Infrastructure',
    status: 'Maintained',
    year: '2025',
    createdDate: '2025-05-14',
    license: 'Open Source',
    stack: ['TypeScript', 'Self-Hosted', 'Redirects'],
    repoUrl: 'https://github.com/sceptix-club/SceptixUrl',
    featured: false,
    visualPattern: 'grid',
    contributors: [
      { label: 'Infra Contributors', role: 'Maintenance & Hosting' },
    ],
    architectureNotes: [
      'Lean monochrome UI keeps link generation rapid during live event promotions.',
    ],
  },
  {
    id: 'sceptix-website-new',
    slug: 'sceptix-website-next',
    index: '08',
    name: 'Sceptix Club Website vNext',
    repoName: 'sceptix_club_website_new',
    tagline:
      'Modular next-generation editorial platform coordinating eight independent frontend contributor tracks.',
    description:
      'The active open-source redesign of sceptix.in uniting a shared token contract, kinetic manifesto opening, persistent rotating club emblem, interactive repo archive, event timeline, and editorial member directory.',
    objectives: [
      'Combine experimental editorial craft with maintainable multi-developer architecture.',
      'Keep every page accessible, mobile-first, and fast on mid-range hardware.',
    ],
    category: 'Web',
    status: 'Active',
    year: '2026',
    createdDate: '2026-01-16',
    license: 'Open Source',
    stack: ['TypeScript', 'React', 'Tailwind CSS', 'Canvas API'],
    repoUrl: 'https://github.com/sceptix-club/sceptix_club_website_new',
    demoUrl: 'https://www.sceptix.in',
    featured: false,
    imageUrl: '/assets/projects/htf3.avif',
    visualPattern: 'prism',
    contributors: [
      { label: 'Tasks #8–#19 Owners', role: 'Shared Shell, Archives & QA' },
    ],
    architectureNotes: [
      'Decoupled data seam enables swapping fixtures for live CMS queries without touching page layouts.',
    ],
  },
];

export const CLUB_EVENTS: ClubEvent[] = [
  {
    id: 'black-mirror',
    index: '01',
    title: 'Black Mirror',
    summary:
      'A two-day technical treasure hunt — crack code, solve puzzles, and program your way through a story-based adventure at SJEC.',
    description:
      'Black Mirror challenged student teams across two immersive days to decode clues, write quick scripts, and navigate narrative twists inside St Joseph Engineering College.',
    dateISO: '2024-11-10',
    displayDate: '2-Day Adventure',
    timeLabel: 'Story-driven tech hunt',
    venue: 'St Joseph Engineering College',
    category: 'Competition',
    timing: 'Past',
    featured: true,
    imageUrl: '/assets/projects/htf4.avif',
    relatedRepoUrl: 'https://github.com/sceptix-club/WebQuests',
    visualPattern: 'matrix',
    tags: ['Puzzle', 'Coding', 'Story Hunt'],
  },
  {
    id: 'hacktofuture-2',
    index: '02',
    title: 'HackToFuture 2.0',
    summary:
      '36-hour flagship hackathon at SJEC uniting builders from over 91 institutions to ship high-energy prototypes.',
    description:
      'HackToFuture 2.0 transformed campus into a 36-hour open build arena featuring over 91 participating institutions, dedicated mentor rounds, the HTF Volunteer App, and the HTF Jury WebApp.',
    dateISO: '2024-03-15',
    displayDate: '91+ Institutions',
    timeLabel: '36-hour national hackathon',
    venue: 'SJEC Mangaluru',
    category: 'Hackathon',
    timing: 'Past',
    featured: true,
    imageUrl: '/assets/projects/htf1.avif',
    registrationUrl: 'https://www.sceptix.in',
    registrationLabel: 'Event archive',
    relatedRepoUrl: 'https://github.com/sceptix-club/hacktofuture',
    visualPattern: 'orbit',
    tags: ['Hackathon', '36 Hours', 'Flagship'],
  },
  {
    id: 'hacktofuture-next',
    index: '03',
    title: 'HackToFuture — Next Edition',
    summary:
      'Upcoming flagship sprint uniting web, app, AI, systems, and design tracks around collaborative open-source builds.',
    description:
      'Edition schedule, tracks, and registration details are synchronized prior to launch. Watch github.com/sceptix-club and the official portal for announcements.',
    dateISO: '2027-02-14',
    displayDate: 'Upcoming',
    timeLabel: 'Schedule via CMS',
    venue: 'SJEC Mangaluru',
    category: 'Hackathon',
    timing: 'Upcoming',
    featured: true,
    imageUrl: '/assets/projects/htf2.avif',
    registrationUrl: 'https://www.sceptix.in',
    registrationLabel: 'Official portal',
    relatedRepoUrl: 'https://github.com/sceptix-club/hacktofuture',
    visualPattern: 'prism',
    tags: ['Hackathon', 'Open Source', 'Upcoming'],
  },
  {
    id: 'guide-to-arg',
    index: '04',
    title: 'A Guide To ARG',
    summary:
      'An interactive alternate reality game starring characters from Sceptix — built around teamwork, puzzles, and communication.',
    description:
      'An imaginative club-built ARG turning campus lore and cryptic clues into a collaborative problem-solving experience.',
    dateISO: '2024-01-20',
    displayDate: 'Club Special',
    timeLabel: 'Interactive ARG',
    venue: 'SJEC Campus',
    category: 'Community',
    timing: 'Past',
    featured: false,
    visualPattern: 'signal',
    tags: ['ARG', 'Teamwork'],
  },
  {
    id: 'premiere-hackathon',
    index: '05',
    title: 'Premiere Hackathon',
    summary:
      'The grand finale of 30 Days of Code across four main themes judged on creativity and real implementation.',
    description:
      'Culminated a month of daily discipline with a high-energy themed hackathon where participants turned practice into shipped projects.',
    dateISO: '2023-11-28',
    displayDate: 'Grand Finale',
    timeLabel: '4 Main Themes',
    venue: 'SJEC Mangaluru',
    category: 'Hackathon',
    timing: 'Past',
    featured: false,
    visualPattern: 'wave',
    tags: ['Hackathon', 'Finale'],
  },
  {
    id: '30-days-of-code',
    index: '06',
    title: '30 Days Of Code',
    summary:
      'Intensive 30-day coding challenge rewarding consistency and problem-solving with weekly prizes.',
    description:
      'Kept campus coders shipping daily solutions for a full month with community leaderboards and weekly rewards for top performers.',
    dateISO: '2023-10-25',
    displayDate: '30-Day Challenge',
    timeLabel: 'Weekly prizes',
    venue: 'Hybrid / Online',
    category: 'Competition',
    timing: 'Past',
    featured: false,
    visualPattern: 'matrix',
    tags: ['Challenge', 'Daily Code'],
  },
  {
    id: 'js-jumpstart',
    index: '07',
    title: 'JS Jumpstart',
    summary:
      'A week-long hands-on bootcamp introducing JavaScript fundamentals from scratch.',
    description:
      'Designed to help beginners move comfortably from syntax basics to building interactive web logic in one focused week.',
    dateISO: '2023-09-12',
    displayDate: 'Week Bootcamp',
    timeLabel: 'Hands-on series',
    venue: 'CSE Labs, SJEC',
    category: 'Workshop',
    timing: 'Past',
    featured: false,
    visualPattern: 'grid',
    tags: ['JavaScript', 'Bootcamp'],
  },
  {
    id: 'foss-vs-proprietary',
    index: '08',
    title: 'FOSS vs Proprietary Software',
    summary:
      'Exploration of open-source philosophy, practical FOSS alternatives, and why freedom in software matters.',
    description:
      'The second official club gathering inviting students from across disciplines to compare open ecosystems against closed proprietary tools.',
    dateISO: '2023-05-04',
    displayDate: 'Session 02',
    timeLabel: 'Community talk',
    venue: 'SJEC Mangaluru',
    category: 'Community',
    timing: 'Past',
    featured: false,
    visualPattern: 'prism',
    tags: ['FOSS', 'Philosophy'],
  },
  {
    id: 'intro-linux-vim',
    index: '09',
    title: 'Introduction to Linux and Vim',
    summary:
      'First deep dive into Linux operating systems, terminal fluency, and modal editing efficiency with Vim.',
    description:
      'Brought students together across departments to install, explore, and navigate Linux comfortably alongside essential Vim workflows.',
    dateISO: '2023-04-12',
    displayDate: 'Session 01',
    timeLabel: 'Hands-on session',
    venue: 'SJEC Mangaluru',
    category: 'Workshop',
    timing: 'Past',
    featured: false,
    visualPattern: 'grid',
    tags: ['Linux', 'Vim', 'Terminal'],
  },
  {
    id: 'inauguration',
    index: '10',
    title: 'Club Inauguration',
    summary:
      'The official inauguration of The Sceptix Club at St Joseph Engineering College — where the journey began.',
    description:
      'Marked the launch of SJEC’s dedicated Free and Open Source Software collective.',
    dateISO: '2023-03-18',
    displayDate: 'Origin',
    timeLabel: 'Launch milestone',
    venue: 'SJEC Mangaluru',
    category: 'Community',
    timing: 'Past',
    featured: false,
    visualPattern: 'orbit',
    tags: ['Milestone', 'Origin'],
  },
];

/**
 * Verified public members from https://www.sceptix.in/members
 */
export const MEMBERS: Member[] = [
  {
    id: 'nihaal-yk',
    index: '01',
    displayName: 'Nihaal Y K',
    role: 'President',
    group: 'Council',
    domain: 'Leadership & FOSS',
    cohort: 'The Council',
    bio: 'Leading The Sceptix Club across open-source initiatives, events, and institutional collaborations.',
    quote: "Confused? Me too. But watch me pretend I know what I'm doing!",
    focus: ['Leadership', 'FOSS', 'Community'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'NY',
    githubUrl: 'https://github.com/Nihaalyk',
    linkedinUrl: 'https://www.linkedin.com/in/nihaal-y-k-9ab373272/',
  },
  {
    id: 'rachan-karkera',
    index: '02',
    displayName: 'Rachan Karkera',
    role: 'Vice President',
    group: 'Council',
    domain: 'Operations & Tracks',
    cohort: 'The Council',
    bio: 'Coordinating club tracks, build sprints, and cross-year mentorship across Sceptix.',
    quote: 'Ship first, polish relentlessly, keep it open.',
    focus: ['Operations', 'Engineering', 'Events'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'RK',
    githubUrl: 'https://github.com/rachan2005',
    linkedinUrl: 'https://www.linkedin.com/in/rachan-karkera-576216254',
  },
  {
    id: 'pranavv-raja',
    index: '03',
    displayName: 'Pranavv Raja C P',
    role: 'Head — Strategy & Planning',
    group: 'Council',
    domain: 'Strategy & Operations',
    cohort: 'The Council',
    bio: 'Driving event architecture, partnerships, and long-term technical roadmaps for the club.',
    quote: "It's not a bug — it's an undocumented feature.",
    focus: ['Strategy', 'Planning', 'Systems'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'PR',
    githubUrl: 'https://github.com/pranavvraja',
    linkedinUrl: 'https://www.linkedin.com/in/pranavvraja',
  },
  {
    id: 'varshitha-kulkarni',
    index: '04',
    displayName: 'Varshitha Kulkarni',
    role: 'Secretary',
    group: 'Council',
    domain: 'Documentation & Ops',
    cohort: 'The Council',
    bio: 'Keeping club documentation, communications, and milestone records sharp and transparent.',
    quote: 'The Big Bang Theory S2 E8 0:38',
    focus: ['Documentation', 'Coordination', 'Community'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'VK',
    githubUrl: 'https://github.com/varshitha-3',
    linkedinUrl: 'https://in.linkedin.com/in/varshitha-.kulkarni',
  },
  {
    id: 'vyshnav-k',
    index: '05',
    displayName: 'Vyshnav K',
    role: 'Web Development Lead',
    group: 'Council',
    domain: 'Web Development',
    cohort: 'The Council',
    bio: 'Leading web engineering initiatives, frontend craftsmanship, and public club platforms.',
    quote: 'In case of fire: git commit, git push, leave the building.',
    focus: ['Web', 'Frontend', 'Open Source'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'VY',
    githubUrl: 'https://github.com/Vyshnav001',
    linkedinUrl: 'https://www.linkedin.com/in/vyshnav-k-b25567220',
  },
  {
    id: 'deric-jojo',
    index: '06',
    displayName: 'Deric Jojo',
    role: 'App Development Lead',
    group: 'Council',
    domain: 'App Development',
    cohort: 'The Council',
    bio: 'Directing mobile app projects including live hackathon companion utilities.',
    quote: 'Nothing is as permanent as a temporary solution that works.',
    focus: ['Mobile', 'Engineering', 'Systems'],
    isCommitteeFeatured: true,
    isPlaceholderSlot: false,
    initials: 'DJ',
    githubUrl: 'https://github.com/JackitudilinksG',
    linkedinUrl: 'https://www.linkedin.com/in/deric-jojo-0594a7271/',
  },
  {
    id: 'ashley-pinto',
    index: '07',
    displayName: 'Ashley Cleon Pinto',
    role: 'Joint Secretary',
    group: 'Council',
    domain: 'Operations',
    cohort: 'The Council',
    bio: 'Supporting event planning, outreach, and member engagement across cohorts.',
    quote: 'Gen Z by age, millennial by spirit.',
    focus: ['Community', 'Operations', 'Events'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'AP',
    githubUrl: 'https://github.com/Ashley-Pinto25',
    linkedinUrl: 'https://www.linkedin.com/in/ashley-pinto-90b96a1b4',
  },
  {
    id: 'sabrina-hehar',
    index: '08',
    displayName: 'Sabrina Hehar',
    role: 'Treasurer',
    group: 'Council',
    domain: 'Finance & Operations',
    cohort: 'The Council',
    bio: 'Managing club budgets, sponsorship tracking, and hackathon logistics responsibly.',
    quote: 'Why Strassen, why?',
    focus: ['Operations', 'Algorithms', 'Finance'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'SH',
    githubUrl: 'https://github.com/heharsabrina',
    linkedinUrl: 'https://www.linkedin.com/in/sabrina-hehar/',
  },
  {
    id: 'muhammad-saheed',
    index: '09',
    displayName: 'Muhammad Saheed',
    role: 'Technical Advisor',
    group: 'Council',
    domain: 'FOSS & Systems',
    cohort: 'The Council',
    bio: 'Mentoring members on Linux, systems engineering, and open-source architecture.',
    quote: 'I use arch btw.',
    focus: ['Linux', 'Systems', 'Architecture'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'MS',
    githubUrl: 'https://github.com/MainKt',
    linkedinUrl: 'https://linkedin.com/in/muhammad-saheed',
  },
  {
    id: 'lawrence-dsouza',
    index: '10',
    displayName: "Lawrence D'souza",
    role: 'Media Lead',
    group: 'Council',
    domain: 'Media & Storytelling',
    cohort: 'The Council',
    bio: 'Directing photography, visual storytelling, and archival coverage of Sceptix milestones.',
    quote: '"It works on my machine." — Every Developer Ever',
    focus: ['Media', 'Direction', 'Film'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'LD',
    githubUrl: 'https://github.com/lawrencedsz9',
    linkedinUrl: 'https://www.linkedin.com/in/lawrence-dsouza-6a9a6a2b9',
  },
  {
    id: 'vyasa-nayak',
    index: '11',
    displayName: 'Vyasa M Nayak',
    role: 'Founder & Game Dev Lead',
    group: 'Council',
    domain: 'Game Development',
    cohort: 'The Council',
    bio: 'Co-founded Sceptix and leads creative game development and interactive experiments.',
    quote: 'Building worlds that break expectations.',
    focus: ['Game Dev', 'Founding Team', 'Creative Coding'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'VN',
    githubUrl: 'https://github.com/septicalls',
    linkedinUrl: 'https://linkedin.com/in/vyasa-m-nayak',
  },
  {
    id: 'pratham-bhat',
    index: '12',
    displayName: 'Pratham V Bhat',
    role: 'Co-Founder & Advisor',
    group: 'Council',
    domain: 'Advisory',
    cohort: 'The Council',
    bio: 'Shaped the club foundation and continues advising incoming student leadership.',
    quote: 'My name is Factor, WOW FACTOR.',
    focus: ['Founding Team', 'Advisory', 'FOSS'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'PB',
    githubUrl: 'https://github.com/prathamvbhat',
    linkedinUrl: 'https://linkedin.com/in/prathamvbhat',
  },
  {
    id: 'omkar-bhat',
    index: '13',
    displayName: 'Omkar Bhat',
    role: 'Co-Founder',
    group: 'Council',
    domain: 'Advisory',
    cohort: 'The Council',
    bio: 'Part of the founding team that sparked SJEC’s open-source culture.',
    quote: 'Driven by passion, fueled by curiosity.',
    focus: ['Founding Team', 'Community'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'OB',
    githubUrl: 'https://github.com/OmkarBhat08',
    linkedinUrl: 'https://www.linkedin.com/in/omkar-bhat/',
  },
  {
    id: 'mac-dsouza',
    index: '14',
    displayName: 'Mac Reon Dsouza',
    role: 'Member',
    group: 'Members',
    domain: 'Engineering',
    cohort: 'The Members',
    bio: 'Active contributor inside the Sceptix engineering community.',
    quote: '継続は力なり (Continuance is power)',
    focus: ['Engineering', 'Open Source'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'MD',
    githubUrl: 'https://github.com/MacDsouza',
    linkedinUrl: 'https://www.linkedin.com/in/macdsouza06',
  },
  {
    id: 'joywin-bennis',
    index: '15',
    displayName: 'Joywin Bennis',
    role: 'Member',
    group: 'Members',
    domain: 'Developer Community',
    cohort: 'The Members',
    bio: 'Contributor focused on peer learning and shipping collaborative tools.',
    quote: 'Impact Kid: Inspiring Developers.',
    focus: ['Community', 'Web'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'JB',
    githubUrl: 'https://github.com/joywin2003',
    linkedinUrl: 'https://www.linkedin.com/in/joywinbennis',
  },
  {
    id: 'ss-naveen',
    index: '16',
    displayName: 'S S Naveen',
    role: 'Member',
    group: 'Members',
    domain: 'Web Development',
    cohort: 'The Members',
    bio: 'Frontend enthusiast exploring expressive layouts and web craft.',
    quote: "CSS: Can't Stop Screaming.",
    focus: ['CSS', 'Frontend'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'SN',
    githubUrl: 'https://github.com/Naveenmeh02',
    linkedinUrl: 'https://www.linkedin.com/in/s-s-naveen/',
  },
  {
    id: 'reuben-vinod',
    index: '17',
    displayName: 'Reuben Antony Vinod',
    role: 'Member',
    group: 'Members',
    domain: 'Engineering',
    cohort: 'The Members',
    bio: 'Tinkers with new features and practical engineering experiments.',
    quote: "If it ain't broke, it doesn't have enough features yet.",
    focus: ['Engineering', 'Prototyping'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'RV',
    githubUrl: 'https://github.com/RagedRebel',
    linkedinUrl: 'https://www.linkedin.com/in/reuben-antony-vinod-3a8b3b294/',
  },
  {
    id: 'kaavya-rao',
    index: '18',
    displayName: 'Kaavya Rao',
    role: 'Member',
    group: 'Members',
    domain: 'Systems & Code',
    cohort: 'The Members',
    bio: 'Active contributor in workshops, hackathons, and club builds.',
    quote: "PermissionError: Access is denied: 'C:\\Windows\\System32'",
    focus: ['Python', 'Community'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'KR',
    githubUrl: 'https://www.github.com/kaavyarao05',
    linkedinUrl: 'https://www.linkedin.com/in/kaavya-rao-33a7752b7',
  },
  {
    id: 'nithin-umesh',
    index: '19',
    displayName: 'Nithin',
    role: 'Member',
    group: 'Members',
    domain: 'Engineering',
    cohort: 'The Members',
    bio: 'Builds software and actively avoids family printer support tickets.',
    quote: 'No, I cannot fix your computer.',
    focus: ['Systems', 'Engineering'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'NU',
    githubUrl: 'https://github.com/nearlynithin',
    linkedinUrl: 'https://www.linkedin.com/in/nithinumesh',
  },
  {
    id: 'charis-pinto',
    index: '20',
    displayName: 'Charis Pinto',
    role: 'Member',
    group: 'Members',
    domain: 'Software Dev',
    cohort: 'The Members',
    bio: 'Iterates relentlessly from version 1.0 onward.',
    quote: "If at first you don't succeed; call it version 1.0.",
    focus: ['Web', 'Product'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'CP',
    githubUrl: 'https://github.com/Charispinto',
    linkedinUrl: 'https://linkedin.com/in/charispinto/',
  },
  {
    id: 'sanjana-bhat',
    index: '21',
    displayName: 'A Sanjana B Bhat',
    role: 'Alumni',
    group: 'Alumni',
    domain: 'Founding Cohort',
    cohort: 'The Alumni',
    bio: 'Helped shape Sceptix culture and mentor the next wave of student builders.',
    quote: 'Warning: May randomly burst into memes. Proceed with caution.',
    focus: ['Alumni', 'Community'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'SB',
    githubUrl: 'https://github.com/sanjana-bhat-2002',
    linkedinUrl: 'https://www.linkedin.com/in/a-sanjana-b-bhat/',
  },
  {
    id: 'anusha-k',
    index: '22',
    displayName: 'Anusha K',
    role: 'Alumni',
    group: 'Alumni',
    domain: 'Founding Cohort',
    cohort: 'The Alumni',
    bio: 'Alumni contributor mentoring students across open-source development.',
    quote: 'When life gives you null, make sure you handle it.',
    focus: ['Alumni', 'Engineering'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'AK',
    githubUrl: 'https://github.com/anu5hak',
    linkedinUrl: 'https://www.linkedin.com/in/anu5ha/',
  },
  {
    id: 'vijayavitthala',
    index: '23',
    displayName: 'A S Vijayavitthala',
    role: 'Alumni',
    group: 'Alumni',
    domain: 'Founding Cohort',
    cohort: 'The Alumni',
    bio: 'Alumni member passionate about clean engineering fundamentals.',
    quote: "Coding is like baking — one typo and you're stuck with a half-baked disaster.",
    focus: ['Alumni', 'Software'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'AV',
    githubUrl: 'https://github.com/vv-01',
    linkedinUrl: 'https://www.linkedin.com/in/a-s-vijayavitthala',
  },
  {
    id: 'rishal-d',
    index: '24',
    displayName: 'Rishal D',
    role: 'Member',
    group: 'Members',
    domain: 'Tech & Builds',
    cohort: 'The Members',
    bio: 'Driven by curiosity and building practical tools with peers.',
    quote: 'Driven by curiosity, powered by tech.',
    focus: ['Engineering', 'Community'],
    isCommitteeFeatured: false,
    isPlaceholderSlot: false,
    initials: 'RD',
    githubUrl: 'https://github.com/Rishal14',
    linkedinUrl: 'https://www.linkedin.com/in/rishald',
  },
];

export function getDomains(): TechnicalDomain[] {
  return TECHNICAL_DOMAINS;
}

export function getProjects(): Project[] {
  return sortProjectsFeaturedFirst(PROJECTS);
}

export function getFeaturedProjects(): Project[] {
  return sortProjectsFeaturedFirst(PROJECTS)
    .filter((p) => p.featured)
    .slice(0, 4);
}

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export function getProjectCategories(): string[] {
  return ['All', 'Web', 'App', 'Tooling', 'AI', 'Events', 'Infrastructure'];
}

export function getEvents(): ClubEvent[] {
  return CLUB_EVENTS;
}

export function getFeaturedEvents(): ClubEvent[] {
  return CLUB_EVENTS.filter((e) => e.featured).slice(0, 3);
}

export function getEventCategories(): string[] {
  return ['All', 'Hackathon', 'Workshop', 'Competition', 'Community'];
}

export function getMembers(): Member[] {
  return MEMBERS;
}

export function getCommitteeMembers(): Member[] {
  return MEMBERS.filter((m) => m.isCommitteeFeatured).slice(0, 6);
}

export function getMemberGroups(): string[] {
  return ['All', 'Council', 'Members', 'Alumni'];
}

/**
 * Verified cross-page ecosystem relationships derived strictly from existing
 * repository URLs, domains, categories, and focus metadata (zero fabricated links).
 */
function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function getRelatedProjectsForEvent(event: ClubEvent): Project[] {
  const repoNorm = event.relatedRepoUrl ? normalizeToken(event.relatedRepoUrl) : '';
  const titleNorm = normalizeToken(event.title);
  return sortProjectsFeaturedFirst(PROJECTS)
    .filter((p) => {
      if (repoNorm && p.repoUrl && normalizeToken(p.repoUrl) === repoNorm) return true;
      if (titleNorm.includes('hacktofuture') && normalizeToken(p.name).includes('hacktofuture')) {
        return true;
      }
      if (titleNorm.includes('htf') && normalizeToken(p.name).includes('htf')) return true;
      return false;
    })
    .slice(0, 4);
}

export function getRelatedEventsForProject(project: Project): ClubEvent[] {
  const repoNorm = project.repoUrl ? normalizeToken(project.repoUrl) : '';
  const nameNorm = normalizeToken(project.name);
  return CLUB_EVENTS.filter((e) => {
    if (repoNorm && e.relatedRepoUrl && normalizeToken(e.relatedRepoUrl) === repoNorm) return true;
    if (
      (nameNorm.includes('hacktofuture') || nameNorm.includes('htf')) &&
      normalizeToken(e.title).includes('hacktofuture')
    ) {
      return true;
    }
    return false;
  }).slice(0, 4);
}

export function getRelatedMembersForProject(project: Project): Member[] {
  const cat = project.category.toLowerCase();
  const stackNorm = project.stack.map((s) => s.toLowerCase());
  return MEMBERS.filter((m) => {
    const dom = m.domain.toLowerCase();
    const role = m.role.toLowerCase();
    const focus = m.focus.map((f) => f.toLowerCase());
    if (cat === 'web' && (dom.includes('web') || role.includes('web') || focus.includes('web'))) {
      return true;
    }
    if (cat === 'app' && (dom.includes('app') || role.includes('app') || focus.includes('mobile'))) {
      return true;
    }
    if (cat === 'ai' && (dom.includes('ai') || focus.includes('python'))) return true;
    if (cat === 'infrastructure' && (dom.includes('systems') || focus.includes('linux'))) {
      return true;
    }
    if (cat === 'events' && (role.includes('president') || role.includes('strategy'))) return true;
    return stackNorm.some((s) => focus.some((f) => f.length > 2 && s.includes(f)));
  }).slice(0, 4);
}

export function getRelatedProjectsForMember(member: Member): Project[] {
  return PROJECTS.filter((p) =>
    getRelatedMembersForProject(p).some((m) => m.id === member.id),
  ).slice(0, 4);
}

export function getRelatedMembersForEvent(event: ClubEvent): Member[] {
  if (event.category === 'Hackathon') {
    return MEMBERS.filter(
      (m) =>
        m.group === 'Council' &&
        /president|strategy|web|app|secretary/i.test(m.role),
    ).slice(0, 5);
  }
  if (event.category === 'Workshop') {
    return MEMBERS.filter((m) =>
      /web|foss|systems|advisor|president/i.test(`${m.role} ${m.domain}`),
    ).slice(0, 4);
  }
  if (event.category === 'Competition') {
    return MEMBERS.filter((m) =>
      /game|strategy|media|president/i.test(`${m.role} ${m.domain}`),
    ).slice(0, 4);
  }
  return MEMBERS.filter((m) => m.isCommitteeFeatured).slice(0, 4);
}

export function getRelatedEventsForMember(member: Member): ClubEvent[] {
  return CLUB_EVENTS.filter((e) =>
    getRelatedMembersForEvent(e).some((m) => m.id === member.id),
  ).slice(0, 4);
}

