'use client';

import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSite } from '@/components/providers/SiteProvider';
import type { ProjectCard, ProjectsPage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { interpolate } from '@/lib/site/format';
import { WorkGrid } from './WorkGrid';

type MediaType = 'photo' | 'video' | null;
interface Filters {
  category: string | null;
  type: MediaType;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** ?category=…&type=… from the address bar (unknown values ignored). */
function readFilters(categories: { slug: string }[]): Filters {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category');
  const type = params.get('type');
  return {
    category: category && SLUG.test(category) && categories.some((c) => c.slug === category) ? category : null,
    type: type === 'photo' || type === 'video' ? type : null,
  };
}

/**
 * /work: sticky glass filter bar (All + categories with a sliding pill; a Photos / Videos segmented toggle)
 * + the bento grid + "Load more". The server renders page 1 unfiltered (prerendered, no search params);
 * after hydration the address bar's ?category / ?type are applied, and every change is written back with
 * history.replaceState (no navigation, back/forward via popstate). Data comes from /api/work (cached API
 * data). New cards play a staggered entrance; while loading the grid dims. A polite live region announces
 * "Showing X of Y".
 */
export function WorkExplorer({
  initial,
  categories,
}: {
  initial: ProjectsPage;
  categories: { slug: string; title: string }[];
}) {
  const { t, locale } = useSite();
  const [filters, setFilters] = useState<Filters>({ category: null, type: null });
  const [items, setItems] = useState<ProjectCard[]>(initial.items);
  const [page, setPage] = useState(initial.page);
  const [lastPage, setLastPage] = useState(initial.last_page);
  const [total, setTotal] = useState(initial.total);
  const [loading, setLoading] = useState<'replace' | 'more' | null>(null);
  const [animateFrom, setAnimateFrom] = useState<number | undefined>(undefined);
  const [generation, setGeneration] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (next: Filters, nextPage: number, mode: 'replace' | 'more', shown = 0) => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      setLoading(mode);
      const params = new URLSearchParams({ locale });
      if (next.category) params.set('category', next.category);
      if (next.type) params.set('type', next.type);
      if (nextPage > 1) params.set('page', String(nextPage));
      try {
        const res = await fetch(`/api/work?${params}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ProjectsPage;
        if (mode === 'replace') {
          setItems(data.items);
          setAnimateFrom(0);
          setGeneration((g) => g + 1);
        } else {
          setAnimateFrom(shown);
          setItems((current) => [...current, ...data.items.filter((p) => !current.some((c) => c.slug === p.slug))]);
        }
        setPage(data.page);
        setLastPage(data.last_page);
        setTotal(data.total);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') console.error('Portfolio filter failed', error);
      } finally {
        if (abort.current === controller) setLoading(null);
      }
    },
    [locale],
  );

  /** Apply filters (from a click or the address bar). `push`: write them to the URL. */
  const apply = useCallback(
    (next: Filters, write: boolean) => {
      setFilters(next);
      if (write) {
        const url = new URL(window.location.href);
        url.searchParams.delete('category');
        url.searchParams.delete('type');
        if (next.category) url.searchParams.set('category', next.category);
        if (next.type) url.searchParams.set('type', next.type);
        window.history.replaceState(window.history.state, '', url);
      }
      if (!next.category && !next.type) {
        // Back to the server's first page: no request needed.
        abort.current?.abort();
        setLoading(null);
        setItems(initial.items);
        setPage(initial.page);
        setLastPage(initial.last_page);
        setTotal(initial.total);
        setAnimateFrom(0);
        setGeneration((g) => g + 1);
        return;
      }
      void load(next, 1, 'replace');
    },
    [initial, load],
  );

  // Address bar → filters after hydration and on back / forward.
  useEffect(() => {
    const sync = () => {
      const fromUrl = readFilters(categories);
      if (fromUrl.category || fromUrl.type) apply(fromUrl, false);
    };
    sync();
    const onPop = () => apply(readFilters(categories), false);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      abort.current?.abort();
    };
    // Run once: `apply` is stable for a given `initial`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (next: Filters) => {
    if (next.category === filters.category && next.type === filters.type) return;
    apply(next, true);
    // Keep the start of the results in view when the bar is stuck far down the page.
    const top = topRef.current;
    if (top && top.getBoundingClientRect().top < 0) {
      top.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  const categoryItems = [{ slug: null as string | null, title: t('work.all') }, ...categories];
  const typeItems: { value: MediaType; label: string }[] = [
    { value: null, label: t('work.type_all') },
    { value: 'photo', label: t('work.photos') },
    { value: 'video', label: t('work.videos') },
  ];

  return (
    <div ref={topRef} className="work-explorer scroll-mt-(--header-h)">
      <div className="work-filters sticky top-(--header-h) z-30 py-2">
        <div className="container-page flex flex-col items-center gap-2 lg:flex-row lg:justify-center">
          <PillGroup
            label={t('work.filter_label')}
            items={categoryItems.map((c) => ({
              key: c.slug ?? 'all',
              label: c.title,
              active: filters.category === c.slug,
            }))}
            onSelect={(key) => choose({ ...filters, category: key === 'all' ? null : key })}
          />
          <PillGroup
            label={t('work.type_label')}
            compact
            items={typeItems.map((o) => ({ key: o.value ?? 'all', label: o.label, active: filters.type === o.value }))}
            onSelect={(key) => choose({ ...filters, type: key === 'all' ? null : (key as MediaType) })}
          />
        </div>
      </div>

      <div className="container-page pt-6 pb-[clamp(64px,8vw,112px)] lg:pt-10">
        <p aria-live="polite" className="sr-only">
          {loading ? t('work.loading') : interpolate(t('work.showing'), { shown: items.length, total })}
        </p>

        {items.length > 0 ? (
          <div
            className={cn('transition-opacity duration-300', loading === 'replace' && 'opacity-40')}
            aria-busy={loading !== null}
          >
            <WorkGrid
              key={generation}
              projects={items}
              t={t}
              locale={locale}
              eagerCount={generation === 0 ? 2 : 0}
              animateFrom={animateFrom}
              heading="h2"
            />
          </div>
        ) : (
          loading === null && (
            <div className="surface-card mx-auto flex max-w-xl flex-col items-center gap-4 p-10 text-center">
              <p className="text-lead text-muted">{t('work.empty')}</p>
              <button
                type="button"
                onClick={() => choose({ category: null, type: null })}
                className="btn-press inline-flex h-11 items-center rounded-pill border border-border px-5 font-bold hover:border-lavender/60"
              >
                {t('work.reset')}
              </button>
            </div>
          )
        )}

        {page < lastPage && items.length > 0 && (
          <div className="mt-12 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => void load(filters, page + 1, 'more', items.length)}
              disabled={loading !== null}
              className="btn-press inline-flex h-12 min-w-44 items-center justify-center gap-2 rounded-pill bg-primary px-6 font-bold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-70"
            >
              {loading === 'more' && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
              {loading === 'more' ? t('work.loading') : t('work.load_more')}
            </button>
            <p className="text-meta text-muted">{interpolate(t('work.showing'), { shown: items.length, total })}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A glass pill bar of toggle buttons with a sliding active indicator (transform + width, spring easing;
 * the same look as the services discipline bar). Scrolls horizontally on narrow screens with edge fades.
 */
function PillGroup({
  label,
  items,
  onSelect,
  compact = false,
}: {
  label: string;
  items: { key: string; label: string; active: boolean }[];
  onSelect: (key: string) => void;
  compact?: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const activeKey = items.find((i) => i.active)?.key ?? items[0]?.key;

  useLayoutEffect(() => {
    const box = scroller.current;
    const indicator = pill.current;
    if (!box || !indicator) return;
    const place = () => {
      const button = box.querySelector<HTMLElement>(`[data-key="${CSS.escape(activeKey ?? '')}"]`);
      if (!button) return;
      indicator.style.opacity = '1';
      indicator.style.width = `${button.offsetWidth}px`;
      indicator.style.transform = `translateX(${button.offsetLeft}px)`;
      if (box.scrollWidth > box.clientWidth) {
        box.scrollTo({ left: button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2, behavior: 'smooth' });
      }
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [activeKey, items.length]);

  // Edge fades where the bar hides items (physical sides; RTL scrollLeft runs 0 → negative).
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const update = () => {
      const max = box.scrollWidth - box.clientWidth;
      const rtl = getComputedStyle(box).direction === 'rtl';
      const x = rtl ? max + box.scrollLeft : box.scrollLeft;
      box.toggleAttribute('data-fade-left', max > 1 && x > 1);
      box.toggleAttribute('data-fade-right', max > 1 && x < max - 1);
    };
    update();
    box.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      box.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('discipline-bar glass-card max-w-full', compact ? 'shrink-0' : 'min-w-0')}
    >
      <div ref={scroller} className="discipline-scroller relative flex items-center gap-0.5 overflow-x-auto p-1">
        <span ref={pill} aria-hidden="true" className="discipline-pill" />
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            data-key={item.key}
            aria-pressed={item.active}
            onClick={() => onSelect(item.key)}
            className={cn(
              'relative z-10 inline-flex h-10 shrink-0 items-center rounded-pill px-3.5 text-[0.8125rem] font-bold whitespace-nowrap transition-colors',
              item.active ? 'text-on-primary' : 'text-muted hover:text-text',
            )}
          >
            <span className="max-w-[min(15rem,60vw)] truncate" title={item.label}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
