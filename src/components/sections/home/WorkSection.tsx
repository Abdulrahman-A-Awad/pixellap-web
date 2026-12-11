import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '@/components/sections/SectionHeading';
import { CtaLink } from '@/components/ui/CtaLink';
import { WorkGrid } from '@/components/work/WorkGrid';
import type { Locale, WorkSection as WorkSectionData } from '@/lib/api/types';
import type { Translate } from '@/lib/site/translate';

/**
 * Home "Selected work": the shared section heading with the CMS link on the inline-end side ("View all
 * work" → /work) and the featured projects in the portfolio's editorial bento (max 6).
 */
export function WorkSection({ section, t, locale }: { section: WorkSectionData; t: Translate; locale: Locale }) {
  const cta = section.cta ?? { label: t('work.view_all'), url: '/work' };

  return (
    <section aria-labelledby="home-work-title" className="section-y">
      <div className="container-page flex flex-col gap-8 lg:gap-12">
        <SectionHeading
          id="home-work-title"
          eyebrow={section.eyebrow}
          title={section.title}
          subtitle={section.subtitle}
          action={
            <CtaLink cta={cta} className="group inline-flex items-center gap-2 font-bold text-link">
              {cta.label}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
              />
            </CtaLink>
          }
        />
        <WorkGrid projects={section.projects.slice(0, 6)} t={t} locale={locale} />
      </div>
    </section>
  );
}
