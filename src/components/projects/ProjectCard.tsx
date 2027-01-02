import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Project } from '../../lib/types';
import { getProjectYear } from '../../lib/projectsArchive';
import { EditorialVisual } from '../ui/EditorialVisual';

interface ProjectCardProps {
  project: Project;
  variant?: 'default' | 'compact';
  onOpen: (slug: string) => void;
}

/**
 * Shared ProjectCard (#15), consumed by both /projects and #18 FeaturedProjects.
 * Showcases real SCEPTIX project photography with grayscale-to-color hover reveal
 * and crisp fallback to monochrome EditorialVisual if an image fails.
 */
export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  variant = 'default',
  onOpen,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(project.imageUrl) && !imgFailed;
  const displayYear = getProjectYear(project);

  return (
    <article className="group flex flex-col h-full border border-[var(--sx-border)] bg-[var(--sx-bg)]/90 hover:border-[var(--sx-foss)] transition-colors duration-500 sx-surface-transition overflow-hidden">
      <a
        href={`/projects/${project.slug}`}
        onClick={(e) => {
          e.preventDefault();
          onOpen(project.slug);
        }}
        className="flex flex-col h-full"
      >
        <div className="relative aspect-[16/10] overflow-hidden border-b border-[var(--sx-border)] bg-[var(--sx-surface)]">
          {showPhoto ? (
            <>
              <img
                src={project.imageUrl}
                alt={`${project.name} screenshot`}
                loading="eager"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover grayscale contrast-[1.06] scale-[1.01] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-[1.07]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-60 group-hover:opacity-20 transition-opacity duration-500 pointer-events-none"
              />
            </>
          ) : (
            <EditorialVisual
              pattern={project.visualPattern}
              label={project.repoName}
              code={displayYear}
              className="w-full h-full border-0"
            />
          )}
        </div>

        <div className="flex flex-col flex-1 p-5 sm:p-6">
          <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[var(--sx-muted)]">
            <span className="text-[var(--sx-foss)]">{project.index}</span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className={project.status === 'Active' ? 'text-[var(--sx-fg)]' : ''}>
              {project.status}
            </span>
            <span aria-hidden="true">·</span>
            <span>{displayYear}</span>
          </div>

          <h3 className="mt-3 font-display text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-[var(--sx-fg)] group-hover:text-[var(--sx-foss)] transition-colors flex items-start justify-between gap-3">
            <span>{project.name}</span>
            <ArrowUpRight
              className="w-5 h-5 mt-1 shrink-0 text-[var(--sx-muted)] group-hover:text-[var(--sx-foss)] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-300"
              aria-hidden="true"
            />
          </h3>

          <p className="mt-2.5 text-sm leading-[1.6] text-[var(--sx-muted)] flex-1">
            {project.tagline}
          </p>

          <div className="mt-5 pt-4 border-t border-[var(--sx-border)] font-mono-tech text-[11px] text-[var(--sx-fg-secondary)] flex flex-wrap gap-x-2 gap-y-1">
            {project.stack.slice(0, variant === 'compact' ? 3 : 4).map((tech, i, arr) => (
              <React.Fragment key={tech}>
                <span>{tech}</span>
                {i < arr.length - 1 && (
                  <span className="text-[var(--sx-muted)]" aria-hidden="true">
                    /
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </a>
    </article>
  );
};
