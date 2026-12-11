import type { Metadata } from 'next';
import { ContactCtaBand } from '@/components/sections/ContactCtaBand';
import { JsonLd } from '@/components/seo/JsonLd';
import { WorkComingSoon } from '@/components/work/WorkComingSoon';
import { WorkExplorer } from '@/components/work/WorkExplorer';
import { WorkHero } from '@/components/work/WorkHero';
import { resolveLocale } from '@/i18n/locale';
import { getCategories, getHome, getPage, getProjects, getSite } from '@/lib/api/endpoints';
import type { ContactCtaSection } from '@/lib/api/types';
import { buildMetadata } from '@/lib/seo/metadata';
import { alternateSiteName, workPageJsonLd } from '@/lib/seo/structured-data';
import { plural } from '@/lib/site/format';
import { settingValue, whatsappUrl } from '@/lib/site/settings';
import { createTranslator } from '@/lib/site/translate';

export async function generateMetadata({ params }: PageProps<'/[locale]/work'>): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const [{ data: page }, { data: site }] = await Promise.all([getPage('work', locale), getSite(locale)]);
  return buildMetadata({
    locale,
    path: '/work',
    title: page.seo.title ?? page.title,
    description: page.seo.description ?? page.subtitle,
    // Nothing to show yet: a friendly page for visitors, kept out of search results.
    noindex: !site.nav.has_work,
  });
}

/**
 * Portfolio index ("Our work"): hero (CMS page `work` + live counts) → sticky filters + bento grid +
 * "Load more" (client explorer over the prerendered first page) → the home contact band.
 * No visible project yet (`site.nav.has_work` false): hero + a "coming soon" card, noindex, no nav item.
 */
export default async function WorkPage({ params }: PageProps<'/[locale]/work'>) {
  const locale = await resolveLocale(params);
  const [{ data: page }, { data: projects }, { data: categories }, { data: site }, { data: home }] = await Promise.all([
    getPage('work', locale),
    getProjects(locale),
    getCategories(locale),
    getSite(locale),
    getHome(locale),
  ]);
  const t = createTranslator(site.ui_strings);
  const cta = home.find((s): s is ContactCtaSection => s.key === 'contact_cta');
  const { totals } = projects;

  if (!site.nav.has_work || totals.projects === 0) {
    return (
      <>
        <WorkHero eyebrow={t('work.eyebrow')} title={page.title} subtitle={page.subtitle} counts={[]} />
        <WorkComingSoon
          title={t('work.coming_soon_title')}
          text={t('work.coming_soon_text')}
          labels={{ services: t('actions.explore_services'), start: t('actions.start_project') }}
        />
      </>
    );
  }

  const counts = [
    plural(t, locale, 'work.projects', totals.projects),
    ...(totals.photos > 0 ? [plural(t, locale, 'work.photos_count', totals.photos)] : []),
    ...(totals.videos > 0 ? [plural(t, locale, 'work.videos_count', totals.videos)] : []),
  ];

  return (
    <>
      <WorkHero eyebrow={t('work.eyebrow')} title={page.title} subtitle={page.subtitle} counts={counts} />

      <WorkExplorer initial={projects} categories={categories.map(({ slug, title }) => ({ slug, title }))} />

      <ContactCtaBand
        title={cta?.title ?? t('work.cta_title')}
        subtitle={cta?.subtitle ?? null}
        responseTime={cta?.response_time ?? settingValue(site.settings.response_time)}
        whatsappUrl={whatsappUrl(site.settings)}
        ctaLabel={cta?.cta?.label ?? t('actions.start_project')}
        whatsappLabel={t('contact.whatsapp')}
      />

      <JsonLd
        data={workPageJsonLd(
          page.title,
          page.seo.description ?? page.subtitle,
          projects.items,
          site,
          locale,
          await alternateSiteName(locale),
        )}
      />
    </>
  );
}
