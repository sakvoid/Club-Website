export type ThemeMode = 'dark' | 'light';

export type OpeningStage = 'splash' | 'manifesto' | 'transitioning' | 'complete';

export type RoutePath =
  | { name: 'home' }
  | { name: 'projects' }
  | { name: 'project-detail'; slug: string }
  | { name: 'events' }
  | { name: 'members' }
  | { name: 'notes' }
  | { name: 'showcase' }
  | { name: 'join' };

export type DomainId =
  | 'web'
  | 'app'
  | 'ai'
  | 'media'
  | 'gaming'
  | 'design'
  | 'foss';

export interface TechnicalDomain {
  id: DomainId;
  index: string;
  title: string;
  shortTitle: string;
  summary: string;
  focusAreas: string[];
  iconUrl?: string;
  repoCountLabel: string;
}

export type ProjectStatus = 'Active' | 'Maintained' | 'Archived' | 'Workshop';

export type ProjectCategory =
  | 'Web'
  | 'App'
  | 'Tooling'
  | 'AI'
  | 'Events'
  | 'Infrastructure';

export interface ProjectContributor {
  label: string;
  role: string;
}

export interface Project {
  id: string;
  slug: string;
  index: string;
  name: string;
  repoName: string;
  tagline: string;
  description: string;
  objectives: string[];
  category: ProjectCategory;
  status: ProjectStatus;
  year: string;
  createdDate?: string;
  license: string;
  stack: string[];
  repoUrl?: string;
  demoUrl?: string;
  featured: boolean;
  imageUrl?: string;
  gallery?: string[];
  visualPattern: 'grid' | 'orbit' | 'wave' | 'matrix' | 'prism' | 'signal';
  contributors: ProjectContributor[];
  architectureNotes: string[];
}

export type EventCategory = 'Hackathon' | 'Workshop' | 'Competition' | 'Community';

export type EventTiming = 'Upcoming' | 'Past';

export interface ClubEvent {
  id: string;
  index: string;
  title: string;
  summary: string;
  description: string;
  dateISO: string;
  displayDate: string;
  timeLabel: string;
  venue: string;
  category: EventCategory;
  timing: EventTiming;
  featured: boolean;
  registrationUrl?: string;
  registrationLabel?: string;
  relatedRepoUrl?: string;
  imageUrl?: string;
  visualPattern: 'grid' | 'orbit' | 'wave' | 'matrix' | 'prism' | 'signal';
  tags: string[];
}

export type MemberGroup = 'Council' | 'Members' | 'Alumni';

export interface Member {
  id: string;
  index: string;
  displayName: string;
  role: string;
  group: MemberGroup;
  domain: string;
  cohort: string;
  bio: string;
  quote?: string;
  focus: string[];
  isCommitteeFeatured: boolean;
  isPlaceholderSlot: boolean;
  initials: string;
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
}
