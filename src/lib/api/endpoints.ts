import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ApiError, apiGet } from './client';
import type {
  HomeResponse,
  Locale,
  PageKey,
  PageResponse,
  ProjectResponse,
  ProjectsResponse,
  ServiceCategoriesResponse,
  ServiceCategoriesWithServicesResponse,
  ServiceCategoryResponse,
  SiteResponse,
  SitemapResponse,
} from './types';

type Result<T> = { ok: true; data: T } | { ok: false; status: 404 };

/**
 * Cached + tagged API read (Next 16 Cache Components: `use cache` + cacheTag).
 * The API's revalidate webhook calls revalidateTag() with the same tags.
 * A 404 is returned as a value (cached under the same tags); other errors throw and are never cached.
 */
async function cachedGet<T>(path: string, locale: Locale | undefined, tags: string[]): Promise<Result<T>> {
  'use cache';
  cacheTag(...tags);
  cacheLife('hours'); // revalidate at most every hour

  try {
    return { ok: true, data: await apiGet<T>(path, { locale, tags }) };
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) return { ok: false, status: 404 };
    throw error;
  }
}

async function getOr404<T>(path: string, locale: Locale | undefined, tags: string[]): Promise<T> {
  const result = await cachedGet<T>(path, locale, tags);
  if (!result.ok) notFound();
  return result.data;
}

// React cache(): dedupe within one request on top of the persistent `use cache`.

export const getSite = cache((locale: Locale) => getOr404<SiteResponse>('/site', locale, ['site']));

export const getHome = cache((locale: Locale) => getOr404<HomeResponse>('/home', locale, ['home']));

export const getPage = cache((key: PageKey, locale: Locale) =>
  getOr404<PageResponse>(`/pages/${encodeURIComponent(key)}`, locale, [`page:${key}`]),
);

export const getCategories = cache((locale: Locale) =>
  getOr404<ServiceCategoriesResponse>('/service-categories', locale, ['categories']),
);

/** Services index: categories with their description, video and services (anchors for deep links). */
export const getCategoriesWithServices = cache((locale: Locale) =>
  getOr404<ServiceCategoriesWithServicesResponse>('/service-categories?include=services', locale, ['categories']),
);

export const getCategory = cache((slug: string, locale: Locale) =>
  getOr404<ServiceCategoryResponse>(`/service-categories/${encodeURIComponent(slug)}`, locale, [`category:${slug}`]),
);

/** Portfolio filters (GET /projects). */
export interface ProjectQuery {
  category?: string | null;
  type?: 'photo' | 'video' | null;
  page?: number;
}

/** "?category=…&type=…&page=…" in a stable order (one cache entry per combination). */
export function projectQueryString({ category, type, page }: ProjectQuery = {}): string {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (type) params.set('type', type);
  if (page && page > 1) params.set('page', String(page));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** One page of project cards + totals (/work, the /api/work route for "Load more" and filters). */
export const getProjects = cache((locale: Locale, query: ProjectQuery = {}) =>
  getOr404<ProjectsResponse>(`/projects${projectQueryString(query)}`, locale, ['projects']),
);

export const getProject = cache((slug: string, locale: Locale) =>
  getOr404<ProjectResponse>(`/projects/${encodeURIComponent(slug)}`, locale, [`project:${slug}`, 'projects']),
);

export const getSitemap = cache(() => getOr404<SitemapResponse>('/sitemap', undefined, ['sitemap']));
