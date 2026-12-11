import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { routing } from '@/i18n/routing';
import { serverEnv } from '@/lib/env';

/**
 * Webhook from pixellap-api (App\Jobs\RevalidateFrontend):
 * POST /api/revalidate  X-Revalidate-Secret: …  {"tags": ["home", "category:slug"]}
 */
/** Pages to re-render right away (warm-up) per cache tag: page-level content only, both locales. */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function pathsFor(tags: string[]): string[] {
  const paths = new Set<string>();
  for (const tag of tags) {
    const [kind, value] = tag.split(':', 2);
    const path =
      tag === 'home'
        ? ''
        : tag === 'projects'
          ? '/work'
          : kind === 'project' && value && SLUG.test(value)
            ? `/work/${value}`
            : kind === 'category' && value && SLUG.test(value)
              ? `/services/${value}`
              : kind === 'page' && value && SLUG.test(value)
                ? `/${value}`
                : null;
    if (path !== null) for (const locale of routing.locales) paths.add(`/${locale}${path}`);
  }
  // Item pages first (a hidden / deleted project or category gets its cached 404 within one render), then
  // the other pages, home last.
  const rank = (p: string) => (/^\/[a-z]{2}\/(work|services)\/[^/]+$/.test(p) ? 0 : /^\/[a-z]{2}$/.test(p) ? 2 : 1);
  return [...paths].sort((a, b) => rank(a) - rank(b)).slice(0, 48);
}

/**
 * Request the affected pages ourselves (4 at a time), so the FIRST visitor after a change gets the new
 * cached result. Matters most for hidden / deleted content: a re-render on a visitor's request streams the
 * shell (the [locale] loading boundary) with 200 before notFound() is reached — a soft 404 — and only the
 * cached copy carries the 404 status. Warming stores that 404 before anyone asks.
 */
async function warm(origin: string, paths: string[]): Promise<void> {
  const queue = [...paths];
  const worker = async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      try {
        await fetch(origin + path, {
          cache: 'no-store',
          headers: { 'x-pixellap-warmup': '1' },
          signal: AbortSignal.timeout(15000),
        });
      } catch {
        // A page that fails to warm simply renders on its first visit.
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

const bodySchema = z.object({
  tags: z.array(z.string().min(1).max(256)).min(1).max(128),
});

/** Constant-time comparison (hashing first makes the lengths equal). */
function secretMatches(provided: string | null): boolean {
  if (!provided) return false;
  const a = createHash('sha256').update(provided).digest();
  const b = createHash('sha256').update(serverEnv.revalidateSecret).digest();
  return timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<Response> {
  if (!secretMatches(request.headers.get('x-revalidate-secret'))) {
    return Response.json({ message: 'Invalid secret.' }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ message: 'Invalid JSON body.' }, { status: 422 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { message: 'Invalid body.', errors: z.flattenError(parsed.error).fieldErrors },
      { status: 422 },
    );
  }

  const tags = [...new Set(parsed.data.tags)];
  // Webhook (not a Server Action): expire immediately so the next request gets fresh data.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });

  // Then re-render the affected pages right after answering (the webhook stays fast).
  const paths = pathsFor(tags);
  if (paths.length > 0) {
    const origin = new URL(request.url).origin;
    after(() => warm(origin, paths));
  }

  return Response.json({ revalidated: true, tags });
}
