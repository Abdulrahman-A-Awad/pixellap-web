import type { CSSProperties } from 'react';
import type { Locale, ProjectCard as ProjectCardData } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import type { Translate } from '@/lib/site/translate';
import { bentoSizes, bentoSlot } from './bento';
import { ProjectCard } from './ProjectCard';

/**
 * The editorial bento grid of project cards (see ./bento for the slot pattern). Renders in server pages
 * (home "Selected work") and inside the client WorkExplorer. `animateFrom`: cards from this index on
 * play the entrance animation (new results / "Load more"), staggered.
 */
export function WorkGrid({
  projects,
  t,
  locale,
  eagerCount = 0,
  animateFrom,
  heading = 'h3',
  className,
}: {
  projects: ProjectCardData[];
  t: Translate;
  locale: Locale;
  eagerCount?: number;
  animateFrom?: number;
  heading?: 'h2' | 'h3';
  className?: string;
}) {
  return (
    <ul className={cn('work-grid', className)}>
      {projects.map((project, i) => {
        const slot = bentoSlot(i);
        const animate = animateFrom !== undefined && i >= animateFrom;
        return (
          <li
            key={project.slug}
            data-slot={slot.lg}
            data-md={slot.md}
            data-enter={animate ? '' : undefined}
            style={animate ? ({ '--enter-i': Math.min(i - (animateFrom ?? 0), 8) } as CSSProperties) : undefined}
            className="min-w-0"
          >
            <ProjectCard
              project={project}
              t={t}
              locale={locale}
              sizes={bentoSizes(project.cover, i)}
              eager={i < eagerCount}
              heading={heading}
            />
          </li>
        );
      })}
    </ul>
  );
}
