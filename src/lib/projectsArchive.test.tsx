import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ALL_YEARS_OPTION,
  countProjectsByYear,
  filterProjectsByCriteria,
  formatProjectCreatedDate,
  getAvailableProjectYears,
  getProjectExternalLinks,
  getProjectYear,
  sortProjectsFeaturedFirst,
} from './projectsArchive';
import { getProjects } from './data';
import type { Project } from './types';
import { RouterProvider } from '../components/layout/RouterContext';
import { ThemeProvider } from '../components/layout/ThemeContext';
import { ProjectCard } from '../components/projects/ProjectCard';
import { ProjectDetailPage } from '../components/projects/ProjectDetailPage';

const fixtureProjects: Project[] = [
  {
    id: 'p-alpha',
    slug: 'alpha-2023-nonfeatured',
    index: '01',
    name: 'Alpha Archive',
    repoName: 'alpha-archive',
    category: 'Web',
    status: 'Maintained',
    year: '2026', // Intentionally mismatched to verify createdDate takes precedence
    createdDate: '2023-11-05',
    tagline: 'Older non-featured systems tool.',
    description: 'Description for alpha.',
    objectives: ['Archive systems notes.'],
    architectureNotes: ['Static output.'],
    contributors: [{ label: 'Maintainer', role: 'Author' }],
    stack: ['Rust'],
    license: 'MIT',
    visualPattern: 'grid',
    featured: false,
  },
  {
    id: 'p-beta',
    slug: 'beta-2025-featured',
    index: '02',
    name: 'Beta Flagship',
    repoName: 'beta-flagship',
    category: 'Web',
    status: 'Active',
    year: '2024', // Mismatched on purpose
    createdDate: '2025-02-14',
    tagline: 'Newer featured web app.',
    description: 'Description for beta.',
    objectives: ['Showcase flagship work.'],
    architectureNotes: ['React SPA.'],
    contributors: [{ label: 'Lead', role: 'Frontend' }],
    stack: ['React', 'TypeScript'],
    repoUrl: 'https://github.com/sceptix-club/beta-flagship',
    demoUrl: 'https://beta.sceptix.in',
    license: 'MIT',
    visualPattern: 'matrix',
    featured: true,
  },
  {
    id: 'p-gamma',
    slug: 'gamma-2025-nonfeatured',
    index: '03',
    name: 'Gamma Utility',
    repoName: 'gamma-utility',
    category: 'Web',
    status: 'Active',
    year: '2025',
    createdDate: '2025-09-30',
    tagline: 'Newest overall but not featured.',
    description: 'Description for gamma.',
    objectives: ['Provide quick utility.'],
    architectureNotes: ['Zero backend.'],
    contributors: [{ label: 'Builder', role: 'Dev' }],
    stack: ['TypeScript'],
    repoUrl: 'https://github.com/sceptix-club/gamma-utility',
    demoUrl: '   ',
    license: 'MIT',
    visualPattern: 'signal',
    featured: false,
  },
  {
    id: 'p-delta',
    slug: 'delta-2021-featured',
    index: '04',
    name: 'Delta Foundation',
    repoName: 'delta-foundation',
    category: 'AI',
    status: 'Maintained',
    year: '2021',
    createdDate: '2021-06-01',
    tagline: 'Older featured project with no external links.',
    description: 'Description for delta.',
    objectives: ['Research archive.'],
    architectureNotes: ['Python scripts.'],
    contributors: [{ label: 'Researcher', role: 'ML' }],
    stack: ['Python'],
    demoUrl: 'javascript:alert(1)',
    license: 'MIT',
    visualPattern: 'orbit',
    featured: true,
  },
];

test('sortProjectsFeaturedFirst places all featured projects first, then newest createdDate descending', () => {
  const sorted = sortProjectsFeaturedFirst(fixtureProjects);
  assert.deepEqual(
    sorted.map((p) => p.slug),
    [
      'beta-2025-featured',
      'delta-2021-featured',
      'gamma-2025-nonfeatured',
      'alpha-2023-nonfeatured',
    ],
  );

  // Verify real catalog ordering from getProjects()
  const catalog = getProjects();
  assert.ok(catalog.length >= 8);

  const firstNonFeaturedIdx = catalog.findIndex((p) => !p.featured);
  assert.ok(firstNonFeaturedIdx > 0, 'featured projects must appear before non-featured projects');
  for (let i = 0; i < firstNonFeaturedIdx; i++) {
    assert.equal(catalog[i].featured, true);
  }
  for (let i = firstNonFeaturedIdx; i < catalog.length; i++) {
    assert.equal(catalog[i].featured, false);
  }
  // Within non-featured, 2026 sceptix-website-next should come before 2025 and 2024 projects
  assert.equal(catalog[firstNonFeaturedIdx].slug, 'sceptix-website-next');
});

test('year derivation and grouping use createdDate strictly and omit empty years', () => {
  assert.equal(getProjectYear(fixtureProjects[0]), '2023');
  assert.equal(getProjectYear(fixtureProjects[1]), '2025');

  const years = getAvailableProjectYears(fixtureProjects);
  assert.deepEqual(years, ['2025', '2023', '2021']);
  assert.equal(years.includes('2024'), false, 'must not include mismatched/empty year 2024');
  assert.equal(years.includes('2022'), false, 'must not include empty gap year 2022');

  assert.deepEqual(countProjectsByYear(fixtureProjects), {
    '2025': 2,
    '2023': 1,
    '2021': 1,
  });

  const catalogYears = getAvailableProjectYears(getProjects());
  assert.deepEqual(catalogYears, ['2026', '2025', '2024']);
});

test('filterProjectsByCriteria defaults to All Years and narrows cleanly by year, category, and query', () => {
  const all = filterProjectsByCriteria(fixtureProjects, {});
  assert.equal(all.length, fixtureProjects.length);
  assert.equal(all[0].slug, 'beta-2025-featured');

  const allExplicit = filterProjectsByCriteria(fixtureProjects, { year: ALL_YEARS_OPTION });
  assert.equal(allExplicit.length, fixtureProjects.length);

  const only2025 = filterProjectsByCriteria(fixtureProjects, { year: '2025' });
  assert.deepEqual(
    only2025.map((p) => p.slug),
    ['beta-2025-featured', 'gamma-2025-nonfeatured'],
  );

  const only2023 = filterProjectsByCriteria(fixtureProjects, { year: '2023' });
  assert.deepEqual(
    only2023.map((p) => p.slug),
    ['alpha-2023-nonfeatured'],
  );

  const web2025Query = filterProjectsByCriteria(fixtureProjects, {
    category: 'Web',
    year: '2025',
    query: 'flagship',
  });
  assert.deepEqual(
    web2025Query.map((p) => p.slug),
    ['beta-2025-featured'],
  );
});

test('formatProjectCreatedDate produces stable UTC labels', () => {
  assert.equal(formatProjectCreatedDate('2025-04-04', '2025'), 'Apr 4, 2025');
  assert.equal(formatProjectCreatedDate('2026-01-16', '2026'), 'Jan 16, 2026');
  assert.equal(formatProjectCreatedDate(undefined, '2024'), '2024');
  assert.equal(formatProjectCreatedDate(undefined, undefined), 'Date TBD');
});

test('getProjectExternalLinks only returns valid http(s) GitHub and Live Demo URLs', () => {
  assert.deepEqual(getProjectExternalLinks(fixtureProjects[1]), {
    githubUrl: 'https://github.com/sceptix-club/beta-flagship',
    liveDemoUrl: 'https://beta.sceptix.in/',
  });
  assert.deepEqual(getProjectExternalLinks(fixtureProjects[2]), {
    githubUrl: 'https://github.com/sceptix-club/gamma-utility',
    liveDemoUrl: null,
  });
  assert.deepEqual(getProjectExternalLinks(fixtureProjects[3]), {
    githubUrl: null,
    liveDemoUrl: null,
  });
});

test('render seam: ProjectCard renders derived createdDate year and shareable detail href', () => {
  const html = renderToStaticMarkup(
    <ProjectCard project={fixtureProjects[0]} onOpen={() => {}} />,
  );
  assert.match(html, /href="\/projects\/alpha-2023-nonfeatured"/);
  assert.match(html, /<span>2023<\/span>/);
  assert.doesNotMatch(html, /<span>2026<\/span>/);
  assert.match(html, /Alpha Archive/);
  assert.match(html, /Older non-featured systems tool\./);
});

test('render seam: ProjectDetailPage renders conditional GitHub/Live Demo links safely in new tabs', () => {
  const renderDetail = (slug: string) =>
    renderToStaticMarkup(
      <ThemeProvider>
        <RouterProvider>
          <ProjectDetailPage slug={slug} />
        </RouterProvider>
      </ThemeProvider>,
    );

  const bothLinksHtml = renderDetail('hacktofuture-website');
  assert.match(bothLinksHtml, /data-testid="detail-project-status"/);
  assert.match(bothLinksHtml, /data-testid="detail-created-date"/);
  assert.match(bothLinksHtml, /Apr 4, 2025/);
  assert.match(bothLinksHtml, /data-testid="detail-back-link"/);
  assert.match(bothLinksHtml, /data-testid="detail-github-link"/);
  assert.match(bothLinksHtml, /data-testid="detail-live-demo-link"/);
  assert.match(bothLinksHtml, /target="_blank"/);
  assert.match(bothLinksHtml, /rel="noopener noreferrer"/);

  // hisho has repoUrl only and must omit Live Demo button
  const githubOnlyHtml = renderDetail('hisho');
  assert.match(githubOnlyHtml, /data-testid="detail-github-link"/);
  assert.doesNotMatch(githubOnlyHtml, /data-testid="detail-live-demo-link"/);
  assert.match(githubOnlyHtml, /Jul 8, 2025/);

  // Unknown slug renders clean fallback
  const missingHtml = renderDetail('does-not-exist');
  assert.match(missingHtml, /This project slug does not exist\./);
});

test('projectMorph detects /projects <-> /projects/<slug> transitions accurately', async () => {
  const { isProjectRoutePair } = await import('./projectMorph');
  assert.equal(isProjectRoutePair('/projects', '/projects/hisho'), true);
  assert.equal(isProjectRoutePair('/projects/hisho', '/projects'), true);
  assert.equal(isProjectRoutePair('/projects?year=2025', '/projects/hacktofuture-website'), true);
  assert.equal(isProjectRoutePair('/', '/projects'), false);
  assert.equal(isProjectRoutePair('/projects/a', '/projects/b'), false);
});

test('render seam: ProjectDetailPage exposes Screenshots / Code-to-Product toggle when photo exists', () => {
  const withPhotoHtml = renderToStaticMarkup(
    <ThemeProvider>
      <RouterProvider>
        <ProjectDetailPage slug="hacktofuture-website" />
      </RouterProvider>
    </ThemeProvider>,
  );
  assert.match(withPhotoHtml, /data-testid="detail-media-gallery"/);
  assert.match(withPhotoHtml, /data-testid="detail-media-compare"/);

  const noPhotoHtml = renderToStaticMarkup(
    <ThemeProvider>
      <RouterProvider>
        <ProjectDetailPage slug="hisho" />
      </RouterProvider>
    </ThemeProvider>,
  );
  assert.doesNotMatch(noPhotoHtml, /data-testid="detail-media-compare"/);
});
