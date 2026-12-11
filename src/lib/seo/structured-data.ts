import { routing } from '@/i18n/routing';
import { getSite } from '@/lib/api/endpoints';
import type {
  Locale,
  ProjectCard,
  ProjectDetail,
  ServiceCategoryDetail,
  ServiceCategoryWithServices,
  Site,
} from '@/lib/api/types';
import { settingValue, socialLinks } from '@/lib/site/settings';
import { SITE_URL } from '@/lib/site-url';

/**
 * The site name in the other language (JSON-LD `alternateName`: "بكسل لاب" on English pages, "Pixellap"
 * on Arabic ones). Cached like every /site call; null when it is the same name.
 */
export async function alternateSiteName(locale: Locale): Promise<string | null> {
  const other = routing.locales.find((l) => l !== locale);
  if (!other) return null;
  const [{ data: here }, { data: there }] = await Promise.all([getSite(locale), getSite(other)]);
  return there.settings.site_name && there.settings.site_name !== here.settings.site_name
    ? there.settings.site_name
    : null;
}

/** schema.org Service for a category page, with its sub-services as an offer catalog. */
export function serviceJsonLd(
  category: ServiceCategoryDetail,
  site: Site,
  locale: Locale,
  alternateName: string | null = null,
): Record<string, unknown> {
  const url = `${SITE_URL}/${locale}/services/${category.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: category.title,
    serviceType: category.title,
    description: category.seo.description ?? category.excerpt,
    url,
    areaServed: 'AE',
    ...(category.cover ? { image: category.cover.url } : {}),
    provider: {
      '@type': 'Organization',
      name: site.settings.site_name,
      ...(alternateName ? { alternateName } : {}),
      url: `${SITE_URL}/${locale}`,
      logo: `${SITE_URL}/brand/pixellap-logo.svg`,
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: category.title,
      itemListElement: category.services.map((service) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: service.title, description: service.description },
      })),
    },
  };
}

/** schema.org Organization for the home page (only fields that have real values). */
export function organizationJsonLd(
  site: Site,
  locale: Locale,
  alternateName: string | null = null,
): Record<string, unknown> {
  const { settings } = site;
  const email = settingValue(settings.email);
  const phone = settingValue(settings.phone);
  const sameAs = socialLinks(settings).map((s) => s.url);
  const address = settingValue(settings.address);

  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.site_name,
    ...(alternateName ? { alternateName } : {}),
    url: `${SITE_URL}/${locale}`,
    logo: `${SITE_URL}/brand/pixellap-logo.svg`,
    description: settings.seo_default_description,
    ...(settings.og_image ? { image: settings.og_image } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(address ? { address: { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'AE' } } : {}),
    ...(email || phone
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            areaServed: 'AE',
            availableLanguage: ['English', 'Arabic'],
            ...(email ? { email } : {}),
            ...(phone ? { telephone: phone } : {}),
          },
        }
      : {}),
  };
}

/** schema.org ContactPage (contact page), with the Organization (+ its contact point) as main entity. */
export function contactPageJsonLd(
  site: Site,
  locale: Locale,
  page: { title: string; description?: string | null },
  alternateName: string | null = null,
): Record<string, unknown> {
  const organization = organizationJsonLd(site, locale, alternateName);
  delete organization['@context']; // nested entity: the page carries the context
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: page.title,
    ...(page.description ? { description: page.description } : {}),
    url: `${SITE_URL}/${locale}/contact`,
    inLanguage: locale,
    mainEntity: organization,
  };
}

/** schema.org AboutPage (about page), with the Organization as main entity. */
export function aboutPageJsonLd(
  site: Site,
  locale: Locale,
  page: { title: string; description?: string | null; image?: string | null },
  alternateName: string | null = null,
): Record<string, unknown> {
  const organization = organizationJsonLd(site, locale, alternateName);
  delete organization['@context']; // nested entity: the page carries the context
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: page.title,
    ...(page.description ? { description: page.description } : {}),
    ...(page.image ? { primaryImageOfPage: page.image } : {}),
    url: `${SITE_URL}/${locale}/about`,
    inLanguage: locale,
    mainEntity: organization,
  };
}

/** schema.org ItemList of the service categories (services index), each a Service by the Organization. */
export function servicesItemListJsonLd(
  categories: ServiceCategoryWithServices[],
  site: Site,
  locale: Locale,
  page: { title: string; description?: string | null },
  alternateName: string | null = null,
): Record<string, unknown> {
  const provider = {
    '@type': 'Organization',
    name: site.settings.site_name,
    ...(alternateName ? { alternateName } : {}),
    url: `${SITE_URL}/${locale}`,
    logo: `${SITE_URL}/brand/pixellap-logo.svg`,
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page.title,
    ...(page.description ? { description: page.description } : {}),
    url: `${SITE_URL}/${locale}/services`,
    numberOfItems: categories.length,
    itemListElement: categories.map((category, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Service',
        name: category.title,
        serviceType: category.title,
        description: category.excerpt,
        url: `${SITE_URL}/${locale}/services/${category.slug}`,
        areaServed: 'AE',
        ...(category.cover ? { image: category.cover.url } : {}),
        provider,
      },
    })),
  };
}

/** The organisation as creator / publisher of a portfolio item. */
function organizationRef(site: Site, locale: Locale, alternateName: string | null): Record<string, unknown> {
  return {
    '@type': 'Organization',
    name: site.settings.site_name,
    ...(alternateName ? { alternateName } : {}),
    url: `${SITE_URL}/${locale}`,
    logo: `${SITE_URL}/brand/pixellap-logo.svg`,
  };
}

/** /work: a CollectionPage listing the first page of projects. */
export function workPageJsonLd(
  title: string,
  description: string | null,
  projects: ProjectCard[],
  site: Site,
  locale: Locale,
  alternateName: string | null = null,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    ...(description ? { description } : {}),
    url: `${SITE_URL}/${locale}/work`,
    publisher: organizationRef(site, locale, alternateName),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: projects.map((project, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}/${locale}/work/${project.slug}`,
        name: project.title,
      })),
    },
  };
}

/**
 * A project page: CreativeWork (creator = the agency, about = the service), its photos as an
 * ImageGallery and every video that has a thumbnail as a VideoObject — one @graph.
 */
export function projectJsonLd(
  project: ProjectDetail,
  site: Site,
  locale: Locale,
  alternateName: string | null = null,
): Record<string, unknown> {
  const url = `${SITE_URL}/${locale}/work/${project.slug}`;
  const description = project.seo.description ?? project.summary ?? undefined;
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'CreativeWork',
      '@id': `${url}#work`,
      name: project.title,
      ...(description ? { description } : {}),
      url,
      inLanguage: locale,
      ...(project.cover ? { image: project.og_image ?? project.cover.url } : {}),
      ...(project.year ? { dateCreated: String(project.year) } : {}),
      ...(project.updated_at ? { dateModified: project.updated_at } : {}),
      ...(project.category ? { genre: project.category.title } : {}),
      ...(project.client ? { sourceOrganization: { '@type': 'Organization', name: project.client } } : {}),
      creator: organizationRef(site, locale, alternateName),
    },
  ];

  if (project.gallery.length > 0) {
    graph.push({
      '@type': 'ImageGallery',
      name: project.title,
      url,
      isPartOf: { '@id': `${url}#work` },
      image: project.gallery.map((photo) => ({
        '@type': 'ImageObject',
        contentUrl: photo.url,
        ...(photo.width && photo.height ? { width: photo.width, height: photo.height } : {}),
        ...(photo.caption || photo.alt ? { caption: photo.caption ?? photo.alt } : {}),
      })),
    });
  }

  for (const video of project.videos) {
    if (!video.thumbnail) continue; // thumbnailUrl is required for a VideoObject
    graph.push({
      '@type': 'VideoObject',
      name: video.title ?? project.title,
      description: description ?? project.title,
      thumbnailUrl: video.thumbnail.url,
      ...(project.updated_at ? { uploadDate: project.updated_at } : {}),
      ...(video.file ? { contentUrl: video.file.url } : video.url ? { embedUrl: video.url } : {}),
      isPartOf: { '@id': `${url}#work` },
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}
