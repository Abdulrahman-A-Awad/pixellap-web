import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ContactCtaBand } from '@/components/sections/ContactCtaBand';
import { SectionHeading } from '@/components/sections/SectionHeading';
import { JsonLd } from '@/components/seo/JsonLd';
import { NextProject } from '@/components/work/NextProject';
import { ProjectGallery } from '@/components/work/ProjectGallery';
import { ProjectHero } from '@/components/work/ProjectHero';
import { ProjectMeta } from '@/components/work/ProjectMeta';
import { ProjectRow } from '@/components/work/ProjectRow';
import { ProjectVideos } from '@/components/work/ProjectVideos';
import { resolveLocale } from '@/i18n/locale';
import { getHome, getProject, getSitemap, getSite } from '@/lib/api/endpoints';
import type { ContactCtaSection } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { buildMetadata } from '@/lib/seo/metadata';
import { alternateSiteName, projectJsonLd } from '@/lib/seo/structured-data';
import { interpolate, plural } from '@/lib/site/format';
import { settingValue, whatsappUrl } from '@/lib/site/settings';
import { createTranslator } from '@/lib/site/translate';

export async function generateStaticParams() {
  // Every visible project (from the sitemap, slugs are shared by both locales). New ones render on demand.
  const { data } = await getSitemap();
  const slugs = new Set(
    data.map((e) => e.path.match(/^\/[a-z]{2}\/work\/([a-z0-9-]+)$/)?.[1]).filter((s): s is string => !!s),
  );
  // Cache Components refuses an empty list. With no visible project (portfolio hidden) prerender one
  // placeholder slug: the API answers 404, so it builds the normal not-found page.
  return slugs.size > 0 ? [...slugs].map((slug) => ({ slug })) : [{ slug: 'none' }];
}

export async function generateMetadata({ params }: PageProps<'/[locale]/work/[slug]'>): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { data: project } = await getProject(slug, locale); // 404 → notFound()
  return buildMetadata({
    locale,
    path: `/work/${slug}`,
    title: project.seo.title ?? project.title,
    description: project.seo.description ?? project.summary,
    image: project.og_image ? { url: project.og_image, alt: project.title } : null,
  });
}

/**
 * Project page: immersive hero → facts → the story → gallery (lightbox) → videos → next project →
 * related projects (same service) → "Start a project like this" band (→ /contact?service={category}).
 * Content bands alternate bg / surface.
 */
export default async function ProjectPage({ params }: PageProps<'/[locale]/work/[slug]'>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const [{ data: project }, { data: site }, { data: home }] = await Promise.all([
    getProject(slug, locale),
    getSite(locale),
    getHome(locale),
  ]);
  const t = createTranslator(site.ui_strings);
  const cta = home.find((s): s is ContactCtaSection => s.key === 'contact_cta');
  const contactHref = project.category ? `/contact?service=${project.category.slug}` : '/contact';

  let band = 0;
  const tone = () => (band++ % 2 === 0 ? 'tone-surface' : undefined);

  return (
    <>
      <ProjectHero
        project={project}
        labels={{ start: t('work.cta_title'), play: t('work.play') }}
        breadcrumb={
          <Breadcrumbs
            locale={locale}
            label={t('misc.breadcrumb')}
            items={[
              { label: t('nav.home'), href: '/' },
              { label: t('nav.work'), href: '/work' },
              { label: project.title },
            ]}
          />
        }
      />

      <section aria-labelledby="project-overview-title" className={cn('section-y', tone())}>
        <div className="container-page flex flex-col gap-10 lg:gap-12">
          <ProjectMeta
            project={project}
            labels={{
              client: t('work.client'),
              category: t('work.category'),
              services: t('work.services'),
              year: t('work.year'),
            }}
          />
          {project.description && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-12">
              <SectionHeading id="project-overview-title" title={t('work.overview')} />
              <div
                className="prose-rich measure text-lead text-pretty text-muted"
                dangerouslySetInnerHTML={{ __html: project.description }}
              />
            </div>
          )}
          {!project.description && (
            <h2 id="project-overview-title" className="sr-only">
              {t('work.overview')}
            </h2>
          )}
        </div>
      </section>

      {project.gallery.length > 0 && (
        <section aria-labelledby="project-gallery-title" className={cn('section-y', tone())}>
          <div className="container-page flex flex-col gap-8 lg:gap-10">
            <SectionHeading
              id="project-gallery-title"
              title={t('work.gallery_title')}
              subtitle={plural(t, locale, 'work.photos_count', project.gallery.length)}
            />
            <ProjectGallery photos={project.gallery} projectTitle={project.title} />
          </div>
        </section>
      )}

      {project.videos.length > 0 && (
        <section aria-labelledby="project-videos-title" className={cn('section-y', tone())}>
          <div className="container-page flex flex-col gap-8 lg:gap-10">
            <SectionHeading id="project-videos-title" title={t('work.videos_title')} />
            <ProjectVideos videos={project.videos} projectTitle={project.title} />
          </div>
        </section>
      )}

      {project.next && (
        <div className={cn('section-y', tone())}>
          <div className="container-page">
            <NextProject next={project.next} label={t('work.next_project')} />
          </div>
        </div>
      )}

      {project.related.length > 0 && project.category && (
        <div className={tone()}>
          <ProjectRow
            id="related-projects"
            title={interpolate(t('work.related_title'), { category: project.category.title })}
            projects={project.related}
            t={t}
            locale={locale}
            action={{ href: `/work?category=${project.category.slug}`, label: t('work.view_all') }}
            showCategory={false}
          />
        </div>
      )}

      <ContactCtaBand
        id="project-cta"
        title={t('work.cta_title')}
        subtitle={cta?.subtitle ?? null}
        responseTime={cta?.response_time ?? settingValue(site.settings.response_time)}
        whatsappUrl={whatsappUrl(site.settings)}
        ctaLabel={t('actions.start_project')}
        ctaHref={contactHref}
        whatsappLabel={t('contact.whatsapp')}
      />

      <JsonLd data={projectJsonLd(project, site, locale, await alternateSiteName(locale))} />
    </>
  );
}
