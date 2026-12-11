import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from '@/components/sections/SectionHeading';
import { Link } from '@/i18n/navigation';
import type { Locale, ProjectCard as ProjectCardData } from '@/lib/api/types';
import type { Translate } from '@/lib/site/translate';
import { rowSizes } from './bento';
import { ProjectCard } from './ProjectCard';

/**
 * A titled row of project cards: 3 per row from lg (a second row when there are more), 2 from sm, a
 * horizontal snap row with a peek on phones. Used for related projects (project page) and "Work from this
 * service" (category page). Renders nothing without projects.
 */
export function ProjectRow({
  id,
  title,
  eyebrow,
  projects,
  t,
  locale,
  action,
  showCategory = true,
}: {
  id: string;
  title: string;
  eyebrow?: string | null;
  projects: ProjectCardData[];
  t: Translate;
  locale: Locale;
  action?: { href: string; label: string } | null;
  showCategory?: boolean;
}) {
  if (projects.length === 0) return null;

  const link: ReactNode = action ? (
    <Link href={action.href} className="group inline-flex items-center gap-2 font-bold text-link">
      {action.label}
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
      />
    </Link>
  ) : null;

  return (
    <section aria-labelledby={`${id}-title`} className="section-y">
      <div className="container-page flex flex-col gap-8 lg:gap-10">
        <SectionHeading id={`${id}-title`} eyebrow={eyebrow} title={title} action={link} />
        <ul className="-mx-(--gutter) flex snap-x snap-mandatory gap-4 overflow-x-auto px-(--gutter) pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-6">
          {projects.map((project, i) => (
            <Reveal
              key={project.slug}
              as="li"
              index={i % 3}
              className="work-row-item w-[82%] shrink-0 snap-start sm:w-auto"
            >
              <ProjectCard
                project={project}
                t={t}
                locale={locale}
                sizes={rowSizes(project.cover)}
                showCategory={showCategory}
              />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
