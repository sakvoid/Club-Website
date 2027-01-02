import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Image as ImageIcon,
  PanelLeft,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { Container } from '../ui/Container';
import { SectionHeading } from '../ui/SectionHeading';
import { Button } from '../ui/Button';
import { PixelLink } from '../ui/PixelButton';
import { RevealOnScroll } from '../ui/MotionPrimitives';
import { EditorialVisual } from '../ui/EditorialVisual';
import { getProjects } from '../../lib/data';
import type { Project } from '../../lib/types';
import { useRouter } from '../layout/RouterContext';

type ProjectFileKey = 'preview' | 'readme' | 'code' | 'stack' | 'notes';
type SidebarPane = 'explorer' | 'search';

interface OpenTab {
  slug: string;
  file: ProjectFileKey;
}

const FILE_META: Record<
  ProjectFileKey,
  { name: string; path: string[]; lang: string; extColor: string }
> = {
  preview: {
    name: 'preview.avif',
    path: ['assets', 'preview.avif'],
    lang: 'AVIF Image',
    extColor: 'text-[var(--sx-foss)]',
  },
  readme: {
    name: 'README.md',
    path: ['README.md'],
    lang: 'Markdown',
    extColor: 'text-[#6cb6ff] dark:text-[#6cb6ff]',
  },
  code: {
    name: 'index.ts',
    path: ['src', 'index.ts'],
    lang: 'TypeScript',
    extColor: 'text-[#3178c6] dark:text-[#68a8ff]',
  },
  stack: {
    name: 'stack.json',
    path: ['stack.json'],
    lang: 'JSON',
    extColor: 'text-[#d9a441] dark:text-[#f0c674]',
  },
  notes: {
    name: 'notes.md',
    path: ['docs', 'notes.md'],
    lang: 'Markdown',
    extColor: 'text-[var(--sx-muted)]',
  },
};

function renderFileIcon(file: ProjectFileKey, active: boolean) {
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-[var(--sx-foss)]' : FILE_META[file].extColor}`;
  switch (file) {
    case 'preview':
      return <ImageIcon className={cls} aria-hidden="true" />;
    case 'code':
      return <FileCode2 className={cls} aria-hidden="true" />;
    case 'stack':
      return <FileJson className={cls} aria-hidden="true" />;
    default:
      return <FileText className={cls} aria-hidden="true" />;
  }
}

function buildCodeLines(project: Project): string[] {
  const safeId = project.repoName.replace(/[^a-zA-Z0-9_]/g, '_');
  const stackItems = project.stack.map((s) => `  '${s}',`);
  return [
    `// github.com/sceptix-club/${project.repoName}`,
    `// ${project.license} · ${project.category} · ${project.year}`,
    `import { defineRepo, publish } from '@sceptix/workspace';`,
    ``,
    `export const ${safeId} = defineRepo({`,
    `  id: '${project.id}',`,
    `  name: '${project.name}',`,
    `  status: '${project.status}',`,
    `  year: ${project.year},`,
    `  stack: [`,
    ...stackItems,
    `  ],`,
    `  contributors: ${project.contributors.length},`,
    `  repo: '${project.repoUrl}',`,
    `});`,
    ``,
    `export default () => publish(${safeId});`,
  ];
}

function buildReadmeRaw(project: Project): string {
  const goals = project.objectives.map((o) => `- [x] ${o}`).join('\n');
  return `# ${project.name}

> ${project.tagline}

## Overview

${project.description}

## Objectives

${goals}

## Repository

- Source: ${project.repoUrl}
- License: ${project.license}
- Status: ${project.status} (${project.year})`;
}

function buildJsonRaw(project: Project): string {
  return JSON.stringify(
    {
      name: project.repoName,
      displayName: project.name,
      category: project.category,
      status: project.status,
      year: project.year,
      license: project.license,
      stack: project.stack,
      contributors: project.contributors.map((c) => `${c.label} (${c.role})`),
      repository: project.repoUrl,
      ...(project.demoUrl ? { homepage: project.demoUrl } : {}),
    },
    null,
    2,
  );
}

/**
 * Interactive VS Code Workspace Explorer for Featured Projects.
 * Clicking any project folder expands its real nested files (`assets/`, `src/`,
 * `docs/`, `README.md`, `stack.json`), dynamically opens editor tabs, updates
 * breadcrumbs & status bar, and loads live previews, syntax-highlighted code,
 * or rendered/raw Markdown inside the editor pane.
 */
export const FeaturedProjectsSection: React.FC = () => {
  const { navigate } = useRouter();
  const projects = getProjects();

  const [sidebarPane, setSidebarPane] = useState<SidebarPane>('explorer');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileExplorerOpen, setMobileExplorerOpen] = useState(true);
  const [rootExpanded, setRootExpanded] = useState(true);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    [projects[0].slug]: true,
  });
  const [expandedSubfolders, setExpandedSubfolders] = useState<Record<string, boolean>>({
    [`${projects[0].slug}:src`]: true,
  });

  const [openTabs, setOpenTabs] = useState<OpenTab[]>([
    { slug: projects[0].slug, file: 'preview' },
    { slug: projects[0].slug, file: 'code' },
  ]);
  const [activeTab, setActiveTab] = useState<OpenTab>({
    slug: projects[0].slug,
    file: 'preview',
  });
  const [readmeMode, setReadmeMode] = useState<'rendered' | 'raw'>('rendered');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeProject: Project =
    projects.find((p) => p.slug === activeTab.slug) ?? projects[0];
  const hasPhoto = Boolean(activeProject.imageUrl) && !failedImages[activeProject.id];

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.repoName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.stack.some((s) => s.toLowerCase().includes(q)),
    );
  }, [projects, searchQuery]);

  const openFile = (slug: string, file: ProjectFileKey) => {
    setActiveTab({ slug, file });
    setExpandedFolders((prev) => ({ ...prev, [slug]: true }));
    if (file === 'code') {
      setExpandedSubfolders((prev) => ({ ...prev, [`${slug}:src`]: true }));
    }
    if (file === 'notes') {
      setExpandedSubfolders((prev) => ({ ...prev, [`${slug}:docs`]: true }));
    }
    setOpenTabs((prev) => {
      const exists = prev.some((t) => t.slug === slug && t.file === file);
      if (exists) return prev;
      const next = [...prev, { slug, file }];
      return next.length > 5 ? next.slice(next.length - 5) : next;
    });
  };

  const toggleFolder = (slug: string) => {
    const isAlreadyActive = activeTab.slug === slug;
    const willOpen = !expandedFolders[slug];
    setExpandedFolders((prev) => ({ ...prev, [slug]: willOpen }));
    if (!isAlreadyActive || willOpen) {
      openFile(slug, 'preview');
    }
  };

  const toggleSubfolder = (slug: string, sub: 'src' | 'docs') => {
    const key = `${slug}:${sub}`;
    setExpandedSubfolders((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const closeTab = (e: React.MouseEvent, tab: OpenTab) => {
    e.stopPropagation();
    setOpenTabs((prev) => {
      const remaining = prev.filter((t) => !(t.slug === tab.slug && t.file === tab.file));
      if (remaining.length === 0) {
        const fallback = { slug: activeProject.slug, file: 'preview' as ProjectFileKey };
        setActiveTab(fallback);
        return [fallback];
      }
      if (activeTab.slug === tab.slug && activeTab.file === tab.file) {
        setActiveTab(remaining[remaining.length - 1]);
      }
      return remaining;
    });
  };

  const copyContent = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const codeLines = useMemo(() => buildCodeLines(activeProject), [activeProject]);
  const jsonText = useMemo(() => buildJsonRaw(activeProject), [activeProject]);
  const readmeRaw = useMemo(() => buildReadmeRaw(activeProject), [activeProject]);
  const jsonLines = useMemo(() => jsonText.split('\n'), [jsonText]);

  const activeMeta = FILE_META[activeTab.file];
  const lineCountLabel =
    activeTab.file === 'code'
      ? `${codeLines.length} lines`
      : activeTab.file === 'stack'
        ? `${jsonLines.length} lines`
        : activeTab.file === 'readme'
          ? `${activeProject.objectives.length} goals`
          : activeTab.file === 'notes'
            ? `${activeProject.architectureNotes.length} notes`
            : '16:10 uncropped';

  return (
    <section id="featured-projects" className="relative z-10 py-20 sm:py-28">
      <Container>
        <RevealOnScroll variant="up">
          <SectionHeading
            index="04"
            eyebrow="Featured Projects"
            title="Browse The Repo like a workspace."
            description="Expand any repository folder to dynamically load its preview, TypeScript module, README documentation, stack manifest, and architecture notes."
            action={
              <Button variant="secondary" onClick={() => navigate('/projects')}>
                View all projects
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            }
          />
        </RevealOnScroll>

        <RevealOnScroll variant="curtain" delay={90}>
          <div className="mt-12 border border-[var(--sx-border-strong)] bg-[var(--sx-bg)]/95 shadow-2xl overflow-hidden">
            {/* VS Code Top Title Bar */}
            <div className="h-11 px-3 sm:px-4 border-b border-[var(--sx-border)] bg-[var(--sx-surface)] flex items-center justify-between gap-3 font-mono-tech text-[11px] text-[var(--sx-muted)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--sx-border-strong)]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--sx-border-strong)]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--sx-foss)]/80" />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileExplorerOpen((o) => !o)}
                  aria-label="Toggle explorer sidebar"
                  aria-expanded={mobileExplorerOpen}
                  className="lg:hidden min-h-[36px] px-2.5 border border-[var(--sx-border)] inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[var(--sx-fg)] cursor-pointer"
                >
                  <PanelLeft className="w-3.5 h-3.5 text-[var(--sx-foss)]" aria-hidden="true" />
                  <span>Files</span>
                </button>
              </div>

              {/* Command Palette Style Path Pill */}
              <div className="flex items-center gap-2 px-3 py-1 border border-[var(--sx-border)] bg-[var(--sx-bg)]/80 max-w-[360px] truncate text-[10.5px]">
                <Terminal className="w-3 h-3 text-[var(--sx-foss)] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  sceptix-club / <span className="text-[var(--sx-fg)]">{activeProject.repoName}</span>
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-2 text-[var(--sx-foss)] shrink-0">
                <GitBranch className="w-3 h-3" aria-hidden="true" />
                <span>main</span>
              </div>
            </div>

            {/* Main IDE Grid: Activity Bar + Explorer Tree + Editor Pane */}
            <div className="flex flex-col lg:flex-row min-h-[540px]">
              {/* Desktop Activity Bar */}
              <div
                aria-label="Workspace tools"
                className="hidden lg:flex w-12 border-r border-[var(--sx-border)] bg-[var(--sx-surface)]/80 flex-col items-center py-3 gap-2 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setSidebarPane('explorer')}
                  aria-label="Show file explorer"
                  aria-pressed={sidebarPane === 'explorer'}
                  className={`w-9 h-9 inline-flex items-center justify-center relative cursor-pointer transition-colors ${
                    sidebarPane === 'explorer'
                      ? 'text-[var(--sx-fg)]'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {sidebarPane === 'explorer' && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1 bottom-1 w-[2px] bg-[var(--sx-foss)]"
                    />
                  )}
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarPane('search')}
                  aria-label="Search workspace files"
                  aria-pressed={sidebarPane === 'search'}
                  className={`w-9 h-9 inline-flex items-center justify-center relative cursor-pointer transition-colors ${
                    sidebarPane === 'search'
                      ? 'text-[var(--sx-fg)]'
                      : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)]'
                  }`}
                >
                  {sidebarPane === 'search' && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1 bottom-1 w-[2px] bg-[var(--sx-foss)]"
                    />
                  )}
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="https://github.com/sceptix-club"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open sceptix-club GitHub organization"
                  className="mt-auto w-9 h-9 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-foss)] transition-colors"
                >
                  <GitBranch className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              {/* Left Explorer / Search Sidebar */}
              <aside
                aria-label="Project folders explorer"
                className={`${
                  mobileExplorerOpen ? 'block' : 'hidden lg:block'
                } lg:w-[290px] xl:w-[310px] border-b lg:border-b-0 lg:border-r border-[var(--sx-border)] bg-[var(--sx-surface)]/45 shrink-0 font-mono-tech text-xs flex flex-col`}
              >
                <div className="px-3.5 py-2.5 border-b border-[var(--sx-border)] flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[var(--sx-muted)]">
                  <span>{sidebarPane === 'explorer' ? 'Explorer' : 'Search'}</span>
                  <div className="flex items-center gap-2 lg:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setSidebarPane((p) => (p === 'explorer' ? 'search' : 'explorer'))
                      }
                      aria-label="Toggle workspace search"
                      className="px-2 py-1 border border-[var(--sx-border)] text-[var(--sx-fg)] cursor-pointer"
                    >
                      {sidebarPane === 'explorer' ? 'Search' : 'Tree'}
                    </button>
                  </div>
                  <span className="hidden lg:inline">{projects.length} repos</span>
                </div>

                {/* Live Search Pane */}
                {sidebarPane === 'search' ? (
                  <div className="p-3 space-y-3 flex-1 overflow-y-auto max-h-[340px] lg:max-h-[490px]">
                    <div className="relative">
                      <label htmlFor="vscode-search" className="sr-only">
                        Search repositories or technologies
                      </label>
                      <input
                        id="vscode-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter repo or stack..."
                        autoFocus
                        className="w-full min-h-[40px] pl-3 pr-8 bg-[var(--sx-bg)] border border-[var(--sx-border-strong)] text-xs text-[var(--sx-fg)] placeholder:text-[var(--sx-muted)] focus:border-[var(--sx-foss)] focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear workspace search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--sx-muted)] hover:text-[var(--sx-fg)] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <p className="text-[10px] text-[var(--sx-muted)]">
                      {filteredProjects.length} matching repositories
                    </p>

                    <ul className="space-y-1">
                      {filteredProjects.map((project) => (
                        <li key={project.id} className="border border-[var(--sx-border)] bg-[var(--sx-bg)]/60">
                          <button
                            type="button"
                            onClick={() => openFile(project.slug, 'code')}
                            className="w-full px-2.5 py-2 text-left hover:bg-[var(--sx-surface)] cursor-pointer transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-[var(--sx-fg)] font-medium">
                              <span className="truncate">{project.repoName}/</span>
                              <span className="text-[10px] text-[var(--sx-foss)]">{project.year}</span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-[var(--sx-muted)] truncate">
                              {project.stack.join(' · ')}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  /* Genuine Multi-Level Tree View */
                  <div
                    role="tree"
                    aria-label="SCEPTIX repository tree"
                    className="p-2 flex-1 overflow-y-auto max-h-[300px] lg:max-h-[490px]"
                  >
                    {/* Root Workspace Node */}
                    <button
                      type="button"
                      role="treeitem"
                      aria-expanded={rootExpanded}
                      onClick={() => setRootExpanded((r) => !r)}
                      className="w-full flex items-center gap-1.5 px-2 py-2 text-[11px] font-semibold tracking-[0.06em] uppercase text-[var(--sx-fg)] hover:bg-[var(--sx-surface)] cursor-pointer"
                    >
                      {rootExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                      )}
                      <span>sceptix-club</span>
                    </button>

                    {rootExpanded && (
                      <ul className="mt-0.5 space-y-0.5 pl-2">
                        {projects.map((project) => {
                          const isFolderOpen = Boolean(expandedFolders[project.slug]);
                          const isRepoActive = activeTab.slug === project.slug;
                          const srcOpen = Boolean(expandedSubfolders[`${project.slug}:src`]);
                          const docsOpen = Boolean(expandedSubfolders[`${project.slug}:docs`]);

                          return (
                            <li key={project.id} role="none">
                              <button
                                type="button"
                                role="treeitem"
                                aria-expanded={isFolderOpen}
                                aria-selected={isRepoActive}
                                onClick={() => toggleFolder(project.slug)}
                                className={`w-full min-h-[40px] lg:min-h-[32px] flex items-center gap-1.5 px-2 py-1.5 text-left transition-colors cursor-pointer ${
                                  isRepoActive && !isFolderOpen
                                    ? 'bg-[var(--sx-foss-soft)] text-[var(--sx-fg)]'
                                    : isRepoActive
                                      ? 'text-[var(--sx-fg)] bg-[var(--sx-surface)]/80'
                                      : 'text-[var(--sx-fg-secondary)] hover:bg-[var(--sx-surface)]/65'
                                }`}
                              >
                                {isFolderOpen ? (
                                  <ChevronDown className="w-3.5 h-3.5 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                )}
                                {isFolderOpen ? (
                                  <FolderOpen className="w-3.5 h-3.5 text-[var(--sx-foss)] shrink-0" aria-hidden="true" />
                                ) : (
                                  <Folder className="w-3.5 h-3.5 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                )}
                                <span className="truncate font-medium">{project.repoName}</span>
                                <span
                                  className={`ml-auto text-[9.5px] shrink-0 ${
                                    project.status === 'Active'
                                      ? 'text-[var(--sx-foss)]'
                                      : 'text-[var(--sx-muted)]'
                                  }`}
                                >
                                  {project.status === 'Active' ? '●' : project.year.slice(2)}
                                </span>
                              </button>

                              {/* Nested folder hierarchy */}
                              {isFolderOpen && (
                                <ul
                                  role="group"
                                  className="ml-4 pl-2.5 border-l border-[var(--sx-border)] space-y-0.5 py-0.5"
                                >
                                  {/* src/ subfolder */}
                                  <li role="none">
                                    <button
                                      type="button"
                                      role="treeitem"
                                      aria-expanded={srcOpen}
                                      onClick={() => toggleSubfolder(project.slug, 'src')}
                                      className="w-full min-h-[34px] lg:min-h-[28px] flex items-center gap-1.5 px-1.5 py-1 text-left text-[var(--sx-fg-secondary)] hover:bg-[var(--sx-surface)]/60 cursor-pointer"
                                    >
                                      {srcOpen ? (
                                        <ChevronDown className="w-3 h-3 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                      )}
                                      <Folder className="w-3 h-3 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                      <span>src</span>
                                    </button>
                                    {srcOpen && (
                                      <ul role="group" className="ml-3.5 pl-2 border-l border-[var(--sx-border)]">
                                        <li>
                                          <button
                                            type="button"
                                            role="treeitem"
                                            aria-selected={isRepoActive && activeTab.file === 'code'}
                                            onClick={() => openFile(project.slug, 'code')}
                                            className={`w-full min-h-[34px] lg:min-h-[28px] flex items-center gap-2 px-2 py-1 text-left cursor-pointer transition-colors ${
                                              isRepoActive && activeTab.file === 'code'
                                                ? 'bg-[var(--sx-foss-soft)] text-[var(--sx-foss)]'
                                                : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:bg-[var(--sx-surface)]/50'
                                            }`}
                                          >
                                            {renderFileIcon('code', isRepoActive && activeTab.file === 'code')}
                                            <span>index.ts</span>
                                          </button>
                                        </li>
                                      </ul>
                                    )}
                                  </li>

                                  {/* docs/ subfolder */}
                                  <li role="none">
                                    <button
                                      type="button"
                                      role="treeitem"
                                      aria-expanded={docsOpen}
                                      onClick={() => toggleSubfolder(project.slug, 'docs')}
                                      className="w-full min-h-[34px] lg:min-h-[28px] flex items-center gap-1.5 px-1.5 py-1 text-left text-[var(--sx-fg-secondary)] hover:bg-[var(--sx-surface)]/60 cursor-pointer"
                                    >
                                      {docsOpen ? (
                                        <ChevronDown className="w-3 h-3 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                      )}
                                      <Folder className="w-3 h-3 text-[var(--sx-muted)] shrink-0" aria-hidden="true" />
                                      <span>docs</span>
                                    </button>
                                    {docsOpen && (
                                      <ul role="group" className="ml-3.5 pl-2 border-l border-[var(--sx-border)]">
                                        <li>
                                          <button
                                            type="button"
                                            role="treeitem"
                                            aria-selected={isRepoActive && activeTab.file === 'notes'}
                                            onClick={() => openFile(project.slug, 'notes')}
                                            className={`w-full min-h-[34px] lg:min-h-[28px] flex items-center gap-2 px-2 py-1 text-left cursor-pointer transition-colors ${
                                              isRepoActive && activeTab.file === 'notes'
                                                ? 'bg-[var(--sx-foss-soft)] text-[var(--sx-foss)]'
                                                : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:bg-[var(--sx-surface)]/50'
                                            }`}
                                          >
                                            {renderFileIcon('notes', isRepoActive && activeTab.file === 'notes')}
                                            <span>notes.md</span>
                                          </button>
                                        </li>
                                      </ul>
                                    )}
                                  </li>

                                  {/* Root-level files */}
                                  {(['preview', 'readme', 'stack'] as const).map((fileKey) => {
                                    const isActiveFile = isRepoActive && activeTab.file === fileKey;
                                    return (
                                      <li key={fileKey} role="none">
                                        <button
                                          type="button"
                                          role="treeitem"
                                          aria-selected={isActiveFile}
                                          onClick={() => openFile(project.slug, fileKey)}
                                          className={`w-full min-h-[34px] lg:min-h-[28px] flex items-center gap-2 px-2 py-1 text-left cursor-pointer transition-colors ${
                                            isActiveFile
                                              ? 'bg-[var(--sx-foss-soft)] text-[var(--sx-foss)]'
                                              : 'text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:bg-[var(--sx-surface)]/50'
                                          }`}
                                        >
                                          {renderFileIcon(fileKey, isActiveFile)}
                                          <span>{FILE_META[fileKey].name}</span>
                                        </button>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </aside>

              {/* Right Active Editor & Preview Pane */}
              <div className="flex-1 min-w-0 flex flex-col bg-[var(--sx-bg)]/85">
                {/* Dynamic Open Tabs Strip */}
                <div
                  role="tablist"
                  aria-label="Open project files"
                  className="flex items-center border-b border-[var(--sx-border)] bg-[var(--sx-surface)]/55 overflow-x-auto no-scrollbar font-mono-tech text-[11px]"
                >
                  {openTabs.map((tab) => {
                    const tabProj = projects.find((p) => p.slug === tab.slug);
                    if (!tabProj) return null;
                    const active = tab.slug === activeTab.slug && tab.file === activeTab.file;
                    return (
                      <div
                        key={`${tab.slug}-${tab.file}`}
                        className={`group flex items-center border-r border-[var(--sx-border)] shrink-0 relative ${
                          active
                            ? 'bg-[var(--sx-bg)] text-[var(--sx-fg)]'
                            : 'text-[var(--sx-muted)] hover:bg-[var(--sx-surface)]'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--sx-foss)]"
                          />
                        )}
                        <button
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveTab(tab)}
                          title={`${tabProj.repoName}/${FILE_META[tab.file].name}`}
                          className="min-h-[42px] sm:min-h-[38px] pl-3 pr-1.5 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {renderFileIcon(tab.file, active)}
                          <span>{FILE_META[tab.file].name}</span>
                          <span className="text-[9.5px] text-[var(--sx-muted)] hidden sm:inline max-w-[100px] truncate">
                            {tabProj.repoName}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => closeTab(e, tab)}
                          aria-label={`Close ${FILE_META[tab.file].name} from ${tabProj.repoName}`}
                          className="w-7 h-7 mr-1 inline-flex items-center justify-center text-[var(--sx-muted)] hover:text-[var(--sx-fg)] hover:bg-[var(--sx-surface-elevated)] rounded-sm cursor-pointer transition-colors"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Editor Breadcrumb Bar */}
                <div className="px-4 py-2 border-b border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10.5px] text-[var(--sx-muted)] bg-[var(--sx-bg)]">
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <span>sceptix-club</span>
                    <ChevronRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => openFile(activeProject.slug, 'preview')}
                      className="hover:text-[var(--sx-fg)] cursor-pointer truncate"
                    >
                      {activeProject.repoName}
                    </button>
                    {activeMeta.path.map((segment) => (
                      <React.Fragment key={segment}>
                        <ChevronRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="text-[var(--sx-fg)]">{segment}</span>
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Contextual Editor Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {activeTab.file === 'readme' && (
                      <button
                        type="button"
                        onClick={() => setReadmeMode((m) => (m === 'rendered' ? 'raw' : 'rendered'))}
                        className="px-2 py-1 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] inline-flex items-center gap-1.5 text-[10px] text-[var(--sx-fg)] cursor-pointer transition-colors"
                      >
                        <Eye className="w-3 h-3 text-[var(--sx-foss)]" aria-hidden="true" />
                        {readmeMode === 'rendered' ? 'Raw' : 'Preview'}
                      </button>
                    )}
                    {(activeTab.file === 'code' ||
                      activeTab.file === 'stack' ||
                      (activeTab.file === 'readme' && readmeMode === 'raw')) && (
                      <button
                        type="button"
                        onClick={() =>
                          copyContent(
                            `${activeProject.slug}-${activeTab.file}`,
                            activeTab.file === 'code'
                              ? codeLines.join('\n')
                              : activeTab.file === 'stack'
                                ? jsonText
                                : readmeRaw,
                          )
                        }
                        className="px-2 py-1 border border-[var(--sx-border)] hover:border-[var(--sx-foss)] inline-flex items-center gap-1.5 text-[10px] text-[var(--sx-fg)] cursor-pointer transition-colors"
                      >
                        {copiedKey === `${activeProject.slug}-${activeTab.file}` ? (
                          <>
                            <Check className="w-3 h-3 text-[var(--sx-foss)]" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Active File Content Stage */}
                <div
                  key={`${activeProject.slug}-${activeTab.file}-${readmeMode}`}
                  className="flex-1 p-5 sm:p-7 flex flex-col justify-between sx-page-enter"
                >
                  {activeTab.file === 'preview' && (
                    <div>
                      <div className="aspect-[16/9] border border-[var(--sx-border)] bg-[#06080c] overflow-hidden">
                        {hasPhoto ? (
                          <img
                            src={activeProject.imageUrl}
                            alt={`${activeProject.name} preview`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [activeProject.id]: true }))
                            }
                            className="w-full h-full object-contain bg-[#06080c]"
                          />
                        ) : (
                          <EditorialVisual
                            pattern={activeProject.visualPattern}
                            label={activeProject.repoName}
                            code={activeProject.year}
                            className="w-full h-full border-0"
                          />
                        )}
                      </div>
                      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                          {activeProject.name}
                        </h3>
                        <span className="font-mono-tech text-[11px] text-[var(--sx-foss)]">
                          {activeProject.index} / {activeProject.year}
                        </span>
                      </div>
                      <p className="mt-2 text-sm sm:text-[15px] leading-[1.65] text-[var(--sx-fg-secondary)] max-w-[60ch]">
                        {activeProject.tagline}
                      </p>
                    </div>
                  )}

                  {activeTab.file === 'code' && (
                    <div className="border border-[var(--sx-border)] bg-[#06080b] text-[#d1d5db] font-mono-tech text-[11.5px] sm:text-[12.5px] leading-[1.78] overflow-x-auto">
                      <pre className="p-4 sm:p-5 min-w-max">
                        {codeLines.map((line, i) => {
                          const isComment = line.trim().startsWith('//');
                          const isKeyword = /^(import|export)\b/.test(line);
                          return (
                            <div key={i} className="flex gap-4">
                              <span className="w-6 text-right text-white/25 select-none shrink-0">
                                {i + 1}
                              </span>
                              <span
                                className={
                                  isComment
                                    ? 'text-[#39d353]/80'
                                    : isKeyword
                                      ? 'text-[#f5f5f5] font-medium'
                                      : 'text-[#b6c0cc]'
                                }
                              >
                                {line || ' '}
                              </span>
                            </div>
                          );
                        })}
                      </pre>
                    </div>
                  )}

                  {activeTab.file === 'readme' &&
                    (readmeMode === 'rendered' ? (
                      <div className="space-y-5 max-w-[64ch]">
                        <div className="pb-4 border-b border-[var(--sx-border)]">
                          <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[var(--sx-fg)]">
                            {activeProject.name}
                          </h3>
                          <p className="mt-2 text-sm sm:text-[15px] leading-[1.7] text-[var(--sx-fg-secondary)]">
                            {activeProject.description}
                          </p>
                        </div>
                        <div>
                          <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-3">
                            Objectives
                          </p>
                          <ul className="space-y-2.5 text-sm sm:text-[15px] text-[var(--sx-fg-secondary)]">
                            {activeProject.objectives.map((obj) => (
                              <li key={obj} className="flex items-start gap-2.5">
                                <span
                                  className="mt-1 w-4 h-4 border border-[var(--sx-foss)]/60 text-[var(--sx-foss)] inline-flex items-center justify-center shrink-0"
                                  aria-hidden="true"
                                >
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                                <span>{obj}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-[var(--sx-border)] bg-[#06080b] text-[#d1d5db] font-mono-tech text-[11.5px] sm:text-[12.5px] leading-[1.75] overflow-x-auto">
                        <pre className="p-4 sm:p-5 whitespace-pre-wrap">{readmeRaw}</pre>
                      </div>
                    ))}

                  {activeTab.file === 'stack' && (
                    <div className="border border-[var(--sx-border)] bg-[#06080b] text-[#d1d5db] font-mono-tech text-[11.5px] sm:text-[12.5px] leading-[1.78] overflow-x-auto">
                      <pre className="p-4 sm:p-5 min-w-max">
                        {jsonLines.map((line, i) => (
                          <div key={i} className="flex gap-4">
                            <span className="w-6 text-right text-white/25 select-none shrink-0">
                              {i + 1}
                            </span>
                            <span className="text-[#c7d0da]">
                              {line.includes('":') ? (
                                <>
                                  <span className="text-[#39d353]">{line.split('":')[0]}"</span>
                                  <span>:{line.split('":').slice(1).join('":')}</span>
                                </>
                              ) : (
                                line
                              )}
                            </span>
                          </div>
                        ))}
                      </pre>
                    </div>
                  )}

                  {activeTab.file === 'notes' && (
                    <div className="space-y-6 max-w-[64ch]">
                      <div>
                        <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-foss)] mb-3">
                          Architecture Notes
                        </p>
                        <div className="space-y-3">
                          {activeProject.architectureNotes.map((note, idx) => (
                            <p
                              key={note}
                              className="p-4 border border-[var(--sx-border)] bg-[var(--sx-surface)]/45 text-sm sm:text-[15px] leading-[1.68] text-[var(--sx-fg-secondary)] flex gap-3"
                            >
                              <span className="font-mono-tech text-[11px] text-[var(--sx-foss)] pt-1 shrink-0">
                                0{idx + 1}
                              </span>
                              <span>{note}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                      <div className="pt-4 border-t border-[var(--sx-border)]">
                        <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--sx-muted)] mb-2.5">
                          Contributors &amp; Tracks
                        </p>
                        <ul className="space-y-2 font-mono-tech text-xs">
                          {activeProject.contributors.map((c) => (
                            <li key={c.label} className="flex flex-wrap items-baseline gap-2">
                              <span className="text-[var(--sx-fg)] font-medium">{c.label}</span>
                              <span className="text-[var(--sx-muted)]">— {c.role}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Bottom Editor Action Bar */}
                  <div className="mt-7 pt-4 border-t border-[var(--sx-border)] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/projects/${activeProject.slug}`)}
                      >
                        Open case study
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                      {activeProject.repoUrl && (
                        <PixelLink
                          href={activeProject.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="secondary"
                          size="sm"
                          className="font-mono-tech"
                        >
                          View on GitHub
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </PixelLink>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono-tech text-[10px]">
                      {activeProject.stack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 border border-[var(--sx-border)] text-[var(--sx-muted)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Authentic VS Code Bottom Status Bar */}
            <div className="h-7 px-3 sm:px-4 border-t border-[var(--sx-border)] bg-[var(--sx-surface)] flex items-center justify-between gap-4 font-mono-tech text-[10px] text-[var(--sx-muted)] select-none">
              <div className="flex items-center gap-3 min-w-0 truncate">
                <span className="inline-flex items-center gap-1 text-[var(--sx-foss)]">
                  <GitBranch className="w-3 h-3" aria-hidden="true" />
                  main
                </span>
                <span className="hidden sm:inline">{activeProject.status}</span>
                <span className="truncate">{activeProject.license}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline">{lineCountLabel}</span>
                <span className="hidden md:inline">UTF-8</span>
                <span className="text-[var(--sx-fg)]">{activeMeta.lang}</span>
              </div>
            </div>
          </div>
        </RevealOnScroll>
      </Container>
    </section>
  );
};
