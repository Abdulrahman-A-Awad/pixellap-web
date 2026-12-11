import type { CSSProperties } from 'react';
import { Eyebrow } from '@/components/sections/SectionHeading';

const rise = (i: number) => ({ '--rise-i': i }) as CSSProperties;

/**
 * /work hero: centred eyebrow, page title (CMS page `work`), subtitle and the counts line
 * ("12 projects | 84 photos | 6 videos", localized plurals; brand-pixel separators — the font has no "·").
 * Pure CSS rise (`.hero-rise`, LCP-safe) over the soft page glow.
 */
export function WorkHero({
  eyebrow,
  title,
  subtitle,
  counts,
}: {
  eyebrow: string;
  title: string;
  subtitle: string | null;
  counts: string[];
}) {
  return (
    <section className="relative isolate pt-[calc(var(--header-h)+56px)] pb-8 md:pt-[calc(var(--header-h)+80px)] md:pb-10">
      <div aria-hidden="true" className="page-glow" />
      <div className="container-page flex flex-col items-center gap-4 text-center">
        <div className="hero-rise" style={rise(0)}>
          <Eyebrow>{eyebrow}</Eyebrow>
        </div>
        <h1 className="hero-rise max-w-4xl text-page-title text-balance" style={rise(1)}>
          {title}
        </h1>
        {subtitle && (
          <p className="hero-rise mt-1 measure text-lead text-pretty text-muted" style={rise(2)}>
            {subtitle}
          </p>
        )}
        {counts.length > 0 && (
          <p
            className="hero-rise mt-1 flex flex-wrap items-center justify-center gap-3 text-meta font-bold text-link"
            style={rise(3)}
          >
            {counts.map((count, i) => (
              <span key={count} className="inline-flex items-center gap-3">
                {i > 0 && <span aria-hidden="true" className="size-1.5 rounded-[1.5px] bg-primary" />}
                <span>{count}</span>
              </span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
