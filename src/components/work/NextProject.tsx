import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { Reveal } from '@/components/motion/Reveal';
import { Eyebrow } from '@/components/sections/SectionHeading';
import { Link } from '@/i18n/navigation';
import type { ProjectDetail } from '@/lib/api/types';
import { coverSizes, imageSource } from '@/lib/images';

/**
 * "Next project": one wide card — the next cover on the reading-end side (zooms on hover), the label and
 * title on a solid card panel (never text over the photo), an arrow that slides towards the reading end.
 */
export function NextProject({ next, label }: { next: NonNullable<ProjectDetail['next']>; label: string }) {
  return (
    <Reveal variant="scale-in">
      <Link
        href={`/work/${next.slug}`}
        className="surface-card lift group grid overflow-clip md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      >
        <div className="flex flex-col justify-center gap-3 p-7 md:p-10">
          <Eyebrow>{label}</Eyebrow>
          <p className="text-heading text-balance transition-colors group-hover:text-link">{next.title}</p>
          <ArrowRight
            aria-hidden="true"
            className="mt-2 size-6 text-link transition-transform group-hover:translate-x-1.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-1.5"
          />
        </div>
        <div className="relative aspect-[16/9] md:aspect-auto md:min-h-64">
          {next.cover && (
            <Image
              src={imageSource(next.cover)}
              alt=""
              fill
              sizes={coverSizes(next.cover, [
                { media: '(min-width: 1280px)', width: 645, unit: 'px', boxRatio: 645 / 300 },
                { media: '(min-width: 768px)', width: 50, unit: 'vw', boxRatio: 2 },
                { media: null, width: 92, unit: 'vw', boxRatio: 16 / 9 },
              ])}
              placeholder={next.cover.placeholder ? 'blur' : 'empty'}
              blurDataURL={next.cover.placeholder ?? undefined}
              className="work-card-img object-cover"
            />
          )}
        </div>
      </Link>
    </Reveal>
  );
}
