import { getProjects } from '@/lib/api/endpoints';
import type { Locale } from '@/lib/api/types';
import { routing } from '@/i18n/routing';

/**
 * GET /api/work?locale=en&category=…&type=photo|video&page=N — the /work filters and "Load more" from
 * the browser (the API key never leaves the server). Same cached + tagged data as the page
 * (`projects` tag, revalidated by the API's webhook). Answers the ProjectsPage JSON (no envelope).
 */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const locale = params.get('locale') ?? routing.defaultLocale;
  const category = params.get('category') || null;
  const type = params.get('type') || null;
  const page = Number(params.get('page') ?? '1');

  if (
    !routing.locales.includes(locale as Locale) ||
    (category !== null && (!SLUG.test(category) || category.length > 100)) ||
    (type !== null && type !== 'photo' && type !== 'video') ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 1000
  ) {
    return Response.json({ message: 'Invalid filter.' }, { status: 422 });
  }

  const { data } = await getProjects(locale as Locale, { category, type: type as 'photo' | 'video' | null, page });
  return Response.json(data, { headers: { 'Cache-Control': 'private, no-cache' } });
}
