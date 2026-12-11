import { Briefcase, CalendarDays, Layers, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { Reveal } from '@/components/motion/Reveal';
import { Link } from '@/i18n/navigation';
import type { ProjectDetail } from '@/lib/api/types';

/**
 * The project's facts as a row of glass tiles: client, service (→ category page), deliverables
 * (→ the service card on the category page, /services/{slug}#{anchor}) and year. Missing facts are left out.
 */
export function ProjectMeta({
  project,
  labels,
}: {
  project: ProjectDetail;
  labels: { client: string; category: string; services: string; year: string };
}) {
  const facts: { key: string; icon: ReactNode; label: string; value: ReactNode }[] = [];
  const icon = 'size-4 text-link';

  if (project.client) {
    facts.push({
      key: 'client',
      icon: <Briefcase aria-hidden="true" className={icon} />,
      label: labels.client,
      value: project.client,
    });
  }
  if (project.category) {
    facts.push({
      key: 'category',
      icon: <Layers aria-hidden="true" className={icon} />,
      label: labels.category,
      value: (
        <Link
          href={`/services/${project.category.slug}`}
          className="underline-offset-4 hover:text-link hover:underline"
        >
          {project.category.title}
        </Link>
      ),
    });
  }
  if (project.services.length > 0 && project.category) {
    const slug = project.category.slug;
    facts.push({
      key: 'services',
      icon: <Sparkles aria-hidden="true" className={icon} />,
      label: labels.services,
      value: (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {project.services.map((service) => (
            <li key={service.anchor}>
              <Link
                href={`/services/${slug}#${service.anchor}`}
                className="underline-offset-4 hover:text-link hover:underline"
              >
                {service.title}
              </Link>
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (project.year) {
    facts.push({
      key: 'year',
      icon: <CalendarDays aria-hidden="true" className={icon} />,
      label: labels.year,
      value: <bdi dir="ltr">{project.year}</bdi>,
    });
  }

  if (facts.length === 0) return null;

  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] lg:gap-4">
      {facts.map((fact, i) => (
        <Reveal
          key={fact.key}
          index={i}
          className={
            fact.key === 'services'
              ? 'glass-card flex flex-col gap-2 p-5 sm:col-span-2 lg:col-span-1'
              : 'glass-card flex flex-col gap-2 p-5'
          }
        >
          <dt className="inline-flex items-center gap-2 text-meta font-bold text-muted">
            {fact.icon}
            {fact.label}
          </dt>
          <dd className="font-bold text-pretty">{fact.value}</dd>
        </Reveal>
      ))}
    </dl>
  );
}
